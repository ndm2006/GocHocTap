package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.AnnouncementRequest;
import com.gochoctap.backend.dtos.AnnouncementResponse;
import com.gochoctap.backend.entities.Announcement;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.repositories.AnnouncementRepository;
import com.gochoctap.backend.repositories.CourseRepository;
import com.gochoctap.backend.repositories.UserRepository;
import java.util.List;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.parser.Parser;
import org.jsoup.safety.Safelist;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AnnouncementService {

  private final AnnouncementRepository announcementRepository;
  private final CourseRepository courseRepository;
  private final UserRepository userRepository;
  private final EnrollmentService enrollmentService;
  private final NotificationService notificationService;

  public AnnouncementService(
      AnnouncementRepository announcementRepository,
      CourseRepository courseRepository,
      UserRepository userRepository,
      EnrollmentService enrollmentService,
      NotificationService notificationService) {
    this.announcementRepository = announcementRepository;
    this.courseRepository = courseRepository;
    this.userRepository = userRepository;
    this.enrollmentService = enrollmentService;
    this.notificationService = notificationService;
  }

  @Transactional(readOnly = true)
  public Page<AnnouncementResponse> getAnnouncements(
      Long courseId, Long userId, Pageable pageable) {
    Course course =
        courseRepository
            .findById(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

    boolean isAuthor = course.getAuthor() != null && course.getAuthor().getId().equals(userId);
    boolean isEnrolled = enrollmentService.isEnrolled(userId, courseId);

    if (!isAuthor && !(isEnrolled && course.isPublished())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to course announcements");
    }

    Page<Announcement> announcements =
        announcementRepository.findByCourseIdOrderByCreatedAtDesc(courseId, pageable);

    if (announcements.isEmpty()) {
      return new PageImpl<>(List.of(), pageable, 0);
    }

    List<Long> authorIds =
        announcements.getContent().stream().map(Announcement::getAuthorId).distinct().toList();
    List<User> authors = userRepository.findAllById(authorIds);
    java.util.Map<Long, User> authorMap = new java.util.HashMap<>();
    for (User u : authors) {
      authorMap.put(u.getId(), u);
    }

    return announcements.map(
        ann -> {
          User author = authorMap.get(ann.getAuthorId());
          return AnnouncementResponse.from(ann, author);
        });
  }

  @Transactional(readOnly = true)
  public AnnouncementResponse getAnnouncement(Long courseId, Long announcementId, Long userId) {
    var announcement =
        announcementRepository
            .findById(announcementId)
            .filter(item -> item.getCourse().getId().equals(courseId))
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Announcement not found"));
    var course = announcement.getCourse();
    if (!course.getAuthor().getId().equals(userId)
        && !(course.isPublished() && enrollmentService.isEnrolled(userId, courseId))) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to course announcements");
    }
    return AnnouncementResponse.from(
        announcement, userRepository.findById(announcement.getAuthorId()).orElse(null));
  }

  @Transactional
  public AnnouncementResponse createAnnouncement(
      Long courseId, AnnouncementRequest request, Long authorId) {
    Course course =
        courseRepository
            .findById(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

    boolean isAuthor = course.getAuthor() != null && course.getAuthor().getId().equals(authorId);
    if (!isAuthor) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to create announcement");
    }

    String sanitizedContent = sanitizeContent(request.content());

    Announcement announcement =
        new Announcement(course, authorId, request.title(), sanitizedContent);

    Announcement saved = announcementRepository.save(announcement);
    if (course.isPublished()) {
      notificationService.announce(courseId, saved.getId(), request.title());
    }
    User author = userRepository.findById(authorId).orElse(null);
    return AnnouncementResponse.from(saved, author);
  }

  @Transactional
  public AnnouncementResponse updateAnnouncement(
      Long courseId, Long announcementId, AnnouncementRequest request, Long userId) {
    Announcement announcement =
        announcementRepository
            .findById(announcementId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Announcement not found"));

    if (!announcement.getCourse().getId().equals(courseId)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Announcement does not belong to this course");
    }

    Course course = announcement.getCourse();
    boolean isAuthor = course.getAuthor() != null && course.getAuthor().getId().equals(userId);
    if (!isAuthor) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to update announcement");
    }

    String sanitizedContent = sanitizeContent(request.content());
    announcement.setTitle(request.title());
    announcement.setContent(sanitizedContent);

    Announcement saved = announcementRepository.save(announcement);
    User author = userRepository.findById(announcement.getAuthorId()).orElse(null);
    return AnnouncementResponse.from(saved, author);
  }

  private String sanitizeContent(String content) {
    String cleaned =
        Parser.unescapeEntities(
                Jsoup.clean(
                    content, "", Safelist.none(), new Document.OutputSettings().prettyPrint(false)),
                false)
            .strip();
    if (cleaned.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Announcement content is empty");
    }
    return cleaned;
  }

  @Transactional
  public void deleteAnnouncement(Long courseId, Long announcementId, Long userId) {
    Announcement announcement =
        announcementRepository
            .findById(announcementId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Announcement not found"));

    if (!announcement.getCourse().getId().equals(courseId)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Announcement does not belong to this course");
    }

    Course course = announcement.getCourse();
    boolean isAuthor = course.getAuthor() != null && course.getAuthor().getId().equals(userId);
    if (!isAuthor) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Access denied to delete announcement");
    }

    announcementRepository.delete(announcement);
  }
}
