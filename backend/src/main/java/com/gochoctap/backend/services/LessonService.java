package com.gochoctap.backend.services;

import com.gochoctap.backend.common.util.HtmlSanitizer;
import com.gochoctap.backend.dtos.*;
import com.gochoctap.backend.entities.*;
import com.gochoctap.backend.repositories.*;
import java.util.List;
import org.jsoup.Jsoup;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LessonService {

  private final LessonRepository lessonRepo;
  private final ModuleRepository moduleRepo;
  private final CourseRepository courseRepo;
  private final EnrollmentService enrollmentService;

  // Subtype Repositories
  private final LessonBlogRepository blogRepo;
  private final LessonVideoRepository videoRepo;
  private final LessonTestRepository testRepo;

  private final LessonCompletionRepository completionRepo;
  private final NotificationService notificationService;

  public LessonService(
      LessonRepository lessonRepo,
      ModuleRepository moduleRepo,
      CourseRepository courseRepo,
      EnrollmentService enrollmentService,
      LessonBlogRepository blogRepo,
      LessonVideoRepository videoRepo,
      LessonTestRepository testRepo,
      LessonCompletionRepository completionRepo,
      NotificationService notificationService) {
    this.lessonRepo = lessonRepo;
    this.moduleRepo = moduleRepo;
    this.courseRepo = courseRepo;
    this.enrollmentService = enrollmentService;
    this.blogRepo = blogRepo;
    this.videoRepo = videoRepo;
    this.testRepo = testRepo;
    this.completionRepo = completionRepo;
    this.notificationService = notificationService;
  }

  @Transactional
  public LessonSummaryResponse createLesson(Long moduleId, CreateLessonRequest req, Long userId) {
    ModuleEntity module =
        moduleRepo
            .findById(moduleId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Module not found"));

    Course course = module.getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    if (req.type() == LessonType.TEST) {
      courseRepo.findForUpdate(course.getId()).orElseThrow();
      if (testRepo.existsByCourseId(course.getId())) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Course already has a final quiz");
      }
    }
    int nextOrder = lessonRepo.findNextOrderByModuleId(moduleId);
    LessonEntity lesson = new LessonEntity(module, req.title(), req.type(), nextOrder);
    LessonEntity saved = lessonRepo.save(lesson);

    // Đồng bộ hóa việc tạo Subtype Row tương ứng theo Table-Per-Type (SRS F3.2)
    switch (req.type()) {
      case BLOG -> {
        LessonBlogEntity blog = new LessonBlogEntity(saved, "");
        blog.setRichText(true);
        blogRepo.save(blog);
      }
      case VIDEO -> {
        LessonVideoEntity video = new LessonVideoEntity(saved, VideoProvider.YOUTUBE, "");
        videoRepo.save(video);
      }
      case TEST -> {
        LessonTestEntity test = new LessonTestEntity(saved, course, "");
        testRepo.save(test);
      }
    }

    return new LessonSummaryResponse(
        saved.getId(), saved.getTitle(), saved.getType(), saved.getOrder());
  }

  @Transactional
  public LessonSummaryResponse updateLesson(Long id, UpdateLessonRequest req, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));

    Course course = lesson.getModule().getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    lesson.setTitle(req.title());
    if (req.selfChecks() != null && lesson.getType() != LessonType.TEST)
      lesson.setSelfChecks(req.selfChecks());
    if (req.acceptsPracticeSubmission() != null && lesson.getType() != LessonType.TEST) {
      lesson.setAcceptsPracticeSubmission(req.acceptsPracticeSubmission());
    }
    LessonEntity saved = lessonRepo.save(lesson);
    return new LessonSummaryResponse(
        saved.getId(), saved.getTitle(), saved.getType(), saved.getOrder());
  }

  @Transactional
  public void deleteLesson(Long id, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));

    Long moduleId = lesson.getModule().getId();
    Course course = lesson.getModule().getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    lessonRepo.delete(lesson);

    // Re-index remaining lessons sequence (giữ cho orders liên tục từ 0 -> N-1)
    List<LessonEntity> remaining = lessonRepo.findByModuleIdOrderByOrderAsc(moduleId);
    for (int i = 0; i < remaining.size(); i++) {
      remaining.get(i).setOrder(i);
      lessonRepo.save(remaining.get(i));
    }
  }

  @Transactional(readOnly = true)
  public LessonDetailResponse getLessonDetail(Long id, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));

    if (!enrollmentService.canRead(lesson.getModule().getCourse(), userId)) {
      throw new ResponseStatusException(
          userId == null ? HttpStatus.UNAUTHORIZED : HttpStatus.FORBIDDEN,
          "Access denied to lesson content");
    }

    LessonBlogResponse blogRes = null;
    LessonVideoResponse videoRes = null;
    LessonTestResponse testRes = null;

    switch (lesson.getType()) {
      case BLOG -> {
        LessonBlogEntity blog = blogRepo.findById(id).orElse(null);
        if (blog != null) {
          blogRes = new LessonBlogResponse(blog.getContent(), blog.isRichText());
        }
      }
      case VIDEO -> {
        LessonVideoEntity video = videoRepo.findById(id).orElse(null);
        if (video != null) {
          videoRes =
              new LessonVideoResponse(video.getProvider().toJson(), video.getProviderValue());
        }
      }
      case TEST -> {
        LessonTestEntity test = testRepo.findById(id).orElse(null);
        if (test != null) {
          testRes =
              new LessonTestResponse(
                  test.getStatement(),
                  !test.getCourse().requiresApproval() && test.getCourse().isPublished());
        }
      }
    }

    boolean completed =
        userId != null
            && completionRepo.existsById(
                new com.gochoctap.backend.entities.LessonCompletionId(userId, id));
    return new LessonDetailResponse(
        lesson.getId(),
        lesson.getModule().getId(),
        lesson.getTitle(),
        lesson.getType(),
        lesson.getOrder(),
        blogRes,
        videoRes,
        testRes,
        completed,
        lesson.acceptsPracticeSubmission(),
        lesson.getSelfChecks());
  }

  // --- CẬP NHẬT NỘI DUNG CHI TIẾT CHO SUBTYPE ---

  @Transactional
  public void updateLessonBlog(Long id, UpdateLessonBlogRequest req, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
    Course course = lesson.getModule().getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    LessonBlogEntity blog =
        blogRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not a blog lesson"));

    blog.setRichText(req.richText());
    blog.setContent(req.richText() ? HtmlSanitizer.sanitize(req.content()) : req.content());
    blogRepo.save(blog);
    if (hasLessonContent(blog.getContent(), req.richText())) {
      notificationService.newLesson(course.getId(), id, lesson.getTitle());
    }
  }

  private boolean hasLessonContent(String content, boolean richText) {
    if (!richText) return !content.isBlank();
    var document = Jsoup.parseBodyFragment(content);
    return !document.text().isBlank()
        || document.selectFirst(
                "iframe, [data-content-type=mathBlock], [data-content-type=mathInline]")
            != null;
  }

  @Transactional
  public void updateLessonVideo(Long id, UpdateLessonVideoRequest req, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
    Course course = lesson.getModule().getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    LessonVideoEntity video =
        videoRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not a video lesson"));
    String providerValue = req.provider().normalizeUrl(req.providerValue());
    if (providerValue == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid YouTube or Vimeo URL");
    }

    video.setProvider(req.provider());
    video.setProviderValue(providerValue);
    videoRepo.save(video);
    notificationService.newLesson(course.getId(), id, lesson.getTitle());
  }

  @Transactional
  public void updateLessonTest(Long id, UpdateLessonTestRequest req, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
    Course course = lesson.getModule().getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    LessonTestEntity test =
        testRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not a test lesson"));

    test.setStatement(req.statement());
    testRepo.save(test);
  }

  @Transactional
  public void reorderLesson(Long id, String direction, Long userId) {
    LessonEntity lesson =
        lessonRepo
            .findById(id)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));

    ModuleEntity module = lesson.getModule();
    Course course = module.getCourse();
    if (!course.getAuthor().getId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    int currentOrder = lesson.getOrder();
    List<LessonEntity> siblings = lessonRepo.findByModuleIdOrderByOrderAsc(module.getId());

    int index = -1;
    for (int i = 0; i < siblings.size(); i++) {
      if (siblings.get(i).getId().equals(id)) {
        index = i;
        break;
      }
    }

    if (index == -1) {
      throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Sequence corruption");
    }

    if ("up".equalsIgnoreCase(direction)) {
      if (index == 0) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot move first lesson up");
      }
      LessonEntity prev = siblings.get(index - 1);
      lesson.setOrder(prev.getOrder());
      prev.setOrder(currentOrder);
      lessonRepo.save(lesson);
      lessonRepo.save(prev);
    } else if ("down".equalsIgnoreCase(direction)) {
      if (index == siblings.size() - 1) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot move last lesson down");
      }
      LessonEntity next = siblings.get(index + 1);
      lesson.setOrder(next.getOrder());
      next.setOrder(currentOrder);
      lessonRepo.save(lesson);
      lessonRepo.save(next);
    } else {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Direction must be 'up' or 'down'");
    }
  }
}
