package com.gochoctap.backend.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.gochoctap.backend.BaseIntegrationTest;
import com.gochoctap.backend.entities.User;
import com.gochoctap.backend.entities.UserRole;
import com.gochoctap.backend.repositories.RoleRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.repositories.UserRoleRepository;
import com.gochoctap.backend.services.UserPersistenceService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "app.admin-emails=admin@example.org, second-admin@example.org",
      "app.teacher-emails=teacher@example.org"
    })
@Transactional
class AdminUserIntegrationTest extends BaseIntegrationTest {
  @Autowired private MockMvc mvc;
  @Autowired private EntityManager entityManager;
  @Autowired private UserPersistenceService userPersistenceService;
  @Autowired private UserRepository users;
  @Autowired private RoleRepository roles;
  @Autowired private UserRoleRepository userRoles;

  @Test
  void adminCanChangeRoleAndGoogleSignInKeepsTheChange() throws Exception {
    signIn("admin");
    signIn("teacher");
    signIn("student");

    mvc.perform(get("/api/admin/users").with(session("admin")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content").isNotEmpty());
    mvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/admin/users").with(session("student"))).andExpect(status().isForbidden());
    changeRole("teacher", "student", "admin").andExpect(status().isForbidden());
    mvc.perform(
            put("/api/admin/users/" + id("student") + "/role")
                .with(session("admin"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"teacher\"}"))
        .andExpect(status().isForbidden());

    changeRole("admin", "student", "teacher").andExpect(status().isNoContent());
    signIn("student");
    mvc.perform(get("/api/users/me").with(session("student")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.roles[0]").value("teacher"))
        .andExpect(jsonPath("$.permissions").value("50"));

    changeRole("admin", "teacher", "student").andExpect(status().isNoContent());
    signIn("teacher");
    mvc.perform(get("/api/users/me").with(session("teacher")))
        .andExpect(jsonPath("$.roles[0]").value("student"));
    changeRole("admin", "admin", "student").andExpect(status().isConflict());
    changeRole("admin", "admin", "teacher").andExpect(status().isConflict());
    mvc.perform(get("/api/users/me").with(session("admin")))
        .andExpect(jsonPath("$.roles[0]").value("admin"));
  }

  @Test
  void onlyAdministratorIsMarkedUntilAnotherAdministratorTakesOver() throws Exception {
    signIn("admin");
    signIn("student");
    String filter = "$.content[?(@.email == 'admin@example.org')].lastAdministrator";
    mvc.perform(get("/api/admin/users").with(session("admin")))
        .andExpect(jsonPath(filter).value(org.hamcrest.Matchers.contains(true)));

    changeRole("admin", "student", "admin").andExpect(status().isNoContent());
    mvc.perform(get("/api/admin/users").with(session("admin")))
        .andExpect(jsonPath(filter).value(org.hamcrest.Matchers.contains(false)));

    changeRole("admin", "admin", "teacher").andExpect(status().isNoContent());
    flushAndClear();
    changeRole("admin", "student", "teacher").andExpect(status().isForbidden());
    mvc.perform(get("/api/users/me").with(session("admin")))
        .andExpect(jsonPath("$.roles[0]").value("teacher"));
    changeRole("student", "student", "teacher").andExpect(status().isConflict());
  }

  @Test
  void existingAccountCanBootstrapAdminAndExistingAdminChangesStayInEffect() throws Exception {
    var existing = users.save(new User("admin@example.org", "Existing user", null));
    existing.setGoogleSubject("google-admin");
    userRoles.save(new UserRole(existing, roles.findByName("student").orElseThrow()));
    Long originalId = existing.getId();
    flushAndClear();

    signIn("admin");
    signIn("second-admin");
    assertThat(id("admin")).isEqualTo(originalId);
    mvc.perform(get("/api/users/me").with(session("admin")))
        .andExpect(jsonPath("$.roles[0]").value("admin"));
    changeRole("second-admin", "admin", "student").andExpect(status().isNoContent());
    signIn("admin");
    mvc.perform(get("/api/users/me").with(session("admin")))
        .andExpect(jsonPath("$.roles[0]").value("student"));
  }

  @Test
  void profileValidatesUsernameAndPersistsWithoutOverwritingGoogleIdentity() throws Exception {
    signIn("student");
    signIn("teacher");
    signIn("admin");
    Long teacherId = id("teacher");

    mvc.perform(
            patch("/api/users/me")
                .with(session("student"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"displayName\":\"Updated student\",\"username\":\"Student_Updated\",\"roles\":[\"admin\"]}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.roles[0]").value("student"));
    signIn("student");
    mvc.perform(get("/api/users/me").with(session("student")))
        .andExpect(jsonPath("$.displayName").value("Updated student"))
        .andExpect(jsonPath("$.username").value("student_updated"))
        .andExpect(jsonPath("$.email").value("student@example.org"));
    mvc.perform(
            patch("/api/users/me")
                .with(session("teacher"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"STUDENT_UPDATED\"}"))
        .andExpect(status().isConflict());
    mvc.perform(
            patch("/api/users/me")
                .with(session("teacher"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"invalid-name\"}"))
        .andExpect(status().isBadRequest());
    mvc.perform(
            patch("/api/users/" + teacherId)
                .with(session("student"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"Attempt\"}"))
        .andExpect(status().isForbidden());
    mvc.perform(
            patch("/api/users/" + teacherId)
                .with(session("admin"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"Edited by admin\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.displayName").value("Edited by admin"));
  }

  private org.springframework.test.web.servlet.ResultActions changeRole(
      String actor, String target, String role) throws Exception {
    return mvc.perform(
        put("/api/admin/users/" + id(target) + "/role")
            .with(session(actor))
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"role\":\"" + role + "\"}"));
  }

  private void signIn(String username) {
    userPersistenceService.syncUser(
        "google-" + username, username + "@example.org", "Google " + username, null);
    flushAndClear();
  }

  private RequestPostProcessor session(String username) {
    return oidcLogin()
        .idToken(
            token -> token.subject("google-" + username).claim("email", username + "@example.org"));
  }

  private Long id(String username) {
    return users.findByEmail(username + "@example.org").orElseThrow().getId();
  }

  private void flushAndClear() {
    entityManager.flush();
    entityManager.clear();
  }
}
