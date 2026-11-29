package com.gochoctap.backend.repositories;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PushSubscriptionRepository {
  private final JdbcClient jdbc;

  public PushSubscriptionRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public record Delivery(
      Long id,
      String endpoint,
      String p256dh,
      String auth,
      Long notificationId,
      String kind,
      Long courseId,
      Long lessonId,
      Long announcementId,
      String message,
      String announcementContent) {}

  public boolean save(Long userId, String endpoint, String p256dh, String auth, String userAgent) {
    return jdbc.sql(
                """
        INSERT INTO push_subscription (user_id, endpoint, p256dh, auth, user_agent)
        VALUES (:userId, :endpoint, :p256dh, :auth, :userAgent)
        ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth,
          user_agent = EXCLUDED.user_agent
        WHERE push_subscription.user_id = EXCLUDED.user_id
        """)
            .param("userId", userId)
            .param("endpoint", endpoint)
            .param("p256dh", p256dh)
            .param("auth", auth)
            .param("userAgent", userAgent)
            .update()
        == 1;
  }

  public void delete(Long userId, String endpoint) {
    jdbc.sql("DELETE FROM push_subscription WHERE user_id = :userId AND endpoint = :endpoint")
        .param("userId", userId)
        .param("endpoint", endpoint)
        .update();
  }

  public void deleteExpired(Delivery delivery) {
    jdbc.sql("DELETE FROM push_subscription WHERE id = :id AND p256dh = :p256dh AND auth = :auth")
        .param("id", delivery.id())
        .param("p256dh", delivery.p256dh())
        .param("auth", delivery.auth())
        .update();
  }

  public boolean stillRegistered(Delivery delivery) {
    return jdbc.sql(
            """
        SELECT EXISTS (
          SELECT 1 FROM push_subscription s JOIN notifications n ON n.user_id = s.user_id
          JOIN courses c ON c.id = n.course_id
          WHERE s.id = :id AND s.p256dh = :p256dh AND s.auth = :auth AND n.id = :notificationId
          AND (n.kind = 'REJECTED' OR (c.is_published AND EXISTS (
            SELECT 1 FROM enrollments e WHERE e.user_id = n.user_id AND e.course_id = n.course_id
          )))
        )
        """)
        .param("id", delivery.id())
        .param("p256dh", delivery.p256dh())
        .param("auth", delivery.auth())
        .param("notificationId", delivery.notificationId())
        .query(Boolean.class)
        .single();
  }

  public List<Delivery> findDeliveries(List<Long> ids) {
    return jdbc.sql(
            """
        SELECT s.id, s.endpoint, s.p256dh, s.auth, n.id AS notification_id, n.kind, n.course_id,
          n.lesson_id, n.announcement_id, n.message, a.content AS announcement_content
        FROM push_subscription s JOIN notifications n ON n.user_id = s.user_id
        LEFT JOIN announcements a ON a.id = n.announcement_id AND a.course_id = n.course_id
        WHERE n.id IN (:ids)
        """)
        .param("ids", ids)
        .query(Delivery.class)
        .list();
  }

  public OffsetDateTime promptAfter(Long userId) {
    return jdbc.sql("SELECT push_prompt_after FROM users WHERE id = :userId")
        .param("userId", userId)
        .query(OffsetDateTime.class)
        .optional()
        .orElse(null);
  }

  public void postpone(Long userId) {
    jdbc.sql("UPDATE users SET push_prompt_after = NOW() + INTERVAL '7 days' WHERE id = :userId")
        .param("userId", userId)
        .update();
  }
}
