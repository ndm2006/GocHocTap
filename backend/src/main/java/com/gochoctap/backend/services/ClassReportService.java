package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.CourseResponse;
import com.gochoctap.backend.entities.Course;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ClassReportService {
  public record Section(Long id, String title) {}

  public record Member(Long id, String name) {}

  public record Lesson(Long id, String title, int count) {}

  public record Learner(
      Long id, String name, List<Long> lessonIds, Double score, OffsetDateTime lastActivity) {}

  public record Report(
      CourseResponse course,
      int pending,
      List<Lesson> lessons,
      List<Learner> learners,
      Long quizId,
      List<Section> sections) {}

  private final JdbcClient jdbc;

  public ClassReportService(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public Report report(Course course, Long sectionId) {
    Long courseId = course.getId();
    if (sectionId != null) requireSection(courseId, sectionId);

    var quizzes =
        jdbc.sql(
                """
        SELECT l.id FROM lessons l JOIN modules m ON m.id = l.module_id
        WHERE m.course_id = :courseId AND l.lesson_type = 'test'
        ORDER BY m."order", l."order", l.id
        """)
            .param("courseId", courseId)
            .query(Long.class)
            .list();
    var learners = new LinkedHashMap<Long, Learner>();
    jdbc.sql(
            """
        WITH course_lessons AS (
          SELECT l.id FROM lessons l JOIN modules m ON m.id = l.module_id
          WHERE m.course_id = :courseId
        ), roster AS (
          SELECT user_id FROM enrollments WHERE course_id = :courseId
          UNION
          SELECT lc.user_id FROM lesson_completions lc JOIN course_lessons l ON l.id = lc.lesson_id
          WHERE NOT :restricted
          UNION
          SELECT s.user_id FROM test_sessions s JOIN course_lessons l ON l.id = s.test_id
          WHERE NOT :restricted AND s.is_done
          UNION
          SELECT sm.user_id FROM class_section_members sm JOIN class_sections cs ON cs.id = sm.section_id
          WHERE cs.course_id = :courseId
        ), submissions AS (
          SELECT s.user_id, avg(s.score) AS score, max(s.submitted_at) AS last_submission
          FROM test_sessions s JOIN course_lessons l ON l.id = s.test_id
          WHERE s.is_done GROUP BY s.user_id
        )
        SELECT u.id, u.display_name, lc.lesson_id, lc.created_at, sub.score, sub.last_submission
        FROM roster r JOIN users u ON u.id = r.user_id
        LEFT JOIN lesson_completions lc ON lc.user_id = r.user_id
          AND lc.lesson_id IN (SELECT id FROM course_lessons)
        LEFT JOIN submissions sub ON sub.user_id = r.user_id
        WHERE (:sectionId = 0 OR EXISTS (
          SELECT 1 FROM class_section_members sm WHERE sm.section_id = :sectionId AND sm.user_id = u.id
        ))
        ORDER BY u.display_name, u.id
        """)
        .param("courseId", courseId)
        .param("restricted", course.requiresApproval())
        .param("sectionId", sectionId == null ? 0L : sectionId)
        .query(
            (rs, row) -> {
              long id = rs.getLong("id");
              Long lessonId = rs.getObject("lesson_id", Long.class);
              OffsetDateTime activity = rs.getObject("created_at", OffsetDateTime.class);
              OffsetDateTime submission = rs.getObject("last_submission", OffsetDateTime.class);
              if (activity == null || (submission != null && submission.isAfter(activity)))
                activity = submission;
              Learner previous = learners.get(id);
              List<Long> completed = previous == null ? new ArrayList<>() : previous.lessonIds();
              if (lessonId != null) completed.add(lessonId);
              if (previous != null
                  && previous.lastActivity() != null
                  && (activity == null || previous.lastActivity().isAfter(activity))) {
                activity = previous.lastActivity();
              }
              learners.put(
                  id,
                  new Learner(
                      id,
                      rs.getString("display_name"),
                      completed,
                      rs.getObject("score", Double.class),
                      activity));
              return id;
            })
        .list();

    var completeCounts = new java.util.HashMap<Long, Integer>();
    learners
        .values()
        .forEach(
            learner ->
                learner.lessonIds().forEach(id -> completeCounts.merge(id, 1, Integer::sum)));
    var lessons =
        jdbc.sql(
                """
        SELECT l.id, l.title FROM lessons l JOIN modules m ON m.id = l.module_id
        WHERE m.course_id = :courseId AND l.lesson_type <> 'test'
        ORDER BY m."order", l."order", l.id
        """)
            .param("courseId", courseId)
            .query(
                (rs, row) ->
                    new Lesson(
                        rs.getLong("id"),
                        rs.getString("title"),
                        completeCounts.getOrDefault(rs.getLong("id"), 0)))
            .list();
    int pending =
        jdbc.sql(
                """
        SELECT count(*) FROM course_access_requests WHERE course_id = :courseId AND NOT rejected
        """)
            .param("courseId", courseId)
            .query(Integer.class)
            .single();
    return new Report(
        CourseResponse.from(course),
        pending,
        lessons,
        List.copyOf(learners.values()),
        quizzes.size() == 1 ? quizzes.getFirst() : null,
        sections(courseId));
  }

  public List<Section> sections(Long courseId) {
    return jdbc.sql(
            "SELECT id, title FROM class_sections WHERE course_id = :courseId ORDER BY title, id")
        .param("courseId", courseId)
        .query(Section.class)
        .list();
  }

  @Transactional
  public Section createSection(Long courseId, String title) {
    return jdbc.sql(
            """
        INSERT INTO class_sections (course_id, title) VALUES (:courseId, :title)
        ON CONFLICT (course_id, lower(title)) DO NOTHING RETURNING id, title
        """)
        .param("courseId", courseId)
        .param("title", title.strip())
        .query(Section.class)
        .optional()
        .orElseThrow(
            () -> new ResponseStatusException(HttpStatus.CONFLICT, "Class name already used"));
  }

  public List<Member> members(Long courseId, Long sectionId) {
    requireSection(courseId, sectionId);
    return jdbc.sql(
            """
        SELECT u.id, u.display_name AS name
        FROM class_section_members m JOIN users u ON u.id = m.user_id
        WHERE m.section_id = :sectionId ORDER BY u.display_name, u.id
        """)
        .param("sectionId", sectionId)
        .query(Member.class)
        .list();
  }

  @Transactional
  public void addMember(Course course, Long sectionId, String email) {
    requireSection(course.getId(), sectionId);
    Long userId =
        jdbc.sql(
                """
        SELECT u.id FROM users u JOIN user_role ur ON ur.user_id = u.id
        WHERE u.email = :email AND ur.role_name = 'student'
        """)
            .param("email", email.strip().toLowerCase(java.util.Locale.ROOT))
            .query(Long.class)
            .optional()
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));
    if (course.requiresApproval()
        && !jdbc.sql(
                """
        SELECT EXISTS (SELECT 1 FROM enrollments WHERE course_id = :courseId AND user_id = :userId)
        """)
            .param("courseId", course.getId())
            .param("userId", userId)
            .query(Boolean.class)
            .single()) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Approve course access first");
    }
    jdbc.sql(
            """
        INSERT INTO class_section_members (section_id, user_id) VALUES (:sectionId, :userId)
        ON CONFLICT DO NOTHING
        """)
        .param("sectionId", sectionId)
        .param("userId", userId)
        .update();
  }

  @Transactional
  public void removeMember(Long courseId, Long sectionId, Long userId) {
    requireSection(courseId, sectionId);
    jdbc.sql(
            "DELETE FROM class_section_members WHERE section_id = :sectionId AND user_id = :userId")
        .param("sectionId", sectionId)
        .param("userId", userId)
        .update();
  }

  private void requireSection(Long courseId, Long sectionId) {
    boolean exists =
        jdbc.sql(
                """
        SELECT EXISTS (SELECT 1 FROM class_sections WHERE id = :sectionId AND course_id = :courseId)
        """)
            .param("sectionId", sectionId)
            .param("courseId", courseId)
            .query(Boolean.class)
            .single();
    if (!exists) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Class not found");
  }
}
