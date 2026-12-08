ALTER TABLE courses ADD COLUMN suggested_level varchar(20)
  CHECK (suggested_level IN ('beginner', 'intermediate', 'advanced'));
ALTER TABLE courses ADD COLUMN estimated_minutes integer CHECK (estimated_minutes > 0);
ALTER TABLE lessons ADD COLUMN practice_due_at timestamptz;
ALTER TABLE notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check
  CHECK (kind IN ('ANNOUNCEMENT', 'LESSON', 'APPROVED', 'REJECTED', 'DEADLINE'));
CREATE INDEX practice_submissions_pending_idx ON practice_submissions (lesson_id, submitted_at)
  WHERE reviewed_at IS NULL;
ALTER TABLE lessons ADD COLUMN self_checks jsonb;
UPDATE courses SET suggested_level = 'beginner', estimated_minutes = 90
  WHERE sample_catalog_position IS NOT NULL AND title = 'Quản lý chi tiêu bằng bảng tính';
UPDATE courses SET suggested_level = 'beginner', estimated_minutes = 120
  WHERE sample_catalog_position IS NOT NULL AND title = 'Làm quen với HTML và trang web';
UPDATE lessons l SET self_checks = '[
  {"prompt":"Khi nhập số tiền vào bảng tính, nên nhập như thế nào?","options":["360000 dưới dạng số","360.000 đồng dưới dạng chữ","Gộp cả số tiền và tên khoản chi trong một ô"],"correct":0,"explanation":"Nhập số 360000 để SUM và SUMIF tính được. Hãy dùng định dạng tiền tệ để hiển thị đơn vị đồng."},
  {"prompt":"Một khoản ăn uống 360.000 đồng trên tổng chi 1.200.000 đồng chiếm bao nhiêu?","options":["25%","30%","36%"],"correct":1,"explanation":"Lấy khoản chi chia cho tổng chi cùng kỳ, rồi đổi sang phần trăm. 360.000 ÷ 1.200.000 = 0,3, tương đương 30%."}
]'::jsonb FROM modules m JOIN courses c ON m.course_id = c.id
WHERE l.module_id = m.id AND c.sample_catalog_position IS NOT NULL
  AND c.title = 'Quản lý chi tiêu bằng bảng tính' AND l.title = 'Tạo bảng chi tiêu một tuần';
