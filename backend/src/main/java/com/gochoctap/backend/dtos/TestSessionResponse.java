package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.TestSessionEntity;
import java.time.ZonedDateTime;

public record TestSessionResponse(
    Long id,
    Long testId,
    Long userId,
    ZonedDateTime startedAt,
    ZonedDateTime submittedAt,
    boolean isNew) {
  public static TestSessionResponse from(TestSessionEntity entity, boolean isNew) {
    return new TestSessionResponse(
        entity.getId(),
        entity.getTest().getId(),
        entity.getUser().getId(),
        entity.getStartedAt(),
        entity.getSubmittedAt(),
        isNew);
  }
}
