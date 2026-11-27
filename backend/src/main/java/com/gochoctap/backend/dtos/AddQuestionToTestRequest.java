package com.gochoctap.backend.dtos;

import jakarta.validation.constraints.*;
import java.util.List;

public record AddQuestionToTestRequest(
    @NotBlank String statement,
    @NotNull @Size(min = 2, max = 10) List<@NotBlank String> choices,
    @NotNull @Min(0) Integer correctChoice) {}
