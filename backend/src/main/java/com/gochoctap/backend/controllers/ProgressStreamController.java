package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.EnrollmentService;
import com.gochoctap.backend.services.ProgressUpdates;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class ProgressStreamController {
  private final CourseRepository courses;
  private final UserRepository users;
  private final EnrollmentService enrollment;
  private final ProgressUpdates updates;

  public ProgressStreamController(
      CourseRepository courses,
      UserRepository users,
      EnrollmentService enrollment,
      ProgressUpdates updates) {
    this.courses = courses;
    this.users = users;
    this.enrollment = enrollment;
    this.updates = updates;
  }

  @GetMapping(
      value = "/api/courses/{id}/progress-events",
      produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  @Transactional(readOnly = true)
  public ResponseEntity<SseEmitter> stream(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getCurrentUserId(principal, users);
    var course =
        courses.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    boolean owner = course.getAuthor().getId().equals(userId);
    if (!owner && !enrollment.canStudy(course, userId))
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    return ResponseEntity.ok()
        .header("Cache-Control", "no-store")
        .header("X-Accel-Buffering", "no")
        .body(updates.subscribe(id, owner ? null : userId));
  }
}
