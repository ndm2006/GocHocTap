package com.gochoctap.backend.services;

import com.gochoctap.backend.common.RoleConstants;
import com.gochoctap.backend.entities.Role;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.entities.UserRole;
import com.gochoctap.backend.repositories.RoleRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.repositories.UserRoleRepository;
import java.util.Arrays;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserPersistenceService {

  private static final String DEFAULT_ROLE_NAME = RoleConstants.STUDENT;

  @Value("${app.teacher-emails:}")
  private String teacherEmails;

  private final UserRepository userRepository;
  private final RoleRepository roleRepository;
  private final UserRoleRepository userRoleRepository;

  public UserPersistenceService(
      UserRepository userRepository,
      RoleRepository roleRepository,
      UserRoleRepository userRoleRepository) {
    this.userRepository = userRepository;
    this.roleRepository = roleRepository;
    this.userRoleRepository = userRoleRepository;
  }

  @Transactional
  public void syncUser(String providerUserId, String email, String name, String avatar) {
    email = email.toLowerCase(Locale.ROOT);
    User user = userRepository.findByGoogleSubject(providerUserId).orElse(null);
    if (user == null) {
      user = userRepository.findByEmail(email).orElse(null);
      if (user != null && user.getGoogleSubject() != null) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Google email is already in use");
      }
      if (user == null) {
        user = userRepository.save(new User(email, name, avatar));
      }
      user.setGoogleSubject(providerUserId);
    } else if (!email.equals(user.getEmail())) {
      if (userRepository.findByEmail(email).isPresent()) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Google email is already in use");
      }
      user.setEmail(email);
    }
    user.setDisplayName(name);
    user.setAvatarUrl(avatar);
    assignInitialRole(user);
  }

  private void assignInitialRole(User user) {
    String roleName =
        Arrays.stream(teacherEmails.split(","))
                .map(String::strip)
                .anyMatch(user.getEmail()::equalsIgnoreCase)
            ? RoleConstants.TEACHER
            : DEFAULT_ROLE_NAME;
    Role role =
        roleRepository
            .findByName(roleName)
            .orElseThrow(() -> new IllegalStateException("Role '" + roleName + "' is missing"));
    if (userRoleRepository.existsByIdUserIdAndIdRoleName(user.getId(), roleName)) {
      return;
    }
    userRoleRepository.deleteByIdUserId(user.getId());
    userRoleRepository.flush();
    userRoleRepository.save(new UserRole(user, role));
  }
}
