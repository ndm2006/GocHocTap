package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.Course;
import java.time.ZonedDateTime;

public record CourseResponse(
    Long id,
    String title,
    String thumbnailUrl,
    String description,
    Integer chapterNumber,
    String shortTitle,
    String sourceUrl,
    String learningObjectives,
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
        course.getThumbnailUrl(),
        course.getDescription(),
        course.getChapterNumber(),
        course.getShortTitle(),
        course.getSourceUrl(),
        course.getLearningObjectives(),
        course.isPublished(),
        status,
        course.getAuthor() != null ? PublicUserResponse.from(course.getAuthor()) : null,
        course.getCreatedAt(),
        course.getUpdatedAt());
  }
}
