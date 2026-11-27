package com.gochoctap.backend.entities;

import jakarta.persistence.*;
import java.util.List;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "test_question")
public class TestQuestionEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "question_id")
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "test_id", nullable = false)
  private LessonTestEntity test;

  @Column(nullable = false)
  private String statement;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(nullable = false)
  private List<String> choices;

  @Column(name = "correct_choice", nullable = false)
  private int correctChoice;

  @Column(name = "\"order\"", nullable = false)
  private Integer order;

  protected TestQuestionEntity() {}

  public TestQuestionEntity(
      LessonTestEntity test, String statement, List<String> choices, int correctChoice, int order) {
    this.test = test;
    this.order = order;
    update(statement, choices, correctChoice);
  }

  public void update(String statement, List<String> choices, int correctChoice) {
    this.statement = statement;
    this.choices = List.copyOf(choices);
    this.correctChoice = correctChoice;
  }

  public Long getId() {
    return id;
  }

  public String getStatement() {
    return statement;
  }

  public List<String> getChoices() {
    return choices;
  }

  public int getCorrectChoice() {
    return correctChoice;
  }

  public Integer getOrder() {
    return order;
  }

  public void setOrder(Integer order) {
    this.order = order;
  }
}
