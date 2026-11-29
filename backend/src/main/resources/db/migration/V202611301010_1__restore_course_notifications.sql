CREATE TABLE announcements (
    id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER tr_announcements_updated_at BEFORE UPDATE ON announcements
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE INDEX idx_announcements_course_created ON announcements (course_id, created_at DESC);

CREATE TABLE notifications (
    id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id BIGINT REFERENCES lessons(id) ON DELETE CASCADE,
    announcement_id BIGINT REFERENCES announcements(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('ANNOUNCEMENT', 'LESSON', 'APPROVED', 'REJECTED')),
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at TIMESTAMPTZ
);

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC, id DESC);
CREATE INDEX idx_notifications_course ON notifications (course_id);
CREATE INDEX idx_notifications_lesson ON notifications (lesson_id) WHERE lesson_id IS NOT NULL;
CREATE INDEX idx_notifications_announcement
    ON notifications (announcement_id) WHERE announcement_id IS NOT NULL;

CREATE TABLE push_subscription (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint VARCHAR(2048) NOT NULL UNIQUE,
    p256dh VARCHAR(100) NOT NULL,
    auth VARCHAR(32) NOT NULL,
    user_agent VARCHAR(512) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_push_subscription_user ON push_subscription (user_id);
ALTER TABLE users ADD COLUMN push_prompt_after TIMESTAMPTZ;

ALTER TABLE lessons ADD COLUMN new_lesson_notification_sent BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE lessons ALTER COLUMN new_lesson_notification_sent SET DEFAULT FALSE;
