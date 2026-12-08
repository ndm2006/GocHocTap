package com.gochoctap.backend.services;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.common.RoleConstants;
import com.gochoctap.backend.dtos.AdminUserResponse;
import com.gochoctap.backend.entities.Role;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.entities.UserRole;
import com.gochoctap.backend.repositories.RoleRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.repositories.UserRoleRepository;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminUserService {

  private final UserRepository userRepository;
  private final RoleRepository roleRepository;
  private final UserRoleRepository userRoleRepository;
  private final JdbcClient jdbc;

  public AdminUserService(
      UserRepository userRepository,
      RoleRepository roleRepository,
      UserRoleRepository userRoleRepository,
      JdbcClient jdbc) {
    this.userRepository = userRepository;
    this.roleRepository = roleRepository;
    this.userRoleRepository = userRoleRepository;
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public Page<AdminUserResponse> listUsers(Pageable pageable) {
    Page<Long> userIdsPage = userRepository.findUserIds(pageable);
    if (userIdsPage.isEmpty()) {
      return new PageImpl<>(List.of(), pageable, 0);
    }

    List<Long> ids = userIdsPage.getContent();
    List<User> users = userRepository.findAllByIdsWithRoles(ids);

    boolean onlyOneAdministrator = userRoleRepository.countByIdRoleName(RoleConstants.ADMIN) == 1;
    // Sort to match the paginated order of userIdsPage
    List<AdminUserResponse> responses =
        ids.stream()
            .map(id -> users.stream().filter(u -> u.getId().equals(id)).findFirst().orElse(null))
            .filter(u -> u != null)
            .map(user -> AdminUserResponse.from(user, onlyOneAdministrator))
            .toList();

    return new PageImpl<>(responses, pageable, userIdsPage.getTotalElements());
  }

  @Transactional
  public void updateUserRole(OAuth2User principal, Long targetUserId, String roleName) {
    roleRepository.findAdminForUpdate().orElseThrow();
    Long actorId = AuthUtils.getCurrentUserId(principal, userRepository);
    if (!userRoleRepository.existsByIdUserIdAndIdRoleName(actorId, RoleConstants.ADMIN)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
    User user =
        userRepository
            .findById(targetUserId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

    if (roleName == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role is required");
    }

    Role role =
        roleRepository
            .findByName(roleName)
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Role not found: " + roleName));

    List<UserRole> existingRoles = userRoleRepository.findAllByUserIdWithRole(targetUserId);
    if (existingRoles.stream()
        .anyMatch(existing -> existing.getRole().getName().equals(roleName))) {
      return;
    }
    if (existingRoles.stream()
            .anyMatch(existing -> RoleConstants.ADMIN.equals(existing.getRole().getName()))
        && userRoleRepository.countByIdRoleName(RoleConstants.ADMIN) == 1) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT, "Cannot remove the last administrator");
    }
    userRoleRepository.deleteAll(existingRoles);
    userRoleRepository.flush();

    UserRole newRole = new UserRole(user, role);
    userRoleRepository.save(newRole);
    var actor =
        actorId.equals(targetUserId) ? user : userRepository.findById(actorId).orElseThrow();
    jdbc.sql(
            """
        INSERT INTO role_audit (actor_name, target_name, previous_roles, next_role)
        VALUES (:actor, :target, :before, :after)
        """)
        .param("actor", actor.getDisplayName())
        .param("target", user.getDisplayName())
        .param(
            "before",
            existingRoles.stream()
                .map(item -> item.getRole().getName())
                .sorted()
                .collect(java.util.stream.Collectors.joining(",")))
        .param("after", roleName)
        .update();
  }
}
