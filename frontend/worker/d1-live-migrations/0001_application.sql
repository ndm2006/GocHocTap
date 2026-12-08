-- Relational application data. Snowflake identifiers use TEXT for lossless JS reads.
CREATE TABLE users (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "google_subject" TEXT,
  "display_name" TEXT NOT NULL,
  "avatar_url" TEXT,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "username" TEXT NOT NULL,
  "push_prompt_after" TEXT,
  PRIMARY KEY (id),
  UNIQUE (email),
  UNIQUE (google_subject),
  UNIQUE (username)
) STRICT;

CREATE TABLE roles (
  "name" TEXT NOT NULL,
  "permissions" INTEGER NOT NULL,
  "description" TEXT,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  PRIMARY KEY (name)
) STRICT;

CREATE TABLE user_role (
  "user_id" TEXT NOT NULL,
  "role_name" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (role_name) REFERENCES roles(name) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_name),
  UNIQUE (user_id)
) STRICT;

CREATE TABLE files (
  "id" TEXT NOT NULL,
  "author_id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "provider_value" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "original_name" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  UNIQUE (provider_value),
  CHECK (size_bytes > 0)
) STRICT;

CREATE TABLE courses (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "is_published" INTEGER NOT NULL CHECK ("is_published" IN (0,1)),
  "author_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "chapter_number" INTEGER,
  "short_title" TEXT,
  "source_url" TEXT,
  "learning_objectives" TEXT,
  "thumbnail_file_id" TEXT,
  "requires_approval" INTEGER NOT NULL CHECK ("requires_approval" IN (0,1)),
  "sample_catalog_position" INTEGER,
  "suggested_level" TEXT,
  "estimated_minutes" INTEGER,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (thumbnail_file_id) REFERENCES files(id) ON DELETE SET NULL,
  PRIMARY KEY (id),
  UNIQUE (chapter_number),
  UNIQUE (sample_catalog_position),
  UNIQUE (thumbnail_file_id),
  CHECK (chapter_number BETWEEN 1 AND 12),
  CHECK (suggested_level IN ('beginner','intermediate','advanced')),
  CHECK (estimated_minutes > 0),
  CHECK (sample_catalog_position > 0)
) STRICT;

CREATE TABLE modules (
  "id" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "order" INTEGER NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  UNIQUE (course_id, "order")
) STRICT;

CREATE TABLE lessons (
  "id" TEXT NOT NULL,
  "module_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "lesson_type" TEXT NOT NULL,
  "order" INTEGER NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "new_lesson_notification_sent" INTEGER NOT NULL CHECK ("new_lesson_notification_sent" IN (0,1)),
  "accepts_practice_submission" INTEGER NOT NULL CHECK ("accepts_practice_submission" IN (0,1)),
  "practice_due_at" TEXT,
  "self_checks" TEXT,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  UNIQUE (module_id, "order"),
  CHECK (lesson_type IN ('blog','video','test')),
  CHECK (self_checks IS NULL OR (json_valid(self_checks) AND json_type(self_checks) = 'array'))
) STRICT;

CREATE TABLE lesson_blogs (
  "id" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "rich_text" INTEGER NOT NULL CHECK ("rich_text" IN (0,1)),
  FOREIGN KEY (id) REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (id)
) STRICT;

CREATE TABLE lesson_videos (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "provider_value" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (id) REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (id)
) STRICT;

CREATE TABLE lesson_tests (
  "id" TEXT NOT NULL,
  "statement" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "guest_practice" INTEGER NOT NULL CHECK ("guest_practice" IN (0,1)),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (id) REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  UNIQUE (course_id)
) STRICT;

CREATE TABLE course_resources (
  "course_id" TEXT NOT NULL,
  "file_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
  PRIMARY KEY (course_id, file_id)
) STRICT;

CREATE TABLE lesson_resources (
  "lesson_id" TEXT NOT NULL,
  "file_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, file_id)
) STRICT;

CREATE TABLE class_sections (
  "id" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  CHECK (length(trim(title)) > 0)
) STRICT;

CREATE TABLE class_section_members (
  "section_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  FOREIGN KEY (section_id) REFERENCES class_sections(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (section_id, user_id)
) STRICT;

