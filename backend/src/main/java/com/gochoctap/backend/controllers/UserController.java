package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.dtos.CurrentUserResponse;
import com.gochoctap.backend.dtos.UpdateUserRequest;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.UserPersistenceService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {
  private static final Logger logger = LoggerFactory.getLogger(UserController.class);
  private final UserRepository userRepository;

  private final UserPersistenceService userPersistenceService;

  public UserController(
      UserRepository userRepository, UserPersistenceService userPersistenceService) {
    this.userRepository = userRepository;
    this.userPersistenceService = userPersistenceService;
  }

  @GetMapping("/me")
  public ResponseEntity<CurrentUserResponse> getCurrentUser(
      @AuthenticationPrincipal OAuth2User principal) {
    if (principal == null) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
          .body(CurrentUserResponse.unauthenticated());
    }

    Object emailObj = principal.getAttribute("email");

    if (emailObj == null) {
      logger.warn("Email attribute is missing for the authenticated user.");
      return ResponseEntity.status(HttpStatus.BAD_REQUEST)
          .body(CurrentUserResponse.error("Email attribute is missing"));
    }

    String email = emailObj.toString().toLowerCase(java.util.Locale.ROOT);

    var user = userRepository.findByEmailWithRoles(email);

    if (user.isEmpty()) {
      logger.warn("No user found in the database for email: {}", email);
      return ResponseEntity.status(HttpStatus.NOT_FOUND)
          .body(CurrentUserResponse.error("User not found in database"));
    }
    return ResponseEntity.ok(CurrentUserResponse.authenticated(user.get()));
  }

  @PatchMapping("/me")
  public ResponseEntity<CurrentUserResponse> updateCurrentUser(
      @AuthenticationPrincipal OAuth2User principal, @Valid @RequestBody UpdateUserRequest req) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);
    return updateUser(userId, principal, req);
  }

  @PatchMapping("/{id}")
  public ResponseEntity<CurrentUserResponse> updateUser(
      @PathVariable Long id,
      @AuthenticationPrincipal OAuth2User principal,
      @Valid @RequestBody UpdateUserRequest req) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);
    return ResponseEntity.ok(
        CurrentUserResponse.authenticated(
            userPersistenceService.updateProfileAuthorized(userId, id, req)));
  }
}
