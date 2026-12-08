"""Load the shared sample roster into a PostgreSQL database with the current catalogue."""

import json
from pathlib import Path
import subprocess
import sys


def main():
    root = Path(__file__).resolve().parents[2]
    fixture = json.loads((root / "frontend/sample-learners.json").read_text(encoding="utf-8"))
    data = json.dumps(fixture, ensure_ascii=True)
    if "$fixture$" in data:
        raise ValueError("Unexpected SQL delimiter in the fixture")

    sql = """
BEGIN;
CREATE TEMP TABLE sample_roster ON COMMIT DROP AS
SELECT 'learner-' || row_number || '@gochoctap.invalid' AS email,
       'sample_learner_' || row_number AS username,
       item->>'name' AS display_name,
       c.id AS course_id,
       c.requires_approval,
       (item->>'completed')::integer AS completed,
       (item->>'correct')::integer AS correct,
       now() - make_interval(days => (item->>'daysAgo')::integer) AS activity_at
FROM jsonb_array_elements($fixture$__FIXTURE__$fixture$::jsonb)
     WITH ORDINALITY AS records(item, row_number)
LEFT JOIN courses c ON c.sample_catalog_position = (item->>'course')::integer;

DO $check$
BEGIN
    IF EXISTS (SELECT FROM sample_roster WHERE course_id IS NULL) THEN
        RAISE EXCEPTION 'Load the sample course catalogue before importing learners';
    END IF;
    IF EXISTS (
        SELECT FROM sample_roster s JOIN users u ON u.email = s.email
        WHERE u.google_subject IS NOT NULL OR u.username <> s.username
    ) THEN
        RAISE EXCEPTION 'A sample email already belongs to another account';
    END IF;
END
$check$;

-- Seed only new fixture identities. Re-running keeps their original records and timestamps.
CREATE TEMP TABLE new_sample_users ON COMMIT DROP AS
WITH inserted AS (
    INSERT INTO users (email, username, display_name, created_at)
    SELECT email, username, display_name, now() - interval '28 days' FROM sample_roster
    ON CONFLICT (email) DO NOTHING
    RETURNING id, email
)
SELECT s.*, i.id AS user_id FROM sample_roster s JOIN inserted i USING (email);

INSERT INTO user_role (user_id, role_name)
SELECT user_id, 'student' FROM new_sample_users;

INSERT INTO enrollments (user_id, course_id, created_at)
SELECT user_id, course_id, now() - interval '28 days'
FROM new_sample_users WHERE requires_approval;

INSERT INTO lesson_completions (user_id, lesson_id, created_at)
SELECT s.user_id, ordered.id, s.activity_at
FROM new_sample_users s
CROSS JOIN LATERAL (
    SELECT l.id FROM modules m JOIN lessons l ON l.module_id = m.id
    WHERE m.course_id = s.course_id AND l.lesson_type <> 'test'
    ORDER BY m."order", l."order", l.id LIMIT s.completed
) ordered;

INSERT INTO test_sessions (
    user_id, test_id, started_at, submitted_at, is_done, score,
    correct_count, total_questions, question_results, created_at
)
SELECT s.user_id, t.id, s.activity_at - interval '3 minutes', s.activity_at, true,
       100.0 * result.correct_count / result.total, result.correct_count,
       result.total, result.details, s.activity_at - interval '3 minutes'
FROM new_sample_users s
JOIN LATERAL (
    SELECT lt.id FROM lesson_tests lt JOIN lessons l ON l.id = lt.id
    JOIN modules m ON m.id = l.module_id
    WHERE m.course_id = s.course_id
    ORDER BY m."order", l."order", l.id LIMIT 1
) t ON s.correct IS NOT NULL
CROSS JOIN LATERAL (
    SELECT count(*) AS total, least(s.correct, count(*)) AS correct_count,
           jsonb_agg(jsonb_build_object(
               'statement', q.statement, 'choices', q.choices, 'correctChoice', q.correct_choice,
               'selectedChoice', CASE WHEN q.position <= s.correct THEN q.correct_choice
                   ELSE (q.correct_choice + 1) % jsonb_array_length(q.choices) END
           ) ORDER BY q.position) AS details
    FROM (
        SELECT tq.*, row_number() OVER (ORDER BY tq."order", tq.question_id) AS position
        FROM test_question tq WHERE tq.test_id = t.id
    ) q
) result
WHERE result.total > 0;

SELECT count(*) AS inserted_sample_learners FROM new_sample_users;
COMMIT;
""".replace("__FIXTURE__", data)

    psql = sys.argv[1] if len(sys.argv) > 1 else "psql"
    subprocess.run(
        [psql, "-X", "-v", "ON_ERROR_STOP=1", *sys.argv[2:]],
        input=sql.encode("ascii"),
        check=True,
    )


if __name__ == "__main__":
    main()
