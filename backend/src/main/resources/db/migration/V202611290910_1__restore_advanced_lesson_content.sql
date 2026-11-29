ALTER TYPE lesson_type ADD VALUE 'video';

ALTER TABLE lesson_blogs ADD COLUMN rich_text BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TYPE video_provider AS ENUM ('youtube', 'vimeo');

-- 2. Create casts for video provider mapping
CREATE CAST (varchar AS video_provider) WITH INOUT AS IMPLICIT;
CREATE CAST (video_provider AS varchar) WITH INOUT AS IMPLICIT;
CREATE CAST (text AS video_provider) WITH INOUT AS IMPLICIT;
CREATE CAST (video_provider AS text) WITH INOUT AS IMPLICIT;

-- 3. Create lesson_videos table
CREATE TABLE lesson_videos (
  id             BIGINT PRIMARY KEY,
  provider       video_provider NOT NULL,
  provider_value TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TRIGGER trg_lesson_videos_updated_at
  BEFORE UPDATE ON lesson_videos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
