package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.ClassReportService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/courses/{courseId}")
@PreAuthorize(
    "@permissionService.hasPermission(#principal, T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
public class ClassReportController {
  public record SectionRequest(@NotBlank @Size(max = 120) String title) {}

  public record MemberRequest(@NotBlank @Email @Size(max = 254) String email) {}

  private final ClassReportService classes;
  private final CourseRepository courses;
  private final UserRepository users;

  public ClassReportController(
      ClassReportService classes, CourseRepository courses, UserRepository users) {
    this.classes = classes;
    this.courses = courses;
    this.users = users;
  }

  @GetMapping("/report")
  public ClassReportService.Report report(
      @PathVariable Long courseId,
      @RequestParam(required = false) Long section,
      @AuthenticationPrincipal OAuth2User principal) {
    return classes.report(ownedCourse(courseId, principal), section);
  }

  @PostMapping("/sections")
  @ResponseStatus(HttpStatus.CREATED)
  public ClassReportService.Section create(
      @PathVariable Long courseId,
      @Valid @RequestBody SectionRequest request,
      @AuthenticationPrincipal OAuth2User principal) {
    ownedCourse(courseId, principal);
    return classes.createSection(courseId, request.title());
  }

  @GetMapping("/sections/{sectionId}/members")
  public List<ClassReportService.Member> members(
      @PathVariable Long courseId,
      @PathVariable Long sectionId,
      @AuthenticationPrincipal OAuth2User principal) {
    ownedCourse(courseId, principal);
    return classes.members(courseId, sectionId);
  }

  @PostMapping("/sections/{sectionId}/members")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void addMember(
      @PathVariable Long courseId,
      @PathVariable Long sectionId,
      @Valid @RequestBody MemberRequest request,
      @AuthenticationPrincipal OAuth2User principal) {
    classes.addMember(ownedCourse(courseId, principal), sectionId, request.email());
  }

  @DeleteMapping("/sections/{sectionId}/members/{userId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void removeMember(
      @PathVariable Long courseId,
      @PathVariable Long sectionId,
      @PathVariable Long userId,
      @AuthenticationPrincipal OAuth2User principal) {
    ownedCourse(courseId, principal);
    classes.removeMember(courseId, sectionId, userId);
  }

  private Course ownedCourse(Long courseId, OAuth2User principal) {
    var userId = AuthUtils.getCurrentUserId(principal, users);
    return courses
        .findById(courseId)
        .filter(course -> course.getAuthor().getId().equals(userId))
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
  }
}
