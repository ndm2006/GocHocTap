CREATE TABLE test_question (
    question_id BIGINT PRIMARY KEY DEFAULT generate_snowflake_id(),
    test_id BIGINT NOT NULL REFERENCES lesson_tests(id) ON DELETE CASCADE,
    statement TEXT NOT NULL,
    choices JSONB NOT NULL,
    correct_choice INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    CONSTRAINT uq_test_question_order UNIQUE (test_id, "order") DEFERRABLE INITIALLY DEFERRED,
    CHECK (jsonb_typeof(choices) = 'array'),
    CHECK (jsonb_array_length(choices) BETWEEN 2 AND 10),
    CHECK (correct_choice >= 0 AND correct_choice < jsonb_array_length(choices))
);
