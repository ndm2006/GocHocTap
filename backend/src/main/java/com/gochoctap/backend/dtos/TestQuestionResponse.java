package com.gochoctap.backend.dtos;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.gochoctap.backend.entities.TestQuestionEntity;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record TestQuestionResponse(
    Long id, String statement, List<String> choices, Integer correctChoice, Integer order) {

  public static TestQuestionResponse fromInstructor(TestQuestionEntity question) {
    return new TestQuestionResponse(
        question.getId(),
        question.getStatement(),
        question.getChoices(),
        question.getCorrectChoice(),
        question.getOrder());
  }

  public static TestQuestionResponse fromStudent(TestQuestionEntity question) {
    return new TestQuestionResponse(
        question.getId(),
        question.getStatement(),
        question.getChoices(),
        null,
        question.getOrder());
  }
}
