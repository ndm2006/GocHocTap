package com.gochoctap.backend.services;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class ProgressUpdates {
  private record Channel(Long courseId, Long learnerId) {}

  public record Change(Long courseId, Long learnerId) {}

  private final Map<Channel, Set<SseEmitter>> subscribers = new ConcurrentHashMap<>();
  private final ApplicationEventPublisher events;

  public ProgressUpdates(ApplicationEventPublisher events) {
    this.events = events;
  }

  public void changed(Long courseId, Long learnerId) {
    events.publishEvent(new Change(courseId, learnerId));
  }

  public SseEmitter subscribe(Long courseId, Long learnerId) {
    var channel = new Channel(courseId, learnerId);
    var emitter = new SseEmitter(90_000L);
    subscribers.compute(
        channel,
        (key, existing) -> {
          var streams = existing == null ? ConcurrentHashMap.<SseEmitter>newKeySet() : existing;
          streams.add(emitter);
          return streams;
        });
    Runnable remove =
        () ->
            subscribers.computeIfPresent(
                channel,
                (key, streams) -> {
                  streams.remove(emitter);
                  return streams.isEmpty() ? null : streams;
                });
    emitter.onCompletion(remove);
    emitter.onTimeout(remove);
    emitter.onError(error -> remove.run());
    try {
      emitter.send(SseEmitter.event().comment("connected").reconnectTime(2000));
    } catch (IOException | IllegalStateException e) {
      remove.run();
      emitter.completeWithError(e);
    }
    return emitter;
  }

  @TransactionalEventListener
  public void afterCommit(Change change) {
    signal(new Channel(change.courseId(), null));
    signal(new Channel(change.courseId(), change.learnerId()));
  }

  private void signal(Channel channel) {
    for (var emitter : subscribers.getOrDefault(channel, Set.of())) {
      try {
        emitter.send(SseEmitter.event().name("progress").data("changed"));
      } catch (IOException | IllegalStateException e) {
        emitter.completeWithError(e);
      }
    }
  }
}
