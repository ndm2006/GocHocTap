ALTER TABLE public_practice_answers ADD COLUMN choice_count INTEGER NOT NULL DEFAULT 4 CHECK (choice_count > answer_index);
