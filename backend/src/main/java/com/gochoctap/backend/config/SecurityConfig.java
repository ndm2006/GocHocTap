package com.gochoctap.backend.config;

import com.gochoctap.backend.services.CustomOAuth2UserService;
import jakarta.servlet.http.HttpServletResponse;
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
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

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
