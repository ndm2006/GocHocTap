package com.gochoctap.backend.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.util.LinkedHashMap;
import java.util.Objects;
import java.util.regex.Pattern;
import org.springframework.security.core.context.DeferredSecurityContext;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.web.context.HttpRequestResponseHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

/** Uses the browser session cookie for authentication and a tab ID to select its context. */
final class TabSessions
    implements SecurityContextRepository,
        AuthorizationRequestRepository<OAuth2AuthorizationRequest> {
  private static final String DEFAULT_CONTEXT =
      HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY;
  private static final String CONTEXT_PREFIX = TabSessions.class.getName() + ".context.";
  private static final String TAB_ATTRIBUTE = TabSessions.class.getName() + ".tab";
  private static final String PENDING = TabSessions.class.getName() + ".pending";
  private static final Pattern TAB_ID = Pattern.compile("[0-9a-f-]{36}");

  private record PendingLogin(OAuth2AuthorizationRequest request, String tab) {}

  private String tab(HttpServletRequest request) {
    String id = (String) request.getAttribute(TAB_ATTRIBUTE);
    if (id == null) {
      id = request.getHeader("X-GHT-Tab");
    }
    if (id == null && "GET".equals(request.getMethod())) {
      id = request.getParameter("ght_tab");
    }
    return id != null && TAB_ID.matcher(id).matches() ? id : null;
  }

  @Override
  public SecurityContext loadContext(HttpRequestResponseHolder holder) {
    return loadDeferredContext(holder.getRequest()).get();
  }

  @Override
  public DeferredSecurityContext loadDeferredContext(HttpServletRequest request) {
    return new DeferredSecurityContext() {
      private SecurityContext context;

      @Override
      public SecurityContext get() {
        if (context == null) {
          context = readContext(request);
        }
        return context;
      }

      @Override
      public boolean isGenerated() {
        return get().getAuthentication() == null;
      }
    };
  }

  private SecurityContext readContext(HttpServletRequest request) {
    String id = tab(request);
    boolean initialize =
        id != null && (request.getContextPath() + "/api/users/me").equals(request.getRequestURI());
    HttpSession session = request.getSession(initialize);
    if (session == null) {
      return new SecurityContextImpl();
    }
    synchronized (session) {
      SecurityContext context = id == null ? null : stored(session, CONTEXT_PREFIX + id);
      if (context == null) {
        context = copy(stored(session, DEFAULT_CONTEXT));
        if (initialize) {
          session.setAttribute(CONTEXT_PREFIX + id, context);
        }
      }
      return copy(context);
    }
  }

  @Override
  public boolean containsContext(HttpServletRequest request) {
    return readContext(request).getAuthentication() != null;
  }

  @Override
  public void saveContext(
      SecurityContext context, HttpServletRequest request, HttpServletResponse response) {
    boolean signedIn = context.getAuthentication() != null;
    String id = tab(request);
    HttpSession session = request.getSession(signedIn || id != null);
    if (session == null) {
      return;
    }
    synchronized (session) {
      String key = id == null ? DEFAULT_CONTEXT : CONTEXT_PREFIX + id;
      SecurityContext previous = stored(session, key);
      SecurityContext browserDefault = stored(session, DEFAULT_CONTEXT);
      session.setAttribute(key, copy(context));
      if (signedIn) {
        session.setAttribute(DEFAULT_CONTEXT, copy(context));
      } else if (previous != null
          && browserDefault != null
          && Objects.equals(previous.getAuthentication(), browserDefault.getAuthentication())) {
        session.removeAttribute(DEFAULT_CONTEXT);
      }
    }
  }

  private static SecurityContext stored(HttpSession session, String key) {
    return (SecurityContext) session.getAttribute(key);
  }

  private static SecurityContext copy(SecurityContext context) {
    return new SecurityContextImpl(context == null ? null : context.getAuthentication());
  }

  @Override
  public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
    PendingLogin login = findLogin(request, false);
    return login == null ? null : login.request();
  }

  @Override
  public OAuth2AuthorizationRequest removeAuthorizationRequest(
      HttpServletRequest request, HttpServletResponse response) {
    PendingLogin login = findLogin(request, true);
    if (login == null) {
      return null;
    }
    request.setAttribute(TAB_ATTRIBUTE, login.tab());
    return login.request();
  }

  @Override
  public void saveAuthorizationRequest(
      OAuth2AuthorizationRequest authorization,
      HttpServletRequest request,
      HttpServletResponse response) {
    if (authorization == null) {
      removeAuthorizationRequest(request, response);
      return;
    }
    HttpSession session = request.getSession();
    synchronized (session) {
      var pending = pendingLogins(session);
      if (pending.size() >= 16) {
        pending.pollFirstEntry();
      }
      pending.put(authorization.getState(), new PendingLogin(authorization, tab(request)));
      session.setAttribute(PENDING, pending);
    }
  }

  private PendingLogin findLogin(HttpServletRequest request, boolean remove) {
    String state = request.getParameter("state");
    HttpSession session = request.getSession(false);
    if (session == null || state == null) {
      return null;
    }
    synchronized (session) {
      var pending = pendingLogins(session);
      return remove ? pending.remove(state) : pending.get(state);
    }
  }

  @SuppressWarnings("unchecked")
  private LinkedHashMap<String, PendingLogin> pendingLogins(HttpSession session) {
    var pending = (LinkedHashMap<String, PendingLogin>) session.getAttribute(PENDING);
    return pending == null ? new LinkedHashMap<>() : pending;
  }
}
