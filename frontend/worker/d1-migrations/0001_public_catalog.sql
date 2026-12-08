CREATE TABLE public_courses (
  id TEXT PRIMARY KEY NOT NULL,
  title_key TEXT NOT NULL,
  instructor_key TEXT NOT NULL,
  requires_approval INTEGER NOT NULL CHECK (requires_approval IN (0, 1)),
  position INTEGER NOT NULL,
  body TEXT NOT NULL CHECK (json_valid(body))
) STRICT;

CREATE INDEX public_courses_by_position ON public_courses (position);
CREATE INDEX public_courses_by_access ON public_courses (requires_approval, position);

CREATE TABLE public_responses (
  path TEXT PRIMARY KEY NOT NULL,
  body TEXT NOT NULL CHECK (json_valid(body))
) STRICT;

CREATE TABLE public_practice_answers (
  test_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  answer_index INTEGER NOT NULL CHECK (answer_index >= 0),
  PRIMARY KEY (test_id, question_id)
) STRICT;

CREATE TABLE public_bundled_files (
  path TEXT PRIMARY KEY NOT NULL,
  asset_path TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL
) STRICT;
