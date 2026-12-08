package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.dtos.*;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

  private static final Set<String> ALLOWED_SORT_FIELDS =
      Set.of("title", "createdAt", "updatedAt", "id", "chapterNumber", "sampleCatalogPosition");

  private final CourseService courseService;
  private final EnrollmentService enrollmentService;
  private final AccessRequestService accessRequestService;
  private final CurriculumService curriculumService;
  private final LessonCompletionService lessonCompletionService;
  private final UserRepository userRepository;
  private final CourseRepository courseRepository;
  private final ModuleService moduleService;

  public CourseController(
      CourseService courseService,
      EnrollmentService enrollmentService,
      AccessRequestService accessRequestService,
      CurriculumService curriculumService,
      LessonCompletionService lessonCompletionService,
      UserRepository userRepository,
      CourseRepository courseRepository,
      ModuleService moduleService) {
    this.courseService = courseService;
    this.enrollmentService = enrollmentService;
    this.accessRequestService = accessRequestService;
    this.curriculumService = curriculumService;
    this.lessonCompletionService = lessonCompletionService;
    this.userRepository = userRepository;
    this.courseRepository = courseRepository;
    this.moduleService = moduleService;
  }

  @GetMapping
  public ResponseEntity<Page<CourseResponse>> listCourses(
      @AuthenticationPrincipal OAuth2User principal,
      @RequestParam(value = "search", required = false) String search,
      @RequestParam(value = "own", required = false) Boolean own,
      @RequestParam(value = "enrolled", required = false) Boolean enrolled,
      @RequestParam(value = "requiresApproval", required = false) Boolean requiresApproval,
      @PageableDefault() Pageable pageable) {

    validateSort(pageable);
    Page<Course> courses =
        courseService.listCourses(principal, search, own, enrolled, requiresApproval, pageable);
    Page<CourseResponse> response = courses.map(CourseResponse::from);
    return ResponseEntity.ok(response);
  }

  private static void validateSort(Pageable pageable) {
    pageable
        .getSort()
        .forEach(
            order -> {
              if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid sort field: "
                        + order.getProperty()
                        + ". Allowed: "
                        + ALLOWED_SORT_FIELDS);
              }
            });
  }

  @GetMapping("/{id}")
  public ResponseEntity<CourseResponse> getCourse(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {

    Course course = courseService.getCourseById(id, principal);
    return ResponseEntity.ok(CourseResponse.from(course));
  }

  @PostMapping
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<CourseResponse> createCourse(
      @Valid @RequestBody(required = false) CreateCourseRequest request,
      @AuthenticationPrincipal OAuth2User principal) {

    // If body is empty, pass empty request to service to trigger defaults
    CreateCourseRequest req = request != null ? request : new CreateCourseRequest();
    Course course = courseService.createCourse(req, principal);
    return ResponseEntity.status(HttpStatus.CREATED).body(CourseResponse.from(course));
  }

  @PutMapping("/{id}")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<CourseResponse> updateCourse(
      @PathVariable Long id,
      @Valid @RequestBody UpdateCourseRequest request,
      @AuthenticationPrincipal OAuth2User principal) {

    Course course = courseService.updateCourse(id, request, principal);
    return ResponseEntity.ok(CourseResponse.from(course));
  }

  @PatchMapping("/{id}")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<CourseResponse> patchCourse(
      @PathVariable Long id,
      @Valid @RequestBody UpdateCourseRequest request,
      @AuthenticationPrincipal OAuth2User principal) {

    Course course = courseService.updateCourse(id, request, principal);
    return ResponseEntity.ok(CourseResponse.from(course));
  }

  @DeleteMapping("/{id}")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<Void> deleteCourse(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {

    courseService.deleteCourse(id, principal);
    return ResponseEntity.noContent().build();
  }

  // === Enrollment Endpoints ===

  @GetMapping("/{id}/access-status")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<AccessStatusResponse> accessStatus(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    courseService.getCourseById(id, principal);
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);
    AccessStatus status = enrollmentService.getAccessStatus(userId, id);
    return ResponseEntity.ok(new AccessStatusResponse(status));
  }

  // === Access Requests Endpoints ===

  @GetMapping("/pending-access-requests")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public List<AccessRequestService.PendingCourse> pendingAccessRequests(
      @AuthenticationPrincipal OAuth2User principal) {
    return accessRequestService.getPendingCourses(
        AuthUtils.getCurrentUserId(principal, userRepository));
  }

  @PostMapping("/{id}/access-requests")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).ENROLL_COURSE)")
  public ResponseEntity<Void> requestAccess(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    accessRequestService.requestAccess(AuthUtils.getCurrentUserId(principal, userRepository), id);
    return ResponseEntity.status(HttpStatus.CREATED).build();
  }

  @GetMapping("/{id}/access-requests")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<List<AccessRequestResponse>> getAccessRequests(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    Long currentUserId = AuthUtils.getCurrentUserId(principal, userRepository);
    boolean isAuthor = courseRepository.existsByIdAndAuthorId(id, currentUserId);
    if (!isAuthor) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to access requests");
    }
    return ResponseEntity.ok(accessRequestService.getAccessRequests(id));
  }

  @PostMapping("/{courseId}/access-requests/{userId}/approve")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<Void> approveAccessRequest(
      @PathVariable Long courseId,
      @PathVariable Long userId,
      @AuthenticationPrincipal OAuth2User principal) {
    Long currentUserId = AuthUtils.getCurrentUserId(principal, userRepository);
    boolean isAuthor = courseRepository.existsByIdAndAuthorId(courseId, currentUserId);
    if (!isAuthor) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to approve access request");
    }
    accessRequestService.approveAccessRequest(courseId, userId);
    return ResponseEntity.status(HttpStatus.CREATED).build();
  }

  @DeleteMapping("/{courseId}/access-requests/{userId}")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<Void> rejectAccessRequest(
      @PathVariable Long courseId,
      @PathVariable Long userId,
      @AuthenticationPrincipal OAuth2User principal) {
    Long currentUserId = AuthUtils.getCurrentUserId(principal, userRepository);
    boolean isAuthor = courseRepository.existsByIdAndAuthorId(courseId, currentUserId);
    if (!isAuthor) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to reject access request");
    }
    accessRequestService.rejectAccessRequest(courseId, userId);
    return ResponseEntity.noContent().build();
  }

  // === Curriculum Endpoints ===

  @GetMapping("/{id}/modules")
  public ResponseEntity<List<ModuleResponse>> getModules(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getOptionalUserId(principal, userRepository);
    requireCourseReader(id, userId);
    return ResponseEntity.ok(curriculumService.getModulesWithLessons(id, userId));
  }

  // === Progress Endpoints ===

  @GetMapping("/{id}/progress")
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<CourseProgressResponse> getProgress(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);
    requireCourseReader(id, userId);
    return ResponseEntity.ok(lessonCompletionService.getProgress(userId, id));
  }

  private void requireCourseReader(Long courseId, Long userId) {
    var course =
        courseRepository
            .findById(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    if (!enrollmentService.canRead(course, userId)) {
      throw new ResponseStatusException(
          userId == null ? HttpStatus.UNAUTHORIZED : HttpStatus.FORBIDDEN,
          "Access denied to course");
    }
  }

  // POST /api/courses/{id}/modules
  @PostMapping("/{id}/modules")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal,"
          + " T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<ModuleResponse> createModule(
      @PathVariable Long id,
      @Valid @RequestBody CreateModuleRequest req,
      @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);
    ModuleResponse res = moduleService.createModule(id, req, userId);
    return ResponseEntity.status(HttpStatus.CREATED).body(res);
  }
}
