package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.LessonType;

public record LessonDetailResponse(
    Long id,
    Long moduleId,
    String title,
    LessonType type,
    Integer order,
    LessonBlogResponse blog,
    LessonVideoResponse video,
    LessonTestResponse test,
    Boolean completed,
    boolean acceptsPracticeSubmission,
    java.util.List<com.gochoctap.backend.entities.LessonSelfCheck> selfChecks) {}
