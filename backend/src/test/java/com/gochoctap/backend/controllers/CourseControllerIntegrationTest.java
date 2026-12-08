package com.gochoctap.backend.controllers;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gochoctap.backend.BaseIntegrationTest;
import com.gochoctap.backend.entities.Course;
import com.gochoctap.backend.entities.LessonEntity;
import com.gochoctap.backend.entities.LessonType;
import com.gochoctap.backend.entities.ModuleEntity;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.entities.UserRole;
import com.gochoctap.backend.repositories.RoleRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.repositories.UserRoleRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@AutoConfigureMockMvc
@Transactional
class CourseControllerIntegrationTest extends BaseIntegrationTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private EntityManager entityManager;
  @Autowired private UserRepository users;
  @Autowired private RoleRepository roles;
  @Autowired private UserRoleRepository userRoles;

  @Test
  void startsGoogleSignInWithAnOpenIdConnectRedirect() throws Exception {
    mockMvc
        .perform(get("/oauth2/authorization/google"))
        .andExpect(status().isFound())
        .andExpect(
            header()
                .string("Location", startsWith("https://accounts.google.com/o/oauth2/v2/auth?")));
  }

  @Test
  void onlyTheCourseOwnerCanPublishADraftAndStudentsCanSeeItAfterwards() throws Exception {
    User teacher = createUser("week1teacher", "teacher");
    User otherTeacher = createUser("week1other", "teacher");
    User student = createUser("week1student", "student");
    entityManager.flush();
    entityManager.clear();

    var created =
        mockMvc
            .perform(
                post("/api/courses")
                    .with(oidcLogin().idToken(token -> token.claim("email", teacher.getEmail())))
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"title\":\"Bản nháp kiểm thử xuất bản\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.isPublished").value(false))
            .andReturn();
    String courseId =
        new ObjectMapper().readTree(created.getResponse().getContentAsString()).get("id").asText();

    mockMvc
        .perform(get("/api/courses").param("search", "Bản nháp kiểm thử xuất bản"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content").isEmpty());
    mockMvc.perform(get("/api/courses/{id}", courseId)).andExpect(status().isNotFound());

    mockMvc
        .perform(
            patch("/api/courses/{id}", courseId)
                .with(oidcLogin().idToken(token -> token.claim("email", otherTeacher.getEmail())))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isPublished\":true}"))
        .andExpect(status().isForbidden());
    mockMvc
        .perform(
            post("/api/courses")
                .with(oidcLogin().idToken(token -> token.claim("email", student.getEmail())))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Student course\"}"))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            patch("/api/courses/{id}", courseId)
                .with(oidcLogin().idToken(token -> token.claim("email", teacher.getEmail())))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isPublished\":true}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.isPublished").value(true));
    mockMvc
        .perform(
            get("/api/courses")
                .param("search", "Bản nháp kiểm thử xuất bản")
                .with(oidcLogin().idToken(token -> token.claim("email", student.getEmail()))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].id").value(courseId));
    mockMvc.perform(get("/api/courses/{id}", courseId)).andExpect(status().isOk());
  }

  private User createUser(String username, String roleName) {
    User user = users.save(new User(username + "@example.com", username, null));
    userRoles.save(new UserRole(user, roles.findByName(roleName).orElseThrow()));
    return user;
  }

  @Test
  void findsPublishedCoursesByTitleOrTeacherWithoutVietnameseAccents() throws Exception {
    User teacher = createUser("searchteacher", "teacher");
    teacher.setDisplayName("ĐẶNG Thảo Linh");
    Course open = new Course("Quản lý chi tiêu mẫu", "", true, teacher);
    open.setRequiresApproval(false);
    Course restricted = new Course("Thực hành lập ngân sách mẫu", "", true, teacher);
    entityManager.persist(open);
    entityManager.persist(restricted);
    entityManager.persist(new Course("Chưa xuất bản", "", false, teacher));
    entityManager.flush();

    mockMvc
        .perform(get("/api/courses").param("search", "dang thao linh"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(2));
    mockMvc
        .perform(get("/api/courses").param("search", "Đặng Thảo").param("requiresApproval", "true"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.totalElements").value(1))
        .andExpect(jsonPath("$.content[0].title").value(restricted.getTitle()));
    mockMvc
        .perform(get("/api/courses").param("search", "quan ly chi tieu mau"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].title").value(open.getTitle()));
    mockMvc
        .perform(get("/api/courses").param("search", "%"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content").isEmpty());
  }

  @Test
  void anOpenCourseAllowsGuestsToReadAndStudentsToTrackProgressWithoutEnrollment()
      throws Exception {
    User teacher = createUser("openclassteacher", "teacher");
    User student = createUser("openclassstudent", "student");
    Course course = new Course("Open course", "", true, teacher);
    entityManager.persist(course);
    var module = new ModuleEntity(course, "Module", 0);
    entityManager.persist(module);
    var lesson = new LessonEntity(module, "Reading", LessonType.BLOG, 0);
    entityManager.persist(lesson);
    entityManager.flush();
    entityManager.clear();
    String coursePath = "/api/courses/" + course.getId();
    String lessonPath = "/api/lessons/" + lesson.getId();
    var studentLogin = oidcLogin().idToken(token -> token.claim("email", student.getEmail()));
    var teacherLogin = oidcLogin().idToken(token -> token.claim("email", teacher.getEmail()));

    mockMvc.perform(get(lessonPath)).andExpect(status().isUnauthorized());
    mockMvc.perform(get(lessonPath).with(studentLogin)).andExpect(status().isForbidden());
    mockMvc
        .perform(
            patch(coursePath)
                .with(studentLogin)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"requiresApproval\":false}"))
        .andExpect(status().isForbidden());
    mockMvc
        .perform(
            patch(coursePath)
                .with(teacherLogin)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"requiresApproval\":false}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.requiresApproval").value(false));
    mockMvc
        .perform(get(coursePath + "/modules"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].lessons[0].title").value("Reading"));
    mockMvc.perform(get(lessonPath)).andExpect(status().isOk());
    mockMvc.perform(get(lessonPath + "/resources")).andExpect(status().isOk());
    mockMvc
        .perform(post(coursePath + "/access-requests").with(studentLogin).with(csrf()))
        .andExpect(status().isConflict());
    mockMvc
        .perform(post(lessonPath + "/complete").with(studentLogin).with(csrf()))
        .andExpect(status().isNoContent());
    mockMvc
        .perform(get(coursePath + "/progress").with(studentLogin))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.completedLessons").value(1));
    mockMvc
        .perform(get(lessonPath))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.completed").value(false));

    mockMvc
        .perform(
            patch(coursePath)
                .with(teacherLogin)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"requiresApproval\":true}"))
        .andExpect(status().isOk());
    mockMvc.perform(get(lessonPath)).andExpect(status().isUnauthorized());
    mockMvc.perform(get(lessonPath).with(studentLogin)).andExpect(status().isForbidden());
    mockMvc
        .perform(post(coursePath + "/access-requests").with(studentLogin).with(csrf()))
        .andExpect(status().isCreated());
  }
}
