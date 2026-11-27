package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.LessonBlogEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LessonBlogRepository extends JpaRepository<LessonBlogEntity, Long> {}
