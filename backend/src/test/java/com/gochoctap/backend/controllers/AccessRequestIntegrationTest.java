package com.gochoctap.backend.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gochoctap.backend.BaseIntegrationTest;
import com.gochoctap.backend.repositories.PushSubscriptionRepository;
import com.gochoctap.backend.repositories.TestSessionRepository;
import com.gochoctap.backend.repositories.UserRepository;
import com.gochoctap.backend.services.NotificationService.NotificationsCreated;
import com.gochoctap.backend.services.UserPersistenceService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@AutoConfigureMockMvc
@RecordApplicationEvents
@TestPropertySource(properties = "app.teacher-emails=teacher@example.org, other@example.org")
@Transactional
class AccessRequestIntegrationTest extends BaseIntegrationTest {

  @Autowired private MockMvc mvc;
  @Autowired private EntityManager entityManager;
  @Autowired private UserPersistenceService userPersistenceService;
  @Autowired private UserRepository users;
  @Autowired private TestSessionRepository sessions;
  @Autowired private PushSubscriptionRepository pushSubscriptions;
  @Autowired private ApplicationEvents applicationEvents;
  private final ObjectMapper mapper = new ObjectMapper();

  @Test
  void publishedCourseRequiresApprovalAndPersistsProgressAndOneGrade() throws Exception {
    var teacher = signIn("teacher");
    var other = signIn("other");
    var student = signIn("student");
    var unrelated = signIn("unrelated");
    var studentId = users.findByEmail("student@example.org").orElseThrow().getId();
    entityManager.flush();
    entityManager.clear();
    mvc.perform(get("/api/users/me").with(teacher))
        .andExpect(jsonPath("$.roles[0]").value("teacher"));
    mvc.perform(get("/api/users/me").with(other))
        .andExpect(jsonPath("$.roles[0]").value("teacher"));
    mvc.perform(get("/api/users/me").with(student))
        .andExpect(jsonPath("$.roles[0]").value("student"));

    var unrelatedId = users.findByEmail("unrelated@example.org").orElseThrow().getId();
    String studentEndpoint = "https://updates.push.services.mozilla.com/wpush/v2/student-test";
    String unrelatedEndpoint = "https://updates.push.services.mozilla.com/wpush/v2/unrelated-test";
    assertThat(pushSubscriptions.save(studentId, studentEndpoint, "test-key", "test-auth", "test"))
        .isTrue();
    assertThat(
            pushSubscriptions.save(unrelatedId, unrelatedEndpoint, "test-key", "test-auth", "test"))
        .isTrue();

    String course =
        create(
            "/api/courses",
            teacher,
            """
        {"title":"Thiết Kế API & Dữ Liệu Lớn"}
        """);
    String coursePath = "/api/courses/" + course;
    mvc.perform(
            patch(coursePath)
                .with(teacher)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isPublished\":true}"))
        .andExpect(status().isOk());
    String module = create(coursePath + "/modules", teacher, "{\"title\":\"Hợp đồng API\"}");
    String lessons = "/api/modules/" + module + "/lessons";
    String first = create(lessons, teacher, "{\"title\":\"Tài nguyên\",\"type\":\"blog\"}");
    String second = create(lessons, teacher, "{\"title\":\"Mã trạng thái\",\"type\":\"blog\"}");
    String video = create(lessons, teacher, "{\"title\":\"Video\",\"type\":\"video\"}");
    String videoPath = "/api/lessons/" + video;
    String richPath = "/api/lessons/" + second;
    String quiz = create(lessons, teacher, "{\"title\":\"Quiz cuối khóa\",\"type\":\"test\"}");
    String quizPath = "/api/tests/" + quiz;
    String requestPath = coursePath + "/access-requests";
    String decisionPath = requestPath + "/" + studentId;
    mvc.perform(
            post(lessons)
                .with(teacher)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Quiz trùng\",\"type\":\"test\"}"))
        .andExpect(status().isConflict());
    mvc.perform(
            patch("/api/lessons/" + second + "/order")
                .with(teacher)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"direction\":\"up\"}"))
        .andExpect(status().isNoContent());
    mvc.perform(
            put("/api/lessons/" + first + "/blog")
                .with(teacher)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Ví dụ <tag> dạng văn bản\"}"))
        .andExpect(status().isNoContent());

    String richHtml =
        """
        <h2 onclick="removed()">Nội dung</h2><p><strong>Đậm</strong></p>
        <div class="math-block-wrapper"><math-field read-only>x^2</math-field></div>
        <p>Định luật <math-field read-only class="math-inline-preview">E=mc^2</math-field></p>
        <pre><code class="language-javascript">let x = 2;</code></pre>
        <p style="background-image:url(https://example.org/a);text-align:center">Căn giữa</p>
        <script>removed()</script>
        """;
    String richPayload =
        mapper.writeValueAsString(java.util.Map.of("content", richHtml, "richText", true));
    updateContent(richPath + "/blog", other, richPayload).andExpect(status().isForbidden());
    updateContent(richPath + "/blog", teacher, richPayload).andExpect(status().isNoContent());
    updateContent(
            videoPath + "/video",
            teacher,
            "{\"provider\":\"youtube\",\"providerValue\":\"https://example.org/watch?v=dQw4w9WgXcQ\"}")
        .andExpect(status().isBadRequest());
    String validVideo =
        "{\"provider\":\"youtube\",\"providerValue\":\"https://youtu.be/dQw4w9WgXcQ\"}";
    updateContent(videoPath + "/video", other, validVideo).andExpect(status().isForbidden());
    updateContent(videoPath + "/video", teacher, validVideo).andExpect(status().isNoContent());
    updateContent(
            videoPath + "/video",
            teacher,
            "{\"provider\":\"vimeo\",\"providerValue\":\"https://player.vimeo.com/video/76979871\"}")
        .andExpect(status().isNoContent());
    mvc.perform(get(videoPath).with(teacher))
        .andExpect(jsonPath("$.video.providerValue").value("https://vimeo.com/76979871"));
    updateContent(videoPath + "/video", teacher, validVideo).andExpect(status().isNoContent());

    String question =
        create(
            quizPath + "/questions",
            teacher,
            "{\"statement\":\"Mã nào biểu thị đã tạo?\",\"choices\":[\"200\",\"201\"],\"correctChoice\":1}");
    mvc.perform(get("/api/lessons/" + first).with(student)).andExpect(status().isForbidden());
    mvc.perform(get(quizPath + "/questions").with(student)).andExpect(status().isForbidden());
    mvc.perform(post(requestPath).with(student).with(csrf())).andExpect(status().isCreated());
    mvc.perform(get(coursePath + "/access-status").with(student))
        .andExpect(jsonPath("$.status").value("requested"));
    mvc.perform(get(coursePath + "/report").with(teacher))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.pending").value(1))
        .andExpect(jsonPath("$.learners").isEmpty());
    mvc.perform(get(coursePath + "/report").with(other)).andExpect(status().isNotFound());
    mvc.perform(get(coursePath + "/report").with(student)).andExpect(status().isForbidden());

    mvc.perform(get(coursePath + "/modules").with(student)).andExpect(status().isForbidden());
    mvc.perform(get(coursePath + "/announcements").with(student)).andExpect(status().isForbidden());
    mvc.perform(get(videoPath).with(student)).andExpect(status().isForbidden());
    mvc.perform(get(richPath).with(student)).andExpect(status().isForbidden());
    mvc.perform(post(decisionPath + "/approve").with(other).with(csrf()))
        .andExpect(status().isForbidden());
    mvc.perform(delete(decisionPath).with(teacher).with(csrf())).andExpect(status().isNoContent());
    mvc.perform(get(coursePath + "/access-status").with(student))
        .andExpect(jsonPath("$.status").value("rejected"));
    mvc.perform(get("/api/lessons/" + first).with(student)).andExpect(status().isForbidden());
    mvc.perform(post(requestPath).with(student).with(csrf())).andExpect(status().isCreated());
    mvc.perform(post(decisionPath + "/approve").with(teacher).with(csrf()))
        .andExpect(status().isCreated());
    mvc.perform(get(coursePath + "/access-status").with(student))
        .andExpect(jsonPath("$.status").value("enrolled"));
    entityManager.flush();
    entityManager.clear();
    mvc.perform(get(coursePath + "/modules").with(student))
        .andExpect(jsonPath("$[0].lessons[0].id").value(second));
    mvc.perform(get(coursePath + "/report").with(teacher))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.pending").value(0))
        .andExpect(jsonPath("$.learners[0].id").value(studentId.toString()))
        .andExpect(jsonPath("$.learners[0].lessonIds").isEmpty())
        .andExpect(jsonPath("$.sections").doesNotExist());

    mvc.perform(get("/api/lessons/" + first).with(student))
        .andExpect(jsonPath("$.blog.content").value("Ví dụ <tag> dạng văn bản"))
        .andExpect(jsonPath("$.blog.richText").value(false));
    var richResponse =
        mvc.perform(get(richPath).with(student))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.blog.richText").value(true))
            .andReturn()
            .getResponse();
    var savedHtml = mapper.readTree(richResponse.getContentAsString()).at("/blog/content").asText();
    var document = org.jsoup.Jsoup.parseBodyFragment(savedHtml);
    assertThat(document.select("script, [onclick]")).isEmpty();
    assertThat(savedHtml).doesNotContain("background-image", "removed()");
    assertThat(document.select("math-field").eachText()).containsExactly("x^2", "E=mc^2");
    assertThat(document.select("strong").eachText()).containsExactly("Đậm");
    assertThat(document.select("pre code.language-javascript").eachText())
        .containsExactly("let x = 2;");
    mvc.perform(get(videoPath).with(student))
        .andExpect(jsonPath("$.video.provider").value("youtube"))
        .andExpect(
            jsonPath("$.video.providerValue").value("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));
    mvc.perform(post(videoPath + "/complete").with(student).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(post("/api/lessons/" + first + "/complete").with(student).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get(coursePath + "/progress").with(student))
        .andExpect(jsonPath("$.completedLessons").value(2))
        .andExpect(jsonPath("$.totalLessons").value(3));

    String announcementPath = coursePath + "/announcements";
    String bulletin = "{\"title\":\"Lịch học\",\"content\":\"<script>ignored()</script>Lịch mới\"}";
    String announcement = create(announcementPath, teacher, bulletin);
    mvc.perform(get(announcementPath + "/" + announcement).with(student))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content").value("Lịch mới"));
    updateContent(announcementPath + "/" + announcement, other, bulletin)
        .andExpect(status().isForbidden());
    updateContent(announcementPath + "/" + announcement, teacher, bulletin)
        .andExpect(status().isOk());
    mvc.perform(get(announcementPath).with(unrelated)).andExpect(status().isForbidden());
    String newLesson = create(lessons, teacher, "{\"title\":\"Bài mới\",\"type\":\"blog\"}");
    String newContent = "/api/lessons/" + newLesson + "/blog";
    updateContent(newContent, teacher, "{\"content\":\"Nội dung đầu tiên\"}")
        .andExpect(status().isNoContent());
    updateContent(newContent, teacher, "{\"content\":\"Nội dung đã sửa\"}")
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/notifications").with(unrelated))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.unread").value(0));
    mvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
    var inbox =
        mvc.perform(get("/api/notifications").with(student))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.unread").value(4))
            .andExpect(jsonPath("$.items[0].kind").value("LESSON"))
            .andExpect(jsonPath("$.items[0].lessonId").value(newLesson))
            .andExpect(jsonPath("$.items[1].kind").value("ANNOUNCEMENT"))
            .andExpect(jsonPath("$.items[2].kind").value("APPROVED"))
            .andExpect(jsonPath("$.items[3].kind").value("REJECTED"))
            .andReturn()
            .getResponse();
    var inboxItems = mapper.readTree(inbox.getContentAsString()).path("items");
    var eventIds =
        applicationEvents.stream(NotificationsCreated.class)
            .flatMap(event -> event.ids().stream())
            .toList();
    assertThat(eventIds).hasSize(4);
    for (var item : inboxItems) {
      assertThat(eventIds).contains(Long.valueOf(item.path("id").asText()));
    }
    var deliveries = pushSubscriptions.findDeliveries(eventIds);
    assertThat(deliveries)
        .hasSize(4)
        .allSatisfy(
            delivery -> {
              assertThat(delivery.endpoint()).isEqualTo(studentEndpoint);
              assertThat(pushSubscriptions.stillRegistered(delivery)).isTrue();
            });
    assertThat(deliveries)
        .filteredOn(delivery -> delivery.kind().equals("ANNOUNCEMENT"))
        .singleElement()
        .satisfies(delivery -> assertThat(delivery.announcementContent()).isEqualTo("Lịch mới"));
    pushSubscriptions.delete(unrelatedId, studentEndpoint);
    assertThat(deliveries).allMatch(pushSubscriptions::stillRegistered);
    pushSubscriptions.delete(studentId, studentEndpoint);
    assertThat(pushSubscriptions.findDeliveries(eventIds)).isEmpty();
    assertThat(deliveries).noneMatch(pushSubscriptions::stillRegistered);

    String notificationId = inboxItems.path(0).path("id").asText();
    mvc.perform(
            patch("/api/notifications/" + notificationId + "/read").with(unrelated).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/notifications").with(student)).andExpect(jsonPath("$.unread").value(4));
    mvc.perform(patch("/api/notifications/" + notificationId + "/read").with(student).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/notifications").with(student)).andExpect(jsonPath("$.unread").value(3));
    mvc.perform(delete(announcementPath + "/" + announcement).with(teacher).with(csrf()))
        .andExpect(status().isNoContent());
    entityManager.flush();
    mvc.perform(get("/api/notifications").with(student)).andExpect(jsonPath("$.unread").value(2));
    mvc.perform(patch("/api/notifications/read").with(student).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/notifications").with(student)).andExpect(jsonPath("$.unread").value(0));
    mvc.perform(get("/api/push/settings").with(student))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.publicKey").value(org.hamcrest.Matchers.nullValue()));
    mvc.perform(post("/api/push/defer").with(student).with(csrf()))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/push/settings").with(student))
        .andExpect(jsonPath("$.promptAfter").isString());

    mvc.perform(get(quizPath + "/questions").with(student))
        .andExpect(jsonPath("$[0].correctChoice").doesNotHaveJsonPath())
        .andExpect(jsonPath("$[0].choices[1]").value("201"));
    String session = create(quizPath + "/sessions", student, null);
    String sessionPath = "/api/sessions/" + session;
    mvc.perform(get(quizPath + "/sessions").with(teacher))
        .andExpect(jsonPath("$[0].isDone").value(false));
    mvc.perform(get(sessionPath + "/submission").with(teacher)).andExpect(status().isNotFound());
    mvc.perform(
            post(sessionPath + "/submit")
                .with(student)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"answers\":{\"" + question + "\":1}}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.score").value(100.0));
    mvc.perform(
            patch(quizPath + "/questions/" + question)
                .with(teacher)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"statement\":\"Câu đã sửa\",\"choices\":[\"200\",\"201\"],\"correctChoice\":0}"))
        .andExpect(status().isOk());
    mvc.perform(
            post(sessionPath + "/submit")
                .with(student)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"answers\":{}}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.score").value(100.0));
    mvc.perform(post(quizPath + "/sessions").with(student).with(csrf()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(session));
    entityManager.flush();
    entityManager.clear();
    mvc.perform(get(sessionPath + "/submission").with(teacher))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.result.score").value(100))
        .andExpect(jsonPath("$.questionResults[0].statement").value("Mã nào biểu thị đã tạo?"))
        .andExpect(jsonPath("$.questionResults[0].selectedChoice").value(1))
        .andExpect(jsonPath("$.questionResults[0].correctChoice").value(1));
    mvc.perform(get(sessionPath + "/submission").with(other)).andExpect(status().isForbidden());
    mvc.perform(get(sessionPath + "/submission").with(student)).andExpect(status().isForbidden());
    mvc.perform(get(sessionPath + "/result").with(student))
        .andExpect(jsonPath("$.questionResults").doesNotHaveJsonPath());
    assertThat(sessions.findByUserIdAndTestId(studentId, Long.valueOf(quiz))).isPresent();
    mvc.perform(get(quizPath + "/sessions").with(other)).andExpect(status().isForbidden());
    mvc.perform(get(quizPath + "/sessions").with(teacher))
        .andExpect(jsonPath("$[0].score").value(100.0));
    mvc.perform(get("/api/tests/sessions/my").with(student))
        .andExpect(jsonPath("$.content[0].courseId").value(course))
        .andExpect(jsonPath("$.content[0].score").value(100.0));
  }

  private org.springframework.test.web.servlet.ResultActions updateContent(
      String path, RequestPostProcessor user, String payload) throws Exception {
    return mvc.perform(
        put(path).with(user).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(payload));
  }

  private RequestPostProcessor signIn(String username) {
    String email = username + "@example.org";
    userPersistenceService.syncUser(username + "-sub", email, username, null);
    return oidcLogin().idToken(token -> token.claim("email", email));
  }

  private String create(String path, RequestPostProcessor user, String json) throws Exception {
    var request = post(path).with(user).with(csrf());
    if (json != null) request.contentType(MediaType.APPLICATION_JSON).content(json);
    var response = mvc.perform(request).andExpect(status().isCreated()).andReturn().getResponse();
    return mapper.readTree(response.getContentAsString()).get("id").asText();
  }
}
