package com.gochoctap.backend.services;

import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

@Service
public class CustomOAuth2UserService extends OidcUserService {

  private final UserPersistenceService userPersistenceService;

  public CustomOAuth2UserService(UserPersistenceService userPersistenceService) {
    this.userPersistenceService = userPersistenceService;
  }

  @Override
  public OidcUser loadUser(OidcUserRequest request) {
    OidcUser user = super.loadUser(request);
    String email = user.getEmail();
    if (email == null || email.isBlank() || !Boolean.TRUE.equals(user.getEmailVerified())) {
      throw new OAuth2AuthenticationException("A verified Google email is required");
    }

    String name = user.getFullName();
    if (name == null || name.isBlank()) {
      name = email.substring(0, email.indexOf('@'));
    }

    userPersistenceService.syncUser(
        user.getSubject(), email, name, user.getClaimAsString("picture"));
    return user;
  }
}
