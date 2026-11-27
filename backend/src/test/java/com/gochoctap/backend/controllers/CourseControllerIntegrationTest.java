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
}
