-- Snapshot of frontend/sample-catalog.ts as released on both public sites.
ALTER TABLE courses ADD COLUMN sample_catalog_position INTEGER UNIQUE CHECK (sample_catalog_position > 0);

-- Retire the old sample curriculum from the public catalog while keeping its records and IDs.
UPDATE courses SET is_published = FALSE
WHERE chapter_number IS NOT NULL AND source_url LIKE 'https://fossbk-spec.github.io/ktpmud-book/%';

DO $sample_catalog$
DECLARE
    item JSONB;
    chapter JSONB;
    article JSONB;
    question JSONB;
    default_author BIGINT;
    course_key BIGINT;
    module_key BIGINT;
    lesson_key BIGINT;
    quiz_key BIGINT;
    attachment_key BIGINT;
    module_order INTEGER;
    lesson_order INTEGER;
    question_order INTEGER;
    needs_quiz BOOLEAN;
    catalog CONSTANT JSONB := $content$
[
  {
    "title": "Quản lý chi tiêu bằng bảng tính",
    "shortTitle": "Chi tiêu bằng bảng tính",
    "description": "Dành cho người mới · Khoảng 2 giờ thực hành. Từ bảng chi tiêu tuần đến báo cáo một tháng với 24 giao dịch, dự toán và bảng tổng hợp.",
    "requiresApproval": false,
    "objectives": [
      "Làm sạch bảng dữ liệu",
      "Tổng hợp theo nhóm với SUMIF",
      "Giải thích một điều chỉnh dựa trên biểu đồ",
      "Đối chiếu và lập dự toán tháng sau bằng dữ liệu giao dịch"
    ],
    "modules": [
      {
        "title": "Chuẩn bị và kiểm tra dữ liệu",
        "lessons": [
          {
            "title": "Tạo bảng chi tiêu một tuần",
            "content": "### Sản phẩm bạn sẽ làm\nMột bảng tính có nhật ký chi tiêu, bảng tổng hợp và một biểu đồ. Dùng LibreOffice Calc, Excel hoặc Google Sheets.\n\n### Nhập dữ liệu\nTải CSV mẫu hoặc nhập bảng dưới đây. Mỗi dòng là một khoản chi. Cột số tiền chứa số nguyên theo đơn vị đồng.\n[Tải bảng chi tiêu mẫu CSV](/materials/chi-tieu-mau.csv)\n\n| Ngày | Khoản chi | Nhóm | Số tiền |\n|---|---|---|---:|\n| 05/01 | Bữa trưa | Ăn uống | 35000 |\n| 06/01 | Xe buýt | Đi lại | 10000 |\n| 07/01 | Sổ tay | Học tập | 35000 |\n| 08/01 | Bữa sáng | Ăn uống | 25000 |\n| 09/01 | Vé xe | Đi lại | 15000 |\n\n### Thử và tự kiểm tra\nLọc nhóm Đi lại. Bảng còn hai khoản, tổng 25.000 đồng. Nếu một dòng bị thiếu, kiểm tra tên nhóm có khoảng trắng thừa hay khác dấu. Bỏ bộ lọc trước khi sang bài sau.\n\n### Nguồn đọc thêm\n[LibreOffice · Làm quen với Calc](https://books.libreoffice.org/en/GS262/GS26203-GettingStartedWithCalc.html)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Tính tổng theo nhóm",
            "content": "### Tách nhật ký và bảng tổng hợp\nGiữ nhật ký ở cột A–D. Đặt tên nhóm ở cột F và tính tổng nhóm tại G. Công thức tham chiếu tên nhóm để kéo xuống cho các dòng còn lại.\n\n```text\n=SUM(D2:D6)\n=SUMIF($C$2:$C$6,F2,$D$2:$D$6)\n```\n\n### Đối chiếu trước khi vẽ biểu đồ\nTổng toàn tuần phải bằng 120.000 đồng. Tổng ba nhóm lần lượt là 60.000, 25.000 và 35.000 đồng. Tùy thiết lập vùng, ứng dụng có thể dùng dấu chấm phẩy để ngăn cách đối số.\n\n### Thực hành\nThêm một khoản Đi lại 10.000 đồng ở dòng 7. Mở rộng cả hai vùng của SUMIF đến dòng 7. Tổng Đi lại là 35.000 đồng, tổng tuần là 130.000 đồng. Nếu chỉ mở rộng một vùng, sửa công thức rồi kiểm tra lại.\n\n### Nguồn đọc thêm\n[LibreOffice · Công thức và bảng dữ liệu trong Calc](https://books.libreoffice.org/en/GS262/GS26203-GettingStartedWithCalc.html)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Trực quan hóa và quyết định",
        "lessons": [
          {
            "title": "Đọc biểu đồ và điều chỉnh ngân sách",
            "content": "### Tạo biểu đồ\nQuay về dữ liệu gốc 120.000 đồng. Chọn bảng tổng hợp ba nhóm, chèn biểu đồ cột và ghi đơn vị đồng trên trục giá trị. Bắt đầu trục ở 0 để chiều cao các cột phản ánh đúng tỷ lệ.\n\n```chart\nChi tiêu gốc theo nhóm (đồng)\nĂn uống|60000\nĐi lại|25000\nHọc tập|35000\n```\n\n### Bài thực hành cuối khóa\nGiả sử giới hạn tuần là 110.000 đồng. Giữ nguyên chi phí đi lại và học tập. Chọn một khoản ăn uống có thể giảm, tạo cột số liệu “Sau điều chỉnh” và cập nhật biểu đồ.\n\n### Kiểm tra sản phẩm\n- Tổng dự kiến sau điều chỉnh bằng 110.000 đồng hoặc thấp hơn.\n- Bảng và biểu đồ khớp nhau.\n- Viết hai câu giải thích khoản thay đổi và lý do chọn khoản đó.\n\n### Lời giải mẫu\nGiảm bữa trưa từ 35.000 xuống 25.000 đồng. Khi đó nhóm Ăn uống còn 50.000 đồng và tổng tuần còn đúng 110.000 đồng. Đây là số liệu thực hành.\n\n### Nguồn đọc thêm\n[OpenStax · Dùng biểu đồ cột để so sánh nhóm](https://openstax.org/books/introductory-statistics/pages/2-chapter-review)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.",
            "acceptsPracticeSubmission": true
          }
        ]
      },
      {
        "title": "Thực hành với 24 giao dịch một tháng",
        "lessons": [
          {
            "title": "Nhập CSV đúng kiểu và đối chiếu dữ liệu",
            "content": "### Kết quả cần đạt\nBạn sẽ nhập một tháng dữ liệu, giữ một bản gốc và xác nhận ngày cũng như số tiền được Calc nhận đúng kiểu. Một cột trông giống số vẫn có thể là văn bản. Khi đó phép cộng và bảng tổng hợp dễ bỏ sót dòng.\n\n[Tải bộ dữ liệu một tháng gồm 24 giao dịch](/materials/chi-tieu-thang-01.csv)\n\n### Làm theo từng bước\n1. Mở CSV bằng Calc. Chọn UTF-8, dấu phẩy và xem trước năm cột Ngày, Mã, Mô tả, Nhóm, Số tiền. Chọn kiểu ngày YMD cho cột đầu nếu cần. Định dạng ngày theo ý muốn sau khi nhập.\n2. Lưu dưới dạng ODS. Đặt tên trang đầu là Goc, nhân bản thành GiaoDich và chỉ chỉnh sửa trang đã nhân bản. Giữ mã giao dịch để truy vết.\n3. Ở ô ngoài bảng, dùng SUM(E2:E25) và COUNT(E2:E25). Kết quả mong đợi là 1.895.000 đồng và 24. Định dạng tiền sau khi kiểm tra, giữ mỗi giá trị là số nguyên theo đồng.\n4. Lọc theo nhóm và kiểm tra danh sách giá trị. Chuẩn hóa nhãn thành Ăn uống, Đi lại, Học tập, Sinh hoạt, Giải trí. Chọn cả bảng khi sắp xếp để tránh làm rời số tiền khỏi giao dịch.\n\n### Tự kiểm tra kiểu dữ liệu\nTrên một bản sao, thêm dấu nháy đơn trước số ở E2. COUNT giảm còn 23 và tổng giảm bằng số tiền dòng đó. Xóa ô thử, nhập lại số rồi đối chiếu tổng ban đầu. Nếu COUNT đúng nhưng tổng lệch, so từng hàng bằng mã giao dịch.\n\n### Nguồn đọc thêm\n[LibreOffice Help · Nhập, định dạng và sắp xếp dữ liệu](https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html)",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Viết công thức ngân sách có thể sao chép",
            "content": "### Kết quả cần đạt\nBạn sẽ tạo bảng Dự chi gồm ba cột Nhóm, Ngân sách và Thực chi, cùng cột Còn lại. Đặt năm nhóm giống hệt trang GiaoDich. Chọn hạn mức lần lượt 850.000, 400.000, 350.000, 250.000 và 200.000 đồng.\n\n### Công thức và cách đọc\nNếu tên nhóm nằm ở A2 trên trang tổng hợp, nhập ở C2 và kéo xuống C6. Tham chiếu $D$2:$D$25 giữ vùng nhóm giao dịch cố định. A2 là tham chiếu tương đối và chuyển thành A3 khi sao chép. Vùng số tiền phải bao phủ cùng tập dòng với vùng điều kiện.\n\n```text\n=SUMIF(GiaoDich.$D$2:$D$25;A2;GiaoDich.$E$2:$E$25)\n=B2-C2\n=IF(D2<0;\"Vượt\";\"Trong hạn mức\")\n```\n\nCác công thức dùng dấu chấm phẩy của Calc. Ứng dụng hoặc cấu hình vùng khác có thể dùng dấu phẩy và ký hiệu tham chiếu trang tính khác. Lưu số hạn mức trong ô thay vì viết vào từng công thức.\n\n### Bài tập và lời giải\nTạo dòng tổng bằng SUM và tô màu có điều kiện khi cột Còn lại âm. Tổng ngân sách là 2.050.000 đồng. Tổng thực chi là 1.895.000, còn 155.000 toàn bảng. Dù tổng còn dư, Đi lại vẫn vượt 20.000 đồng. Viết một câu giải thích vì sao cần theo dõi cả hai mức.\n\n### Nguồn đọc thêm\n[LibreOffice Calc Guide · Công thức, hàm và địa chỉ ô](https://books.libreoffice.org/en/CG248/CG24809-FormulasAndFunctions.html)",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Phân tích theo tuần bằng bảng tổng hợp",
            "content": "### Đại lượng cần đo\nTổng theo nhóm trả lời tiền đi đâu. Tổng theo tuần cho thấy khi nào phát sinh nhiều khoản. Trong bài này dùng bốn khoảng 01–07, 08–14, 15–21 và 22–31 của tháng 1, theo ngày giao dịch. Khoảng cuối dài hơn nên chỉ so sánh tổng với điều kiện nêu rõ độ dài khoảng.\n\n### Tạo bảng tổng hợp trong Calc\n1. Thêm tiêu đề Tuần vào cột F của trang GiaoDich. Tại F2 nhập công thức dưới rồi sao chép xuống F25. Công thức chỉ dùng cho dữ liệu của tháng 1 trong bài tập.\n\n```text\n=MIN(4;INT((DAY(A2)-1)/7)+1)\n```\n\n2. Chọn vùng A1:F25 và chèn bảng tổng hợp từ vùng được chọn. Đặt Nhóm ở hàng, Tuần ở cột và Số tiền ở ô dữ liệu. Chọn phép Tổng thay cho Đếm nếu giao diện chọn Đếm.\n3. Đặt kết quả ở trang mới. Kiểm tra tổng cuối bảng bằng SUM của cột nguồn. Một ô trống có thể chỉ nghĩa là nhóm ấy không có giao dịch trong tuần đó.\n\n### Tự kiểm tra và diễn giải\nTổng Đi lại phải bằng 420.000 đồng. Tổng các hàng bằng 1.895.000 đồng. Tìm tuần cao nhất rồi trở về GiaoDich, lọc đúng tuần và tìm hai khoản đóng góp lớn. Khi nguồn thay đổi, làm mới bảng tổng hợp và kiểm tra lại phạm vi nguồn nếu bạn thêm dòng mới.\n\n### Nguồn đọc thêm\n[LibreOffice Help · Pivot Table](https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html)",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Lập báo cáo và dự toán tháng sau",
            "content": "### Sản phẩm nộp\nTạo trang BáoCao gồm số thực chi, hạn mức toàn tháng, khoản vượt theo nhóm và biểu đồ cột. Giữ trang dữ liệu gốc, bảng dự chi và bảng tổng hợp trong cùng tệp. Nộp tệp hoặc liên kết theo chỉ dẫn của giảng viên. Dữ liệu bài này là giả lập.\n\n### Từ dữ liệu đến hành động\n1. Vẽ biểu đồ cột nhóm với hai chuỗi Ngân sách và Thực chi. Dùng cùng đơn vị đồng, trục bắt đầu từ 0, nhãn riêng cho mỗi chuỗi và không dùng hiệu ứng 3D.\n2. Ghi dưới biểu đồ một nhận xét kèm số. Phân biệt nhận xét từ số liệu đã ghi với giả định tháng tới. Ví dụ, “Đi lại vượt hạn mức 20.000 đồng. Nếu khoản đi lại tháng sau vẫn giữ nguyên, cần dự toán 420.000 đồng cho nhóm này.”\n3. Tạo cột Ngân sách tháng sau giữ tổng 2.050.000 đồng. Một đáp án là chuyển 20.000 từ Sinh hoạt sang Đi lại. Giải thích chi phí đánh đổi và vì sao cần kiểm tra lại hóa đơn tháng tới.\n\n### Tự chấm theo thang 10\nHai điểm cho dữ liệu đúng kiểu và đủ 24 khoản, ba điểm cho công thức cùng tổng đối chiếu, hai điểm cho biểu đồ dễ đọc và ba điểm cho một phương án ngân sách có số liệu cùng lý do. Đối chiếu ba tổng trước khi bàn giao. Bảng giao dịch, bảng theo nhóm và bảng tổng hợp phải khớp 1.895.000 đồng.\n\n### Nguồn đọc thêm\n[LibreOffice Help · Tạo và chỉnh biểu đồ](https://help.libreoffice.org/latest/en-US/text/scalc/guide/main.html)",
            "acceptsPracticeSubmission": true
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
    "position": 1
  },
  {
    "title": "Thực hành lập ngân sách tháng",
    "shortTitle": "Lập ngân sách tháng",
    "description": "Lập kế hoạch theo tháng với một bộ số liệu giả lập và cân đối lại khi xuất hiện khoản chi mới. Khoảng 25 phút.",
    "requiresApproval": true,
    "objectives": [
      "Lập bảng ngân sách tháng từ số liệu giả lập",
      "Tính chênh lệch và điều chỉnh dự toán"
    ],
    "modules": [
      {
        "title": "Dự toán và theo dõi",
        "lessons": [
          {
            "title": "Lập dự toán theo nhóm",
            "content": "### Tình huống\nBạn có 600000 đồng để phân bổ cho một tháng giả lập. Dự kiến dùng 240000 đồng cho ăn uống, 150000 đồng cho đi lại, 110000 đồng cho học tập và 100000 đồng dự phòng.\n\n### Thực hành\nTạo bảng gồm nhóm, dự toán, thực chi và chênh lệch. Nhập bốn nhóm, tính tổng dự toán rồi đối chiếu với số tiền đầu tháng.\n\n### Nguồn và giấy phép\nNội dung, câu hỏi và số liệu minh họa do nhóm Góc Học Tập biên soạn cho bản demo.",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Xử lý khi chi phí thay đổi",
            "content": "### Tình huống\nCuối tháng, thực chi cho Đi lại là 180000 đồng. Công thức chênh lệch = dự toán − thực chi cho kết quả −30000 đồng.\n\n### Thực hành\nDùng 30000 đồng từ quỹ dự phòng để bù khoản tăng. Kiểm tra quỹ còn 70000 đồng và tổng mức phân bổ vẫn là 600000 đồng.\n\n### Nguồn và giấy phép\nNội dung, câu hỏi và số liệu minh họa do nhóm Góc Học Tập biên soạn cho bản demo.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Đi lại thực chi 180.000 đồng với dự toán 150.000 đồng. Đã vượt bao nhiêu?",
        "choices": [
          "30.000 đồng",
          "70.000 đồng",
          "150.000 đồng"
        ],
        "correctChoice": 0
      },
      {
        "statement": "Sau khi lấy 30.000 đồng từ quỹ 100.000 đồng, còn bao nhiêu?",
        "choices": [
          "30.000 đồng",
          "70.000 đồng",
          "130.000 đồng"
        ],
        "correctChoice": 1
      }
    ],
    "position": 2
  },
  {
    "title": "Lập kế hoạch học tập trong một tuần",
    "shortTitle": "Kế hoạch học tập",
    "description": "Biến mục tiêu thành các phiên học có đầu ra rõ ràng và điều chỉnh lịch sau khi thử.",
    "requiresApproval": false,
    "objectives": [
      "Chia mục tiêu thành việc nhỏ",
      "Xếp lịch và kiểm tra cuối tuần"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Chia mục tiêu thành việc nhỏ",
            "content": "### Ví dụ\nVới mục tiêu ôn phân số, bóc thành đọc hai ví dụ, giải bốn bài và giải thích một lỗi sai. Mỗi việc kết thúc bằng một sản phẩm kiểm tra được.\n\n### Thực hành\nViết ba việc có đầu ra đo được cho một chủ đề bạn muốn ôn.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Xếp lịch và kiểm tra cuối tuần",
            "content": "### Ví dụ\nĐặt hai phiên 25 phút vào thứ ba và thứ năm. Dành 10 phút vào thứ bảy để so đáp án và dùng một khoảng dự phòng khi lịch thay đổi.\n\n### Thực hành\nĐiền ba phiên vào lịch. Sau mỗi phiên, ghi đầu ra thực tế và điều chỉnh phiên kế tiếp nếu cần.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Đầu ra nào dễ kiểm tra nhất sau một phiên học?",
        "choices": [
          "Học thật chăm",
          "Giải và đối chiếu 4 bài",
          "Ngồi ở bàn học"
        ],
        "correctChoice": 1
      }
    ],
    "position": 3
  },
  {
    "title": "Đọc biểu đồ và đặt câu hỏi về dữ liệu",
    "shortTitle": "Đọc biểu đồ",
    "description": "Đọc trục, đơn vị và mẫu số trước khi rút ra kết luận từ số liệu.",
    "requiresApproval": false,
    "objectives": [
      "Đọc trục và đơn vị",
      "So sánh tỷ lệ"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Đọc trục và đơn vị",
            "content": "### Ví dụ\nHai cột có giá trị 40 và 45. Nếu trục tung bắt đầu ở 35, chênh lệch trông lớn hơn so với biểu đồ bắt đầu ở 0. Chênh lệch dữ liệu vẫn là 5 đơn vị.\n\n### Thực hành\nVẽ hai biểu đồ cột cho dãy 40, 45, 50 với hai điểm bắt đầu khác nhau. Viết nhận xét dựa trên số liệu gốc.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "So sánh tỷ lệ",
            "content": "### Ví dụ\nLớp A có 12 trên 20 người nộp bài, tương đương 60%. Lớp B có 15 trên 30 người, tương đương 50%. Lớp B có nhiều lượt nộp hơn về số lượng.\n\n### Thực hành\nTính tỷ lệ 18/24 và 20/40. Viết một câu cho số lượng và một câu cho tỷ lệ.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Thông tin nào cần biết để đổi 15 lượt nộp thành tỷ lệ?",
        "choices": [
          "Màu biểu đồ",
          "Số ngày trong tuần",
          "Tổng số người trong nhóm"
        ],
        "correctChoice": 2
      }
    ],
    "position": 4
  },
  {
    "title": "Viết email học tập rõ ràng",
    "shortTitle": "Viết email",
    "description": "Viết tiêu đề, trình bày bối cảnh và đặt một yêu cầu rõ ràng.",
    "requiresApproval": false,
    "objectives": [
      "Viết tiêu đề xác định việc cần làm",
      "Kiểm tra nội dung trước khi gửi"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Viết tiêu đề xác định việc cần làm",
            "content": "### Ví dụ\nTiêu đề «Nhóm 3 xin góp ý đề cương trước thứ Năm» nói rõ người gửi, việc cần làm và thời điểm mong muốn.\n\n### Thực hành\nViết lại tiêu đề «Em hỏi bài» cho tình huống xin xác nhận yêu cầu của bài thực hành số 2.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Kiểm tra nội dung trước khi gửi",
            "content": "### Ví dụ\nMở đầu bằng bối cảnh ngắn, tiếp theo là câu hỏi và thời điểm cần phản hồi. Kiểm tra người nhận, tệp đính kèm và quyền truy cập tệp.\n\n### Thực hành\nSoạn một email giả lập trong năm câu để gửi bản nháp cho người hướng dẫn và xin góp ý về một mục cụ thể.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Việc nào nên làm trước khi gửi liên kết bản nháp?",
        "choices": [
          "Kiểm tra người nhận và quyền mở liên kết",
          "Đổi tất cả chữ thành in hoa",
          "Để trống tiêu đề"
        ],
        "correctChoice": 0
      }
    ],
    "position": 5
  },
  {
    "title": "Thiết kế slide thuyết trình cơ bản",
    "shortTitle": "Thiết kế slide",
    "description": "Lên mạch trình bày và làm slide dễ đọc cho một bài nói ngắn.",
    "requiresApproval": false,
    "objectives": [
      "Chọn thông điệp cho mỗi slide",
      "Rà soát khả năng đọc"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Chọn thông điệp cho mỗi slide",
            "content": "### Ví dụ\nTiêu đề «Ba nguyên nhân khiến nhóm nộp muộn» giúp người nghe biết ngay mục đích của slide. Mỗi nguyên nhân có một ví dụ ngắn để người trình bày nói thêm.\n\n### Thực hành\nViết ba tiêu đề cho bài nói hai phút về một buổi học nhóm. Mỗi tiêu đề diễn đạt một ý chính.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Rà soát khả năng đọc",
            "content": "### Ví dụ\nDùng tương phản rõ, chữ lớn và trực tiếp ghi nhãn lên biểu đồ. Thử xem slide từ cuối phòng hoặc thu nhỏ cửa sổ trước khi trình bày.\n\n### Thực hành\nTạo một slide có biểu đồ hai cột và nhãn trực tiếp. Thử bỏ màu để xác nhận vẫn phân biệt được giá trị.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Cách nào giúp đọc biểu đồ khi người xem khó phân biệt màu?",
        "choices": [
          "Thêm nhiều màu",
          "Ghi nhãn trực tiếp lên cột",
          "Xóa tên trục"
        ],
        "correctChoice": 1
      }
    ],
    "position": 6
  },
  {
    "title": "Tổ chức tệp cho dự án nhóm",
    "shortTitle": "Tổ chức tệp",
    "description": "Sắp xếp thư mục và đặt tên phiên bản dễ tìm cho cả nhóm.",
    "requiresApproval": false,
    "objectives": [
      "Tạo cấu trúc thư mục",
      "Đặt tên và quản lý phiên bản"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Tạo cấu trúc thư mục",
            "content": "### Ví dụ\nDùng các thư mục Nguon, Ban-nhap và Ban-nop. Một bảng số liệu đầu vào nằm trong Nguon; tài liệu đang chỉnh nằm trong Ban-nhap.\n\n### Thực hành\nVẽ cây thư mục cho nhóm có báo cáo, ảnh khảo sát và slide trình bày. Chọn nơi lưu mỗi tệp.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Đặt tên và quản lý phiên bản",
            "content": "### Ví dụ\nTên bao-cao-2026-09-10-v02.docx mô tả chủ đề, ngày và phiên bản. Thư mục Ban-nop chỉ chứa phiên bản đã kiểm tra để tránh chọn nhầm.\n\n### Thực hành\nĐặt tên cho hai bản nháp và một bản nộp giả lập. Viết một quy ước ngắn để bạn cùng nhóm làm giống nhau.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Tên nào giúp nhận biết phiên bản rõ nhất?",
        "choices": [
          "moi-nhat.docx",
          "file1.docx",
          "bao-cao-2026-09-10-v02.docx"
        ],
        "correctChoice": 2
      }
    ],
    "position": 7
  },
  {
    "title": "Kỹ năng ghi chú và ôn tập chủ động",
    "shortTitle": "Ghi chú và ôn tập",
    "description": "Chuyển ghi chú thành câu hỏi tự kiểm tra và lên lịch ôn lại các phần còn yếu.",
    "requiresApproval": false,
    "objectives": [
      "Đổi ghi chú thành câu hỏi",
      "Ôn theo lỗi sai"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Đổi ghi chú thành câu hỏi",
            "content": "### Ví dụ\nTừ ghi chú «nước đổi trạng thái khi nhận hoặc mất nhiệt», viết câu hỏi «Nước thay đổi như thế nào khi mất đủ nhiệt?». Thử trả lời trước khi xem lại.\n\n### Thực hành\nChọn một đoạn bài mình đã học và viết ba câu hỏi, gồm một câu yêu cầu nêu ví dụ.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Ôn theo lỗi sai",
            "content": "### Ví dụ\nSau khi tự kiểm tra, đánh dấu câu chưa trả lời được. Xem lại ví dụ, giải thích lỗi và thử hỏi lại câu đó vào buổi sau.\n\n### Thực hành\nTạo bảng gồm câu hỏi, lỗi thường gặp và ngày ôn tiếp. Điền hai câu bạn muốn tập thêm.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Thao tác nào là tự kiểm tra chủ động?",
        "choices": [
          "Che đáp án và tự trả lời",
          "Chỉ tô màu đề mục",
          "Chép lại nguyên văn"
        ],
        "correctChoice": 0
      }
    ],
    "position": 8
  },
  {
    "title": "Tìm và đánh giá nguồn thông tin",
    "shortTitle": "Đánh giá nguồn",
    "description": "Tìm kiếm có mục tiêu và kiểm tra tác giả, thời điểm, bằng chứng của một nguồn.",
    "requiresApproval": false,
    "objectives": [
      "Viết câu hỏi và chọn từ khóa",
      "Đối chiếu tuyên bố với nguồn gốc"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Viết câu hỏi và chọn từ khóa",
            "content": "### Ví dụ\nTừ câu hỏi «cây trồng trong lớp cần ánh sáng ra sao?», thử các cụm «ánh sáng cây trong nhà» và «dấu hiệu cây thiếu sáng». Giữ lại các từ phân biệt chủ đề.\n\n### Thực hành\nViết hai truy vấn khác nhau cho câu hỏi về cách giảm rác giấy trong trường.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Đối chiếu tuyên bố với nguồn gốc",
            "content": "### Ví dụ\nKhi hai trang cùng nêu một con số, hãy tìm nơi công bố ban đầu, thời điểm đo và cách lấy mẫu. Hai bài dẫn cùng một báo cáo chỉ là một nguồn bằng chứng.\n\n### Thực hành\nChọn một tuyên bố và ghi lại tên tác giả, ngày công bố, đường dẫn gốc và một câu hỏi còn bỏ ngỏ.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Hai bài đều dẫn cùng một báo cáo. Có bao nhiêu nguồn bằng chứng độc lập?",
        "choices": [
          "Hai",
          "Một",
          "Ba"
        ],
        "correctChoice": 1
      }
    ],
    "position": 9
  },
  {
    "title": "Tạo biểu mẫu khảo sát ngắn",
    "shortTitle": "Khảo sát ngắn",
    "description": "Viết câu hỏi trung lập, thử biểu mẫu và đếm kết quả từ dữ liệu giả lập.",
    "requiresApproval": false,
    "objectives": [
      "Viết câu hỏi một ý",
      "Thử biểu mẫu bằng dữ liệu giả lập"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Viết câu hỏi một ý",
            "content": "### Ví dụ\n«Phòng học có yên tĩnh và đủ sáng không?» gộp hai ý. Tách thành hai câu để người trả lời đánh giá riêng từng việc.\n\n### Thực hành\nTách một câu hỏi về thời lượng và chất lượng buổi học thành hai câu. Tạo thang đo có nhãn ở hai đầu.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Thử biểu mẫu bằng dữ liệu giả lập",
            "content": "### Ví dụ\nCho 8 phản hồi mô phỏng, đếm 3 lựa chọn Có, 4 Không và 1 Bỏ trống. Báo cáo rõ tỷ lệ 3/7 nếu chỉ tính người đã trả lời câu đó.\n\n### Thực hành\nTạo sáu hàng phản hồi giả lập. Tính tỷ lệ trên toàn bộ và trên câu trả lời hợp lệ.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Cách sửa câu hỏi gộp hai ý là gì?",
        "choices": [
          "Bắt buộc trả lời Có",
          "Thêm dấu chấm than",
          "Tách thành hai câu"
        ],
        "correctChoice": 2
      }
    ],
    "position": 10
  },
  {
    "title": "Làm việc nhóm với bảng công việc",
    "shortTitle": "Bảng công việc",
    "description": "Theo dõi người phụ trách, hạn và tiêu chí hoàn thành trên bảng chung.",
    "requiresApproval": false,
    "objectives": [
      "Viết một thẻ công việc rõ ràng",
      "Xử lý công việc bị chặn"
    ],
    "modules": [
      {
        "title": "Nền tảng",
        "lessons": [
          {
            "title": "Viết một thẻ công việc rõ ràng",
            "content": "### Ví dụ\nThẻ «Soạn hai biểu đồ cho báo cáo» có người phụ trách, hạn và điều kiện bàn giao. Mỗi biểu đồ có tiêu đề và ghi đơn vị.\n\n### Thực hành\nTạo ba thẻ cho một dự án lớp học. Ghi tên vai phụ trách và kết quả cần giao cho từng thẻ.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Áp dụng và tự kiểm tra",
        "lessons": [
          {
            "title": "Xử lý công việc bị chặn",
            "content": "### Ví dụ\nNếu chưa có số liệu để vẽ biểu đồ, ghi rõ dữ liệu nào còn thiếu và nhờ người phụ trách phản hồi. Chuyển sang việc độc lập trong khi chờ.\n\n### Thực hành\nGắn trạng thái Chờ cho một thẻ giả lập và viết thông tin người nhận cần đọc để gỡ vướng.\n\n### Nguồn và giấy phép\nNội dung và ví dụ do nhóm Góc Học Tập biên soạn.",
            "acceptsPracticeSubmission": false
          }
        ]
      }
    ],
    "questions": [
      {
        "statement": "Một thẻ bị chặn nên ghi thêm điều gì?",
        "choices": [
          "Điều kiện đang thiếu và việc cần hỗ trợ",
          "Một biểu tượng trang trí",
          "Tên tất cả thành viên"
        ],
        "correctChoice": 0
      }
    ],
    "position": 11
  },
  {
    "title": "Làm quen với HTML và trang web",
    "shortTitle": "HTML cơ bản",
    "description": "Dành cho người mới · Khoảng 2 giờ thực hành. Xây site câu lạc bộ hai trang có lịch, biểu mẫu minh họa và bố cục dùng được trên điện thoại.",
    "requiresApproval": false,
    "objectives": [
      "Viết tài liệu HTML có cấu trúc",
      "Đặt liên kết và văn bản thay thế",
      "Tự kiểm tra trang trên trình duyệt",
      "Xây và kiểm tra biểu mẫu, điều hướng bàn phím và bố cục hẹp"
    ],
    "modules": [
      {
        "title": "Tạo trang từ một tệp trống",
        "lessons": [
          {
            "title": "Tạo tài liệu HTML và mở trong trình duyệt",
            "content": "### Sản phẩm bạn sẽ làm\nMột trang giới thiệu câu lạc bộ với mô tả, lịch sinh hoạt và liên kết đăng ký thử. Chỉ cần trình soạn thảo văn bản và trình duyệt.\n\n```html\n<!doctype html>\n<html lang=\"vi\">\n  <head>\n    <meta charset=\"utf-8\">\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n    <title>Câu lạc bộ Đọc sách</title>\n  </head>\n  <body>\n    <main>\n      <h1>Câu lạc bộ Đọc sách</h1>\n      <p>Mỗi tháng chọn một cuốn sách để thảo luận.</p>\n    </main>\n  </body>\n</html>\n```\n\n### Thử trong trình duyệt\nLưu thành index.html rồi mở tệp. Đổi nội dung thẻ title, tải lại và quan sát tên tab. Đổi h1 rồi tải lại để thấy tiêu đề hiện trên trang thay đổi ở đâu.\n\n### Nguồn đọc thêm\n[MDN · Tổ chức nội dung với HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Đặt tiêu đề, danh sách và liên kết có ý nghĩa",
            "content": "### Chia trang thành phần\nThêm hai mục h2 “Lịch sinh hoạt” và “Liên hệ”. Dưới lịch sinh hoạt, thêm ul chứa hai li. Dưới mục liên hệ, tạo liên kết nội trang từ phần đầu trang đến id=\"lien-he\".\n\n```html\n<a href=\"#lien-he\">Xem cách liên hệ câu lạc bộ</a>\n<h2 id=\"lien-he\">Liên hệ</h2>\n<p>Gặp ban tổ chức tại thư viện sau buổi sinh hoạt.</p>\n```\n\n### Thực hành\nDùng phím Tab để lấy tiêu điểm vào liên kết, rồi Enter để mở mục cần đến. Đọc riêng nội dung của liên kết và kiểm tra bạn có đoán được nó dẫn đến đâu.\n\n### Nguồn đọc thêm\n[MDN · Tạo liên kết](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Creating_links)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.",
            "acceptsPracticeSubmission": false
          }
        ]
      },
      {
        "title": "Kiểm tra và bàn giao",
        "lessons": [
          {
            "title": "Rà trang bằng bàn phím và màn hình hẹp",
            "content": "### Bài thực hành cuối khóa\nHoàn thiện trang với một h1, hai mục h2, danh sách lịch và một liên kết nội trang. Nếu tự chụp ảnh phù hợp, thêm ảnh cùng thư mục và mô tả alt ngắn về thông tin ảnh truyền đạt. Có thể bỏ ảnh nếu trang vẫn đủ nội dung.\n\n### Kiểm tra sản phẩm\n- Tiêu đề tab và tiêu đề trang đúng vai trò.\n- Liên kết bằng phím Tab và Enter đưa tới phần Liên hệ.\n- Thu hẹp cửa sổ trình duyệt. Nội dung vẫn đọc được và không cần kéo ngang.\n- Tắt ảnh hoặc đổi tạm tên tệp ảnh. Thông tin cần thiết vẫn có trên trang.\n\n### Nâng cấp trong 10 phút\nTạo tệp lich.html riêng và liên kết từ index.html. Kiểm tra đường dẫn tương đối hoạt động khi di chuyển cả thư mục sang vị trí khác.\n\n### Nguồn đọc thêm\n[MDN · Tổ chức nội dung với HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)\nVí dụ, bài tập và dữ liệu được biên soạn riêng cho Góc Học Tập.",
            "acceptsPracticeSubmission": true
          }
        ]
      },
      {
        "title": "Hoàn thiện và kiểm thử website hai trang",
        "lessons": [
          {
            "title": "Ngữ nghĩa, vùng điều hướng và cấu trúc nhiều trang",
            "content": "### Kết quả cần đạt\nBạn sẽ biến bản giới thiệu một trang thành site nhỏ với trang chính và lịch sinh hoạt. Mỗi trang có tiêu đề riêng, vùng nội dung chính và liên kết qua lại. Dùng HTML ngữ nghĩa để trình duyệt và công nghệ hỗ trợ nhận biết chức năng của từng vùng.\n\n### Cài khung trang\nĐặt index.html và lich.html cùng thư mục. Dùng header cho phần giới thiệu đầu trang, nav cho nhóm liên kết chính, main cho nội dung riêng của trang và footer cho thông tin cuối trang. Trên lich.html, đánh dấu liên kết Lịch sinh hoạt là trang hiện tại.\n\n```html\n<a href=\"#noi-dung\">Đến nội dung chính</a>\n<header><p>Câu lạc bộ Đọc sách</p></header>\n<nav aria-label=\"Điều hướng chính\">\n  <a href=\"index.html\">Trang chủ</a>\n  <a href=\"lich.html\" aria-current=\"page\">Lịch sinh hoạt</a>\n</nav>\n<main id=\"noi-dung\">\n  <h1>Lịch sinh hoạt</h1>\n  <h2>Tháng 1</h2>\n  <p>Buổi thảo luận diễn ra ở thư viện.</p>\n</main>\n```\n\n### Thử và chẩn đoán\nĐổi tên cả thư mục rồi mở lại index.html. Hai liên kết vẫn hoạt động vì dùng đường dẫn tương đối. Đổi tạm lich.html thành Lich.html và sửa lại cho khớp chính xác, vì nhiều máy chủ phân biệt chữ hoa và chữ thường. Dùng Tab và Enter trên liên kết đến nội dung chính, kiểm tra con trỏ và phần hiển thị chuyển về main.\n\n### Nguồn đọc thêm\n[MDN · Structuring content with HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Hình ảnh, bảng lịch và nội dung dễ tiếp cận",
            "content": "### Chọn cấu trúc theo ý nghĩa\nDùng danh sách nếu chỉ liệt kê các buổi. Dùng bảng khi mỗi buổi có các trường cố định như ngày, chủ đề và địa điểm. Thêm caption để mô tả bảng và th scope=\"col\" cho nhãn cột. Giữ bảng đơn giản để dễ đọc trên màn hình hẹp.\n\n```html\n<table>\n  <caption>Lịch đọc tháng 1</caption>\n  <thead><tr><th scope=\"col\">Ngày</th><th scope=\"col\">Chủ đề</th></tr></thead>\n  <tbody><tr><td>12/01</td><td>Kể về cuốn sách gần đây</td></tr></tbody>\n</table>\n```\n\n### Viết văn bản thay thế theo mục đích\nVới ảnh cung cấp thông tin, alt mô tả điều người đọc cần biết trong ngữ cảnh. Ảnh chụp lối vào dùng để chỉ đường có thể ghi “Lối vào thư viện ở bên cạnh cầu thang”. Ảnh trang trí cạnh nội dung đã đầy đủ dùng alt=\"\". Dùng ảnh tự tạo hoặc ảnh có quyền sử dụng và lưu thông tin tác giả nếu giấy phép yêu cầu.\n\n### Bài tập và kiểm tra\nThêm hai lịch có chủ đề khác nhau, mở trang và đọc riêng hàng tiêu đề để kiểm tra mỗi cột có tên rõ. Mở Developer Tools, tạm đổi src của ảnh để gây lỗi tải rồi kiểm tra alt và nội dung xung quanh vẫn đủ để tìm địa điểm. Nếu thêm ảnh làm bố cục tràn, thử CSS của bài tiếp theo.\n\n### Nguồn đọc thêm\n[MDN · HTML và khả năng tiếp cận](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML)",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "Tạo biểu mẫu có nhãn và dùng được bằng bàn phím",
            "content": "### Thiết kế nguyên mẫu đăng ký\nBiểu mẫu cần tên, email và buổi muốn tham gia. Dùng dữ liệu giả khi thử. Bài này kiểm tra giao diện và ràng buộc của trình duyệt. Bản tĩnh chưa có máy chủ tiếp nhận dữ liệu.\n\n```html\n<form aria-describedby=\"huong-dan\">\n  <p id=\"huong-dan\">Biểu mẫu minh họa. Dùng tên và email giả.</p>\n  <p><label for=\"ten\">Họ và tên (bắt buộc)</label><br>\n    <input id=\"ten\" type=\"text\" required></p>\n  <p><label for=\"email\">Email (bắt buộc)</label><br>\n    <input id=\"email\" type=\"email\" required></p>\n  <p><label for=\"buoi\">Chọn buổi</label><br>\n    <select id=\"buoi\"><option>12/01</option><option>26/01</option></select></p>\n  <button type=\"submit\">Thử kiểm tra biểu mẫu</button>\n</form>\n```\n\nCác ô trong nguyên mẫu cố ý không có thuộc tính name để trình duyệt không đưa giá trị nhập vào URL. Khi thực sự kết nối máy chủ, bổ sung name, action, method phù hợp và kiểm tra lại dữ liệu ở máy chủ.\n\n### Thử ba tình huống\nDùng Tab để đi lần lượt qua các ô, bấm nhãn bằng chuột và kiểm tra con trỏ vào đúng ô. Gửi khi bỏ trống tên rồi thử email abc để xem thông báo xác thực. Cuối cùng dùng email mau@example.org. Khi đó trình duyệt chấp nhận biểu mẫu, trang có thể tải lại và không lưu dữ liệu đăng ký.\n\n### Nguồn đọc thêm\n[MDN · Forms and buttons in HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_forms)",
            "acceptsPracticeSubmission": false
          },
          {
            "title": "CSS cho màn hình hẹp và kiểm tra trước khi bàn giao",
            "content": "### CSS tối thiểu cho hai trang\nTạo styles.css cạnh hai tệp HTML. Trong head của mỗi trang, thêm <link rel=\"stylesheet\" href=\"styles.css\"> và giữ thẻ viewport. Quy tắc dưới để chiều rộng theo cửa sổ, giới hạn độ dài dòng và đánh dấu vị trí bàn phím rõ ràng.\n\n```css\n* { box-sizing: border-box; }\nbody { margin: 0; color: #17223a; background: #fff; font: 1rem/1.6 system-ui; }\nheader, nav, main, footer { max-width: 56rem; margin-inline: auto; padding: 1rem; }\nimg { max-width: 100%; height: auto; }\nnav { display: flex; flex-wrap: wrap; gap: 1rem; }\na { color: #12417a; }\n:focus-visible { outline: 3px solid #12417a; outline-offset: 3px; }\ninput, select { max-width: 100%; font: inherit; }\n```\n\n### Ma trận kiểm tra\n| Tình huống | Thao tác | Kết quả mong đợi |\n|---|---|---|\n| Màn hình 320 px | Chọn chế độ thiết bị và cuộn hết trang | Văn bản, ảnh và điều hướng nằm trong khung |\n| Bàn phím | Tab qua liên kết, ô nhập và nút | Thấy chỉ báo và thao tác được |\n| HTML | Dán từng tệp vào Nu Html Checker | Sửa lỗi cấu trúc trước khi nộp |\n| Đường dẫn | Di chuyển cả thư mục và mở lại | Hai trang, CSS và ảnh vẫn tải |\n\n### Sản phẩm và thang tự chấm\nBàn giao hai trang và một stylesheet. Ghi lại các kết quả kiểm tra cùng một lỗi bạn đã sửa. Chấm 3 điểm cho cấu trúc, 2 cho liên kết và tài nguyên, 3 cho bàn phím cùng nhãn và 2 cho bố cục hẹp cùng bằng chứng kiểm tra.\n\n### Nguồn đọc thêm\n[MDN · Responsive web design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)\n\n[W3C · Nu Html Checker](https://validator.w3.org/nu/)",
            "acceptsPracticeSubmission": true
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
    "position": 12
  }
]
$content$::JSONB;
BEGIN
    SELECT co.author_id INTO default_author
    FROM courses co JOIN lesson_tests lt ON lt.course_id = co.id
    WHERE co.short_title = 'Chi tiêu bằng bảng tính' AND lt.guest_practice
    ORDER BY co.id LIMIT 1;

    IF default_author IS NULL THEN
        INSERT INTO users(email, display_name) VALUES ('catalog@gochoctap.invalid', 'Giảng viên mẫu')
        ON CONFLICT (email) DO NOTHING;
        SELECT id INTO default_author FROM users WHERE email = 'catalog@gochoctap.invalid';
    END IF;
    UPDATE users SET display_name = 'Giảng viên mẫu' WHERE email = 'catalog@gochoctap.invalid';

    FOR item IN SELECT value FROM jsonb_array_elements(catalog) LOOP
        course_key := NULL;
        quiz_key := NULL;
        IF (item->>'position')::INTEGER IN (1, 12) THEN
            SELECT c.id, t.id INTO course_key, quiz_key FROM courses c
            JOIN lesson_tests t ON t.course_id = c.id
            WHERE t.guest_practice AND c.short_title = item->>'shortTitle' AND c.title = item->>'title'
            ORDER BY c.id LIMIT 1;
        END IF;

        IF course_key IS NULL THEN
            INSERT INTO courses(title, short_title, description, learning_objectives, is_published,
                                requires_approval, author_id, sample_catalog_position)
            VALUES (item->>'title', item->>'shortTitle', item->>'description',
                    (SELECT string_agg(value, chr(10) ORDER BY n)
                     FROM jsonb_array_elements_text(item->'objectives') WITH ORDINALITY a(value, n)),
                    TRUE, (item->>'requiresApproval')::BOOLEAN, default_author, (item->>'position')::INTEGER)
            RETURNING id INTO course_key;
        ELSE
            UPDATE courses SET description = item->>'description', source_url = NULL,
                learning_objectives = (SELECT string_agg(value, chr(10) ORDER BY n)
                    FROM jsonb_array_elements_text(item->'objectives') WITH ORDINALITY a(value, n)),
                sample_catalog_position = (item->>'position')::INTEGER
            WHERE id = course_key;
        END IF;

        needs_quiz := quiz_key IS NULL;
        module_order := 0;
        FOR chapter IN SELECT value FROM jsonb_array_elements(item->'modules') LOOP
            SELECT m.id INTO module_key FROM modules m
            WHERE m.course_id = course_key AND m.title = chapter->>'title'
            ORDER BY m.id LIMIT 1;

            IF module_key IS NULL THEN
                INSERT INTO modules(course_id, title, "order")
                VALUES (course_key, chapter->>'title', module_order) RETURNING id INTO module_key;
            END IF;

            lesson_order := 0;
            FOR article IN SELECT value FROM jsonb_array_elements(chapter->'lessons') LOOP
                SELECT l.id INTO lesson_key FROM lessons l
                WHERE l.module_id = module_key AND l.lesson_type = 'blog' AND l.title = article->>'title'
                ORDER BY l.id LIMIT 1;

                IF lesson_key IS NULL THEN
                    INSERT INTO lessons(module_id, title, lesson_type, "order", accepts_practice_submission)
                    VALUES (module_key, article->>'title', 'blog', lesson_order,
                            (article->>'acceptsPracticeSubmission')::BOOLEAN)
                    RETURNING id INTO lesson_key;
                ELSE
                    UPDATE lessons SET accepts_practice_submission =
                        (article->>'acceptsPracticeSubmission')::BOOLEAN WHERE id = lesson_key;
                END IF;
                INSERT INTO lesson_blogs(id, content) VALUES (lesson_key, article->>'content')
                ON CONFLICT(id) DO UPDATE SET content = EXCLUDED.content;
                lesson_order := lesson_order + 1;
            END LOOP;
            module_order := module_order + 1;
        END LOOP;

        IF needs_quiz THEN
            INSERT INTO lessons(module_id, title, lesson_type, "order")
            VALUES (module_key, 'Quiz cuối khóa', 'test', lesson_order) RETURNING id INTO quiz_key;
            INSERT INTO lesson_tests(id, statement, course_id, guest_practice)
            VALUES (quiz_key, 'Chọn một đáp án đúng cho mỗi câu hỏi.', course_key,
                    NOT (item->>'requiresApproval')::BOOLEAN);
            question_order := 0;
            FOR question IN SELECT value FROM jsonb_array_elements(item->'questions') LOOP
                INSERT INTO test_question(test_id, statement, choices, correct_choice, "order")
                VALUES (quiz_key, question->>'statement', question->'choices',
                        (question->>'correctChoice')::INTEGER, question_order);
                question_order := question_order + 1;
            END LOOP;
        END IF;

        IF (item->>'position')::INTEGER = 1 THEN
            INSERT INTO files(author_id, provider, provider_value, mime_type, original_name, size_bytes)
            SELECT author_id, 'bundled', 'bang-chi-tieu-mau.csv', 'text/csv; charset=utf-8',
                   'bang-chi-tieu-mau.csv', 233
            FROM courses WHERE id = course_key RETURNING id INTO attachment_key;
            INSERT INTO lesson_resources(lesson_id, file_id)
            SELECT l.id, attachment_key FROM lessons l JOIN modules m ON m.id = l.module_id
            WHERE m.course_id = course_key AND m."order" = 0 AND l."order" = 0
            ORDER BY l.id LIMIT 1;
        END IF;
    END LOOP;
END;
$sample_catalog$;
