CREATE TABLE files (
    id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    provider_value TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL,
    original_name TEXT NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_files_author_id ON files (author_id);
CREATE TRIGGER tr_files_updated_at BEFORE UPDATE ON files
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE course_resources (
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    file_id BIGINT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (course_id, file_id)
);

CREATE INDEX idx_course_resources_file_id ON course_resources (file_id);
CREATE TRIGGER trg_course_resources_updated_at BEFORE UPDATE ON course_resources
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE lesson_resources (
    lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    file_id BIGINT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (lesson_id, file_id)
);

CREATE INDEX idx_lesson_resources_file_id ON lesson_resources (file_id);
CREATE TRIGGER trg_lesson_resources_updated_at BEFORE UPDATE ON lesson_resources
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE courses ADD COLUMN thumbnail_file_id BIGINT UNIQUE REFERENCES files(id) ON DELETE SET NULL;
