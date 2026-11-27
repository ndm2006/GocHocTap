package com.gochoctap.backend.services;

import com.gochoctap.backend.entities.TestQuestionEntity;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class QuizScoringService {
  public int calculateCorrectCount(List<TestQuestionEntity> questions, Map<Long, Integer> answers) {
    for (var entry : answers.entrySet()) {
      boolean valid =
          questions.stream()
              .anyMatch(
                  q ->
                      q.getId().equals(entry.getKey())
                          && entry.getValue() != null
                          && entry.getValue() >= 0
                          && entry.getValue() < q.getChoices().size());
      if (!valid) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid quiz answer");
      }
    }
    return (int)
        questions.stream()
            .filter(q -> Objects.equals(answers.get(q.getId()), q.getCorrectChoice()))
            .count();
  }

  public double calculateScore(int correctCount, int totalQuestions) {
    return correctCount * 100.0 / totalQuestions;
  }
}
