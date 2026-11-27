CREATE TABLE lesson_blogs (
  id         BIGINT PRIMARY KEY,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TRIGGER trg_lesson_blogs_updated_at
  BEFORE UPDATE ON lesson_blogs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


CREATE TABLE lesson_tests (
  id         BIGINT PRIMARY KEY,
  statement  TEXT NOT NULL,
  course_id  BIGINT NOT NULL UNIQUE REFERENCES courses(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TRIGGER trg_lesson_tests_updated_at
  BEFORE UPDATE ON lesson_tests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
