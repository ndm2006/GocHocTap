package com.gochoctap.backend.entities;

import jakarta.persistence.*;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.Generated;

@Entity
@DynamicUpdate
@Table(name = "courses")
public class Course {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String title;

  @Column private String description;

  @Column(name = "chapter_number")
  private Integer chapterNumber;

  @Column(name = "sample_catalog_position")
  private Integer sampleCatalogPosition;

  @Column(name = "short_title")
  private String shortTitle;

  @Column(name = "source_url")
  private String sourceUrl;

  @Column(name = "learning_objectives")
  private String learningObjectives;

  @Column(name = "suggested_level")
  private String suggestedLevel;

  @Column(name = "estimated_minutes")
  private Integer estimatedMinutes;

  public String getSuggestedLevel() {
    return suggestedLevel;
  }

  public void setSuggestedLevel(String level) {
    this.suggestedLevel = level == null || level.isEmpty() ? null : level;
  }

  public Integer getEstimatedMinutes() {
    return estimatedMinutes;
  }

  public void setEstimatedMinutes(Integer minutes) {
    this.estimatedMinutes = minutes == null || minutes == 0 ? null : minutes;
  }

  public void setLearningObjectives(String objectives) {
    this.learningObjectives = objectives;
  }

  @Column(name = "thumbnail_file_id")
  private Long thumbnailFileId;

  public Long getThumbnailFileId() {
    return thumbnailFileId;
  }

  public void setThumbnailFileId(Long thumbnailFileId) {
    this.thumbnailFileId = thumbnailFileId;
  }

  public String getThumbnailUrl() {
    return thumbnailFileId == null
        ? null
        : "/api/courses/" + id + "/thumbnail?v=" + thumbnailFileId;
  }

  @Column(name = "is_published", nullable = false)
  private boolean isPublished;

  @Column(name = "requires_approval", nullable = false)
  private boolean requiresApproval = true;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "author_id", nullable = false)
  private User author;

  @Column(name = "created_at", nullable = false, updatable = false, insertable = false)
  @Generated
  private ZonedDateTime createdAt;

  @Column(name = "updated_at", nullable = false, insertable = false)
  @Generated
  private ZonedDateTime updatedAt;

  @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("order ASC")
  private List<ModuleEntity> modules = new ArrayList<>();

  protected Course() {}

  public Course(String title, String description, boolean isPublished, User author) {
    this.title = title;
    this.description = description;
    this.isPublished = isPublished;
    this.author = author;
  }

  public Long getId() {
    return id;
  }

  public String getTitle() {
    return title;
  }

  public void setTitle(String title) {
    this.title = title;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String description) {
    this.description = description;
  }

  public Integer getChapterNumber() {
    return chapterNumber;
  }

  public Integer getSampleCatalogPosition() {
    return sampleCatalogPosition;
  }

  public String getShortTitle() {
    return shortTitle;
  }

  public String getSourceUrl() {
    return sourceUrl;
  }

  public String getLearningObjectives() {
    return learningObjectives;
  }

  public boolean isPublished() {
    return isPublished;
  }

  public void setPublished(boolean published) {
    isPublished = published;
  }

  public boolean requiresApproval() {
    return requiresApproval;
  }

  public void setRequiresApproval(boolean requiresApproval) {
    this.requiresApproval = requiresApproval;
  }

  public User getAuthor() {
    return author;
  }

  public void setAuthor(User author) {
    this.author = author;
  }

  public ZonedDateTime getCreatedAt() {
    return createdAt;
  }

  public ZonedDateTime getUpdatedAt() {
    return updatedAt;
  }

  public List<ModuleEntity> getModules() {
    return modules;
  }

  public void setModules(List<ModuleEntity> modules) {
    this.modules = modules;
  }
}
