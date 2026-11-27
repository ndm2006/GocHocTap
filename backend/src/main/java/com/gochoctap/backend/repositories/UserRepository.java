package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
  Optional<User> findByGoogleSubject(String googleSubject);

  Optional<User> findByEmail(String email);

  @Query(
      "SELECT u FROM User u LEFT JOIN FETCH u.userRoles ur LEFT JOIN FETCH ur.role WHERE u.email = :email")
  Optional<User> findByEmailWithRoles(@Param("email") String email);
}
