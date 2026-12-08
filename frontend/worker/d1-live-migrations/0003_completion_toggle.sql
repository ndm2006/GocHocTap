CREATE VIEW completion_toggles AS SELECT user_id, lesson_id, created_at FROM lesson_completions WHERE 0;

CREATE TRIGGER toggle_completion INSTEAD OF INSERT ON completion_toggles
BEGIN
  DELETE FROM lesson_completions WHERE user_id=NEW.user_id AND lesson_id=NEW.lesson_id;
  INSERT INTO lesson_completions (user_id, lesson_id, created_at)
  SELECT NEW.user_id, NEW.lesson_id, NEW.created_at WHERE changes()=0;
END;
