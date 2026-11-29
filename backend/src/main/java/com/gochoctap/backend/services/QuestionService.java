package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.AddQuestionToTestRequest;
import com.gochoctap.backend.dtos.TestQuestionResponse;
import com.gochoctap.backend.dtos.UpdateTestQuestionRequest;
import com.gochoctap.backend.entities.EnrollmentId;
import com.gochoctap.backend.entities.LessonTestEntity;
import com.gochoctap.backend.entities.TestQuestionEntity;
import com.gochoctap.backend.repositories.EnrollmentRepository;
import com.gochoctap.backend.repositories.LessonTestRepository;
import com.gochoctap.backend.repositories.TestQuestionRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class QuestionService {
  private final TestQuestionRepository testQuestionRepo;
  private final LessonTestRepository lessonTestRepo;
  private final EnrollmentRepository enrollmentRepo;
  private final NotificationService notificationService;

  public QuestionService(
      TestQuestionRepository testQuestionRepo,
      LessonTestRepository lessonTestRepo,
      EnrollmentRepository enrollmentRepo,
      NotificationService notificationService) {
    this.testQuestionRepo = testQuestionRepo;
    this.lessonTestRepo = lessonTestRepo;
    this.enrollmentRepo = enrollmentRepo;
    this.notificationService = notificationService;
  }

  @Transactional(readOnly = true)
  public List<TestQuestionResponse> getTestQuestions(Long testId, Long userId) {
    var course =
        lessonTestRepo
            .findById(testId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"))
            .getCourse();
    boolean isAuthor = course.getAuthor().getId().equals(userId);
    if (!isAuthor
        && (!course.isPublished()
            || !enrollmentRepo.existsById(new EnrollmentId(userId, course.getId())))) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Enrollment required");
    }
    return testQuestionRepo.findByTestIdOrderByOrderAsc(testId).stream()
        .map(
            q ->
                isAuthor
                    ? TestQuestionResponse.fromInstructor(q)
                    : TestQuestionResponse.fromStudent(q))
        .toList();
  }

  @Transactional
  public TestQuestionResponse addQuestionToTest(
      Long testId, AddQuestionToTestRequest req, Long userId) {
    LessonTestEntity test = validateCourseOwnership(testId, userId);
    validateQuestionChoices(req.choices(), req.correctChoice());
    var question =
        new TestQuestionEntity(
            test,
            req.statement(),
            req.choices(),
            req.correctChoice(),
            testQuestionRepo.findNextOrder(testId));
    var saved = testQuestionRepo.save(question);
    notificationService.newLesson(
        test.getCourse().getId(), test.getLesson().getId(), test.getLesson().getTitle());
    return TestQuestionResponse.fromInstructor(saved);
  }

  @Transactional
  public TestQuestionResponse updateTestQuestion(
      Long testId, Long questionId, UpdateTestQuestionRequest req, Long userId) {
    validateCourseOwnership(testId, userId);
    validateQuestionChoices(req.choices(), req.correctChoice());
    var question = findQuestion(testId, questionId);
    question.update(req.statement(), req.choices(), req.correctChoice());
    return TestQuestionResponse.fromInstructor(question);
  }

  @Transactional
  public void removeQuestionFromTest(Long testId, Long questionId, Long userId) {
    validateCourseOwnership(testId, userId);
    testQuestionRepo.delete(findQuestion(testId, questionId));
  }

  @Transactional
  public void reorderTestQuestion(Long testId, Long questionId, String direction, Long userId) {
    validateCourseOwnership(testId, userId);
    var questions = testQuestionRepo.findByTestIdOrderByOrderAsc(testId);
    var question = findQuestion(testId, questionId);
    int index = questions.indexOf(question);
    int target = index + ("up".equalsIgnoreCase(direction) ? -1 : 1);
    if (target < 0 || target >= questions.size()) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Question cannot move in that direction");
    }
    var other = questions.get(target);
    int order = question.getOrder();
    question.setOrder(other.getOrder());
    other.setOrder(order);
  }

  private TestQuestionEntity findQuestion(Long testId, Long questionId) {
    return testQuestionRepo
        .findByTestIdAndId(testId, questionId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));
  }

  private void validateQuestionChoices(List<String> choices, int correctChoice) {
    if (correctChoice >= choices.size()) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Correct choice index is out of range");
    }
  }

  private LessonTestEntity validateCourseOwnership(Long testId, Long userId) {
    var test =
        lessonTestRepo
            .findForUpdate(testId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"));
    if (!test.getCourse().getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
    return test;
  }
}
