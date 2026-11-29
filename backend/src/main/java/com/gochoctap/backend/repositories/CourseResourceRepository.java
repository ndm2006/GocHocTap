package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.CourseResourceEntity;
import com.gochoctap.backend.entities.CourseResourceId;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CourseResourceRepository
    extends JpaRepository<CourseResourceEntity, CourseResourceId> {
  @EntityGraph(attributePaths = {"file"})
  List<CourseResourceEntity> findByCourseId(Long courseId);

  List<CourseResourceEntity> findByFileId(Long fileId);

  boolean existsByFileId(Long fileId);
}
