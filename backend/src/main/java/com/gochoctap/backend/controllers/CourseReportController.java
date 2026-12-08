package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.CourseReportService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/courses/{courseId}")
@PreAuthorize(
    "@permissionService.hasPermission(#principal, T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
public class CourseReportController {
  private final CourseReportService reports;
  private final CourseRepository courses;
  private final UserRepository users;

  public CourseReportController(
      CourseReportService reports, CourseRepository courses, UserRepository users) {
    this.reports = reports;
    this.courses = courses;
    this.users = users;
  }

  @GetMapping("/report")
  public CourseReportService.Report report(
      @PathVariable Long courseId, @AuthenticationPrincipal OAuth2User principal) {
    return reports.report(ownedCourse(courseId, principal));
  }

  @GetMapping("/pending-practice")
  public java.util.List<PracticeSubmissionController.Pending> pendingPractice(
      @PathVariable Long courseId, @AuthenticationPrincipal OAuth2User principal) {
    return reports.pendingPractice(ownedCourse(courseId, principal));
  }

  private Course ownedCourse(Long courseId, OAuth2User principal) {
    var userId = AuthUtils.getCurrentUserId(principal, users);
    return courses
        .findById(courseId)
        .filter(course -> course.getAuthor().getId().equals(userId))
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
  }
}
