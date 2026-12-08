package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.AccessRequestResponse;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.entities.CourseAccessRequestEntity;
import com.gochoctap.backend.entities.CourseAccessRequestId;
import com.gochoctap.backend.entities.EnrollmentEntity;
import com.gochoctap.backend.entities.EnrollmentId;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.repositories.CourseAccessRequestRepository;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.EnrollmentRepository;
import com.gochoctap.backend.repositories.UserRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccessRequestService {

  public record PendingCourse(Long courseId, String title, long pending) {}

  private final CourseAccessRequestRepository accessRequestRepo;
  private final EnrollmentRepository enrollmentRepo;
  private final CourseRepository courseRepo;
  private final UserRepository userRepo;
  private final NotificationService notificationService;

  public AccessRequestService(
      CourseAccessRequestRepository accessRequestRepo,
      EnrollmentRepository enrollmentRepo,
      CourseRepository courseRepo,
      UserRepository userRepo,
      NotificationService notificationService) {
    this.accessRequestRepo = accessRequestRepo;
    this.enrollmentRepo = enrollmentRepo;
    this.courseRepo = courseRepo;
    this.userRepo = userRepo;
    this.notificationService = notificationService;
  }

  @Transactional
  public void requestAccess(Long userId, Long courseId) {
    Course course =
        courseRepo
            .findForUpdate(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

    if (!course.isPublished()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found");
    }

    if (!course.requiresApproval()) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Course is open for learning");
    }

    if (enrollmentRepo.existsById(new EnrollmentId(userId, courseId))) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled");
    }

    var previous = accessRequestRepo.findByUserIdAndCourseId(userId, courseId);
    if (previous.isPresent()) {
      if (!previous.get().isRejected()) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Already requested");
      }
      previous.get().setRejected(false);
      return;
    }

    User user =
        userRepo
            .findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

    CourseAccessRequestEntity req = new CourseAccessRequestEntity(user, course);
    accessRequestRepo.save(req);
  }

  @Transactional
  public void approveAccessRequest(Long courseId, Long userId) {
    requireApprovalCourseForDecision(courseId);
    CourseAccessRequestId requestId = new CourseAccessRequestId(userId, courseId);
    CourseAccessRequestEntity req =
        accessRequestRepo
            .findForDecision(requestId)
            .filter(r -> !r.isRejected())
            .orElseThrow(
                () ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Access request not found"));

    EnrollmentId enrollmentId = new EnrollmentId(userId, courseId);
    if (!enrollmentRepo.existsById(enrollmentId)) {
      EnrollmentEntity e = new EnrollmentEntity(req.getUser(), req.getCourse());
      enrollmentRepo.save(e);
    }

    accessRequestRepo.delete(req);
    notificationService.enrollmentDecision(courseId, userId, true);
  }

  @Transactional
  public void rejectAccessRequest(Long courseId, Long userId) {
    requireApprovalCourseForDecision(courseId);
    CourseAccessRequestId requestId = new CourseAccessRequestId(userId, courseId);
    CourseAccessRequestEntity req =
        accessRequestRepo
            .findForDecision(requestId)
            .filter(r -> !r.isRejected())
            .orElseThrow(
                () ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Access request not found"));

    req.setRejected(true);
    notificationService.enrollmentDecision(courseId, userId, false);
  }

  private void requireApprovalCourseForDecision(Long courseId) {
    Course course =
        courseRepo
            .findForUpdate(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    if (!course.isPublished() || !course.requiresApproval()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Access request not found");
    }
  }

  @Transactional(readOnly = true)
  public List<PendingCourse> getPendingCourses(Long authorId) {
    return accessRequestRepo.findPendingCourses(authorId).stream()
        .map(
            course ->
                new PendingCourse(course.getCourseId(), course.getTitle(), course.getPending()))
        .toList();
  }

  @Transactional(readOnly = true)
  public List<AccessRequestResponse> getAccessRequests(Long courseId) {
    Course course =
        courseRepo
            .findById(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    if (!course.isPublished() || !course.requiresApproval()) {
      return List.of();
    }
    return accessRequestRepo.findByCourseIdAndRejectedFalse(courseId).stream()
        .map(
            req ->
                new AccessRequestResponse(
                    req.getId().getUserId(),
                    req.getId().getCourseId(),
                    req.getUser().getDisplayName(),
                    req.getCreatedAt()))
        .toList();
  }
}
