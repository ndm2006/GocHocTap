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
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HeaderWriterLogoutHandler;
import org.springframework.security.web.header.writers.ClearSiteDataHeaderWriter;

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
  public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    HeaderWriterLogoutHandler clearSiteData =
        new HeaderWriterLogoutHandler(
            new ClearSiteDataHeaderWriter(ClearSiteDataHeaderWriter.Directive.ALL));
    http.csrf(CsrfConfigurer::spa)
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(
                        req ->
                            HttpMethod.GET.name().equals(req.getMethod())
                                && !req.getRequestURI().startsWith(req.getContextPath() + "/api"))
                    .permitAll()
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/users/me",
                        "/api/courses",
                        "/api/courses/{id}",
                        "/api/courses/{id}/thumbnail")
                    .permitAll()
                    .anyRequest()
                    .authenticated())
        .exceptionHandling(
            e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .oauth2Login(
            oauth2 ->
                oauth2
                    .userInfoEndpoint(userInfo -> userInfo.oidcUserService(customOAuth2UserService))
                    .defaultSuccessUrl(oauth2SuccessUrl, true) // Redirect back to Vite React app
                    .loginPage("/login"))
        .logout(
            logout ->
                logout
                    .logoutUrl("/api/logout")
                    .addLogoutHandler(clearSiteData)
                    .logoutSuccessHandler(
                        (request, response, authentication) -> {
                          response.setStatus(HttpServletResponse.SC_OK);
                        }));

    return http.build();
  }
}
