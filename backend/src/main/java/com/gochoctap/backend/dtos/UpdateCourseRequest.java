package com.gochoctap.backend.dtos;

import jakarta.validation.constraints.Size;

public record UpdateCourseRequest(
    @Size(min = 1, max = 255) String title,
    String description,
    Boolean isPublished,
    Boolean requiresApproval) {}
