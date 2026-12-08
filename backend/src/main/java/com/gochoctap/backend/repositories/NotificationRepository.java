package com.gochoctap.backend.repositories;

import com.gochoctap.backend.dtos.NotificationResponse;
import com.gochoctap.backend.dtos.NotificationResponse.Kind;
import java.sql.Types;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class NotificationRepository {
  // Enrollment decisions remain visible to the applicant even when access was refused.
  private static final String VISIBLE =
      """
      n.user_id = :userId AND (
        n.kind IN ('APPROVED', 'REJECTED') OR (
          c.is_published AND (NOT c.requires_approval OR EXISTS (
            SELECT 1 FROM enrollments e WHERE e.course_id = n.course_id AND e.user_id = n.user_id
          ))
        )
      )
      """;
  private final JdbcClient jdbc;

  public NotificationRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<NotificationResponse> list(Long userId, int offset) {
    return jdbc.sql(
            """
        SELECT n.* FROM notifications n JOIN courses c ON c.id = n.course_id
        WHERE
        """
                + VISIBLE
                + " ORDER BY n.created_at DESC, n.id DESC LIMIT 20 OFFSET :offset")
        .param("userId", userId)
        .param("offset", offset)
        .query(NotificationResponse.class)
        .list();
  }

  public int unread(Long userId) {
    return jdbc.sql(
            """
        SELECT COUNT(*) FROM notifications n JOIN courses c ON c.id = n.course_id
        WHERE n.read_at IS NULL AND
        """
                + VISIBLE)
        .param("userId", userId)
        .query(Integer.class)
        .single();
  }

  public void markRead(Long userId, Long id) {
    jdbc.sql(
            """
        UPDATE notifications SET read_at = NOW()
        WHERE id = :id AND user_id = :userId AND read_at IS NULL
        """)
        .param("userId", userId)
        .param("id", id)
        .update();
  }

  public void markAllRead(Long userId) {
    jdbc.sql(
            """
        UPDATE notifications n SET read_at = NOW() FROM courses c
        WHERE n.course_id = c.id AND n.read_at IS NULL AND
        """
                + VISIBLE)
        .param("userId", userId)
        .update();
  }

  public List<Long> addForCourse(
      Long courseId, Long lessonId, Long announcementId, Kind kind, String message) {
    return jdbc.sql(
            """
        INSERT INTO notifications (user_id, course_id, lesson_id, announcement_id, kind, message)
        SELECT recipient.user_id, c.id, :lessonId, :announcementId, :kind, :message
        FROM courses c JOIN LATERAL (
          SELECT e.user_id FROM enrollments e WHERE e.course_id = c.id
          UNION
          SELECT p.user_id
          FROM modules m JOIN lessons l ON l.module_id = m.id
          JOIN practice_submissions p ON p.lesson_id = l.id
          WHERE m.course_id = c.id AND NOT c.requires_approval
          UNION
          SELECT lc.user_id
          FROM modules m JOIN lessons l ON l.module_id = m.id
          JOIN lesson_completions lc ON lc.lesson_id = l.id
          WHERE m.course_id = c.id AND NOT c.requires_approval
          UNION
          SELECT s.user_id
          FROM modules m JOIN lessons l ON l.module_id = m.id
          JOIN test_sessions s ON s.test_id = l.id
          WHERE m.course_id = c.id AND NOT c.requires_approval AND s.is_done
        ) recipient ON TRUE
        WHERE c.id = :courseId AND c.is_published AND recipient.user_id <> c.author_id
        RETURNING id
        """)
        .param("courseId", courseId)
        .param("lessonId", lessonId, Types.BIGINT)
        .param("announcementId", announcementId, Types.BIGINT)
        .param("kind", kind.name())
        .param("message", message)
        .query(Long.class)
        .list();
  }

  public Long addEnrollmentDecision(Long courseId, Long userId, Kind kind) {
    return jdbc.sql(
            """
        INSERT INTO notifications (user_id, course_id, kind, message)
        SELECT :userId, c.id, :kind, c.title FROM courses c WHERE c.id = :courseId
        RETURNING id
        """)
        .param("courseId", courseId)
        .param("userId", userId)
        .param("kind", kind.name())
        .query(Long.class)
        .single();
  }

  public boolean claimNewLesson(Long lessonId, Long courseId) {
    return jdbc.sql(
                """
        UPDATE lessons SET new_lesson_notification_sent = TRUE
        WHERE id = :lessonId AND NOT new_lesson_notification_sent AND EXISTS (
          SELECT 1 FROM courses WHERE id = :courseId AND is_published
        )
        """)
            .param("lessonId", lessonId)
            .param("courseId", courseId)
            .update()
        == 1;
  }
}
