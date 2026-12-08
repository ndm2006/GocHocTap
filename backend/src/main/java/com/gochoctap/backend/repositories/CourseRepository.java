package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.Course;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.jspecify.annotations.NonNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface CourseRepository
    extends JpaRepository<Course, Long>, JpaSpecificationExecutor<Course> {

  @EntityGraph(attributePaths = {"author"})
  Optional<Course> findWithAuthorById(Long id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select c from Course c where c.id = :id")
  Optional<Course> findForUpdate(Long id);

  boolean existsByThumbnailFileId(Long thumbnailFileId);

  boolean existsByIdAndIsPublishedTrue(Long id);

  boolean existsByIdAndAuthorId(Long id, Long authorId);

  @Modifying
  @Query(
      value =
          """
      UPDATE courses SET author_id = :teacherId
      WHERE sample_catalog_position IS NOT NULL
        AND author_id = (SELECT id FROM users WHERE email = :catalogInstructor)
      """,
      nativeQuery = true)
  int assignUnownedSampleCourses(Long teacherId, String catalogInstructor);

  @Override
  @EntityGraph(attributePaths = {"author"})
  @NonNull Page<Course> findAll(@NonNull Specification<Course> spec, @NonNull Pageable pageable);
}
