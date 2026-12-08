package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.NotificationResponse;
import com.gochoctap.backend.dtos.NotificationResponse.Kind;
import com.gochoctap.backend.repositories.NotificationRepository;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
  private final NotificationRepository notifications;
  private final ApplicationEventPublisher events;

  public NotificationService(
      NotificationRepository notifications, ApplicationEventPublisher events) {
    this.notifications = notifications;
    this.events = events;
  }

  public record Inbox(List<NotificationResponse> items, int unread) {}

  public record NotificationsCreated(List<Long> ids) {}

  public Inbox list(Long userId, int page) {
    return new Inbox(notifications.list(userId, page * 20), notifications.unread(userId));
  }

  public void markRead(Long userId, Long id) {
    notifications.markRead(userId, id);
  }

  public void markAllRead(Long userId) {
    notifications.markAllRead(userId);
  }

  public void announce(Long courseId, Long announcementId, String title) {
    dispatch(notifications.addForCourse(courseId, null, announcementId, Kind.ANNOUNCEMENT, title));
  }

  public void newLesson(Long courseId, Long lessonId, String title) {
    if (notifications.claimNewLesson(lessonId, courseId)) {
      dispatch(notifications.addForCourse(courseId, lessonId, null, Kind.LESSON, title));
    }
  }

  public void enrollmentDecision(Long courseId, Long userId, boolean approved) {
    var kind = approved ? Kind.APPROVED : Kind.REJECTED;
    dispatch(List.of(notifications.addEnrollmentDecision(courseId, userId, kind)));
  }

  public void practiceDeadline(Long courseId, Long lessonId, String message) {
    notifications.addForCourse(courseId, lessonId, null, Kind.DEADLINE, message);
  }

  private void dispatch(List<Long> ids) {
    if (!ids.isEmpty()) events.publishEvent(new NotificationsCreated(ids));
  }
}
