package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.LessonTestEntity;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface LessonTestRepository extends JpaRepository<LessonTestEntity, Long> {
  boolean existsByCourseId(Long courseId);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select t from LessonTestEntity t where t.id = :id")
  Optional<LessonTestEntity> findForUpdate(Long id);
}
