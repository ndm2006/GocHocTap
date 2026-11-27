package com.gochoctap.backend.dtos;

import jakarta.validation.constraints.Size;

public record CreateCourseRequest(@Size(max = 255) String title, String description) {
  public CreateCourseRequest() {
    this(null, null);
  }
}
