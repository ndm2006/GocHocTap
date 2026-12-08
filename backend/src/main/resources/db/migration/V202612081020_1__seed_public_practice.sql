ALTER TABLE lesson_tests ADD COLUMN guest_practice BOOLEAN NOT NULL DEFAULT FALSE;

SELECT set_config('gochoctap.teacher_emails', $setting$ ${teacherEmails} $setting$, true);

DO $seed$
DECLARE
    teacher_email TEXT := lower(btrim(split_part(current_setting('gochoctap.teacher_emails'), ',', 1)));
    teacher_id BIGINT;
    course_id BIGINT;
    module_id BIGINT;
    lesson_id BIGINT;
    quiz_id BIGINT;
    module_order INTEGER;
    lesson_order INTEGER;
    question_order INTEGER;
    course_data JSONB;
    module_data JSONB;
    lesson_data JSONB;
    question_data JSONB;
    catalog CONSTANT JSONB := $catalog$
[
  {
    "title": "Quản lý chi tiêu bằng bảng tính",
    "shortTitle": "Chi tiêu bằng bảng tính",
    "description": "Dành cho người mới · 40 phút. Lập bảng chi tiêu, kiểm tra số liệu, vẽ biểu đồ và giải thích một quyết định ngân sách.",
    "requiresApproval": false,
    "objectives": [
      "Làm sạch bảng dữ liệu",
      "Tổng hợp theo nhóm với SUMIF",
      "Giải thích một điều chỉnh dựa trên biểu đồ"
    ],
    "modules": [
      {
        "title": "Chuẩn bị và kiểm tra dữ liệu",
        "lessons": [
          {
            "title": "Tạo bảng chi tiêu một tuần",
            "content": "### Sản phẩm bạn sẽ làm\nMột bảng tính có nhật ký chi tiêu, bảng tổng hợp và một biểu đồ. Dùng LibreOffice Calc, Excel hoặc Google Sheets.\n\n### Nhập dữ liệu\nTải CSV mẫu hoặc nhập bảng dưới đây. Mỗi dòng là một khoản chi. Cột số tiền chứa số nguyên theo đơn vị đồng.\n[Tải bảng chi tiêu mẫu CSV](/materials/chi-tieu-mau.csv)\n\n| Ngày | Khoản chi | Nhóm | Số tiền |\n|---|---|---|---:|\n| 05/01 | Bữa trưa | Ăn uống | 35000 |\n| 06/01 | Xe buýt | Đi lại | 10000 |\n| 07/01 | Sổ tay | Học tập | 35000 |\n| 08/01 | Bữa sáng | Ăn uống | 25000 |\n| 09/01 | Vé xe | Đi lại | 15000 |\n\n### Thử và tự kiểm tra\nLọc nhóm Đi lại. Bảng còn hai khoản, tổng 25.000 đồng. Nếu một dòng bị thiếu, kiểm tra tên nhóm có khoảng trắng thừa hay khác dấu. Bỏ bộ lọc trước khi sang bài sau.\n\n### Nguồn đọc thêm\n[LibreOffice · Làm quen với Calc](https://books.libreoffice.org/en/GS262/GS26203-GettingStartedWithCalc.html)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập."
          },
          {
            "title": "Tính tổng theo nhóm",
            "content": "### Tách nhật ký và bảng tổng hợp\nGiữ nhật ký ở cột A–D. Đặt tên nhóm ở cột F và tính tổng nhóm tại G. Công thức tham chiếu tên nhóm để kéo xuống cho các dòng còn lại.\n\n```text\n=SUM(D2:D6)\n=SUMIF($C$2:$C$6,F2,$D$2:$D$6)\n```\n\n### Đối chiếu trước khi vẽ biểu đồ\nTổng toàn tuần phải bằng 120.000 đồng. Tổng ba nhóm lần lượt là 60.000, 25.000 và 35.000 đồng. Tùy thiết lập vùng, ứng dụng có thể dùng dấu chấm phẩy để ngăn cách đối số.\n\n### Thực hành\nThêm một khoản Đi lại 10.000 đồng ở dòng 7. Mở rộng cả hai vùng của SUMIF đến dòng 7. Tổng Đi lại là 35.000 đồng, tổng tuần là 130.000 đồng. Nếu chỉ mở rộng một vùng, sửa công thức rồi kiểm tra lại.\n\n### Nguồn đọc thêm\n[LibreOffice · Công thức và bảng dữ liệu trong Calc](https://books.libreoffice.org/en/GS262/GS26203-GettingStartedWithCalc.html)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập."
          }
        ]
      },
      {
        "title": "Trực quan hóa và quyết định",
        "lessons": [
          {
            "title": "Đọc biểu đồ và điều chỉnh ngân sách",
            "content": "### Tạo biểu đồ\nQuay về dữ liệu gốc 120.000 đồng. Chọn bảng tổng hợp ba nhóm, chèn biểu đồ cột và ghi đơn vị đồng trên trục giá trị. Bắt đầu trục ở 0 để chiều cao các cột phản ánh đúng tỷ lệ.\n\n```chart\nChi tiêu gốc theo nhóm (đồng)\nĂn uống|60000\nĐi lại|25000\nHọc tập|35000\n```\n\n### Bài thực hành cuối khóa\nGiả sử giới hạn tuần là 110.000 đồng. Giữ nguyên chi phí đi lại và học tập. Chọn một khoản ăn uống có thể giảm, tạo cột số liệu “Sau điều chỉnh” và cập nhật biểu đồ.\n\n### Kiểm tra sản phẩm\n- Tổng dự kiến sau điều chỉnh bằng 110.000 đồng hoặc thấp hơn.\n- Bảng và biểu đồ khớp nhau.\n- Viết hai câu giải thích khoản thay đổi và lý do chọn khoản đó.\n\n### Lời giải mẫu\nGiảm bữa trưa từ 35.000 xuống 25.000 đồng. Khi đó nhóm Ăn uống còn 50.000 đồng và tổng tuần còn đúng 110.000 đồng. Đây là số liệu thực hành.\n\n### Nguồn đọc thêm\n[OpenStax · Dùng biểu đồ cột để so sánh nhóm](https://openstax.org/books/introductory-statistics/pages/2-chapter-review)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Bộ lọc Đi lại chỉ còn một dòng trong dữ liệu gốc. Bạn nên kiểm tra gì trước?",
        "choices": [
          "Đổi loại biểu đồ",
          "Kiểm tra nhãn nhóm của từng dòng",
          "Đổi đơn vị của toàn bộ bảng"
        ],
        "correctChoice": 1
      },
      {
        "statement": "Vì sao cả vùng nhóm và vùng số tiền đều phải mở rộng khi thêm khoản chi ở dòng 7?",
        "choices": [
          "Để điều kiện và số tiền bao phủ cùng các khoản chi",
          "Để đổi cách định dạng tiền tệ",
          "Để sắp xếp các nhóm theo bảng chữ cái"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Từ tổng 120.000 đồng, phương án nào đạt giới hạn 110.000 đồng?",
        "choices": [
          "Đổi tên nhóm Ăn uống",
          "Tăng quỹ Đi lại 10.000 đồng",
          "Giảm một khoản ăn uống 10.000 đồng"
        ],
        "correctChoice": 2
      },
      {
        "statement": "Biểu đồ cho thấy nhóm Ăn uống 60.000 đồng và Đi lại 25.000 đồng. Chênh lệch bao nhiêu?",
        "choices": [
          "25.000 đồng",
          "35.000 đồng",
          "85.000 đồng"
        ],
        "correctChoice": 1
      }
    ],
    "sourceUrl": "https://books.libreoffice.org/en/GS262/GS26203-GettingStartedWithCalc.html"
  },
  {
    "title": "Làm quen với HTML và trang web",
    "shortTitle": "HTML cơ bản",
    "description": "Dành cho người mới · 45 phút. Tạo trang giới thiệu một câu lạc bộ, kiểm tra cấu trúc và thử điều hướng bằng bàn phím.",
    "requiresApproval": false,
    "objectives": [
      "Viết tài liệu HTML có cấu trúc",
      "Đặt liên kết và văn bản thay thế",
      "Tự kiểm tra trang trên trình duyệt"
    ],
    "modules": [
      {
        "title": "Tạo trang từ một tệp trống",
        "lessons": [
          {
            "title": "Tạo tài liệu HTML và mở trong trình duyệt",
            "content": "### Sản phẩm bạn sẽ làm\nMột trang giới thiệu câu lạc bộ với mô tả, lịch sinh hoạt và liên kết đăng ký thử. Chỉ cần trình soạn thảo văn bản và trình duyệt.\n\n```html\n<!doctype html>\n<html lang=\"vi\">\n  <head>\n    <meta charset=\"utf-8\">\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n    <title>Câu lạc bộ Đọc sách</title>\n  </head>\n  <body>\n    <main>\n      <h1>Câu lạc bộ Đọc sách</h1>\n      <p>Mỗi tháng chọn một cuốn sách để thảo luận.</p>\n    </main>\n  </body>\n</html>\n```\n\n### Thử trong trình duyệt\nLưu thành index.html rồi mở tệp. Đổi nội dung thẻ title, tải lại và quan sát tên tab. Đổi h1 rồi tải lại để thấy tiêu đề hiện trên trang thay đổi ở đâu.\n\n### Nguồn đọc thêm\n[MDN · Tổ chức nội dung với HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập."
          },
          {
            "title": "Đặt tiêu đề, danh sách và liên kết có ý nghĩa",
            "content": "### Chia trang thành phần\nThêm hai mục h2 “Lịch sinh hoạt” và “Liên hệ”. Dưới lịch sinh hoạt, thêm ul chứa hai li. Dưới mục liên hệ, tạo liên kết nội trang từ phần đầu trang đến id=\"lien-he\".\n\n```html\n<a href=\"#lien-he\">Xem cách liên hệ câu lạc bộ</a>\n<h2 id=\"lien-he\">Liên hệ</h2>\n<p>Gặp ban tổ chức tại thư viện sau buổi sinh hoạt.</p>\n```\n\n### Thực hành\nDùng phím Tab để lấy tiêu điểm vào liên kết, rồi Enter để mở mục cần đến. Đọc riêng nội dung của liên kết và kiểm tra bạn có đoán được nó dẫn đến đâu.\n\n### Nguồn đọc thêm\n[MDN · Tạo liên kết](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Creating_links)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập."
          }
        ]
      },
      {
        "title": "Kiểm tra và bàn giao",
        "lessons": [
          {
            "title": "Rà trang bằng bàn phím và màn hình hẹp",
            "content": "### Bài thực hành cuối khóa\nHoàn thiện trang với một h1, hai mục h2, danh sách lịch và một liên kết nội trang. Nếu tự chụp ảnh phù hợp, thêm ảnh cùng thư mục và mô tả alt ngắn về thông tin ảnh truyền đạt. Có thể bỏ ảnh nếu trang vẫn đủ nội dung.\n\n### Kiểm tra sản phẩm\n- Tiêu đề tab và tiêu đề trang đúng vai trò.\n- Liên kết bằng phím Tab và Enter đưa tới phần Liên hệ.\n- Thu hẹp cửa sổ trình duyệt. Nội dung vẫn đọc được và không cần kéo ngang.\n- Tắt ảnh hoặc đổi tạm tên tệp ảnh. Thông tin cần thiết vẫn có trên trang.\n\n### Nâng cấp trong 10 phút\nTạo tệp lich.html riêng và liên kết từ index.html. Kiểm tra đường dẫn tương đối hoạt động khi di chuyển cả thư mục sang vị trí khác.\n\n### Nguồn đọc thêm\n[MDN · Tổ chức nội dung với HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập."
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Bạn muốn đổi nội dung hiển thị trên tab trình duyệt. Sửa phần tử nào?",
        "choices": [
          "title",
          "h1",
          "main"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Đích của liên kết href=\"#lien-he\" cần có thuộc tính nào?",
        "choices": [
          "class=\"lien-he\"",
          "alt=\"lien-he\"",
          "id=\"lien-he\""
        ],
        "correctChoice": 2
      },
      {
        "statement": "Cách tổ chức đúng cho tên câu lạc bộ và hai mục chính là gì?",
        "choices": [
          "Dùng h2 cho tất cả",
          "Dùng h1 cho tên trang, h2 cho hai mục",
          "Dùng p và b để tạo ba tiêu đề"
        ],
        "correctChoice": 1
      },
      {
        "statement": "Thao tác nào kiểm tra người dùng bàn phím mở được liên kết?",
        "choices": [
          "Bấm đúp chuột",
          "Thu nhỏ phông chữ",
          "Dùng Tab đến liên kết rồi nhấn Enter"
        ],
        "correctChoice": 2
      }
    ],
    "sourceUrl": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content"
  }
]
$catalog$::JSONB;
BEGIN
    SELECT id INTO teacher_id FROM users WHERE email = teacher_email;
    IF teacher_id IS NULL THEN
        INSERT INTO users (email, display_name) VALUES ('catalog@gochoctap.invalid', 'Nhóm Góc Học Tập')
        ON CONFLICT (email) DO NOTHING;
        SELECT id INTO teacher_id FROM users WHERE email = 'catalog@gochoctap.invalid';
    END IF;

    FOR course_data IN SELECT value FROM jsonb_array_elements(catalog) LOOP
        INSERT INTO courses (title, short_title, description, source_url, learning_objectives, is_published, requires_approval, author_id)
        VALUES (course_data->>'title', course_data->>'shortTitle', course_data->>'description', course_data->>'sourceUrl',
                (SELECT string_agg(value, chr(10) ORDER BY position) FROM jsonb_array_elements_text(course_data->'objectives') WITH ORDINALITY AS objective(value, position)),
                true, false, teacher_id)
        RETURNING id INTO course_id;

        module_order := 0;
        FOR module_data IN SELECT value FROM jsonb_array_elements(course_data->'modules') LOOP
            INSERT INTO modules (course_id, title, "order")
            VALUES (course_id, module_data->>'title', module_order)
            RETURNING id INTO module_id;

            lesson_order := 0;
            FOR lesson_data IN SELECT value FROM jsonb_array_elements(module_data->'lessons') LOOP
                INSERT INTO lessons (module_id, title, lesson_type, "order")
                VALUES (module_id, lesson_data->>'title', 'blog', lesson_order)
                RETURNING id INTO lesson_id;
                INSERT INTO lesson_blogs (id, content) VALUES (lesson_id, lesson_data->>'content');
                lesson_order := lesson_order + 1;
            END LOOP;
            module_order := module_order + 1;
        END LOOP;

        INSERT INTO lessons (module_id, title, lesson_type, "order")
        VALUES (module_id, 'Quiz cuối khóa', 'test', lesson_order)
        RETURNING id INTO quiz_id;
        INSERT INTO lesson_tests (id, statement, course_id, guest_practice)
        VALUES (quiz_id, 'Chọn một đáp án đúng cho mỗi câu hỏi.', course_id, true);

        question_order := 0;
        FOR question_data IN SELECT value FROM jsonb_array_elements(course_data->'questions') LOOP
            INSERT INTO test_question (test_id, statement, choices, correct_choice, "order")
            VALUES (quiz_id, question_data->>'statement', question_data->'choices',
                    (question_data->>'correctChoice')::INTEGER, question_order);
            question_order := question_order + 1;
        END LOOP;
    END LOOP;
END;
$seed$;
