package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.PushNotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/push")
public class PushSubscriptionController {
  private final PushNotificationService push;
  private final UserRepository users;

  public PushSubscriptionController(PushNotificationService push, UserRepository users) {
    this.push = push;
    this.users = users;
  }

  public record Keys(
      @NotBlank @Size(max = 100) String p256dh, @NotBlank @Size(max = 32) String auth) {}

  public record SubscriptionRequest(
      @NotBlank @Size(max = 2048) String endpoint, @NotNull @Valid Keys keys) {}

  public record RemoveRequest(@NotBlank @Size(max = 2048) String endpoint) {}

  @GetMapping("/settings")
  public PushNotificationService.Settings settings(@AuthenticationPrincipal OAuth2User principal) {
    return push.settings(AuthUtils.getCurrentUserId(principal, users));
  }

  @PostMapping("/defer")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void postpone(@AuthenticationPrincipal OAuth2User principal) {
    push.postpone(AuthUtils.getCurrentUserId(principal, users));
  }

  @PutMapping("/subscription")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void register(
      @Valid @RequestBody SubscriptionRequest request,
      @AuthenticationPrincipal OAuth2User principal,
      @RequestHeader(value = "User-Agent", defaultValue = "") String userAgent) {
    push.register(
        AuthUtils.getCurrentUserId(principal, users),
        request.endpoint(),
        request.keys().p256dh(),
        request.keys().auth(),
        userAgent);
  }

  @DeleteMapping("/subscription")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remove(
      @Valid @RequestBody RemoveRequest request, @AuthenticationPrincipal OAuth2User principal) {
    push.remove(AuthUtils.getCurrentUserId(principal, users), request.endpoint());
  }
}
