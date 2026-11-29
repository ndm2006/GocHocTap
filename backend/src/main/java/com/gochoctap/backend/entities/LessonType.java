package com.gochoctap.backend.entities;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum LessonType {
  BLOG,
  VIDEO,
  TEST;

  @JsonValue
  public String toJson() {
    return name().toLowerCase();
  }

  @JsonCreator
  public static LessonType fromJson(String value) {
    return LessonType.valueOf(value.toUpperCase());
  }
}
