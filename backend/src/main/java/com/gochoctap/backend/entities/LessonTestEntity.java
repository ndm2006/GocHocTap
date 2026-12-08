package com.gochoctap.backend.entities;

import jakarta.persistence.*;
import java.time.ZonedDateTime;
import org.hibernate.annotations.Generated;

@Entity
@Table(name = "lesson_tests")
public class LessonTestEntity {

  @Id private Long id;

  @OneToOne(fetch = FetchType.LAZY)
  @MapsId
  @JoinColumn(name = "id")
  private LessonEntity lesson;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "course_id", nullable = false, unique = true)
  private Course course;

  @Column(nullable = false)
  private String statement;

  @Column(name = "guest_practice", nullable = false)
  private boolean guestPractice;

  public boolean isGuestPractice() {
    return guestPractice;
  }

  @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
  @Generated
  private ZonedDateTime createdAt;

  @Column(name = "updated_at", nullable = false, insertable = false)
  @Generated
  private ZonedDateTime updatedAt;

  protected LessonTestEntity() {}

  public LessonTestEntity(LessonEntity lesson, Course course, String statement) {
    this.lesson = lesson;
    this.statement = statement;
    this.course = course;
  }

  public Long getId() {
    return id;
  }

  public LessonEntity getLesson() {
    return lesson;
  }

  public void setLesson(LessonEntity lesson) {
    this.lesson = lesson;
  }

  public Course getCourse() {
    return course;
  }

  public String getStatement() {
    return statement;
  }

  public void setStatement(String statement) {
    this.statement = statement;
  }

  public ZonedDateTime getCreatedAt() {
    return createdAt;
  }

  public ZonedDateTime getUpdatedAt() {
    return updatedAt;
  }
}
