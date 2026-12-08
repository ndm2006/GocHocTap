package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.entities.LessonEntity;
import com.gochoctap.backend.repositories.LessonRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.EnrollmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/lessons/{id}/practice")
public class PracticeSubmissionController {
  public record Submission(
      Long userId,
      String name,
      String work,
      String feedback,
      OffsetDateTime submittedAt,
      OffsetDateTime reviewedAt) {}

  public record Deadline(OffsetDateTime dueAt) {}

  public record Pending(
      Long lessonId, String lessonTitle, Long userId, String name, OffsetDateTime submittedAt) {}

  public record Work(@NotBlank @Size(max = 6000) String text) {}

  public record Feedback(
      @NotBlank @Size(max = 3000) String text,
      @jakarta.validation.constraints.NotNull OffsetDateTime submittedAt) {}

  private final JdbcClient jdbc;
  private final LessonRepository lessons;
  private final UserRepository users;
  private final EnrollmentService enrollment;

  private final com.gochoctap.backend.services.NotificationService notifications;

  public PracticeSubmissionController(
      JdbcClient jdbc,
      LessonRepository lessons,
      UserRepository users,
      EnrollmentService enrollment,
      com.gochoctap.backend.services.NotificationService notifications) {
    this.jdbc = jdbc;
    this.lessons = lessons;
    this.users = users;
    this.enrollment = enrollment;
    this.notifications = notifications;
  }

  @GetMapping("/deadline")
  @Transactional(readOnly = true)
  public Deadline deadline(@PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    isOwnerOrLearner(id, AuthUtils.getCurrentUserId(principal, users));
    return new Deadline(
        jdbc.sql("SELECT practice_due_at FROM lessons WHERE id = :id")
            .param("id", id)
            .query(OffsetDateTime.class)
            .optional()
            .orElse(null));
  }

  @PutMapping("/deadline")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void updateDeadline(
      @PathVariable Long id,
      @RequestBody Deadline body,
      @AuthenticationPrincipal OAuth2User principal) {
    if (!isOwnerOrLearner(id, AuthUtils.getCurrentUserId(principal, users))) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
    var changed =
        jdbc.sql(
                """
        UPDATE lessons SET practice_due_at = CAST(:dueAt AS timestamptz)
        WHERE id = :id AND accepts_practice_submission
          AND practice_due_at IS DISTINCT FROM CAST(:dueAt AS timestamptz)
        RETURNING title
        """)
            .param("id", id)
            .param("dueAt", body.dueAt(), java.sql.Types.TIMESTAMP_WITH_TIMEZONE)
            .query(String.class)
            .optional();
    changed.ifPresent(
        title -> {
          var lesson = lessons.findById(id).orElseThrow();
          String message =
              body.dueAt() == null
                  ? title + " · Đã bỏ hạn nộp"
                  : title
                      + " · Hạn nộp "
                      + body.dueAt()
                          .atZoneSameInstant(java.time.ZoneId.of("Asia/Ho_Chi_Minh"))
                          .format(java.time.format.DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"))
                      + " (UTC+7)";
          notifications.practiceDeadline(lesson.getModule().getCourse().getId(), id, message);
        });
  }

  @GetMapping
  @Transactional(readOnly = true)
  public List<Submission> list(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    long userId = AuthUtils.getCurrentUserId(principal, users);
    boolean owner = isOwnerOrLearner(id, userId);
    return jdbc.sql(
            """
        SELECT p.user_id, u.display_name, p.work, p.feedback, p.submitted_at, p.reviewed_at
        FROM practice_submissions p JOIN users u ON u.id = p.user_id
        WHERE p.lesson_id = :id AND (:owner OR p.user_id = :userId)
        ORDER BY p.submitted_at DESC, p.user_id
        """)
        .param("id", id)
        .param("owner", owner)
        .param("userId", userId)
        .query(
            (rs, row) ->
                new Submission(
                    rs.getLong("user_id"),
                    rs.getString("display_name"),
                    rs.getString("work"),
                    rs.getString("feedback"),
                    rs.getObject("submitted_at", OffsetDateTime.class),
                    rs.getObject("reviewed_at", OffsetDateTime.class)))
        .list();
  }

  @PutMapping
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void submit(
      @PathVariable Long id,
      @Valid @RequestBody Work body,
      @AuthenticationPrincipal OAuth2User principal) {
    long userId = AuthUtils.getCurrentUserId(principal, users);
    if (isOwnerOrLearner(id, userId)) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Owners cannot submit their own practice");
    }
    jdbc.sql(
            """
        INSERT INTO practice_submissions (lesson_id, user_id, work) VALUES (:id, :userId, :work)
        ON CONFLICT (lesson_id, user_id) DO UPDATE
        SET work = EXCLUDED.work, submitted_at = now(), feedback = NULL, reviewed_at = NULL
        WHERE practice_submissions.work IS DISTINCT FROM EXCLUDED.work
        """)
        .param("id", id)
        .param("userId", userId)
        .param("work", body.text().strip())
        .update();
  }

  @PutMapping("/{userId}/feedback")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void feedback(
      @PathVariable Long id,
      @PathVariable Long userId,
      @Valid @RequestBody Feedback body,
      @AuthenticationPrincipal OAuth2User principal) {
    long reviewer = AuthUtils.getCurrentUserId(principal, users);
    if (!isOwnerOrLearner(id, reviewer)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    int updated =
        jdbc.sql(
                """
        UPDATE practice_submissions SET feedback = :text, reviewed_at = now()
        WHERE lesson_id = :id AND user_id = :userId AND submitted_at = :version
        """)
            .param("id", id)
            .param("userId", userId)
            .param("text", body.text().strip())
            .param("version", body.submittedAt())
            .update();
    if (updated == 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Submission changed");
  }

  private boolean isOwnerOrLearner(Long id, Long userId) {
    var course =
        lessons
            .findById(id)
            .filter(LessonEntity::acceptsPracticeSubmission)
            .orElseThrow(
                () ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Practice lesson not found"))
            .getModule()
            .getCourse();
    boolean owner = course.getAuthor().getId().equals(userId);
    if (!owner && !enrollment.canStudy(course, userId))
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    return owner;
  }
}
