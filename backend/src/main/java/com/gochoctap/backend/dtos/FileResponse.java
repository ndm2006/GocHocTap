package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.File;

public record FileResponse(
    Long id, String filename, String url, String mimeType, String originalName, Long sizeBytes) {
  public static FileResponse from(File entity) {
    return new FileResponse(
        entity.getId(),
        entity.getOriginalName(),
        "/api/files/serve/" + entity.getId(),
        entity.getMimeType(),
        entity.getOriginalName(),
        entity.getSizeBytes());
  }
}
