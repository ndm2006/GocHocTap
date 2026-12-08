CREATE TABLE class_sections (
    id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(120) NOT NULL CHECK (length(btrim(title)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_class_sections_course_title ON class_sections (course_id, lower(title));

CREATE TABLE class_section_members (
    section_id BIGINT NOT NULL REFERENCES class_sections(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (section_id, user_id)
);

CREATE INDEX ix_class_section_members_user ON class_section_members (user_id);
CREATE INDEX ix_lesson_completions_lesson_user ON lesson_completions (lesson_id, user_id);
CREATE INDEX ix_enrollments_course_user ON enrollments (course_id, user_id);
