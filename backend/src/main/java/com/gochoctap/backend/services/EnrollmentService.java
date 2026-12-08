package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.AccessStatus;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.entities.EnrollmentId;
import com.gochoctap.backend.repositories.CourseAccessRequestRepository;
import com.gochoctap.backend.repositories.EnrollmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EnrollmentService {

  private final EnrollmentRepository enrollmentRepo;
  private final CourseAccessRequestRepository accessRequestRepo;

  public EnrollmentService(
      EnrollmentRepository enrollmentRepo, CourseAccessRequestRepository accessRequestRepo) {
    this.enrollmentRepo = enrollmentRepo;
    this.accessRequestRepo = accessRequestRepo;
  }

  @Transactional(readOnly = true)
  public AccessStatus getAccessStatus(Long userId, Long courseId) {
    if (isEnrolled(userId, courseId)) {
      return AccessStatus.ENROLLED;
    }
    return accessRequestRepo
        .findByUserIdAndCourseId(userId, courseId)
        .map(request -> request.isRejected() ? AccessStatus.REJECTED : AccessStatus.REQUESTED)
        .orElse(AccessStatus.NONE);
  }

  public boolean canRead(Course course, Long userId) {
    return course.getAuthor().getId().equals(userId) || canStudy(course, userId);
  }

  public boolean canStudy(Course course, Long userId) {
    return course.isPublished()
        && (!course.requiresApproval() || (userId != null && isEnrolled(userId, course.getId())));
  }

  @Transactional(readOnly = true)
  public boolean isEnrolled(Long userId, Long courseId) {
    return enrollmentRepo.existsById(new EnrollmentId(userId, courseId));
  }
}
