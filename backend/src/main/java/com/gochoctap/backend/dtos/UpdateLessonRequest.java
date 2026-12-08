package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.LessonSelfCheck;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record UpdateLessonRequest(
    @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title cannot exceed 200 characters")
        String title,
    Boolean acceptsPracticeSubmission,
    @Size(max = 12) List<@NotNull @Valid LessonSelfCheck> selfChecks) {}
