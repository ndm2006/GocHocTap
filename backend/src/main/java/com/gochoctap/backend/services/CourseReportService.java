package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.CourseResponse;
import com.gochoctap.backend.entities.Course;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CourseReportService {
  public List<com.gochoctap.backend.controllers.PracticeSubmissionController.Pending>
      pendingPractice(Course course) {
    return jdbc.sql(
            """
        SELECT l.id AS lesson_id, l.title AS lesson_title, u.id AS user_id, u.display_name AS name, p.submitted_at
        FROM practice_submissions p JOIN lessons l ON l.id = p.lesson_id
        JOIN modules m ON m.id = l.module_id JOIN users u ON u.id = p.user_id
        WHERE m.course_id = :course AND l.accepts_practice_submission AND p.reviewed_at IS NULL
        ORDER BY p.submitted_at DESC, p.lesson_id, p.user_id
        """)
        .param("course", course.getId())
        .query(com.gochoctap.backend.controllers.PracticeSubmissionController.Pending.class)
        .list();
  }

  public record Lesson(Long id, String title, int count) {}

  public record Learner(
      Long id,
      String name,
      List<Long> lessonIds,
      Double score,
      OffsetDateTime lastActivity,
      boolean simulated) {}

  public record Report(
      CourseResponse course,
      int pending,
      List<Lesson> lessons,
      List<Learner> learners,
      Long quizId) {}

  private final JdbcClient jdbc;

  public CourseReportService(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public Report report(Course course) {
    Long courseId = course.getId();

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
          SELECT p.user_id FROM practice_submissions p JOIN course_lessons l ON l.id = p.lesson_id
          WHERE NOT :restricted
        ), submissions AS (
          SELECT s.user_id, avg(s.score) AS score, max(s.submitted_at) AS last_submission
          FROM test_sessions s JOIN course_lessons l ON l.id = s.test_id
          WHERE s.is_done GROUP BY s.user_id
        ), practices AS (
          SELECT p.user_id, max(p.submitted_at) AS last_practice
          FROM practice_submissions p JOIN course_lessons l ON l.id = p.lesson_id
          GROUP BY p.user_id
        )
        SELECT u.id, u.display_name, lc.lesson_id, sub.score,
          (u.google_subject IS NULL AND u.email LIKE 'learner-%@gochoctap.invalid') AS simulated,
          greatest(lc.created_at, sub.last_submission, p.last_practice) AS last_activity
        FROM roster r JOIN users u ON u.id = r.user_id
        LEFT JOIN lesson_completions lc ON lc.user_id = r.user_id
          AND lc.lesson_id IN (SELECT id FROM course_lessons)
          AND EXISTS (SELECT 1 FROM lessons l WHERE l.id = lc.lesson_id AND l.lesson_type <> 'test')
        LEFT JOIN submissions sub ON sub.user_id = r.user_id
        LEFT JOIN practices p ON p.user_id = r.user_id
        ORDER BY u.display_name, u.id
        """)
        .param("courseId", courseId)
        .param("restricted", course.requiresApproval())
        .query(
            (rs, row) -> {
              long id = rs.getLong("id");
              Long lessonId = rs.getObject("lesson_id", Long.class);
              OffsetDateTime activity = rs.getObject("last_activity", OffsetDateTime.class);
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
                      activity,
                      rs.getBoolean("simulated")));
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
        quizzes.size() == 1 ? quizzes.getFirst() : null);
  }
}
