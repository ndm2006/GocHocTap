CREATE TABLE push_outbox (
  notification_id TEXT NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  subscription_id TEXT NOT NULL REFERENCES push_subscription(id) ON DELETE CASCADE,
  available_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (notification_id, subscription_id)
) STRICT;

CREATE INDEX push_outbox_available ON push_outbox (available_at);
CREATE INDEX push_subscriptions_user ON push_subscription (user_id);

CREATE TRIGGER enqueue_web_push AFTER INSERT ON notifications
BEGIN
  INSERT INTO push_outbox (notification_id, subscription_id, available_at)
  SELECT NEW.id, id, unixepoch() FROM push_subscription WHERE user_id=NEW.user_id;
END;
