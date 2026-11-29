package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.NotificationService;
import com.gochoctap.backend.services.NotificationService.Inbox;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
  private final NotificationService notifications;
  private final UserRepository users;

  public NotificationController(NotificationService notifications, UserRepository users) {
    this.notifications = notifications;
    this.users = users;
  }

  @GetMapping
  public Inbox list(
      @AuthenticationPrincipal OAuth2User principal,
      @RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page) {
    return notifications.list(AuthUtils.getCurrentUserId(principal, users), page);
  }

  @PatchMapping("/{id}/read")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void markRead(@AuthenticationPrincipal OAuth2User principal, @PathVariable Long id) {
    notifications.markRead(AuthUtils.getCurrentUserId(principal, users), id);
  }

  @PatchMapping("/read")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void markAllRead(@AuthenticationPrincipal OAuth2User principal) {
    notifications.markAllRead(AuthUtils.getCurrentUserId(principal, users));
  }
}
