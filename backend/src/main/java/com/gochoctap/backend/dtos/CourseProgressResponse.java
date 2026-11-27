package com.gochoctap.backend.dtos;

public record CourseProgressResponse(long completedLessons, long totalLessons, int percent) {}
