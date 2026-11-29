package com.gochoctap.backend.controllers;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gochoctap.backend.BaseIntegrationTest;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.UserPersistenceService;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@AutoConfigureMockMvc
@TestPropertySource(
    properties = {
      "app.teacher-emails=files-owner@example.org, files-other@example.org",
      "app.upload-dir=target/test-uploads"
    })
@Transactional
class FileControllerIntegrationTest extends BaseIntegrationTest {
  @Autowired private MockMvc mvc;
  @Autowired private EntityManager entityManager;
  @Autowired private UserRepository users;
  @Autowired private UserPersistenceService userPersistenceService;
  private final ObjectMapper mapper = new ObjectMapper();

  private static final byte[] PNG =
      Base64.getDecoder()
          .decode(
              "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ1YAAAAASUVORK5CYII=");
  private static final byte[] PDF = "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.UTF_8);

  @Test
  void protectsCourseAndLessonFilesUntilApprovedAndChecksDeletionOwnership() throws Exception {
    var owner = signIn("files-owner");
    var other = signIn("files-other");
    var student = signIn("files-student");
    Long studentId = users.findByEmail("files-student@example.org").orElseThrow().getId();
    String course = createCourse(owner);
    String module = id(postJson(course + "/modules", owner, "{\"title\":\"Chương thử\"}"));
    String lesson =
        "/api/lessons/"
            + id(
                postJson(
                    "/api/modules/" + module + "/lessons",
                    owner,
                    "{\"title\":\"Bài thử\",\"type\":\"blog\"}"));

    upload("/api/files/upload", HttpMethod.POST, student, "lesson.pdf", PDF)
        .andExpect(status().isForbidden());
    String file = id(upload("/api/files/upload", HttpMethod.POST, owner, "lesson.pdf", PDF));
    String download = "/api/files/serve/" + file;
    mvc.perform(get(download)).andExpect(status().isUnauthorized());
    mvc.perform(get(download).with(student)).andExpect(status().isForbidden());
    postJson(lesson + "/resources", other, "{\"fileId\":" + file + "}")
        .andExpect(status().isForbidden());
    postJson(lesson + "/resources", owner, "{\"fileId\":" + file + "}")
        .andExpect(status().isNoContent());
    postJson(course + "/resources", owner, "{\"fileId\":" + file + "}")
        .andExpect(status().isNoContent());
    postJson(course + "/resources", owner, "{\"fileId\":" + file + "}")
        .andExpect(status().isNoContent());

    mvc.perform(
            patch(course)
                .with(owner)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isPublished\":true}"))
        .andExpect(status().isOk());
    mvc.perform(post(course + "/access-requests").with(student).with(csrf()))
        .andExpect(status().is2xxSuccessful());
    mvc.perform(get(lesson + "/resources").with(student)).andExpect(status().isForbidden());
    mvc.perform(get(course + "/resources").with(student)).andExpect(status().isForbidden());
    mvc.perform(get(download).with(student)).andExpect(status().isForbidden());
    mvc.perform(
            post(course + "/access-requests/" + studentId + "/approve").with(owner).with(csrf()))
        .andExpect(status().isCreated());

    mvc.perform(get(lesson + "/resources").with(student))
        .andExpect(jsonPath("$[0].id").value(file));
    mvc.perform(get(course + "/resources").with(student))
        .andExpect(jsonPath("$.length()").value(1));
    mvc.perform(get(download).with(student))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", "application/pdf"))
        .andExpect(header().string("Content-Disposition", startsWith("attachment")))
        .andExpect(header().string("X-Content-Type-Options", "nosniff"))
        .andExpect(header().string("Cache-Control", "no-store"))
        .andExpect(content().bytes(PDF));

