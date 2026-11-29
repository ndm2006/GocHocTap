package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.TestSessionEntity.QuestionResult;
import java.util.List;

public record TestSubmissionDetailResponse(
    String displayName, TestResultResponse result, List<QuestionResult> questionResults) {}
