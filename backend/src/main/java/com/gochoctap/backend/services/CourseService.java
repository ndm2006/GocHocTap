package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.CreateCourseRequest;
import com.gochoctap.backend.dtos.UpdateCourseRequest;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.CourseSpecifications;
import com.gochoctap.backend.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CourseService {

  private final CourseRepository courseRepository;
  private final UserRepository userRepository;

  public CourseService(CourseRepository courseRepository, UserRepository userRepository) {
    this.courseRepository = courseRepository;
    this.userRepository = userRepository;
  }

  @Transactional(readOnly = true)
  public Page<Course> listCourses(
      OAuth2User principal,
      String search,
      Boolean own,
      Boolean enrolled,
      Boolean requiresApproval,
      Pageable pageable) {

    boolean hasOwnParam = Boolean.TRUE.equals(own);
    boolean hasEnrolledParam = Boolean.TRUE.equals(enrolled);

    if ((hasOwnParam || hasEnrolledParam) && principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    User currentUser = principal == null ? null : getAuthenticatedUser(principal);

    Specification<Course> spec = (root, query, cb) -> cb.conjunction();

    if (search != null && !search.isBlank()) {
      spec = spec.and(CourseSpecifications.titleOrAuthorContains(search));
    }

    if (requiresApproval != null) {
      spec =
          spec.and((root, query, cb) -> cb.equal(root.get("requiresApproval"), requiresApproval));
    }

    if (hasOwnParam && currentUser != null) {
      Long authorId = currentUser.getId();
      spec = spec.and(CourseSpecifications.authorIdEquals(authorId));
    }

    if (hasEnrolledParam && currentUser != null) {
      spec = spec.and(CourseSpecifications.enrolledBy(currentUser.getId()));
    }

    if (!hasOwnParam) {
      spec = spec.and((root, query, cb) -> cb.isTrue(root.get("isPublished")));
    }
    return courseRepository.findAll(spec, pageable);
  }

  @Transactional(readOnly = true)
  public Course getCourseById(Long id, OAuth2User principal) {
    Course course =
        courseRepository
            .findWithAuthorById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

    if (!course.isPublished()) {
      // Check if current user is the author
      if (principal == null) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found");
      }
      User user = getAuthenticatedUser(principal);
      if (!course.getAuthor().getId().equals(user.getId())) {
        // Return 404 instead of 403 to avoid leaking information about existence of the
        // course
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found");
      }
    }

    return course;
  }

  @Transactional
  public Course createCourse(CreateCourseRequest request, OAuth2User principal) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    User author = getAuthenticatedUser(principal);

    // Handle defaults
    String title =
        (request.title() == null || request.title().isBlank()) ? "Khóa học mới" : request.title();
    String description = request.description() == null ? "" : request.description();
    boolean isPublished = false;

    Course course = new Course(title, description, isPublished, author);

    return courseRepository.save(course);
  }

  @Transactional
  public Course updateCourse(Long id, UpdateCourseRequest request, OAuth2User principal) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    Course course =
        courseRepository
            .findForUpdate(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

    User user = getAuthenticatedUser(principal);

    // Ownership layer check
    if (!course.getAuthor().getId().equals(user.getId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not the author");
    }

    // Partial update
    if (request.title() != null) {
      course.setTitle(request.title());
    }
    if (request.description() != null) {
      course.setDescription(request.description());
    }
    if (request.requiresApproval() != null) {
      course.setRequiresApproval(request.requiresApproval());
    }
    if (request.isPublished() != null) {
      course.setPublished(request.isPublished());
    }

    if (request.suggestedLevel() != null) course.setSuggestedLevel(request.suggestedLevel());
    if (request.estimatedMinutes() != null) course.setEstimatedMinutes(request.estimatedMinutes());
    if (request.learningObjectives() != null)
      course.setLearningObjectives(request.learningObjectives());

    return courseRepository.save(course);
  }

  @Transactional
  public void deleteCourse(Long id, OAuth2User principal) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    Course course =
        courseRepository
            .findWithAuthorById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

    User user = getAuthenticatedUser(principal);

    // Ownership layer check
    if (!course.getAuthor().getId().equals(user.getId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not the author");
    }

    courseRepository.delete(course);
  }

  private User getAuthenticatedUser(OAuth2User principal) {
    Object emailObj = principal.getAttribute("email");
    if (emailObj == null) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Email missing in OAuth2 user attributes");
    }
    String email = emailObj.toString().toLowerCase(java.util.Locale.ROOT);
    return userRepository
        .findByEmailWithRoles(email)
        .orElseThrow(
            () ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Authenticated user not found in database"));
  }
}
