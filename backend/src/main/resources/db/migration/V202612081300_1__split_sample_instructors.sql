INSERT INTO users (email, display_name) VALUES
    ('catalog-a@gochoctap.invalid', 'Giảng viên A'),
    ('catalog-b@gochoctap.invalid', 'Giảng viên B'),
    ('catalog-c@gochoctap.invalid', 'Giảng viên C')
ON CONFLICT (email) DO NOTHING;

WITH instructor_courses (email, positions) AS (
    VALUES ('catalog-a@gochoctap.invalid', ARRAY[1, 2, 4, 10]),
           ('catalog-b@gochoctap.invalid', ARRAY[3, 8, 9, 11]),
           ('catalog-c@gochoctap.invalid', ARRAY[5, 6, 7, 12])
)
UPDATE courses c
SET author_id = instructor.id
FROM instructor_courses mapping
JOIN users instructor ON instructor.email = mapping.email
WHERE c.sample_catalog_position = ANY (mapping.positions)
  AND c.author_id = (SELECT id FROM users WHERE email = 'catalog@gochoctap.invalid');

UPDATE files f
SET author_id = c.author_id
FROM courses c
WHERE c.sample_catalog_position = 1
  AND f.provider = 'bundled'
  AND f.provider_value = 'bang-chi-tieu-mau.csv'
  AND f.author_id = (SELECT id FROM users WHERE email = 'catalog@gochoctap.invalid');
