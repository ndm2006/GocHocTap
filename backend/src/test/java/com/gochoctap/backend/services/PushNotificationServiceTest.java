package com.gochoctap.backend.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gochoctap.backend.repositories.PushSubscriptionRepository;
import com.gochoctap.backend.repositories.PushSubscriptionRepository.Delivery;
import com.gochoctap.backend.services.NotificationService.NotificationsCreated;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Security;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import java.util.List;
import nl.martijndwars.webpush.Utils;
import org.bouncycastle.jce.interfaces.ECPrivateKey;
import org.bouncycastle.jce.interfaces.ECPublicKey;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class PushNotificationServiceTest {
  @Test
  void encryptsDeliveryAndRemovesOnlyTheExpiredSubscription() throws Exception {
    if (Security.getProvider("BC") == null) Security.addProvider(new BouncyCastleProvider());
    var keyGenerator = KeyPairGenerator.getInstance("EC", "BC");
    keyGenerator.initialize(new ECGenParameterSpec("secp256r1"));
    var server = keyGenerator.generateKeyPair();
    var browser = keyGenerator.generateKeyPair();
    var encoder = Base64.getUrlEncoder().withoutPadding();
    String privateKey = encoder.encodeToString(Utils.encode((ECPrivateKey) server.getPrivate()));
    String auth = encoder.encodeToString(new byte[16]);
    var repository = mock(PushSubscriptionRepository.class);
    var http = mock(HttpClient.class);
    var service =
        new PushNotificationService(
            repository,
            new ObjectMapper(),
            publicKey(server),
            privateKey,
            "mailto:push@example.org",
            http);
    var delivery =
        new Delivery(
            3L,
            "https://updates.push.services.mozilla.com/wpush/v2/example",
            publicKey(browser),
            auth,
            12L,
            "APPROVED",
            4L,
            null,
            null,
            "Kiểm thử phần mềm",
            null);
    when(repository.findDeliveries(List.of(12L))).thenReturn(List.of(delivery));
    when(repository.stillRegistered(delivery)).thenReturn(false, true);
    @SuppressWarnings("unchecked")
    HttpResponse<Void> response = mock(HttpResponse.class);
    when(response.statusCode()).thenReturn(410);
    when(http.send(
            any(HttpRequest.class),
            org.mockito.ArgumentMatchers.<HttpResponse.BodyHandler<Void>>any()))
        .thenReturn(response);

    assertThat(service.settings(2L).publicKey()).isEqualTo(publicKey(server));
    service.send(new NotificationsCreated(List.of(12L)));
    verifyNoInteractions(http);
    service.send(new NotificationsCreated(List.of(12L)));

    var request = ArgumentCaptor.forClass(HttpRequest.class);
    verify(http).send(request.capture(), any());
    assertThat(request.getValue().headers().firstValue("Authorization"))
        .hasValueSatisfying(value -> assertThat(value).startsWith("vapid t="));
    assertThat(request.getValue().headers().firstValue("Content-Encoding")).contains("aes128gcm");
    assertThat(request.getValue().bodyPublisher())
        .hasValueSatisfying(body -> assertThat(body.contentLength()).isPositive());
    verify(repository).deleteExpired(delivery);
  }

  @Test
  void showsShortAnnouncementsInFullAndTruncatesLongOnesWithoutBreakingUnicode() {
    var shortDelivery =
        new Delivery(
            3L,
            "",
            "",
            "",
            12L,
            "ANNOUNCEMENT",
            4L,
            null,
            5L,
            "Đổi lịch học",
            "Lớp học lúc 14 giờ.\n\n Mang theo laptop.");
    var shortNotice = PushNotificationService.payloadFor(shortDelivery);
    assertThat(shortNotice.title()).isEqualTo("Đổi lịch học");
    assertThat(shortNotice.body()).isEqualTo("Lớp học lúc 14 giờ. Mang theo laptop.");
    assertThat(shortNotice.path()).isEqualTo("/courses/4#announcement-5");

    var longDelivery =
        new Delivery(
            3L,
            "",
            "",
            "",
            12L,
            "ANNOUNCEMENT",
            4L,
            null,
            5L,
            "📚".repeat(100),
            "a".repeat(178) + "📚 và phần mô tả tiếp theo");
    var longNotice = PushNotificationService.payloadFor(longDelivery);
    assertThat(longNotice.title()).isEqualTo("📚".repeat(89) + "…");
    assertThat(longNotice.body()).isEqualTo("a".repeat(178) + "📚…");
  }

  @Test
  void usesTheCourseOrLessonNameForOtherNotifications() {
    var lesson =
        new Delivery(3L, "", "", "", 12L, "LESSON", 4L, 6L, null, "Viết ca kiểm thử", null);
    var approval =
        new Delivery(3L, "", "", "", 13L, "APPROVED", 4L, null, null, "Kiểm thử phần mềm", null);
    var rejection =
        new Delivery(3L, "", "", "", 14L, "REJECTED", 4L, null, null, "Kiểm thử phần mềm", null);
    assertThat(PushNotificationService.payloadFor(lesson))
        .isEqualTo(
            new PushNotificationService.Payload(
                "Có bài học mới", "Viết ca kiểm thử", "/courses/4/lessons/6", "12"));
    assertThat(PushNotificationService.payloadFor(approval).body()).isEqualTo("Kiểm thử phần mềm");
    assertThat(PushNotificationService.payloadFor(rejection).body()).isEqualTo("Kiểm thử phần mềm");
  }

  private static String publicKey(KeyPair pair) {
    return Base64.getUrlEncoder()
        .withoutPadding()
        .encodeToString(Utils.encode((ECPublicKey) pair.getPublic()));
  }
}
