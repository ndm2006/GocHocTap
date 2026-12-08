package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.dtos.AttachResourceRequest;
import com.gochoctap.backend.dtos.FileResponse;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.ResourceService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/{scope:courses|lessons}/{id}/resources")
public class ResourceController {
  private final ResourceService resourceService;
  private final UserRepository userRepository;

  public ResourceController(ResourceService resourceService, UserRepository userRepository) {
    this.resourceService = resourceService;
    this.userRepository = userRepository;
  }

  @GetMapping
  public List<FileResponse> getResources(
      @PathVariable String scope,
      @PathVariable Long id,
      @AuthenticationPrincipal OAuth2User principal) {
    return resourceService.getResources(
        "lessons".equals(scope), id, AuthUtils.getOptionalUserId(principal, userRepository));
  }

  @PostMapping
  @PreAuthorize(FileController.MANAGE_FILES)
  public ResponseEntity<Void> attachResource(
      @PathVariable String scope,
      @PathVariable Long id,
      @Valid @RequestBody AttachResourceRequest req,
      @AuthenticationPrincipal OAuth2User principal) {
    resourceService.attachResource(
        "lessons".equals(scope),
        id,
        req.fileId(),
        AuthUtils.getCurrentUserId(principal, userRepository));
    return ResponseEntity.noContent().build();
  }

  @DeleteMapping("/{fileId}")
  @PreAuthorize(FileController.MANAGE_FILES)
  public ResponseEntity<Void> removeResource(
      @PathVariable String scope,
      @PathVariable Long id,
      @PathVariable Long fileId,
      @AuthenticationPrincipal OAuth2User principal) {
    resourceService.removeResource(
        "lessons".equals(scope), id, fileId, AuthUtils.getCurrentUserId(principal, userRepository));
    return ResponseEntity.noContent().build();
  }
}
