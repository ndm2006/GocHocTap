package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.LessonCompletionEntity;
import com.gochoctap.backend.entities.LessonCompletionId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface LessonCompletionRepository
    extends JpaRepository<LessonCompletionEntity, LessonCompletionId> {
  boolean existsById(LessonCompletionId id);

  void deleteById(LessonCompletionId id);

  @Modifying
  @Query(
      value =
          """
      INSERT INTO lesson_completions(user_id, lesson_id)
      VALUES (:userId, :lessonId) ON CONFLICT (user_id, lesson_id) DO NOTHING
      """,
      nativeQuery = true)
  void markCompleted(Long userId, Long lessonId);

  @Modifying
  @Query(
      value = "DELETE FROM lesson_completions WHERE user_id = :userId AND lesson_id = :lessonId",
      nativeQuery = true)
  void clearCompleted(Long userId, Long lessonId);

  long countByLessonId(Long lessonId);

  @Query(
      "SELECT lc.id.lessonId FROM LessonCompletionEntity lc "
          + "WHERE lc.id.userId = :userId "
          + "AND lc.id.lessonId IN "
          + "(SELECT l.id FROM LessonEntity l WHERE l.module.course.id = :courseId AND l.type <> com.gochoctap.backend.entities.LessonType.TEST)")
  List<Long> findCompletedLessonIdsByUserIdAndCourseId(
      @Param("userId") Long userId, @Param("courseId") Long courseId);

  @Query(
      "SELECT COUNT(lc) FROM LessonCompletionEntity lc "
          + "WHERE lc.id.userId = :userId "
          + "AND lc.id.lessonId IN "
          + "(SELECT l.id FROM LessonEntity l WHERE l.module.course.id = :courseId AND l.type <> com.gochoctap.backend.entities.LessonType.TEST)")
  long countByUserIdAndCourseId(@Param("userId") Long userId, @Param("courseId") Long courseId);
}
