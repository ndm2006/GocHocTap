package com.gochoctap.backend.controllers;

import com.gochoctap.backend.common.AuthUtils;
import com.gochoctap.backend.dtos.FileResponse;
import com.gochoctap.backend.entities.File;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.FileService;
import com.gochoctap.backend.services.ResourceService;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class FileController {
  static final String MANAGE_FILES =
      "@permissionService.hasPermission(#principal, T(com.gochoctap.backend.common.PermissionConstants).MANAGE_OWN_COURSES)";

  private final FileService fileService;
  private final ResourceService resourceService;
  private final UserRepository userRepository;

  public FileController(
      FileService fileService, ResourceService resourceService, UserRepository userRepository) {
    this.fileService = fileService;
    this.resourceService = resourceService;
    this.userRepository = userRepository;
  }

  @PostMapping(value = "/files/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @PreAuthorize(MANAGE_FILES)
  public ResponseEntity<FileResponse> uploadFile(
      @RequestParam("file") MultipartFile file, @AuthenticationPrincipal OAuth2User principal) {
    Long userId = AuthUtils.getCurrentUserId(principal, userRepository);
    File entity = fileService.saveToLocalDisk(userId, file, false);
    return ResponseEntity.status(HttpStatus.CREATED).body(FileResponse.from(entity));
  }

  @GetMapping("/files/serve/{id}")
  public ResponseEntity<Resource> serveFile(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    return serve(
        resourceService.findDownload(id, AuthUtils.getCurrentUserId(principal, userRepository)),
        false);
  }

  @DeleteMapping("/files/{id}")
  @PreAuthorize(MANAGE_FILES)
  public ResponseEntity<Void> deleteUpload(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    resourceService.deleteUpload(id, AuthUtils.getCurrentUserId(principal, userRepository));
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/courses/{id}/thumbnail")
  public ResponseEntity<Resource> serveThumbnail(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    Long userId = principal == null ? null : AuthUtils.getCurrentUserId(principal, userRepository);
    return serve(resourceService.findThumbnail(id, userId), true);
  }

  @PutMapping(value = "/courses/{id}/thumbnail", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @PreAuthorize(MANAGE_FILES)
  public ThumbnailResponse uploadThumbnail(
      @PathVariable Long id,
      @RequestParam("file") MultipartFile file,
      @AuthenticationPrincipal OAuth2User principal) {
    return new ThumbnailResponse(
        resourceService.updateThumbnail(
            id, AuthUtils.getCurrentUserId(principal, userRepository), file));
  }

  @DeleteMapping("/courses/{id}/thumbnail")
  @PreAuthorize(MANAGE_FILES)
  public ResponseEntity<Void> removeThumbnail(
      @PathVariable Long id, @AuthenticationPrincipal OAuth2User principal) {
    resourceService.updateThumbnail(
        id, AuthUtils.getCurrentUserId(principal, userRepository), null);
    return ResponseEntity.noContent().build();
  }

  private ResponseEntity<Resource> serve(File file, boolean inline) {
    Resource resource =
        new FileSystemResource(fileService.resolveFilePath(file.getProviderValue()));
    var disposition = inline ? ContentDisposition.inline() : ContentDisposition.attachment();
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType(file.getMimeType()))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            disposition.filename(file.getOriginalName(), StandardCharsets.UTF_8).build().toString())
        .cacheControl(CacheControl.noStore())
        .body(resource);
  }

  public record ThumbnailResponse(String thumbnailUrl) {}
}
