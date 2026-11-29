package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.VideoProvider;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateLessonVideoRequest(
    @NotNull(message = "Provider is required") VideoProvider provider,
    @NotBlank(message = "Video value is required") @Size(max = 2048) String providerValue) {}
