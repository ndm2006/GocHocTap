package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.Course;
import java.time.ZonedDateTime;

public record CourseResponse(
    Long id,
    String title,
    String description,
    boolean isPublished,
    String status,
    PublicUserResponse author,
    ZonedDateTime createdAt,
    ZonedDateTime updatedAt) {
  public static CourseResponse from(Course course) {
    String status = course.isPublished() ? "live" : "draft";
    return new CourseResponse(
        course.getId(),
        course.getTitle(),
        course.getDescription(),
        course.isPublished(),
        status,
        course.getAuthor() != null ? PublicUserResponse.from(course.getAuthor()) : null,
        course.getCreatedAt(),
        course.getUpdatedAt());
  }
}
