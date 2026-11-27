package com.gochoctap.backend.dtos;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.Map;

public record SubmitSessionRequest(@NotNull Map<Long, @NotNull @Min(0) Integer> answers) {}
