package com.gochoctap.backend.services;

import com.gochoctap.backend.dtos.FileResponse;
import com.gochoctap.backend.entities.*;
import com.gochoctap.backend.repositories.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResourceService {
  private final CourseRepository courseRepository;
  private final LessonRepository lessonRepository;
  private final EnrollmentRepository enrollmentRepository;
  private final FileRepository fileRepository;
  private final CourseResourceRepository courseResourceRepository;
  private final LessonResourceRepository lessonResourceRepository;
  private final FileService fileService;

  public ResourceService(
      CourseRepository courseRepository,
      LessonRepository lessonRepository,
      EnrollmentRepository enrollmentRepository,
      FileRepository fileRepository,
      CourseResourceRepository courseResourceRepository,
      LessonResourceRepository lessonResourceRepository,
      FileService fileService) {
    this.courseRepository = courseRepository;
    this.lessonRepository = lessonRepository;
    this.enrollmentRepository = enrollmentRepository;
    this.fileRepository = fileRepository;
    this.courseResourceRepository = courseResourceRepository;
    this.lessonResourceRepository = lessonResourceRepository;
    this.fileService = fileService;
  }

  @Transactional(readOnly = true)
  public List<FileResponse> getResources(boolean lessonScope, Long id, Long userId) {
    if (lessonScope) {
      requireReader(findLesson(id).getModule().getCourse(), userId);
      return lessonResourceRepository.findByLessonId(id).stream()
          .map(resource -> FileResponse.from(resource.getFile()))
          .toList();
    }
    requireReader(findCourse(id), userId);
    return courseResourceRepository.findByCourseId(id).stream()
        .map(resource -> FileResponse.from(resource.getFile()))
        .toList();
  }

  @Transactional
  public void attachResource(boolean lessonScope, Long id, Long fileId, Long userId) {
    LessonEntity lesson = lessonScope ? findLesson(id) : null;
    Course course = lessonScope ? lesson.getModule().getCourse() : findCourse(id);
    requireOwner(course, userId);
    File file = findOwnedFileForUpdate(fileId, userId);
    if (courseRepository.existsByThumbnailFileId(fileId)) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT, "Course thumbnails cannot be attached as resources");
    }
    if (lessonScope) {
      if (!lessonResourceRepository.existsById(new LessonResourceId(id, fileId))) {
        lessonResourceRepository.save(new LessonResourceEntity(lesson, file));
      }
    } else if (!courseResourceRepository.existsById(new CourseResourceId(id, fileId))) {
      courseResourceRepository.save(new CourseResourceEntity(course, file));
    }
  }

  @Transactional
  public void removeResource(boolean lessonScope, Long id, Long fileId, Long userId) {
    Course course = lessonScope ? findLesson(id).getModule().getCourse() : findCourse(id);
    requireOwner(course, userId);
    File file = findOwnedFileForUpdate(fileId, userId);
    if (lessonScope) {
      LessonResourceId resourceId = new LessonResourceId(id, fileId);
      if (!lessonResourceRepository.existsById(resourceId)) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson attachment not found");
      }
      lessonResourceRepository.deleteById(resourceId);
      lessonResourceRepository.flush();
    } else {
      CourseResourceId resourceId = new CourseResourceId(id, fileId);
      if (!courseResourceRepository.existsById(resourceId)) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course attachment not found");
      }
      courseResourceRepository.deleteById(resourceId);
      courseResourceRepository.flush();
    }
    deleteIfUnused(file);
  }

  @Transactional
  public void deleteUpload(Long id, Long userId) {
    if (!deleteIfUnused(findOwnedFileForUpdate(id, userId))) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "File is still in use");
    }
  }

  @Transactional(readOnly = true)
  public File findDownload(Long id, Long userId) {
    File file =
        fileRepository
            .findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found"));
    if (file.getAuthorId().equals(userId)
        || courseResourceRepository.findByFileId(id).stream()
            .anyMatch(resource -> canRead(resource.getCourse(), userId))
        || lessonResourceRepository.findByFileId(id).stream()
            .anyMatch(resource -> canRead(resource.getLesson().getModule().getCourse(), userId))) {
      return file;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to file");
  }

  @Transactional(readOnly = true)
  public File findThumbnail(Long courseId, Long userId) {
    Course course = findCourse(courseId);
    if (course.getThumbnailFileId() == null
        || (!course.isPublished() && !isOwner(course, userId))) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course thumbnail not found");
    }
    return fileRepository
        .findById(course.getThumbnailFileId())
        .orElseThrow(
            () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course thumbnail not found"));
  }

  @Transactional
  public String updateThumbnail(Long courseId, Long userId, MultipartFile file) {
    Course course =
        courseRepository
            .findForUpdate(courseId)
            .orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    requireOwner(course, userId);
    Long previous = course.getThumbnailFileId();
    File thumbnail = file == null ? null : fileService.saveToLocalDisk(userId, file, true);
    course.setThumbnailFileId(thumbnail == null ? null : thumbnail.getId());
    courseRepository.flush();
    if (previous != null) {
      fileRepository.findForUpdate(previous).ifPresent(fileService::delete);
    }
    return course.getThumbnailUrl();
  }

  private boolean deleteIfUnused(File file) {
    Long id = file.getId();
    if (courseResourceRepository.existsByFileId(id)
        || lessonResourceRepository.existsByFileId(id)
        || courseRepository.existsByThumbnailFileId(id)) {
      return false;
    }
    fileService.delete(file);
    return true;
  }

  private File findOwnedFileForUpdate(Long id, Long userId) {
    File file =
        fileRepository
            .findForUpdate(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found"));
    if (!file.getAuthorId().equals(userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to file");
    }
    return file;
  }

  private Course findCourse(Long id) {
    return courseRepository
        .findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
  }

  private LessonEntity findLesson(Long id) {
    return lessonRepository
        .findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lesson not found"));
  }

  private static boolean isOwner(Course course, Long userId) {
    return course.getAuthor().getId().equals(userId);
  }

  private static void requireOwner(Course course, Long userId) {
    if (!isOwner(course, userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to course");
    }
  }

  private boolean canRead(Course course, Long userId) {
    return isOwner(course, userId)
        || (course.isPublished()
            && enrollmentRepository.existsById(new EnrollmentId(userId, course.getId())));
  }

  private void requireReader(Course course, Long userId) {
    if (!canRead(course, userId)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to resources");
    }
  }
}
