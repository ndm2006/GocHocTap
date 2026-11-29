package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.dtos.AnnouncementRequest;
import com.gochoctap.backend.dtos.AnnouncementResponse;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.AnnouncementService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/courses/{id}/announcements")
public class AnnouncementController {

  private final AnnouncementService announcementService;
  private final UserRepository userRepository;

  public AnnouncementController(
      AnnouncementService announcementService, UserRepository userRepository) {
    this.announcementService = announcementService;
    this.userRepository = userRepository;
  }

  @GetMapping
  @PreAuthorize("isAuthenticated()")
  public ResponseEntity<Page<AnnouncementResponse>> listAnnouncements(
      @PathVariable("id") Long courseId,
      @AuthenticationPrincipal OAuth2User principal,
      @PageableDefault(size = 20) Pageable pageable) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);

    Page<AnnouncementResponse> responses =
        announcementService.getAnnouncements(courseId, userId, pageable);
    return ResponseEntity.ok(responses);
  }

  @GetMapping("/{announcementId}")
  public AnnouncementResponse getAnnouncement(
      @PathVariable("id") Long courseId,
      @PathVariable Long announcementId,
      @AuthenticationPrincipal OAuth2User principal) {
    return announcementService.getAnnouncement(
        courseId, announcementId, AuthUtils.getCurrentUserId(principal, userRepository));
  }

  @PostMapping
  @PreAuthorize(
      "@permissionService.hasPermission(#principal, T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<AnnouncementResponse> createAnnouncement(
      @PathVariable("id") Long courseId,
      @Valid @RequestBody AnnouncementRequest request,
      @AuthenticationPrincipal OAuth2User principal) {
    Long authorId = AuthUtils.getCurrentUserId(principal, userRepository);

    AnnouncementResponse response =
        announcementService.createAnnouncement(courseId, request, authorId);
    return ResponseEntity.status(HttpStatus.CREATED).body(response);
  }

  @PutMapping("/{announcementId}")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal, T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<AnnouncementResponse> updateAnnouncement(
      @PathVariable("id") Long courseId,
      @PathVariable("announcementId") Long announcementId,
      @Valid @RequestBody AnnouncementRequest request,
      @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);

    AnnouncementResponse response =
        announcementService.updateAnnouncement(courseId, announcementId, request, userId);
    return ResponseEntity.ok(response);
  }

  @DeleteMapping("/{announcementId}")
  @PreAuthorize(
      "@permissionService.hasPermission(#principal, T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)")
  public ResponseEntity<Void> deleteAnnouncement(
      @PathVariable("id") Long courseId,
      @PathVariable("announcementId") Long announcementId,
      @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);

    announcementService.deleteAnnouncement(courseId, announcementId, userId);
    return ResponseEntity.noContent().build();
  }
}
