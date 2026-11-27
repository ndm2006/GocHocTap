package com.gochoctap.backend.dtos;

import com.gochoctap.backend.entities.User;

public record PublicUserResponse(Long id, String displayName, String avatarUrl) {
  public static PublicUserResponse from(User user) {
    return new PublicUserResponse(user.getId(), user.getDisplayName(), user.getAvatarUrl());
  }
}
