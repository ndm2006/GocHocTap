package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.*;
import com.gochoctap.backend.entities.LessonTestEntity;
import com.gochoctap.backend.entities.TestSessionEntity;
import com.gochoctap.backend.entities.TestSessionEntity.QuestionResult;
import com.gochoctap.backend.repositories.*;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TestSessionService {
  private final TestSessionRepository testSessionRepo;
  private final LessonTestRepository lessonTestRepo;
  private final TestQuestionRepository testQuestionRepo;
  private final EnrollmentService enrollmentService;
  private final UserRepository userRepository;
  private final QuizScoringService quizScoringService;
  private final ProgressUpdates progressUpdates;

  public TestSessionService(
      TestSessionRepository testSessionRepo,
      LessonTestRepository lessonTestRepo,
      TestQuestionRepository testQuestionRepo,
      EnrollmentService enrollmentService,
      UserRepository userRepository,
      QuizScoringService quizScoringService,
      ProgressUpdates progressUpdates) {
    this.testSessionRepo = testSessionRepo;
    this.lessonTestRepo = lessonTestRepo;
    this.testQuestionRepo = testQuestionRepo;
    this.enrollmentService = enrollmentService;
    this.userRepository = userRepository;
    this.quizScoringService = quizScoringService;
    this.progressUpdates = progressUpdates;
  }

  @Transactional
  public TestSessionResponse startSession(Long testId, Long userId) {
    var test =
        lessonTestRepo
            .findForUpdate(testId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"));
    requireEnrollment(test, userId);
    var existing = testSessionRepo.findByUserIdAndTestId(userId, testId);
    if (existing.isPresent()) {
      return TestSessionResponse.from(existing.get(), false);
    }
    requireQuestions(testId);
    var session =
        new TestSessionEntity(userRepository.getReferenceById(userId), test, ZonedDateTime.now());
    return TestSessionResponse.from(testSessionRepo.save(session), true);
  }

  @Transactional
  public TestResultResponse submitSession(Long sessionId, Long userId, Map<Long, Integer> answers) {
    var session =
        testSessionRepo
            .findForUpdate(sessionId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    requireSessionOwner(session, userId);
    if (session.isDone()) {
      return TestResultResponse.from(session);
    }
    var test =
        lessonTestRepo
            .findForUpdate(session.getTest().getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"));
    requireEnrollment(test, userId);
    var questions = requireQuestions(test.getId());
    int correct = quizScoringService.calculateCorrectCount(questions, answers);
    var questionResults =
        questions.stream()
            .map(
                q ->
                    new QuestionResult(
                        q.getStatement(),
                        q.getChoices(),
                        answers.get(q.getId()),
                        q.getCorrectChoice()))
            .toList();
    session.submit(
        correct,
        questions.size(),
        quizScoringService.calculateScore(correct, questions.size()),
        questionResults);
    progressUpdates.changed(test.getCourse().getId(), userId);
    return TestResultResponse.from(session);
  }

  @Transactional(readOnly = true)
  public TestResultResponse getResult(Long sessionId, Long userId) {
    var session =
        testSessionRepo
            .findById(sessionId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    requireSessionOwner(session, userId);
    if (!session.isDone()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz result not found");
    }
    return TestResultResponse.from(session);
  }

  @Transactional(readOnly = true)
  public TestSubmissionDetailResponse getSubmissionDetail(Long sessionId, Long userId) {
    var session =
        testSessionRepo
            .findById(sessionId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    if (!session.getTest().getCourse().getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
    if (!session.isDone()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz result not found");
    }
    return new TestSubmissionDetailResponse(
        session.getUser().getDisplayName(),
        TestResultResponse.from(session),
        session.getQuestionResults());
  }

  @Transactional(readOnly = true)
  public List<TestSessionSummaryResponse> listTestSessions(Long testId, Long userId) {
    var test =
        lessonTestRepo
            .findById(testId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"));
    if (!test.getCourse().getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
    return testSessionRepo.findByTestIdOrderByStartedAtDesc(testId).stream()
        .map(
            s -> TestSessionSummaryResponse.from(s, s.isDone() ? TestResultResponse.from(s) : null))
        .toList();
  }

  @Transactional(readOnly = true)
  public Page<MyTestSessionResponse> getMyTestSessions(Long userId, Pageable pageable) {
    return testSessionRepo.findByUserIdAndIsDoneTrue(userId, pageable).map(this::toMySession);
  }

  @Transactional(readOnly = true)
  public List<MyTestSessionResponse> getMySessionsForTest(Long testId, Long userId) {
    return testSessionRepo
        .findByUserIdAndTestId(userId, testId)
        .filter(TestSessionEntity::isDone)
        .map(this::toMySession)
        .stream()
        .toList();
  }

  private MyTestSessionResponse toMySession(TestSessionEntity session) {
    var test = session.getTest();
    var course = test.getCourse();
    return new MyTestSessionResponse(
        session.getId(),
        test.getId(),
        test.getLesson().getTitle(),
        course.getTitle(),
        course.getId(),
        session.getScore(),
        session.getCorrectCount(),
        session.getTotalQuestions(),
        session.getSubmittedAt());
  }

  private List<com.gochoctap.backend.entities.TestQuestionEntity> requireQuestions(Long testId) {
    var questions = testQuestionRepo.findByTestIdOrderByOrderAsc(testId);
    if (questions.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Quiz has no questions");
    }
    return questions;
  }

  private void requireSessionOwner(TestSessionEntity session, Long userId) {
    if (!session.getUser().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
  }

  private void requireEnrollment(LessonTestEntity test, Long userId) {
    var course = test.getCourse();
    if (!enrollmentService.canStudy(course, userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Enrollment required");
    }
  }
}
