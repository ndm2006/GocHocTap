package com.gochoctap.backend.dtos;

import jakarta.validation.constraints.NotNull;

public record UpdateLessonTestRequest(@NotNull String statement) {}
