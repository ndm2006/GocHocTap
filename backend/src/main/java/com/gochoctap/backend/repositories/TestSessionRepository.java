package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.TestSessionEntity;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface TestSessionRepository extends JpaRepository<TestSessionEntity, Long> {
  Optional<TestSessionEntity> findByUserIdAndTestId(Long userId, Long testId);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select s from TestSessionEntity s where s.id = :id")
  Optional<TestSessionEntity> findForUpdate(Long id);

  List<TestSessionEntity> findByTestIdAndIsDoneTrueOrderBySubmittedAtDesc(Long testId);

  Page<TestSessionEntity> findByUserIdAndIsDoneTrue(Long userId, Pageable pageable);
}
