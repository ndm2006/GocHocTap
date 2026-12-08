package com.gochoctap.backend.controllers;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AdminOverviewController {
  public record RoleCount(String role, int count) {}

  public record WeekCount(int offset, int count) {}

  public record Author(Long id, String displayName) {}

  public record CourseRow(
      Long id, String title, boolean isPublished, boolean requiresApproval, Author author) {}

  public record Audit(
      Long id, String actor, String target, String before, String after, OffsetDateTime at) {}

  public record Overview(
      int users,
      List<RoleCount> roles,
      List<CourseRow> courses,
      List<WeekCount> weeks,
      List<Audit> audit) {}

  public record DayCount(java.time.LocalDate day, int count) {}

  public record Activity(int learners, int actions, int courses, List<DayCount> daily) {}

  private final JdbcClient jdbc;

  @GetMapping("/api/admin/activity")
  @PreAuthorize("@permissionService.isAdmin(#principal)")
  @org.springframework.transaction.annotation.Transactional(
      readOnly = true,
      isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public Activity activity(
      @AuthenticationPrincipal OAuth2User principal,
      @org.springframework.web.bind.annotation.RequestParam java.time.LocalDate from,
      @org.springframework.web.bind.annotation.RequestParam java.time.LocalDate to,
      @org.springframework.web.bind.annotation.RequestParam(defaultValue = "true")
          boolean excludeSimulated) {
    long days = java.time.temporal.ChronoUnit.DAYS.between(from, to);
    if (days < 0 || days > 365) {
      throw new org.springframework.web.server.ResponseStatusException(
          org.springframework.http.HttpStatus.BAD_REQUEST, "Choose a range of up to 366 days");
    }
    var zone = java.time.ZoneOffset.ofHours(7);
    var result =
        jdbc.sql(
                """
        WITH events AS (
          SELECT user_id, lesson_id, created_at AS at FROM lesson_completions
          WHERE created_at >= :start AND created_at < :end
          UNION ALL
          SELECT user_id, test_id, submitted_at FROM test_sessions
          WHERE is_done AND submitted_at >= :start AND submitted_at < :end
          UNION ALL
          SELECT user_id, lesson_id, submitted_at FROM practice_submissions
          WHERE submitted_at >= :start AND submitted_at < :end
        ), activity AS (
          SELECT e.user_id, m.course_id, CAST(e.at AT TIME ZONE INTERVAL '7 hours' AS date) AS day
          FROM events e JOIN lessons l ON l.id = e.lesson_id JOIN modules m ON m.id = l.module_id
          JOIN users u ON u.id = e.user_id
          WHERE EXISTS (SELECT 1 FROM user_role r WHERE r.user_id = u.id AND r.role_name = 'student')
            AND (NOT :exclude OR u.google_subject IS NOT NULL OR u.email NOT LIKE 'learner-%@gochoctap.invalid')
        )
        SELECT day, count(DISTINCT user_id) AS learners, count(*) AS actions,
          count(DISTINCT course_id) AS courses
        FROM activity GROUP BY GROUPING SETS ((), (day))
        """)
            .param("start", from.atStartOfDay(zone).toOffsetDateTime())
            .param("end", to.plusDays(1).atStartOfDay(zone).toOffsetDateTime())
            .param("exclude", excludeSimulated)
            .query(
                (rs, row) ->
                    new ActivityRow(
                        rs.getObject("day", java.time.LocalDate.class),
                        rs.getInt("learners"),
                        rs.getInt("actions"),
                        rs.getInt("courses")))
            .list();
    var totals = result.stream().filter(row -> row.day() == null).findFirst().orElseThrow();
    var daily =
        result.stream()
            .filter(row -> row.day() != null)
            .collect(java.util.stream.Collectors.toMap(ActivityRow::day, ActivityRow::learners));
    return new Activity(
        totals.learners(),
        totals.actions(),
        totals.courses(),
        from.datesUntil(to.plusDays(1))
            .map(day -> new DayCount(day, daily.getOrDefault(day, 0)))
            .toList());
  }

  private record ActivityRow(java.time.LocalDate day, int learners, int actions, int courses) {}

  public AdminOverviewController(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @GetMapping("/api/admin/overview")
  @PreAuthorize("@permissionService.isAdmin(#principal)")
  public Overview overview(@AuthenticationPrincipal OAuth2User principal) {
    int users = jdbc.sql("SELECT count(*) FROM users").query(Integer.class).single();
    var roles =
        jdbc.sql(
                """
        SELECT r.name AS role, count(ur.user_id) AS count
        FROM roles r LEFT JOIN user_role ur ON r.name = ur.role_name
        GROUP BY r.name ORDER BY r.name
        """)
            .query(RoleCount.class)
            .list();
    var courses =
        jdbc.sql(
                """
        SELECT c.id, c.title, c.is_published, c.requires_approval, u.id AS author_id, u.display_name
        FROM courses c JOIN users u ON u.id = c.author_id ORDER BY c.created_at DESC, c.id DESC
        """)
            .query(
                (rs, row) ->
                    new CourseRow(
                        rs.getLong("id"),
                        rs.getString("title"),
                        rs.getBoolean("is_published"),
                        rs.getBoolean("requires_approval"),
                        new Author(rs.getLong("author_id"), rs.getString("display_name"))))
            .list();
    var weeks =
        jdbc.sql(
                """
        WITH activity AS (
          SELECT user_id, created_at AS at FROM lesson_completions
          WHERE created_at >= now() - interval '28 days'
          UNION ALL
          SELECT user_id, submitted_at FROM test_sessions
          WHERE is_done AND submitted_at >= now() - interval '28 days'
        )
        SELECT i, count(DISTINCT a.user_id) AS count
        FROM generate_series(0, 3) i LEFT JOIN activity a
          ON a.at > now() - interval '7 days' * (i + 1)
          AND a.at <= now() - interval '7 days' * i
        GROUP BY i ORDER BY i DESC
        """)
            .query((rs, row) -> new WeekCount(rs.getInt(1), rs.getInt(2)))
            .list();
    var audit =
        jdbc.sql(
                """
        SELECT id, actor_name, target_name, previous_roles, next_role, created_at
        FROM role_audit ORDER BY created_at DESC, id DESC LIMIT 100
        """)
            .query(
                (rs, row) ->
                    new Audit(
                        rs.getLong("id"),
                        rs.getString("actor_name"),
                        rs.getString("target_name"),
                        rs.getString("previous_roles"),
                        rs.getString("next_role"),
                        rs.getObject("created_at", OffsetDateTime.class)))
            .list();
    return new Overview(users, roles, courses, weeks, audit);
  }
}
