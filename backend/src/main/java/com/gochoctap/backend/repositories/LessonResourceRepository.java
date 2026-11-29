package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.LessonResourceEntity;
import com.gochoctap.backend.entities.LessonResourceId;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LessonResourceRepository
    extends JpaRepository<LessonResourceEntity, LessonResourceId> {
  @EntityGraph(attributePaths = {"file"})
  List<LessonResourceEntity> findByLessonId(Long lessonId);

  List<LessonResourceEntity> findByFileId(Long fileId);

  boolean existsByFileId(Long fileId);
}
