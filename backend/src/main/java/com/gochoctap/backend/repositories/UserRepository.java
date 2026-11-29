package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
  Optional<User> findByGoogleSubject(String googleSubject);

  Optional<User> findByEmail(String email);

  boolean existsByUsername(String username);

  @Query("SELECT u.id FROM User u ORDER BY u.id")
  Page<Long> findUserIds(Pageable pageable);

  @Query(
      "SELECT DISTINCT u FROM User u LEFT JOIN FETCH u.userRoles ur LEFT JOIN FETCH ur.role WHERE u.id IN :ids")
  List<User> findAllByIdsWithRoles(@Param("ids") List<Long> ids);

  @Query(
      "SELECT u FROM User u LEFT JOIN FETCH u.userRoles ur LEFT JOIN FETCH ur.role WHERE u.id = :id")
  Optional<User> findByIdWithRoles(@Param("id") Long id);

  @Query(
      "SELECT u FROM User u LEFT JOIN FETCH u.userRoles ur LEFT JOIN FETCH ur.role WHERE u.email = :email")
  Optional<User> findByEmailWithRoles(@Param("email") String email);
}
