package com.gochoctap.backend.entities;

import jakarta.validation.constraints.*;
import java.util.List;

public record LessonSelfCheck(
    @NotBlank @Size(max = 500) String prompt,
    @NotNull @Size(min = 3, max = 3) List<@NotBlank @Size(max = 300) String> options,
    @NotNull @Min(0) @Max(2) Integer correct,
    @NotBlank @Size(max = 2000) String explanation) {}
