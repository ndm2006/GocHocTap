package com.gochoctap.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;

class TabSessionsTest {
  private static final String FIRST_TAB = "22a12346-5db4-4620-99dc-31f728836a60";
  private static final String SECOND_TAB = "ebea7d59-a168-4244-bb95-da66a40385fe";
  private static final String THIRD_TAB = "bee9884d-1365-423f-a8f5-e4345080091b";

  private final TabSessions sessions = new TabSessions();
  private final MockHttpSession browser = new MockHttpSession();
  private final MockHttpServletResponse response = new MockHttpServletResponse();

  @Test
  void newTabInheritsThenSwitchesAccountsIndependently() {
    signIn(request(FIRST_TAB), "teacher");
    assertThat(userIn(SECOND_TAB)).isEqualTo("teacher");

    sessions.saveContext(new SecurityContextImpl(), request(SECOND_TAB), response);
    assertThat(userIn(SECOND_TAB)).isNull();
    assertThat(userIn(FIRST_TAB)).isEqualTo("teacher");

    signIn(request(SECOND_TAB), "admin");
    assertThat(userIn(SECOND_TAB)).isEqualTo("admin");
    assertThat(userIn(FIRST_TAB)).isEqualTo("teacher");
    assertThat(userIn(THIRD_TAB)).isEqualTo("admin");
  }

  @Test
  void multipleOAuthCallbacksKeepTheirStartingTabAndConsumeState() {
    startOAuth(FIRST_TAB, "state-one");
    startOAuth(SECOND_TAB, "state-two");

    finishOAuth("state-two", "admin");
    finishOAuth("state-one", "teacher");

    assertThat(userIn(FIRST_TAB)).isEqualTo("teacher");
    assertThat(userIn(SECOND_TAB)).isEqualTo("admin");
    assertThat(sessions.removeAuthorizationRequest(callback("state-one"), response)).isNull();
  }

  private void startOAuth(String tab, String state) {
    var authorization =
        OAuth2AuthorizationRequest.authorizationCode()
            .authorizationUri("https://accounts.google.com/o/oauth2/v2/auth")
            .clientId("test-client")
            .state(state)
            .build();
    var request = new MockHttpServletRequest("GET", "/oauth2/authorization/google");
    request.setSession(browser);
    request.setParameter("ght_tab", tab);
    sessions.saveAuthorizationRequest(authorization, request, response);
  }

  private void finishOAuth(String state, String account) {
    var callback = callback(state);
    assertThat(sessions.removeAuthorizationRequest(callback, response)).isNotNull();
    signIn(callback, account);
  }

  private MockHttpServletRequest callback(String state) {
    var request = new MockHttpServletRequest("GET", "/login/oauth2/code/google");
    request.setSession(browser);
    request.setParameter("state", state);
    return request;
  }

  private MockHttpServletRequest request(String tab) {
    var request = new MockHttpServletRequest("GET", "/api/users/me");
    request.setSession(browser);
    request.addHeader("X-GHT-Tab", tab);
    return request;
  }

  private void signIn(MockHttpServletRequest request, String account) {
    var authentication = new TestingAuthenticationToken(account, null, "ROLE_USER");
    sessions.saveContext(new SecurityContextImpl(authentication), request, response);
  }

  private String userIn(String tab) {
    var authentication = sessions.loadDeferredContext(request(tab)).get().getAuthentication();
    return authentication == null ? null : authentication.getName();
  }
}
