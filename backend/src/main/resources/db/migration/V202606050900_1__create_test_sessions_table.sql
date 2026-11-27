CREATE TABLE test_sessions (
    id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    test_id BIGINT NOT NULL REFERENCES lesson_tests(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    is_done BOOLEAN NOT NULL DEFAULT FALSE,
    score DOUBLE PRECISION,
    correct_count INTEGER,
    total_questions INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_test_sessions_user_test UNIQUE (user_id, test_id),
    CHECK (
      (NOT is_done AND submitted_at IS NULL AND score IS NULL AND correct_count IS NULL AND total_questions IS NULL)
      OR
      (is_done AND submitted_at IS NOT NULL AND score IS NOT NULL AND correct_count IS NOT NULL
       AND total_questions IS NOT NULL AND total_questions > 0
       AND correct_count BETWEEN 0 AND total_questions AND score BETWEEN 0 AND 100)
    )
);

CREATE INDEX idx_test_sessions_test_id ON test_sessions(test_id);

CREATE TRIGGER trg_test_sessions_updated_at
    BEFORE UPDATE ON test_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