CREATE TABLE enrollments (
  "user_id" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, course_id)
) STRICT;

CREATE TABLE course_access_requests (
  "user_id" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "rejected" INTEGER NOT NULL CHECK ("rejected" IN (0,1)),
  "created_at" TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, course_id)
) STRICT;

CREATE TABLE lesson_completions (
  "user_id" TEXT NOT NULL,
  "lesson_id" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, lesson_id)
) STRICT;

CREATE TABLE test_question (
  "question_id" TEXT NOT NULL,
  "test_id" TEXT NOT NULL,
  "statement" TEXT NOT NULL,
  "choices" TEXT NOT NULL,
  "correct_choice" INTEGER NOT NULL,
  "order" INTEGER NOT NULL,
  FOREIGN KEY (test_id) REFERENCES lesson_tests(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id),
  UNIQUE (test_id, "order"),
  CHECK (json_valid(choices) AND json_type(choices) = 'array' AND json_array_length(choices) BETWEEN 2 AND 10),
  CHECK (correct_choice >= 0 AND correct_choice < json_array_length(choices))
) STRICT;

CREATE TABLE test_sessions (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "test_id" TEXT NOT NULL,
  "started_at" TEXT NOT NULL,
  "submitted_at" TEXT,
  "is_done" INTEGER NOT NULL CHECK ("is_done" IN (0,1)),
  "score" REAL,
  "correct_count" INTEGER,
  "total_questions" INTEGER,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "question_results" TEXT,
  FOREIGN KEY (test_id) REFERENCES lesson_tests(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  UNIQUE (user_id, test_id),
  CHECK ((is_done = 0 AND submitted_at IS NULL AND score IS NULL AND correct_count IS NULL AND total_questions IS NULL) OR (is_done = 1 AND submitted_at IS NOT NULL AND score IS NOT NULL AND correct_count IS NOT NULL AND total_questions IS NOT NULL AND total_questions > 0 AND correct_count BETWEEN 0 AND total_questions AND score BETWEEN 0 AND 100))
) STRICT;

CREATE TABLE announcements (
  "id" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "author_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (id)
) STRICT;

CREATE TABLE notifications (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "course_id" TEXT NOT NULL,
  "lesson_id" TEXT,
  "announcement_id" TEXT,
  "kind" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "read_at" TEXT,
  FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  CHECK (kind IN ('ANNOUNCEMENT','LESSON','APPROVED','REJECTED','DEADLINE'))
) STRICT;

CREATE TABLE practice_submissions (
  "lesson_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "work" TEXT NOT NULL,
  "feedback" TEXT,
  "submitted_at" TEXT NOT NULL,
  "reviewed_at" TEXT,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, user_id),
  CHECK (length(trim(work)) BETWEEN 1 AND 6000),
  CHECK (feedback IS NULL OR length(trim(feedback)) BETWEEN 1 AND 3000)
) STRICT;

CREATE TABLE push_subscription (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "endpoint" TEXT NOT NULL,
  "p256dh" TEXT NOT NULL,
  "auth" TEXT NOT NULL,
  "user_agent" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (id),
  UNIQUE (endpoint)
) STRICT;

CREATE TABLE role_audit (
  "id" TEXT NOT NULL,
  "actor_name" TEXT NOT NULL,
  "target_name" TEXT NOT NULL,
  "previous_roles" TEXT NOT NULL,
  "next_role" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  PRIMARY KEY (id)
) STRICT;

CREATE INDEX courses_author ON courses (author_id);
CREATE INDEX enrollments_course ON enrollments (course_id, user_id);
CREATE INDEX access_requests_course ON course_access_requests (course_id, rejected);
CREATE INDEX completions_lesson ON lesson_completions (lesson_id, user_id);
CREATE INDEX test_sessions_test ON test_sessions (test_id);
CREATE INDEX announcements_course ON announcements (course_id, created_at DESC);
CREATE INDEX notifications_user ON notifications (user_id, read_at, created_at DESC);
CREATE INDEX practice_submissions_user ON practice_submissions (user_id, submitted_at);
CREATE INDEX role_audit_created ON role_audit (created_at DESC);