    mvc.perform(delete(lesson + "/resources/" + file).with(other).with(csrf()))
        .andExpect(status().isForbidden());
    mvc.perform(delete("/api/files/" + file).with(other).with(csrf()))
        .andExpect(status().isForbidden());
    mvc.perform(delete("/api/files/" + file).with(owner).with(csrf()))
        .andExpect(status().isConflict());
    mvc.perform(delete(lesson + "/resources/" + file).with(owner).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get(download).with(student)).andExpect(status().isOk());
    mvc.perform(delete(course + "/resources/" + file).with(owner).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get(download).with(student)).andExpect(status().isNotFound());
  }

  @Test
  void validatesFormatsAndSizesAndPublishesOnlyTheCourseThumbnail() throws Exception {
    var owner = signIn("files-owner");
    var other = signIn("files-other");
    String course = createCourse(owner);
    String thumbnail = course + "/thumbnail";

    upload("/api/files/upload", HttpMethod.POST, owner, "hidden.png", PDF)
        .andExpect(status().isUnsupportedMediaType());
    upload("/api/files/upload", HttpMethod.POST, owner, "hidden.svg", PNG)
        .andExpect(status().isUnsupportedMediaType());
    upload("/api/files/upload", HttpMethod.POST, owner, "../escape.pdf", PDF)
        .andExpect(status().isBadRequest());
    upload("/api/files/upload", HttpMethod.POST, owner, "large.pdf", new byte[50 * 1024 * 1024 + 1])
        .andExpect(status().is(413));
    upload(thumbnail, HttpMethod.PUT, owner, "large.png", new byte[5 * 1024 * 1024 + 1])
        .andExpect(status().is(413));
    upload(thumbnail, HttpMethod.PUT, owner, "cover.pdf", PDF)
        .andExpect(status().isUnsupportedMediaType());
    upload(thumbnail, HttpMethod.PUT, other, "cover.png", PNG).andExpect(status().isForbidden());
    upload(thumbnail, HttpMethod.PUT, owner, "cover.png", PNG)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.thumbnailUrl", startsWith(thumbnail + "?v=")));
    mvc.perform(get(thumbnail)).andExpect(status().isNotFound());
    mvc.perform(get(thumbnail).with(other)).andExpect(status().isNotFound());
    mvc.perform(get(thumbnail).with(owner)).andExpect(content().bytes(PNG));

    mvc.perform(
            patch(course)
                .with(owner)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isPublished\":true}"))
        .andExpect(status().isOk());
    mvc.perform(get(course)).andExpect(jsonPath("$.thumbnailUrl", startsWith(thumbnail + "?v=")));
    mvc.perform(get(thumbnail))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", "image/png"))
        .andExpect(header().string("Content-Disposition", startsWith("inline")))
        .andExpect(content().bytes(PNG));

    mvc.perform(delete(thumbnail).with(other).with(csrf())).andExpect(status().isForbidden());
    upload(thumbnail, HttpMethod.PUT, owner, "replacement.png", PNG).andExpect(status().isOk());
    mvc.perform(delete(thumbnail).with(owner).with(csrf())).andExpect(status().isNoContent());
    mvc.perform(get(thumbnail)).andExpect(status().isNotFound());
    mvc.perform(get(course)).andExpect(jsonPath("$.thumbnailUrl").isEmpty());
  }

  private RequestPostProcessor signIn(String name) {
    String email = name + "@example.org";
    userPersistenceService.syncUser(name + "-sub", email, name, null);
    entityManager.flush();
    entityManager.clear();
    return oidcLogin().idToken(token -> token.claim("email", email));
  }

  private String createCourse(RequestPostProcessor user) throws Exception {
    return "/api/courses/"
        + id(postJson("/api/courses", user, "{\"title\":\"Tài liệu kiểm thử\"}"));
  }

  private ResultActions upload(
      String url, HttpMethod method, RequestPostProcessor user, String filename, byte[] bytes)
      throws Exception {
    var file = new MockMultipartFile("file", filename, "application/octet-stream", bytes);
    return mvc.perform(multipart(method, url).file(file).with(user).with(csrf()));
  }

  private ResultActions postJson(String url, RequestPostProcessor user, String body)
      throws Exception {
    return mvc.perform(
        post(url).with(user).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body));
  }

  private String id(ResultActions result) throws Exception {
    return mapper
        .readTree(
            result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
        .get("id")
        .asText();
  }
}
