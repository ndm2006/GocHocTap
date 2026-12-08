package com.gochoctap.backend.entities;

import jakarta.persistence.*;
import java.time.ZonedDateTime;
import org.hibernate.annotations.Generated;

@Entity
@Table(name = "lessons")
public class LessonEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "module_id", nullable = false)
  private ModuleEntity module;

  @Column(nullable = false)
  private String title;

  @Column(name = "lesson_type", nullable = false)
  @Convert(converter = LessonTypeJpaConverter.class)
  private LessonType type;

  @Column(name = "\"order\"", nullable = false)
  private Integer order;

  @Column(name = "accepts_practice_submission", nullable = false)
  private boolean acceptsPracticeSubmission;

  @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.JSON)
  @Column(name = "self_checks", columnDefinition = "jsonb")
  private java.util.List<LessonSelfCheck> selfChecks;

  public java.util.List<LessonSelfCheck> getSelfChecks() {
    return selfChecks;
  }

  public void setSelfChecks(java.util.List<LessonSelfCheck> checks) {
    this.selfChecks = checks;
  }

  public boolean acceptsPracticeSubmission() {
    return acceptsPracticeSubmission;
  }

  public void setAcceptsPracticeSubmission(boolean enabled) {
    acceptsPracticeSubmission = enabled;
  }

  @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
  @Generated
  private ZonedDateTime createdAt;

  @Column(name = "updated_at", nullable = false, insertable = false)
  @Generated
  private ZonedDateTime updatedAt;

  protected LessonEntity() {}

  public LessonEntity(ModuleEntity module, String title, LessonType type, Integer order) {
    this.module = module;
    this.title = title;
    this.type = type;
    this.order = order;
  }

  public Long getId() {
    return id;
  }

  public ModuleEntity getModule() {
    return module;
  }

  public void setModule(ModuleEntity module) {
    this.module = module;
  }

  public String getTitle() {
    return title;
  }

  public void setTitle(String title) {
    this.title = title;
  }

  public LessonType getType() {
    return type;
  }

  public void setType(LessonType type) {
    this.type = type;
  }

  public Integer getOrder() {
    return order;
  }

  public void setOrder(Integer order) {
    this.order = order;
  }

  @OneToOne(
      mappedBy = "lesson",
      cascade = CascadeType.ALL,
      orphanRemoval = true,
      fetch = FetchType.LAZY)
  private LessonBlogEntity blog;

  @OneToOne(
      mappedBy = "lesson",
      cascade = CascadeType.ALL,
      orphanRemoval = true,
      fetch = FetchType.LAZY)
  private LessonTestEntity test;

  public ZonedDateTime getCreatedAt() {
    return createdAt;
  }

  public ZonedDateTime getUpdatedAt() {
    return updatedAt;
  }

  public LessonBlogEntity getBlog() {
    return blog;
  }

  public void setBlog(LessonBlogEntity blog) {
    this.blog = blog;
  }

  public LessonTestEntity getTest() {
    return test;
  }

  public void setTest(LessonTestEntity test) {
    this.test = test;
  }
}
