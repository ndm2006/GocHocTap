package com.gochoctap.backend.services;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gochoctap.backend.dtos.NotificationResponse.Kind;
import com.gochoctap.backend.repositories.PushSubscriptionRepository;
import com.gochoctap.backend.repositories.PushSubscriptionRepository.Delivery;
import com.gochoctap.backend.services.NotificationService.NotificationsCreated;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.Security;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Locale;
import nl.martijndwars.webpush.AbstractPushService;
import nl.martijndwars.webpush.Encoding;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.Utils;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PushNotificationService {
  private static final Logger LOG = LoggerFactory.getLogger(PushNotificationService.class);
  private static final int TITLE_LIMIT = 90;
  private static final int BODY_LIMIT = 180;
  private final PushSubscriptionRepository subscriptions;
  private final ObjectMapper mapper;
  private final String publicKey;
  private final PushTransport transport;

  @Autowired
  public PushNotificationService(
      PushSubscriptionRepository subscriptions,
      ObjectMapper mapper,
      @Value("${app.push.public-key:}") String publicKey,
      @Value("${app.push.private-key:}") String privateKey,
      @Value("${app.push.subject:}") String subject) {
    this(
        subscriptions,
        mapper,
        publicKey,
        privateKey,
        subject,
        HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build());
  }

  PushNotificationService(
      PushSubscriptionRepository subscriptions,
      ObjectMapper mapper,
      String publicKey,
      String privateKey,
      String subject,
      HttpClient http) {
    this.subscriptions = subscriptions;
    this.mapper = mapper;
    this.publicKey = publicKey;
    PushTransport configured = null;
    if (!publicKey.isBlank() && !privateKey.isBlank() && !subject.isBlank()) {
      try {
        if (Security.getProvider("BC") == null) Security.addProvider(new BouncyCastleProvider());
        var candidate = new PushTransport(publicKey, privateKey, subject, http);
        if (Utils.verifyKeyPair(candidate.getPrivateKey(), candidate.getPublicKey())) {
          configured = candidate;
        } else {
          LOG.warn("Web Push disabled: VAPID keys do not match");
        }
      } catch (Exception error) {
        LOG.warn(
            "Web Push disabled: invalid VAPID configuration ({})",
            error.getClass().getSimpleName());
      }
    }
    this.transport = configured;
  }

  public record Settings(String publicKey, OffsetDateTime promptAfter) {}

  public record Payload(String title, String body, String path, String id) {}

  public Settings settings(Long userId) {
    return new Settings(transport == null ? null : publicKey, subscriptions.promptAfter(userId));
  }

  public void postpone(Long userId) {
    subscriptions.postpone(userId);
  }

  public void register(Long userId, String endpoint, String p256dh, String auth, String userAgent) {
    if (transport == null) {
      throw new ResponseStatusException(
          HttpStatus.SERVICE_UNAVAILABLE, "Web Push is not configured");
    }
    try {
      checkEndpoint(endpoint);
      var authBytes = Base64.getUrlDecoder().decode(auth);
      var publicBytes = Base64.getUrlDecoder().decode(p256dh);
      if (authBytes.length != 16 || publicBytes.length != 65 || publicBytes[0] != 4) {
        throw new IllegalArgumentException("Invalid subscription keys");
      }
      Utils.loadPublicKey(p256dh);
    } catch (Exception error) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid push subscription");
    }
    if (!subscriptions.save(
        userId,
        endpoint,
        p256dh,
        auth,
        userAgent.substring(0, Math.min(userAgent.length(), 512)))) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT, "Subscription belongs to another session");
    }
  }

  public void remove(Long userId, String endpoint) {
    subscriptions.delete(userId, endpoint);
  }

  @Async("pushExecutor")
  @TransactionalEventListener
  public void send(NotificationsCreated event) {
    if (transport == null) return;
    var ids = event.ids();
    for (int start = 0; start < ids.size(); start += 200) {
      for (var delivery :
          subscriptions.findDeliveries(ids.subList(start, Math.min(ids.size(), start + 200)))) {
        if (Thread.currentThread().isInterrupted()) return;
        sendDelivery(delivery);
      }
    }
  }

  private void sendDelivery(Delivery delivery) {
    try {
      if (!subscriptions.stillRegistered(delivery)) return;
      checkEndpoint(delivery.endpoint());
      byte[] payload = mapper.writeValueAsBytes(payloadFor(delivery));
      var notification =
          new Notification(delivery.endpoint(), delivery.p256dh(), delivery.auth(), payload, 3600);
      int status = transport.deliver(notification);
      if (status == 404 || status == 410) subscriptions.deleteExpired(delivery);
      else if (status < 200 || status >= 300)
        LOG.warn("Web Push provider returned HTTP {}", status);
    } catch (InterruptedException error) {
      Thread.currentThread().interrupt();
    } catch (Exception error) {
      LOG.warn("Web Push delivery failed ({})", error.getClass().getSimpleName());
    }
  }

  static Payload payloadFor(Delivery delivery) {
    Kind kind = Kind.valueOf(delivery.kind());
    String path = "/courses/" + delivery.courseId();
    if (delivery.lessonId() != null) path += "/lessons/" + delivery.lessonId();
    if (delivery.announcementId() != null) path += "#announcement-" + delivery.announcementId();

    String title = kind.title();
    String body = preview(delivery.message(), BODY_LIMIT);
    if (kind == Kind.ANNOUNCEMENT && delivery.announcementContent() != null) {
      title = preview(delivery.message(), TITLE_LIMIT);
      body = preview(delivery.announcementContent(), BODY_LIMIT);
    }
    return new Payload(title, body, path, delivery.notificationId().toString());
  }

  private static String preview(String text, int limit) {
    String line = text.replaceAll("(?U)\\s+", " ").strip();
    if (line.codePointCount(0, line.length()) <= limit) return line;
    return line.substring(0, line.offsetByCodePoints(0, limit - 1)).stripTrailing() + "…";
  }

  static URI checkEndpoint(String endpoint) {
    var url = URI.create(endpoint);
    var host = url.getHost();
    if (!"https".equals(url.getScheme())
        || host == null
        || url.getUserInfo() != null
        || url.getPort() != -1
        || url.getFragment() != null
        || url.getPath().length() < 2) {
      throw new IllegalArgumentException("Invalid push endpoint");
    }
    host = host.toLowerCase(Locale.ROOT);
    if (!host.equals("fcm.googleapis.com")
        && !host.equals("updates.push.services.mozilla.com")
        && !host.endsWith(".push.apple.com")
        && !host.endsWith(".notify.windows.com")) {
      throw new IllegalArgumentException("Unsupported push provider");
    }
    return url;
  }

  private static class PushTransport extends AbstractPushService<PushTransport> {
    private final HttpClient http;

    PushTransport(String publicKey, String privateKey, String subject, HttpClient http)
        throws Exception {
      super(publicKey, privateKey, subject);
      this.http = http;
    }

    int deliver(Notification notification) throws Exception {
      var push = prepareRequest(notification, Encoding.AES128GCM);
      var request =
          HttpRequest.newBuilder(checkEndpoint(push.getUrl()))
              .timeout(Duration.ofSeconds(12))
              .POST(HttpRequest.BodyPublishers.ofByteArray(push.getBody()));
      push.getHeaders().forEach(request::header);
      return http.send(request.build(), HttpResponse.BodyHandlers.discarding()).statusCode();
    }
  }
}
