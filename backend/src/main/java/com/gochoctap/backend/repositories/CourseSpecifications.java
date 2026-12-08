package com.gochoctap.backend.repositories;

import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.entities.EnrollmentEntity;
import com.gochoctap.backend.entities.LessonCompletionEntity;
import com.gochoctap.backend.entities.TestSessionEntity;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import java.text.Normalizer;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class CourseSpecifications {

  private CourseSpecifications() {}

  private static final String VIETNAMESE =
      "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ";

  private static String fold(String text) {
    return Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
        .replaceAll("\\p{M}+", "")
        .replace('đ', 'd');
  }

  private static Expression<String> foldColumn(CriteriaBuilder cb, Expression<String> field) {
    return cb.lower(
        cb.function(
            "translate",
            String.class,
            field,
            cb.literal(VIETNAMESE + VIETNAMESE.toUpperCase(Locale.ROOT)),
            cb.literal(fold(VIETNAMESE).repeat(2))));
  }

  public static Specification<Course> titleOrAuthorContains(String search) {
    String pattern =
        "%" + fold(search.strip()).replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    return (root, query, cb) ->
        cb.or(
            cb.like(foldColumn(cb, root.get("title")), pattern, '!'),
            cb.like(foldColumn(cb, root.get("author").get("displayName")), pattern, '!'));
  }

  public static Specification<Course> authorIdEquals(Long authorId) {
    return (root, query, cb) -> cb.equal(root.get("author").get("id"), authorId);
  }

  public static Specification<Course> enrolledBy(Long userId) {
    return (root, query, cb) -> {
      var subquery = query.subquery(Long.class);
      var enrollment = subquery.from(EnrollmentEntity.class);
      subquery
          .select(cb.literal(1L))
          .where(
              cb.equal(enrollment.get("id").get("courseId"), root.get("id")),
              cb.equal(enrollment.get("id").get("userId"), userId));
      var progress = query.subquery(Long.class);
      var completion = progress.from(LessonCompletionEntity.class);
      progress
          .select(cb.literal(1L))
          .where(
              cb.equal(completion.get("id").get("userId"), userId),
              cb.equal(
                  completion.get("lesson").get("module").get("course").get("id"), root.get("id")));
      var quizzes = query.subquery(Long.class);
      var session = quizzes.from(TestSessionEntity.class);
      quizzes
          .select(cb.literal(1L))
          .where(
              cb.equal(session.get("user").get("id"), userId),
              cb.equal(session.get("test").get("course").get("id"), root.get("id")),
              cb.isTrue(session.get("isDone")));
      return cb.or(
          cb.exists(subquery),
          cb.and(
              cb.isFalse(root.get("requiresApproval")),
              cb.or(cb.exists(progress), cb.exists(quizzes))));
    };
  }
}
