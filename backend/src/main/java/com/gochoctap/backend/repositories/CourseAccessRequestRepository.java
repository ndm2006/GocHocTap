package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.CourseAccessRequestEntity;
import com.gochoctap.backend.entities.CourseAccessRequestId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CourseAccessRequestRepository
    extends JpaRepository<CourseAccessRequestEntity, CourseAccessRequestId> {
  boolean existsByUserIdAndCourseId(Long userId, Long courseId);

  List<CourseAccessRequestEntity> findByCourseIdAndRejectedFalse(Long courseId);

  @org.springframework.data.jpa.repository.Query(
      """
      select r.course.id as courseId, r.course.title as title, count(r) as pending
      from CourseAccessRequestEntity r
      where r.course.author.id = :authorId and r.course.isPublished = true
        and r.course.requiresApproval = true and r.rejected = false
      group by r.course.id, r.course.title
      order by r.course.title, r.course.id
      """)
  List<PendingCourse> findPendingCourses(Long authorId);

  interface PendingCourse {
    Long getCourseId();

    String getTitle();

    long getPending();
  }

  @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @org.springframework.data.jpa.repository.Query(
      "select r from CourseAccessRequestEntity r where r.id = :id")
  Optional<CourseAccessRequestEntity> findForDecision(CourseAccessRequestId id);

  Optional<CourseAccessRequestEntity> findByUserIdAndCourseId(Long userId, Long courseId);
}
