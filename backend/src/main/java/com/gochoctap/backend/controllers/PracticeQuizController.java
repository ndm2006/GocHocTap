package com.gochoctap.backend.controllers;

import com.gochoctap.backend.dtos.TestQuestionResponse;
import com.gochoctap.backend.entities.TestQuestionEntity;
import com.gochoctap.backend.repositories.LessonTestRepository;
import com.gochoctap.backend.repositories.TestQuestionRepository;
import com.gochoctap.backend.services.QuizScoringService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/practice-quizzes/{id}")
public class PracticeQuizController {
  public record PracticeAnswers(@NotNull @Size(max = 100) Map<Long, Integer> answers) {}

  public record PracticeResult(Long testId, double score, int correctCount, int totalQuestions) {}

  private final LessonTestRepository tests;
  private final TestQuestionRepository questions;
  private final QuizScoringService scoring;

  public PracticeQuizController(
      LessonTestRepository tests, TestQuestionRepository questions, QuizScoringService scoring) {
    this.tests = tests;
    this.questions = questions;
    this.scoring = scoring;
  }

  @GetMapping
  @Transactional(readOnly = true)
  public List<TestQuestionResponse> questions(@PathVariable Long id) {
    return practiceQuestions(id).stream().map(TestQuestionResponse::fromStudent).toList();
  }

  @PostMapping
  @Transactional(readOnly = true)
  public PracticeResult score(@PathVariable Long id, @Valid @RequestBody PracticeAnswers body) {
    var items = practiceQuestions(id);
    if (items.isEmpty() || body.answers().size() != items.size()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Answer every question");
    }
    int correct = scoring.calculateCorrectCount(items, body.answers());
    return new PracticeResult(
        id, scoring.calculateScore(correct, items.size()), correct, items.size());
  }

  private List<TestQuestionEntity> practiceQuestions(Long id) {
    tests
        .findById(id)
        .filter(test -> test.getCourse().isPublished() && !test.getCourse().requiresApproval())
        .orElseThrow(
            () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Practice quiz not found"));
    return questions.findByTestIdOrderByOrderAsc(id);
  }
}
