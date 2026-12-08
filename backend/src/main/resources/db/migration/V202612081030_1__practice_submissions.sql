ALTER TABLE lessons ADD COLUMN accepts_practice_submission BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE lessons SET accepts_practice_submission = TRUE
WHERE id IN (
    SELECT DISTINCT ON (m.course_id) l.id
    FROM lesson_tests t JOIN modules m ON m.course_id = t.course_id
    JOIN lessons l ON l.module_id = m.id
    WHERE t.guest_practice AND l.lesson_type = 'blog'
    ORDER BY m.course_id, m."order" DESC, l."order" DESC
);

CREATE TABLE practice_submissions (
    lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    work TEXT NOT NULL CHECK (length(btrim(work)) BETWEEN 1 AND 6000),
    feedback TEXT CHECK (feedback IS NULL OR length(btrim(feedback)) BETWEEN 1 AND 3000),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reviewed_at TIMESTAMPTZ,
    PRIMARY KEY (lesson_id, user_id)
);
