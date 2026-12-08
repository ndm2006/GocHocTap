package com.gochoctap.backend.common;

import com.gochoctap.backend.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.server.ResponseStatusException;

public class AuthUtils {

  private AuthUtils() {}

  public static Long getOptionalUserId(OAuth2User principal, UserRepository userRepository) {
    return principal == null ? null : getCurrentUserId(principal, userRepository);
  }

  public static Long getCurrentUserId(OAuth2User principal, UserRepository userRepository) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }
    Object emailObj = principal.getAttribute("email");
    if (emailObj == null) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Email missing in OAuth2 user attributes");
    }
    String email = emailObj.toString().toLowerCase(java.util.Locale.ROOT);
    return userRepository
        .findByEmail(email)
        .orElseThrow(
            () ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Authenticated user not found in database"))
        .getId();
  }
}
