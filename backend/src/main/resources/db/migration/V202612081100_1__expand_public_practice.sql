-- Add the workshops to the seeded courses while preserving existing lesson and quiz IDs.
DO $migration$
DECLARE
    workshop JSONB;
    article JSONB;
    quiz_id BIGINT;
    existing_course_id BIGINT;
    new_module_id BIGINT;
    new_lesson_id BIGINT;
    lesson_order INTEGER;
    catalog CONSTANT JSONB := $catalog$
[
  {
    "oldTitle": "Quản lý chi tiêu bằng bảng tính",
    "oldDescription": "Dành cho người mới · 40 phút. Lập bảng chi tiêu, kiểm tra số liệu, vẽ biểu đồ và giải thích một quyết định ngân sách.",
    "description": "Dành cho người mới · Khoảng 2 giờ thực hành. Từ bảng chi tiêu tuần đến báo cáo một tháng với 24 giao dịch, dự toán và bảng tổng hợp.",
    "objective": "Đối chiếu và lập dự toán tháng sau bằng dữ liệu giao dịch",
    "title": "Thực hành với 24 giao dịch một tháng",
    "lessons": [
      {
        "title": "Nhập CSV đúng kiểu và đối chiếu dữ liệu",
        "content": "### Kết quả cần đạt\nBạn sẽ nhập một tháng dữ liệu, giữ một bản gốc và xác nhận ngày cũng như số tiền được Calc nhận đúng kiểu. Một cột trông giống số vẫn có thể là văn bản. Khi đó phép cộng và bảng tổng hợp dễ bỏ sót dòng.\n\n[Tải bộ dữ liệu một tháng gồm 24 giao dịch](/materials/chi-tieu-thang-01.csv)\n\n### Làm theo từng bước\n1. Mở CSV bằng Calc. Chọn UTF-8, dấu phẩy và xem trước năm cột Ngày, Mã, Mô tả, Nhóm, Số tiền. Chọn kiểu ngày YMD cho cột đầu nếu cần. Định dạng ngày theo ý muốn sau khi nhập.\n2. Lưu dưới dạng ODS. Đặt tên trang đầu là Goc, nhân bản thành GiaoDich và chỉ chỉnh sửa trang đã nhân bản. Giữ mã giao dịch để truy vết.\n3. Ở ô ngoài bảng, dùng SUM(E2:E25) và COUNT(E2:E25). Kết quả mong đợi là 1.895.000 đồng và 24. Định dạng tiền sau khi kiểm tra, giữ mỗi giá trị là số nguyên theo đồng.\n4. Lọc theo nhóm và kiểm tra danh sách giá trị. Chuẩn hóa nhãn thành Ăn uống, Đi lại, Học tập, Sinh hoạt, Giải trí. Chọn cả bảng khi sắp xếp để tránh làm rời số tiền khỏi giao dịch.\n\n### Tự kiểm tra kiểu dữ liệu\nTrên một bản sao, thêm dấu nháy đơn trước số ở E2. COUNT giảm còn 23 và tổng giảm bằng số tiền dòng đó. Xóa ô thử, nhập lại số rồi đối chiếu tổng ban đầu. Nếu COUNT đúng nhưng tổng lệch, so từng hàng bằng mã giao dịch.\n\n### Nguồn đọc thêm\n[LibreOffice Help · Nhập, định dạng và sắp xếp dữ liệu](https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html)"
      },
      {
        "title": "Viết công thức ngân sách có thể sao chép",
        "content": "### Kết quả cần đạt\nBạn sẽ tạo bảng Dự chi gồm ba cột Nhóm, Ngân sách và Thực chi, cùng cột Còn lại. Đặt năm nhóm giống hệt trang GiaoDich. Chọn hạn mức lần lượt 850.000, 400.000, 350.000, 250.000 và 200.000 đồng.\n\n### Công thức và cách đọc\nNếu tên nhóm nằm ở A2 trên trang tổng hợp, nhập ở C2 và kéo xuống C6. Tham chiếu $D$2:$D$25 giữ vùng nhóm giao dịch cố định. A2 là tham chiếu tương đối và chuyển thành A3 khi sao chép. Vùng số tiền phải bao phủ cùng tập dòng với vùng điều kiện.\n\n```text\n=SUMIF(GiaoDich.$D$2:$D$25;A2;GiaoDich.$E$2:$E$25)\n=B2-C2\n=IF(D2<0;\"Vượt\";\"Trong hạn mức\")\n```\n\nCác công thức dùng dấu chấm phẩy của Calc. Ứng dụng hoặc cấu hình vùng khác có thể dùng dấu phẩy và ký hiệu tham chiếu trang tính khác. Lưu số hạn mức trong ô thay vì viết vào từng công thức.\n\n### Bài tập và lời giải\nTạo dòng tổng bằng SUM và tô màu có điều kiện khi cột Còn lại âm. Tổng ngân sách là 2.050.000 đồng. Tổng thực chi là 1.895.000, còn 155.000 toàn bảng. Dù tổng còn dư, Đi lại vẫn vượt 20.000 đồng. Viết một câu giải thích vì sao cần theo dõi cả hai mức.\n\n### Nguồn đọc thêm\n[LibreOffice Calc Guide · Công thức, hàm và địa chỉ ô](https://books.libreoffice.org/en/CG248/CG24809-FormulasAndFunctions.html)"
      },
      {
        "title": "Phân tích theo tuần bằng bảng tổng hợp",
        "content": "### Đại lượng cần đo\nTổng theo nhóm trả lời tiền đi đâu. Tổng theo tuần cho thấy khi nào phát sinh nhiều khoản. Trong bài này dùng bốn khoảng 01–07, 08–14, 15–21 và 22–31 của tháng 1, theo ngày giao dịch. Khoảng cuối dài hơn nên chỉ so sánh tổng với điều kiện nêu rõ độ dài khoảng.\n\n### Tạo bảng tổng hợp trong Calc\n1. Thêm tiêu đề Tuần vào cột F của trang GiaoDich. Tại F2 nhập công thức dưới rồi sao chép xuống F25. Công thức chỉ dùng cho dữ liệu của tháng 1 trong bài tập.\n\n```text\n=MIN(4;INT((DAY(A2)-1)/7)+1)\n```\n\n2. Chọn vùng A1:F25 và chèn bảng tổng hợp từ vùng được chọn. Đặt Nhóm ở hàng, Tuần ở cột và Số tiền ở ô dữ liệu. Chọn phép Tổng thay cho Đếm nếu giao diện chọn Đếm.\n3. Đặt kết quả ở trang mới. Kiểm tra tổng cuối bảng bằng SUM của cột nguồn. Một ô trống có thể chỉ nghĩa là nhóm ấy không có giao dịch trong tuần đó.\n\n### Tự kiểm tra và diễn giải\nTổng Đi lại phải bằng 420.000 đồng. Tổng các hàng bằng 1.895.000 đồng. Tìm tuần cao nhất rồi trở về GiaoDich, lọc đúng tuần và tìm hai khoản đóng góp lớn. Khi nguồn thay đổi, làm mới bảng tổng hợp và kiểm tra lại phạm vi nguồn nếu bạn thêm dòng mới.\n\n### Nguồn đọc thêm\n[LibreOffice Help · Pivot Table](https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html)"
      },
      {
        "title": "Lập báo cáo và dự toán tháng sau",
        "content": "### Sản phẩm nộp\nTạo trang BáoCao gồm số thực chi, hạn mức toàn tháng, khoản vượt theo nhóm và biểu đồ cột. Giữ trang dữ liệu gốc, bảng dự chi và bảng tổng hợp trong cùng tệp. Nộp tệp hoặc liên kết theo chỉ dẫn của giảng viên. Dữ liệu bài này là giả lập.\n\n### Từ dữ liệu đến hành động\n1. Vẽ biểu đồ cột nhóm với hai chuỗi Ngân sách và Thực chi. Dùng cùng đơn vị đồng, trục bắt đầu từ 0, nhãn riêng cho mỗi chuỗi và không dùng hiệu ứng 3D.\n2. Ghi dưới biểu đồ một nhận xét kèm số. Phân biệt nhận xét từ số liệu đã ghi với giả định tháng tới. Ví dụ, “Đi lại vượt hạn mức 20.000 đồng. Nếu khoản đi lại tháng sau vẫn giữ nguyên, cần dự toán 420.000 đồng cho nhóm này.”\n3. Tạo cột Ngân sách tháng sau giữ tổng 2.050.000 đồng. Một đáp án là chuyển 20.000 từ Sinh hoạt sang Đi lại. Giải thích chi phí đánh đổi và vì sao cần kiểm tra lại hóa đơn tháng tới.\n\n### Tự chấm theo thang 10\nHai điểm cho dữ liệu đúng kiểu và đủ 24 khoản, ba điểm cho công thức cùng tổng đối chiếu, hai điểm cho biểu đồ dễ đọc và ba điểm cho một phương án ngân sách có số liệu cùng lý do. Đối chiếu ba tổng trước khi bàn giao. Bảng giao dịch, bảng theo nhóm và bảng tổng hợp phải khớp 1.895.000 đồng.\n\n### Nguồn đọc thêm\n[LibreOffice Help · Tạo và chỉnh biểu đồ](https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html)"
      }
    ]
  },
  {
    "oldTitle": "Làm quen với HTML và trang web",
    "oldDescription": "Dành cho người mới · 45 phút. Tạo trang giới thiệu một câu lạc bộ, kiểm tra cấu trúc và thử điều hướng bằng bàn phím.",
    "description": "Dành cho người mới · Khoảng 2 giờ thực hành. Xây site câu lạc bộ hai trang có lịch, biểu mẫu minh họa và bố cục dùng được trên điện thoại.",
    "objective": "Xây và kiểm tra biểu mẫu, điều hướng bàn phím và bố cục hẹp",
    "title": "Hoàn thiện và kiểm thử website hai trang",
    "lessons": [
      {
        "title": "Ngữ nghĩa, vùng điều hướng và cấu trúc nhiều trang",
        "content": "### Kết quả cần đạt\nBạn sẽ biến bản giới thiệu một trang thành site nhỏ với trang chính và lịch sinh hoạt. Mỗi trang có tiêu đề riêng, vùng nội dung chính và liên kết qua lại. Dùng HTML ngữ nghĩa để trình duyệt và công nghệ hỗ trợ nhận biết chức năng của từng vùng.\n\n### Cài khung trang\nĐặt index.html và lich.html cùng thư mục. Dùng header cho phần giới thiệu đầu trang, nav cho nhóm liên kết chính, main cho nội dung riêng của trang và footer cho thông tin cuối trang. Trên lich.html, đánh dấu liên kết Lịch sinh hoạt là trang hiện tại.\n\n```html\n<a href=\"#noi-dung\">Đến nội dung chính</a>\n<header><p>Câu lạc bộ Đọc sách</p></header>\n<nav aria-label=\"Điều hướng chính\">\n  <a href=\"index.html\">Trang chủ</a>\n  <a href=\"lich.html\" aria-current=\"page\">Lịch sinh hoạt</a>\n</nav>\n<main id=\"noi-dung\">\n  <h1>Lịch sinh hoạt</h1>\n  <h2>Tháng 1</h2>\n  <p>Buổi thảo luận diễn ra ở thư viện.</p>\n</main>\n```\n\n### Thử và chẩn đoán\nĐổi tên cả thư mục rồi mở lại index.html. Hai liên kết vẫn hoạt động vì dùng đường dẫn tương đối. Đổi tạm lich.html thành Lich.html và sửa lại cho khớp chính xác, vì nhiều máy chủ phân biệt chữ hoa và chữ thường. Dùng Tab và Enter trên liên kết đến nội dung chính, kiểm tra con trỏ và phần hiển thị chuyển về main.\n\n### Nguồn đọc thêm\n[MDN · Structuring content with HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)"
      },
      {
        "title": "Hình ảnh, bảng lịch và nội dung dễ tiếp cận",
        "content": "### Chọn cấu trúc theo ý nghĩa\nDùng danh sách nếu chỉ liệt kê các buổi. Dùng bảng khi mỗi buổi có các trường cố định như ngày, chủ đề và địa điểm. Thêm caption để mô tả bảng và th scope=\"col\" cho nhãn cột. Giữ bảng đơn giản để dễ đọc trên màn hình hẹp.\n\n```html\n<table>\n  <caption>Lịch đọc tháng 1</caption>\n  <thead><tr><th scope=\"col\">Ngày</th><th scope=\"col\">Chủ đề</th></tr></thead>\n  <tbody><tr><td>12/01</td><td>Kể về cuốn sách gần đây</td></tr></tbody>\n</table>\n```\n\n### Viết văn bản thay thế theo mục đích\nVới ảnh cung cấp thông tin, alt mô tả điều người đọc cần biết trong ngữ cảnh. Ảnh chụp lối vào dùng để chỉ đường có thể ghi “Lối vào thư viện ở bên cạnh cầu thang”. Ảnh trang trí cạnh nội dung đã đầy đủ dùng alt=\"\". Dùng ảnh tự tạo hoặc ảnh có quyền sử dụng và lưu thông tin tác giả nếu giấy phép yêu cầu.\n\n### Bài tập và kiểm tra\nThêm hai lịch có chủ đề khác nhau, mở trang và đọc riêng hàng tiêu đề để kiểm tra mỗi cột có tên rõ. Mở Developer Tools, tạm đổi src của ảnh để gây lỗi tải rồi kiểm tra alt và nội dung xung quanh vẫn đủ để tìm địa điểm. Nếu thêm ảnh làm bố cục tràn, thử CSS của bài tiếp theo.\n\n### Nguồn đọc thêm\n[MDN · HTML và khả năng tiếp cận](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML)"
      },
      {
        "title": "Tạo biểu mẫu có nhãn và dùng được bằng bàn phím",
        "content": "### Thiết kế nguyên mẫu đăng ký\nBiểu mẫu cần tên, email và buổi muốn tham gia. Dùng dữ liệu giả khi thử. Bài này kiểm tra giao diện và ràng buộc của trình duyệt. Bản tĩnh chưa có máy chủ tiếp nhận dữ liệu.\n\n```html\n<form aria-describedby=\"huong-dan\">\n  <p id=\"huong-dan\">Biểu mẫu minh họa. Dùng tên và email giả.</p>\n  <p><label for=\"ten\">Họ và tên (bắt buộc)</label><br>\n    <input id=\"ten\" type=\"text\" required></p>\n  <p><label for=\"email\">Email (bắt buộc)</label><br>\n    <input id=\"email\" type=\"email\" required></p>\n  <p><label for=\"buoi\">Chọn buổi</label><br>\n    <select id=\"buoi\"><option>12/01</option><option>26/01</option></select></p>\n  <button type=\"submit\">Thử kiểm tra biểu mẫu</button>\n</form>\n```\n\nCác ô trong nguyên mẫu cố ý không có thuộc tính name để trình duyệt không đưa giá trị nhập vào URL. Khi thực sự kết nối máy chủ, bổ sung name, action, method phù hợp và kiểm tra lại dữ liệu ở máy chủ.\n\n### Thử ba tình huống\nDùng Tab để đi lần lượt qua các ô, bấm nhãn bằng chuột và kiểm tra con trỏ vào đúng ô. Gửi khi bỏ trống tên rồi thử email abc để xem thông báo xác thực. Cuối cùng dùng email mau@example.org. Khi đó trình duyệt chấp nhận biểu mẫu, trang có thể tải lại và không lưu dữ liệu đăng ký.\n\n### Nguồn đọc thêm\n[MDN · Forms and buttons in HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_forms)"
      },
      {
        "title": "CSS cho màn hình hẹp và kiểm tra trước khi bàn giao",
        "content": "### CSS tối thiểu cho hai trang\nTạo styles.css cạnh hai tệp HTML. Trong head của mỗi trang, thêm <link rel=\"stylesheet\" href=\"styles.css\"> và giữ thẻ viewport. Quy tắc dưới để chiều rộng theo cửa sổ, giới hạn độ dài dòng và đánh dấu vị trí bàn phím rõ ràng.\n\n```css\n* { box-sizing: border-box; }\nbody { margin: 0; color: #17223a; background: #fff; font: 1rem/1.6 system-ui; }\nheader, nav, main, footer { max-width: 56rem; margin-inline: auto; padding: 1rem; }\nimg { max-width: 100%; height: auto; }\nnav { display: flex; flex-wrap: wrap; gap: 1rem; }\na { color: #12417a; }\n:focus-visible { outline: 3px solid #12417a; outline-offset: 3px; }\ninput, select { max-width: 100%; font: inherit; }\n```\n\n### Ma trận kiểm tra\n| Tình huống | Thao tác | Kết quả mong đợi |\n|---|---|---|\n| Màn hình 320 px | Chọn chế độ thiết bị và cuộn hết trang | Văn bản, ảnh và điều hướng nằm trong khung |\n| Bàn phím | Tab qua liên kết, ô nhập và nút | Thấy chỉ báo và thao tác được |\n| HTML | Dán từng tệp vào Nu Html Checker | Sửa lỗi cấu trúc trước khi nộp |\n| Đường dẫn | Di chuyển cả thư mục và mở lại | Hai trang, CSS và ảnh vẫn tải |\n\n### Sản phẩm và thang tự chấm\nBàn giao hai trang và một stylesheet. Ghi lại các kết quả kiểm tra cùng một lỗi bạn đã sửa. Chấm 3 điểm cho cấu trúc, 2 cho liên kết và tài nguyên, 3 cho bàn phím cùng nhãn và 2 cho bố cục hẹp cùng bằng chứng kiểm tra.\n\n### Nguồn đọc thêm\n[MDN · Responsive web design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)\n\n[W3C · Nu Html Checker](https://validator.w3.org/nu/)"
      }
    ]
  }
]
$catalog$::JSONB;
BEGIN
    FOR workshop IN SELECT value FROM jsonb_array_elements(catalog) LOOP
        SELECT t.id, t.course_id INTO quiz_id, existing_course_id
        FROM lesson_tests t
        JOIN courses c ON c.id = t.course_id
        WHERE t.guest_practice AND c.title = workshop->>'oldTitle';

        IF NOT FOUND THEN
            CONTINUE;
        END IF;

        UPDATE courses SET description = workshop->>'description',
            learning_objectives = concat_ws(chr(10), learning_objectives, workshop->>'objective')
        WHERE id = existing_course_id AND description = workshop->>'oldDescription';

        INSERT INTO modules (course_id, title, "order")
        SELECT existing_course_id, workshop->>'title', COALESCE(max(m."order"), -1) + 1
        FROM modules m WHERE m.course_id = existing_course_id
        RETURNING id INTO new_module_id;

        lesson_order := 0;
        FOR article IN SELECT value FROM jsonb_array_elements(workshop->'lessons') LOOP
            INSERT INTO lessons (module_id, title, lesson_type, "order", accepts_practice_submission)
            VALUES (new_module_id, article->>'title', 'blog', lesson_order,
                    lesson_order = jsonb_array_length(workshop->'lessons') - 1)
            RETURNING id INTO new_lesson_id;

            INSERT INTO lesson_blogs (id, content) VALUES (new_lesson_id, article->>'content');
            lesson_order := lesson_order + 1;
        END LOOP;
        UPDATE lessons SET module_id = new_module_id, "order" = lesson_order WHERE id = quiz_id;
    END LOOP;
END;
$migration$;
