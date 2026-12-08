package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.CourseProgressResponse;
import com.gochoctap.backend.entities.LessonCompletionId;
import com.gochoctap.backend.entities.LessonEntity;
import com.gochoctap.backend.repositories.LessonCompletionRepository;
import com.gochoctap.backend.repositories.LessonRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LessonCompletionService {

  private final LessonCompletionRepository completionRepo;
  private final LessonRepository lessonRepo;
  private final EnrollmentService enrollmentService;
  private final ProgressUpdates progressUpdates;

  public LessonCompletionService(
      LessonCompletionRepository completionRepo,
      LessonRepository lessonRepo,
      EnrollmentService enrollmentService,
      ProgressUpdates progressUpdates) {
    this.completionRepo = completionRepo;
    this.lessonRepo = lessonRepo;
    this.enrollmentService = enrollmentService;
    this.progressUpdates = progressUpdates;
  }

  @Transactional
  public void toggleCompletion(Long userId, Long lessonId) {
    setCompletion(
        userId, lessonId, !completionRepo.existsById(new LessonCompletionId(userId, lessonId)));
  }

  @Transactional
  public void setCompletion(Long userId, Long lessonId, boolean completed) {
    LessonEntity lesson =
        lessonRepo
            .findById(lessonId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));

    if (lesson.getType() == com.gochoctap.backend.entities.LessonType.TEST) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Only reading and video lessons count towards progress");
    }
    if (!enrollmentService.canStudy(lesson.getModule().getCourse(), userId)) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "User is not enrolled in this course");
    }

    if (completed) {
      completionRepo.markCompleted(userId, lessonId);
    } else {
      completionRepo.clearCompleted(userId, lessonId);
    }
    progressUpdates.changed(lesson.getModule().getCourse().getId(), userId);
  }

  @Transactional(readOnly = true)
  public CourseProgressResponse getProgress(Long userId, Long courseId) {
    long totalLessons = lessonRepo.countByModuleCourseId(courseId);
    long completedLessons = completionRepo.countByUserIdAndCourseId(userId, courseId);
    int percent = totalLessons == 0 ? 0 : (int) (completedLessons * 100 / totalLessons);
    return new CourseProgressResponse(completedLessons, totalLessons, percent);
  }
}
