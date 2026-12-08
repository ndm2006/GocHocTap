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
      List<Audit> audit,
      int classCount) {}

  private final JdbcClient jdbc;

  public AdminOverviewController(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @GetMapping("/api/admin/overview")
  @PreAuthorize("@permissionService.isAdmin(#principal)")
  public Overview overview(@AuthenticationPrincipal OAuth2User principal) {
    int users = jdbc.sql("SELECT count(*) FROM users").query(Integer.class).single();
    int classCount = jdbc.sql("SELECT count(*) FROM class_sections").query(Integer.class).single();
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
    return new Overview(users, roles, courses, weeks, audit, classCount);
  }
}
