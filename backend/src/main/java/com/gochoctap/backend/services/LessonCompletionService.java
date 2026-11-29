package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.CourseProgressResponse;
import com.gochoctap.backend.entities.EnrollmentId;
import com.gochoctap.backend.entities.LessonCompletionEntity;
import com.gochoctap.backend.entities.LessonCompletionId;
import com.gochoctap.backend.entities.LessonEntity;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.repositories.EnrollmentRepository;
import com.gochoctap.backend.repositories.LessonCompletionRepository;
import com.gochoctap.backend.repositories.LessonRepository;
import com.gochoctap.backend.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LessonCompletionService {

  private final LessonCompletionRepository completionRepo;
  private final LessonRepository lessonRepo;
  private final EnrollmentRepository enrollmentRepo;
  private final UserRepository userRepo;

  public LessonCompletionService(
      LessonCompletionRepository completionRepo,
      LessonRepository lessonRepo,
      EnrollmentRepository enrollmentRepo,
      UserRepository userRepo) {
    this.completionRepo = completionRepo;
    this.lessonRepo = lessonRepo;
    this.enrollmentRepo = enrollmentRepo;
    this.userRepo = userRepo;
  }

  @Transactional
  public void toggleCompletion(Long userId, Long lessonId) {
    LessonEntity lesson =
        lessonRepo
            .findById(lessonId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));

    Long courseId = lesson.getModule().getCourse().getId();
    if (lesson.getType() == com.gochoctap.backend.entities.LessonType.TEST) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Only reading and video lessons count towards progress");
    }
    if (!lesson.getModule().getCourse().isPublished()
        || !enrollmentRepo.existsById(new EnrollmentId(userId, courseId))) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "User is not enrolled in this course");
    }

    LessonCompletionId id = new LessonCompletionId(userId, lessonId);
    if (completionRepo.existsById(id)) {
      completionRepo.deleteById(id);
    } else {
      User user =
          userRepo
              .findById(userId)
              .orElseThrow(
                  () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
      LessonCompletionEntity e = new LessonCompletionEntity(user, lesson);
      completionRepo.save(e);
    }
  }

  @Transactional(readOnly = true)
  public CourseProgressResponse getProgress(
      Long userId, Long courseId, boolean bypassEnrollmentCheck) {
    if (!bypassEnrollmentCheck && !enrollmentRepo.existsById(new EnrollmentId(userId, courseId))) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "User is not enrolled in this course");
    }
    long totalLessons = lessonRepo.countByModuleCourseId(courseId);
    long completedLessons = completionRepo.countByUserIdAndCourseId(userId, courseId);
    int percent = totalLessons == 0 ? 0 : (int) (completedLessons * 100 / totalLessons);
    return new CourseProgressResponse(completedLessons, totalLessons, percent);
  }
}
