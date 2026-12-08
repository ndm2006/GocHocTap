package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.File;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface FileRepository extends JpaRepository<File, Long> {
  @org.springframework.data.jpa.repository.Modifying
  @Query(
      value =
          """
      UPDATE files SET author_id = :teacherId
      WHERE provider = 'bundled' AND provider_value = 'bang-chi-tieu-mau.csv'
        AND author_id = (SELECT id FROM users WHERE email = :catalogInstructor)
      """,
      nativeQuery = true)
  void assignSampleCourseMaterial(Long teacherId, String catalogInstructor);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select f from File f where f.id = :id")
  Optional<File> findForUpdate(Long id);
}
