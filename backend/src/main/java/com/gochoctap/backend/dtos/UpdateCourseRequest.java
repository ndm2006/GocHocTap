package com.gochoctap.backend.dtos;

import jakarta.validation.constraints.Size;

public record UpdateCourseRequest(
    @Size(min = 1, max = 255) String title,
    String description,
    Boolean isPublished,
    Boolean requiresApproval,
    @jakarta.validation.constraints.Pattern(regexp = "|beginner|intermediate|advanced")
        String suggestedLevel,
    @jakarta.validation.constraints.Min(0) @jakarta.validation.constraints.Max(100000)
        Integer estimatedMinutes,
    @Size(max = 8000) String learningObjectives) {}
