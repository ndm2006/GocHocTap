package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.Role;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface RoleRepository extends JpaRepository<Role, String> {
  Optional<Role> findByName(String name);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select r from Role r where r.name = 'admin'")
  Optional<Role> findAdminForUpdate();
}
