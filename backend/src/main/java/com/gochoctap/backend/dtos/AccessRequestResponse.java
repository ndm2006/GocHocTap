package com.gochoctap.backend.dtos;

import java.time.ZonedDateTime;

public record AccessRequestResponse(
    Long userId, Long courseId, String userDisplayName, ZonedDateTime requestedAt) {}
