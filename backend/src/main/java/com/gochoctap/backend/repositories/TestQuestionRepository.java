package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.TestQuestionEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TestQuestionRepository extends JpaRepository<TestQuestionEntity, Long> {
  List<TestQuestionEntity> findByTestIdOrderByOrderAsc(Long testId);

  Optional<TestQuestionEntity> findByTestIdAndId(Long testId, Long questionId);

  @Query(
      "select coalesce(max(q.order), -1) + 1 from TestQuestionEntity q where q.test.id = :testId")
  int findNextOrder(Long testId);
}
