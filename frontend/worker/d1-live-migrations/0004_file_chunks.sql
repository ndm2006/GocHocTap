CREATE TABLE file_chunks (
  file_id TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  content BLOB NOT NULL,
  PRIMARY KEY (file_id, position)
) STRICT;

CREATE INDEX course_resources_file ON course_resources (file_id);
CREATE INDEX lesson_resources_file ON lesson_resources (file_id);
