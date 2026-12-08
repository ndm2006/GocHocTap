package com.gochoctap.backend.dtos;

import java.time.OffsetDateTime;

public record NotificationResponse(
    Long id,
    Long courseId,
    Long lessonId,
    Long announcementId,
    Kind kind,
    String message,
    OffsetDateTime createdAt,
    OffsetDateTime readAt) {

  public enum Kind {
    ANNOUNCEMENT("Thông báo khóa học"),
    LESSON("Có bài học mới"),
    DEADLINE("Hạn nộp bài thực hành"),
    APPROVED("Yêu cầu ghi danh đã được duyệt"),
    REJECTED("Yêu cầu ghi danh đã được từ chối");

    private final String title;

    Kind(String title) {
      this.title = title;
    }

    public String title() {
      return title;
    }
  }
}
