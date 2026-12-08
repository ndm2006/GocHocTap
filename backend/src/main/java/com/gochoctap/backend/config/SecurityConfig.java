package com.gochoctap.backend.config;

import com.gochoctap.backend.services.CustomOAuth2UserService;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.web.util.UriComponentsBuilder;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
  private static final Logger LOG = LoggerFactory.getLogger(SecurityConfig.class);

  private final CustomOAuth2UserService customOAuth2UserService;

  // Inject the URL from application.yml
  @Value("${app.frontend.oauth2-redirect-uri}")
  private String oauth2SuccessUrl;

  public SecurityConfig(CustomOAuth2UserService customOAuth2UserService) {
    this.customOAuth2UserService = customOAuth2UserService;
  }

  @Bean
  public SecurityFilterChain filterChain(HttpSecurity http, ClientRegistrationRepository clients)
      throws Exception {
    TabSessions sessions = new TabSessions();
    var google = new DefaultOAuth2AuthorizationRequestResolver(clients, "/oauth2/authorization");
    google.setAuthorizationRequestCustomizer(
        builder ->
            builder.additionalParameters(parameters -> parameters.put("prompt", "select_account")));
    http.csrf(CsrfConfigurer::spa)
        .securityContext(security -> security.securityContextRepository(sessions))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(
                        req ->
                            HttpMethod.GET.name().equals(req.getMethod())
                                && !req.getRequestURI().startsWith(req.getContextPath() + "/api"))
                    .permitAll()
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/practice-quizzes/{id}",
                        "/api/users/me",
                        "/api/courses",
                        "/api/courses/{id}",
                        "/api/courses/{id}/thumbnail",
                        "/api/courses/{id}/modules",
                        "/api/courses/{id}/resources",
                        "/api/lessons/{id}",
                        "/api/lessons/{id}/resources",
                        "/api/files/serve/{id}")
                    .permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/practice-quizzes/{id}")
                    .permitAll()
                    .anyRequest()
                    .authenticated())
        .exceptionHandling(
            e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .oauth2Login(
            oauth2 ->
                oauth2
                    .authorizationEndpoint(
                        endpoint ->
                            endpoint
                                .authorizationRequestResolver(google)
                                .authorizationRequestRepository(sessions))
                    .userInfoEndpoint(userInfo -> userInfo.oidcUserService(customOAuth2UserService))
                    .defaultSuccessUrl(oauth2SuccessUrl, true) // Redirect back to Vite React app
                    .failureHandler(
                        (request, response, exception) -> {
                          String code =
                              exception instanceof OAuth2AuthenticationException oauth2Error
                                  ? oauth2Error.getError().getErrorCode()
                                  : "unknown";
                          String reason =
                              switch (code) {
                                case "access_denied" -> "denied";
                                case "authorization_request_not_found",
                                    "invalid_state_parameter",
                                    "invalid_grant" ->
                                    "session";
                                case "invalid_client", "unauthorized_client" -> "configuration";
                                case "unverified_email" -> "email";
                                case "invalid_token_response" -> "provider";
                                default -> "unknown";
                              };
                          LOG.warn(
                              "Google login failed [reason={}, exception={}]",
                              reason,
                              exception.getClass().getSimpleName());
                          response.setHeader("Cache-Control", "no-store");
                          response.sendRedirect(
                              UriComponentsBuilder.fromUriString(oauth2SuccessUrl)
                                  .queryParam("error", reason)
                                  .build()
                                  .toUriString());
                        })
                    .loginPage("/login"))
        .logout(
            logout ->
                logout
                    .logoutUrl("/api/logout")
                    .invalidateHttpSession(false)
                    .addLogoutHandler(
                        (request, response, authentication) ->
                            sessions.saveContext(new SecurityContextImpl(), request, response))
                    .logoutSuccessHandler(
                        (request, response, authentication) -> {
                          response.setStatus(HttpServletResponse.SC_OK);
                        }));

    return http.build();
  }
}
