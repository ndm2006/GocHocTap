package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.TestSessionEntity;
import java.time.ZonedDateTime;

public record TestResultResponse(
    Long sessionId,
    Long testId,
    double score,
    int correctCount,
    int totalQuestions,
    ZonedDateTime startedAt,
    ZonedDateTime submittedAt) {
  public static TestResultResponse from(TestSessionEntity session) {
    return new TestResultResponse(
        session.getId(),
        session.getTest().getId(),
        session.getScore(),
        session.getCorrectCount(),
        session.getTotalQuestions(),
        session.getStartedAt(),
        session.getSubmittedAt());
  }
}
