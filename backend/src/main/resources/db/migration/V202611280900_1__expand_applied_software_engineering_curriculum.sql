ALTER TABLE courses
    ADD COLUMN chapter_number INTEGER UNIQUE CHECK (chapter_number BETWEEN 1 AND 12),
    ADD COLUMN short_title TEXT,
    ADD COLUMN source_url TEXT,
    ADD COLUMN learning_objectives TEXT;

DO $migration$
DECLARE
    entry JSONB;
    section JSONB;
    article JSONB;
    target_course BIGINT;
    target_module BIGINT;
    target_lesson BIGINT;
    module_position INTEGER;
    lesson_position INTEGER;
    catalog CONSTANT JSONB := $curriculum$
[
  {
    "chapterNumber": 1,
    "shortTitle": "Vòng đời phần mềm",
    "title": "Chương 1: Tổng quan kỹ thuật phần mềm ứng dụng và các mô hình phát triển (SDLC)",
    "description": "Chọn quy trình phát triển dựa trên độ ổn định yêu cầu, rủi ro và tốc độ phản hồi.",
    "objectives": [
      "Giải thích vòng đời phần mềm",
      "So sánh mô hình phát triển",
      "Đọc chỉ số giao hàng"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc",
    "previousTitle": "Tổng Quan KTPM Ứng Dụng & SDLC",
    "previousDescription": "Nhận diện các giai đoạn phát triển phần mềm và chọn cách tổ chức dự án theo bối cảnh.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Chọn quy trình phát triển dựa trên độ ổn định yêu cầu, rủi ro và tốc độ phản hồi.\n\n- Giải thích vòng đời phần mềm\n- So sánh mô hình phát triển\n- Đọc chỉ số giao hàng\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Tư duy kỹ thuật",
            "content": "Chất lượng phần mềm phụ thuộc vào cả mã, con người, quy trình và vận hành. Xác định người dùng, người quyết định và người chịu trách nhiệm khi hệ thống gặp sự cố. Chi phí bảo trì và hậu quả khi lỗi xảy ra là đầu vào của thiết kế.\n\n### Ví dụ áp dụng\n\n| Điều kiện | Quy trình đáng cân nhắc |\n| --- | --- |\n| Yêu cầu và cách nghiệm thu ổn định | Tuần tự hoặc chữ V |\n| Giải pháp kỹ thuật có rủi ro chưa rõ | Lặp theo rủi ro |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-1-khai-niem-va-tu-duy-ky-thuat-phan-mem-ung-dung)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-1-1-phan-biet-viet-ma-va-ky-thuat-phan-mem)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-1-2-thach-thuc-cot-loi-cua-phan-mem-ung-dung-thuc-te)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-1-3-he-thong-xa-hoi-va-ky-thuat)"
          },
          {
            "title": "Quy trình cổ điển",
            "content": "SDLC theo dõi đầu ra từ yêu cầu tới vận hành. Thác nước phù hợp khi phạm vi ổn định. Chữ V ghép các mức đặc tả và kiểm thử. Tiến hóa giao dần giá trị; xoắn ốc ưu tiên rủi ro. So sánh bằng ma trận gồm chi phí đổi, khả năng kiểm chứng và thời điểm cần phản hồi.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-2-dong-đoi-phat-trien-phan-mem-va-cac-mo-hinh-quy-trinh-co-đien)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-2-1-cau-truc-mot-sdlc-tieu-chuan)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-2-2-mo-hinh-thac-nuoc-waterfall-model)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-2-3-mo-hinh-chu-v-v-model)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-2-4-mo-hinh-tien-hoa-va-xoan-oc)\n[Đọc tiểu mục 5 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-2-5-ma-tran-đanh-gia-va-lua-chon-mo-hinh-sdlc)"
          },
          {
            "title": "Agile, Lean và XP",
            "content": "Scrum tổ chức quanh mục tiêu Sprint; Review lấy phản hồi về sản phẩm và Retrospective cải thiện cách làm. Kanban giới hạn việc đang làm để lộ điểm tắc. XP tăng phản hồi kỹ thuật qua test trước, tích hợp liên tục và lập trình cặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-3-phuong-phap-luan-agile-va-lean-trong-phat-trien-ung-dung)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-3-1-tuyen-ngon-agile-va-tu-duy-phat-trien-linh-hoat)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-3-2-khung-lam-viec-scrum)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-3-3-phuong-phap-kanban-va-triet-ly-lean-trong-phan-mem)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-3-4-extreme-programming-va-ky-luat-ky-thuat)"
          },
          {
            "title": "DevOps và đo lường",
            "content": "Nhóm phát triển và vận hành chia sẻ trách nhiệm giao hàng. Kiểm tra bảo mật sớm giảm chi phí phát hiện. Đọc tần suất triển khai và thời gian giao thay đổi cùng tỷ lệ triển khai lỗi và thời gian phục hồi.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-4-van-hoa-devops-devsecops-va-đo-luong-hieu-nang-ky-thuat)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-4-1-su-chuyen-dich-van-hoa-tu-silo-sang-devops)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-4-2-devsecops-va-nguyen-ly-bao-mat-dich-trai)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-4-3-đinh-luong-hieu-nang-ky-thuat-bang-4-chi-so-dora)"
          },
          {
            "title": "AI trong vòng đời",
            "content": "AI hỗ trợ kiểm tra yêu cầu, dự thảo test và giải thích mã. Giới hạn dữ liệu, phạm vi quyền và yêu cầu phê duyệt cho tác tử. Tăng tốc sinh mã có thể chuyển nút thắt sang kiểm duyệt và phối hợp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-5-xu-huong-tien-phong-ai-augmented-sdlc)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-5-1-tac-đong-cua-genai-va-llm-len-cac-giai-đoan-sdlc)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-5-2-chuyen-dich-vai-tro-lap-trinh-vien)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-5-3-thach-thuc-rui-ro-bao-mat-va-ao-giac-cua-mo-hinh-ai)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-5-4-buoc-nhay-vot-2026-tu-ai-ho-tro-assistance-sang-ky-nguyen-tac-tu-đieu-phoi-agentic-sdlc)\n[Đọc tiểu mục 5 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_1-su-sup-đo-thoi-gian-chu-ky-cycle-time-collapse)\n[Đọc tiểu mục 6 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_2-ky-su-tu-nguoi-thuc-thi-implementer-tro-thanh-nguoi-đieu-phoi-orchestrator)\n[Đọc tiểu mục 7 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_3-cuoc-cach-mang-onboarding-mo-hinh-dynamic-surge-staffing)\n[Đọc tiểu mục 8 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_4-nghich-ly-cong-tac-the-collaboration-paradox)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Trong Dr May Day, so sánh cách phát triển phân hệ có rủi ro cao và phần giao diện cần phản hồi liên tục. Lập bảng Kanban có giới hạn WIP và tính các chỉ số DORA trên dữ liệu của bài thực hành.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_3-tinh-huong-minh-hoa-illustrative-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nTrong Dr May Day, so sánh cách phát triển phân hệ có rủi ro cao và phần giao diện cần phản hồi liên tục. Lập bảng Kanban có giới hạn WIP và tính các chỉ số DORA trên dữ liệu của bài thực hành.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Giải thích vòng đời phần mềm như thế nào? Nêu ví dụ và bằng chứng.\n- So sánh mô hình phát triển như thế nào? Nêu ví dụ và bằng chứng.\n- Đọc chỉ số giao hàng như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch01_tong_quan_sdlc#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Vòng đời phần mềm"
  },
  {
    "chapterNumber": 2,
    "shortTitle": "Yêu cầu và thiết kế",
    "title": "Chương 2: Kỹ thuật yêu cầu và thiết kế hệ thống",
    "description": "Chuyển nhu cầu thành đặc tả có thể kiểm tra, mô hình C4 và ma trận truy vết.",
    "objectives": [
      "Phân biệt các cấp yêu cầu",
      "Viết điều kiện nghiệm thu",
      "Mô hình hóa và truy vết"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4",
    "previousTitle": "Yêu Cầu & Thiết Kế C4 Model",
    "previousDescription": "Ghi yêu cầu có thể nghiệm thu và diễn đạt kiến trúc bằng các sơ đồ C4.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Chuyển nhu cầu thành đặc tả có thể kiểm tra, mô hình C4 và ma trận truy vết.\n\n- Phân biệt các cấp yêu cầu\n- Viết điều kiện nghiệm thu\n- Mô hình hóa và truy vết\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Đặc tả yêu cầu",
            "content": "Nhu cầu nghiệp vụ giải thích mục đích, yêu cầu người dùng nói về công việc, yêu cầu hệ thống xác định hành vi và ràng buộc. Thu thập qua phỏng vấn và quan sát. Đổi yêu cầu nhanh thành một ngưỡng có thể đo. Dùng INVEST để xem xét User Story, Given–When–Then cho tiêu chí nghiệm thu và SRS cho đặc tả có mã định danh.\n\n### Ví dụ áp dụng\n\n| Mức C4 | Câu hỏi trả lời |\n| --- | --- |\n| Context | Ai tương tác với hệ thống? |\n| Container | Các ứng dụng và kho dữ liệu chính là gì? |\n| Component | Trách nhiệm bên trong một container được chia ra sao? |\n\n### Sơ đồ luồng dữ liệu minh họa\n\n```text\nHọc viên → Giao diện đăng ký → Dịch vụ khóa học → Kho ghi danh\n                                  ↓\n                              Giảng viên\n```\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-ky-thuat-yeu-cau-phan-mem-requirements-engineering)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-1-khai-niem-vai-tro-va-phan-cap-yeu-cau-phan-mem)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-2-quy-trinh-ky-thuat-yeu-cau-requirements-engineering-process)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-3-phan-loai-yeu-cau-chuc-nang-va-yeu-cau-phi-chuc-nang-theo-iso-iec-25010)\n[Đọc tiểu mục 5 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-4-đac-ta-yeu-cau-user-story-bo-tieu-chi-invest-va-gherkin-bdd)\n[Đọc tiểu mục 6 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-5-chuan-hoa-tai-lieu-đac-ta-yeu-cau-phan-mem-srs)\n[Đọc tiểu mục 7 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-1-6-cac-sai-lam-pho-bien-trong-thuc-hanh-ky-thuat-yeu-cau)"
          },
          {
            "title": "Mô hình nghiệp vụ và C4",
            "content": "DFD biểu diễn nơi dữ liệu phát sinh, biến đổi và lưu trữ. Use case làm rõ mục tiêu tác nhân, biểu đồ hoạt động mô tả nhánh và trình tự. C4 đi từ bối cảnh qua container, component đến code. Chọn mức phù hợp với người đọc; container trong C4 có nghĩa rộng hơn Docker.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-2-mo-hinh-hoa-yeu-cau-va-kien-truc-he-thong)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-2-1-phuong-phap-phan-tich-co-cau-truc-kinh-đien)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-2-2-phan-tich-ca-su-dung-va-luong-nghiep-vu)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-2-3-mo-hinh-hoa-kien-truc-he-thong-c4-c4-model)"
          },
          {
            "title": "Truy vết thay đổi",
            "content": "RTM nối yêu cầu với thiết kế, mã và kiểm thử. Truy vết xuôi phát hiện yêu cầu thiếu kiểm thử; truy vết ngược tìm lý do tồn tại của một thành phần. Trước khi đổi baseline, xác định dữ liệu, giao diện, lịch phát hành và rủi ro bị ảnh hưởng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-3-quan-tri-yeu-cau-va-bien-đong-he-thong)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-3-1-ma-tran-truy-vet-yeu-cau-rtm-requirements-traceability-matrix)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_2-3-2-quan-ly-thay-đoi-yeu-cau-va-phan-tich-tac-đong)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Từ thay đổi luồng phân loại bệnh án giả định, xác định trách nhiệm từng tác nhân. Viết User Story và BDD, dựng DFD và hai mức C4 đầu, rồi liên kết các đầu ra với yêu cầu.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nTừ thay đổi luồng phân loại bệnh án giả định, xác định trách nhiệm từng tác nhân. Viết User Story và BDD, dựng DFD và hai mức C4 đầu, rồi liên kết các đầu ra với yêu cầu.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Phân biệt các cấp yêu cầu như thế nào? Nêu ví dụ và bằng chứng.\n- Viết điều kiện nghiệm thu như thế nào? Nêu ví dụ và bằng chứng.\n- Mô hình hóa và truy vết như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch02_yeu_cau_thiet_ke_c4#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Phân tích yêu cầu"
  },
  {
    "chapterNumber": 3,
    "shortTitle": "Đối tượng và mã sạch",
    "title": "Chương 3: Thiết kế hướng đối tượng và các nguyên lý mã nguồn sạch",
    "description": "Tổ chức trách nhiệm của đối tượng và cải thiện mã từng bước với kiểm thử bảo vệ.",
    "objectives": [
      "Áp dụng OOP, CRC và GRASP",
      "Tái cấu trúc an toàn",
      "Giải thích SOLID và hướng phụ thuộc"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code",
    "previousTitle": "OOP & Clean Code SOLID",
    "previousDescription": "Vận dụng đóng gói, đa hình và SOLID để tổ chức mã dễ thay đổi và kiểm thử.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Tổ chức trách nhiệm của đối tượng và cải thiện mã từng bước với kiểm thử bảo vệ.\n\n- Áp dụng OOP, CRC và GRASP\n- Tái cấu trúc an toàn\n- Giải thích SOLID và hướng phụ thuộc\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Trách nhiệm của đối tượng",
            "content": "Đóng gói bảo vệ trạng thái qua giao diện; trừu tượng giữ lại hành vi cần thiết; kế thừa đòi quan hệ kiểu phù hợp; đa hình cho phép gọi qua hợp đồng chung. Thẻ CRC ghi lớp, trách nhiệm và cộng tác. GRASP giao quyết định cho đối tượng có thông tin và giảm liên kết không cần thiết.\n\n### Ví dụ áp dụng\n\n| Thành phần | Trách nhiệm |\n| --- | --- |\n| Đối tượng nghiệp vụ | Giữ bất biến của dữ liệu |\n| Dịch vụ ứng dụng | Điều phối ca sử dụng |\n| Adapter | Kết nối lưu trữ hoặc framework |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-1-phan-tich-va-thiet-ke-huong-đoi-tuong)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-1-1-cac-tru-cot-huong-đoi-tuong-trong-ung-dung-thuc-te)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-1-2-ky-thuat-the-crc-va-phan-bo-trach-nhiem)"
          },
          {
            "title": "Tái cấu trúc",
            "content": "Hàm dài, dữ liệu đi theo cụm, tên mơ hồ và lớp làm quá nhiều việc là dấu hiệu để xem xét. Viết kiểm thử đặc trưng trước, thay đổi cấu trúc thành từng bước nhỏ, rồi chạy test sau mỗi bước.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-2-cac-nguyen-ly-ma-nguon-sach-va-tai-cau-truc)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-2-1-triet-ly-ma-nguon-sach-va-nhan-dien-mui-ma-nguon)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-2-2-ky-thuat-tai-cau-truc-ma-nguon-an-toan)"
          },
          {
            "title": "SOLID và kiến trúc sạch",
            "content": "SRP giới hạn lý do thay đổi, OCP mở rộng qua hợp đồng, LSP bảo vệ khả năng thay thế, ISP tách giao diện theo người dùng, DIP đặt trừu tượng gần nghiệp vụ. Quy tắc phụ thuộc hướng vào trong; adapter chịu phần kết nối hạ tầng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-3-cac-nguyen-ly-thiet-ke-solid-va-kien-truc-sach)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-3-1-bo-5-nguyen-ly-solid-trong-lap-trinh-huong-đoi-tuong)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-3-2-kien-truc-sach-va-tach-biet-trach-nhiem)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Phân tích lớp quản lý UAS7 như một ví dụ về cấu trúc phần mềm. Tách kiểm tra, tính toán và lưu trữ. Viết thẻ CRC, test giữ hành vi và vẽ lại hướng phụ thuộc.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nPhân tích lớp quản lý UAS7 như một ví dụ về cấu trúc phần mềm. Tách kiểm tra, tính toán và lưu trữ. Viết thẻ CRC, test giữ hành vi và vẽ lại hướng phụ thuộc.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Áp dụng OOP, CRC và GRASP như thế nào? Nêu ví dụ và bằng chứng.\n- Tái cấu trúc an toàn như thế nào? Nêu ví dụ và bằng chứng.\n- Giải thích SOLID và hướng phụ thuộc như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch03_oop_clean_code#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Lập trình hướng đối tượng"
  },
  {
    "chapterNumber": 4,
    "shortTitle": "Mẫu thiết kế",
    "title": "Chương 4: Mẫu thiết kế thực chiến trong ứng dụng doanh nghiệp",
    "description": "Chọn mẫu GoF từ vấn đề thực tế, tính gắn kết của mô-đun và chi phí đổi mã.",
    "objectives": [
      "Phân loại mẫu GoF",
      "Chọn mẫu theo lý do thay đổi",
      "Phối hợp nhiều mẫu"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien",
    "previousTitle": "Design Patterns Thực Chiến",
    "previousDescription": "Chọn mẫu thiết kế phù hợp dựa trên điểm thay đổi thực tế.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Chọn mẫu GoF từ vấn đề thực tế, tính gắn kết của mô-đun và chi phí đổi mã.\n\n- Phân loại mẫu GoF\n- Chọn mẫu theo lý do thay đổi\n- Phối hợp nhiều mẫu\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Vai trò của mẫu",
            "content": "Một mẫu diễn đạt bối cảnh, vấn đề, lực tác động và hệ quả. Nhóm GoF tổ chức mẫu theo khởi tạo, cấu trúc và hành vi. Đánh giá mức phụ thuộc giữa các phần và sự gắn kết trách nhiệm trước khi tăng số lớp.\n\n### Ví dụ áp dụng\n\n| Điểm thay đổi | Mẫu gợi ý |\n| --- | --- |\n| Giao diện bên thứ ba khác chuẩn nội bộ | Adapter |\n| Nhiều cách tính phí có cùng hợp đồng | Strategy |\n| Một thao tác cần báo nhiều bên quan tâm | Observer |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-1-khai-niem-va-phan-loai-mau-thiet-ke)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-1-1-lich-su-va-vai-tro-cua-mau-thiet-ke)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-1-2-phan-loai-mau-thiet-ke-theo-muc-đich-su-dung)"
          },
          {
            "title": "Khởi tạo và cấu trúc",
            "content": "Factory Method tách quyết định tạo đối tượng. Builder tổ chức cấu hình từng bước. Singleton có thể gây khó cô lập khi kiểm thử. Adapter đổi giao diện, Decorator thêm hành vi, Facade đơn giản hóa cửa vào, Proxy điều tiết tương tác với đối tượng thật.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-2-cac-mau-thiet-ke-khoi-tao-va-cau-truc-pho-bien)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-2-1-cac-mau-thiet-ke-khoi-tao-trong-lap-trinh-creational-patterns)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-2-2-cac-mau-thiet-ke-cau-truc-trong-lap-trinh-structural-patterns)"
          },
          {
            "title": "Hành vi",
            "content": "Strategy thay thuật toán, Observer thông báo cho bên đăng ký, Command đóng gói yêu cầu và State biểu diễn hành vi theo trạng thái. Khi ghép mẫu, xác định phần nào quyết định và lỗi được truyền về đâu.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-3-cac-mau-thiet-ke-hanh-vi-va-tich-hop-kien-truc-hien-đai)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-3-1-cac-mau-thiet-ke-hanh-vi-pho-bien-behavioral-patterns)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-3-2-ket-hop-mau-thiet-ke-trong-kien-truc-he-thong-doanh-nghiep)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Phân tích luồng đa kênh thông báo/đa nhà cung cấp trong ví dụ Dr May Day. Vẽ sơ đồ cộng tác. Thay dịch vụ bên ngoài bằng đối tượng kiểm thử và kiểm tra ảnh hưởng khi đổi một chiến lược.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nPhân tích luồng đa kênh thông báo/đa nhà cung cấp trong ví dụ Dr May Day. Vẽ sơ đồ cộng tác. Thay dịch vụ bên ngoài bằng đối tượng kiểm thử và kiểm tra ảnh hưởng khi đổi một chiến lược.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Phân loại mẫu GoF như thế nào? Nêu ví dụ và bằng chứng.\n- Chọn mẫu theo lý do thay đổi như thế nào? Nêu ví dụ và bằng chứng.\n- Phối hợp nhiều mẫu như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch04_design_patterns_thuc_chien#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Mẫu khởi tạo và cấu trúc"
  },
  {
    "chapterNumber": 5,
    "shortTitle": "Quản lý Agile",
    "title": "Chương 5: Quản lý dự án Agile và văn hóa DevSecOps",
    "description": "Điều phối nhóm với Scrum và tích hợp kiểm soát chất lượng vào pipeline.",
    "objectives": [
      "Làm rõ backlog và ước lượng",
      "Chọn cách phối hợp nhiều nhóm",
      "Thiết kế cổng chất lượng"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops",
    "previousTitle": "Agile Project & DevSecOps",
    "previousDescription": "Lập kế hoạch theo giá trị và tích hợp phản hồi, kiểm thử và bảo mật vào luồng giao hàng.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Điều phối nhóm với Scrum và tích hợp kiểm soát chất lượng vào pipeline.\n\n- Làm rõ backlog và ước lượng\n- Chọn cách phối hợp nhiều nhóm\n- Thiết kế cổng chất lượng\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Thực hành Scrum",
            "content": "Refinement giải quyết phụ thuộc trước Sprint. Definition of Ready giúp đánh giá công việc đã rõ để bắt đầu, Definition of Done mô tả chất lượng đầu ra. Planning Poker dùng ước lượng độc lập để phát hiện khác biệt trong cách hiểu. So sánh SAFe và LeSS theo quyền quyết định và cách phối hợp backlog.\n\n### Ví dụ áp dụng\n\n| Giai đoạn | Đầu ra |\n| --- | --- |\n| Refinement | Yêu cầu đã rõ điều kiện nghiệm thu |\n| CI | Báo cáo kiểm thử và bản đóng gói |\n| Phát hành | Phiên bản và cách quay lui |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-1-quan-ly-du-an-agile-va-khung-lam-viec-scrum-nang-cao)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-1-1-thuc-hanh-agile-va-scrum-trong-nhom-lop)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-1-2-mo-rong-agile-trong-doanh-nghiep)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-1-3-cac-sai-lam-pho-bien-khi-van-hanh-scrum-trong-thuc-te)"
          },
          {
            "title": "Tự động hóa và dịch trái",
            "content": "CI kiểm tra mỗi thay đổi; CD giữ sản phẩm có thể giao hoặc tự triển khai tùy chính sách. Git Flow phân vai nhánh, làm việc gần nhánh chính giảm chậm tích hợp. SAST xem mã, DAST quan sát ứng dụng, SCA đánh giá phụ thuộc. Hạ tầng dạng mã giúp xem và lặp lại thay đổi cấu hình.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-2-van-hoa-devsecops-va-quy-trinh-ci-cd)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-2-1-tu-đong-hoa-ha-tang-va-trien-khai)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-2-2-van-hoa-devsecops-va-nguyen-ly-shift-left-security)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-2-3-quan-ly-cau-hinh-ha-tang-duoi-dang-ma-nguon-infrastructure-as-code)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Khi hệ thống giả định mở rộng tới nhiều bệnh viện, phân tích phụ thuộc giữa các đội. Thực hành Planning Poker, biểu diễn luồng nhánh và xây dựng cổng phân tích chất lượng, bảo mật.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nKhi hệ thống giả định mở rộng tới nhiều bệnh viện, phân tích phụ thuộc giữa các đội. Thực hành Planning Poker, biểu diễn luồng nhánh và xây dựng cổng phân tích chất lượng, bảo mật.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Làm rõ backlog và ước lượng như thế nào? Nêu ví dụ và bằng chứng.\n- Chọn cách phối hợp nhiều nhóm như thế nào? Nêu ví dụ và bằng chứng.\n- Thiết kế cổng chất lượng như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#tai-lieu-tham-khao-bat-buoc)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch05_agile_devsecops#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Quản lý Agile"
  },
  {
    "chapterNumber": 6,
    "shortTitle": "Kiến trúc vi dịch vụ",
    "title": "Chương 6: Kiến trúc phần mềm hiện đại: Monolith, Microservices và Event-Driven Architecture",
    "description": "Chọn ranh giới triển khai và thiết kế luồng giao tiếp phân tán.",
    "objectives": [
      "So sánh các kiến trúc",
      "Mô hình hóa sự kiện và Saga",
      "Di trú theo từng phần"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda",
    "previousTitle": "Microservices & EDA Architecture",
    "previousDescription": "Phân chia mô-đun theo nghiệp vụ và thiết kế giao tiếp bất đồng bộ có thể phục hồi.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Chọn ranh giới triển khai và thiết kế luồng giao tiếp phân tán.\n\n- So sánh các kiến trúc\n- Mô hình hóa sự kiện và Saga\n- Di trú theo từng phần\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Nguyên khối và vi dịch vụ",
            "content": "Modular monolith có ranh giới nghiệp vụ nhưng giao cùng một đơn vị. Vi dịch vụ tự quản dữ liệu và vòng đời, đổi lại cần xử lý chi phí mạng. Strangler Fig chuyển dần từng phần qua điểm định tuyến.\n\n### Ví dụ áp dụng\n\n| Nhu cầu | Kiểu tương tác |\n| --- | --- |\n| Xác nhận ngay dữ liệu đầu vào | Yêu cầu và phản hồi |\n| Cập nhật một báo cáo có thể trễ | Sự kiện bất đồng bộ |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-1-cac-phong-cach-kien-truc-phan-mem-co-đien-va-hien-đai)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-1-1-kien-truc-monolith-va-noi-long-phu-thuoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-1-2-kien-truc-microservices)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-1-3-chien-luoc-di-tru-mau-strangler-fig)"
          },
          {
            "title": "Sự kiện và giao dịch",
            "content": "Broker chuyển sự kiện từ bên phát đến bên nhận. Consumer cần xử lý thông điệp trùng, sai thứ tự và thử lại. Khi mạng phân hoạch, CAP đặt đánh đổi giữa nhất quán và sẵn sàng. Saga dùng giao dịch cục bộ và thao tác bù. Làm rõ trạng thái trung gian với người dùng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-2-kien-truc-huong-su-kien-va-quan-tri-du-lieu-phan-tan)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-2-1-kien-truc-huong-su-kien-event-driven-architecture)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-2-2-quan-ly-giao-dich-phan-tan-trong-microservices)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-2-3-so-sanh-giao-tiep-đong-bo-va-bat-đong-bo-giua-cac-dich-vu)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Vẽ ranh giới dịch vụ trong Dr May Day. Chọn nơi cần trả lời ngay, nơi có thể làm bất đồng bộ. Mô phỏng sự kiện lặp và quan sát cách luồng quay về trạng thái nhất quán.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nVẽ ranh giới dịch vụ trong Dr May Day. Chọn nơi cần trả lời ngay, nơi có thể làm bất đồng bộ. Mô phỏng sự kiện lặp và quan sát cách luồng quay về trạng thái nhất quán.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- So sánh các kiến trúc như thế nào? Nêu ví dụ và bằng chứng.\n- Mô hình hóa sự kiện và Saga như thế nào? Nêu ví dụ và bằng chứng.\n- Di trú theo từng phần như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#tai-lieu-tham-khao-bat-buoc)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch06_kien_truc_microservices_eda#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Biên dịch vụ"
  },
  {
    "chapterNumber": 7,
    "shortTitle": "Kiểm thử tự động",
    "title": "Chương 7: Kiểm thử tự động và luồng tích hợp triển khai liên tục",
    "description": "Xây dựng bộ kiểm thử tin cậy và dùng kết quả để kiểm soát phát hành.",
    "objectives": [
      "Chọn tầng kiểm thử",
      "Đọc coverage",
      "Thiết kế pipeline và kiểm thử hợp đồng"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd",
    "previousTitle": "Kiểm Thử Tự Động & CI/CD",
    "previousDescription": "Viết kiểm thử theo hành vi và xác định các bước của pipeline tích hợp và phát hành.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Xây dựng bộ kiểm thử tin cậy và dùng kết quả để kiểm soát phát hành.\n\n- Chọn tầng kiểm thử\n- Đọc coverage\n- Thiết kế pipeline và kiểm thử hợp đồng\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Chiến lược kiểm thử",
            "content": "Unit kiểm tra một đơn vị, integration kiểm tra ranh giới, E2E xác minh hành trình người dùng. TDD đi từ test thất bại sang thay đổi tối thiểu và tái cấu trúc. Property-based testing kiểm tra bất biến; mutation testing đánh giá khả năng phát hiện thay đổi. Đọc coverage cùng chất lượng assertion.\n\n### Ví dụ áp dụng\n\n| Kiểm thử | Ví dụ trong quản lý khóa |\n| --- | --- |\n| Unit | Tính phần trăm bài đã học |\n| Integration | Ghi dấu hoàn thành và đọc lại |\n| E2E | Học viên mở bài và thấy tiến độ cập nhật |\n\n### Ví dụ kiểm thử đơn vị\n\n```ts\nconst completionPercent = (done: number, total: number) =>\n  total === 0 ? 0 : Math.floor((done / total) * 100);\n\nexpect(completionPercent(1, 4)).toBe(25);\nexpect(completionPercent(0, 0)).toBe(0);\n```\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-1-cac-kien-truc-va-phuong-phap-kiem-thu-phan-mem-hien-đai)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-1-1-thap-kiem-thu-phan-mem-testing-pyramid)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-1-2-cac-triet-ly-va-ky-thuat-kiem-thu-tien-tien)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-1-3-đo-luong-chat-luong-bo-kiem-thu-bang-code-coverage)"
          },
          {
            "title": "Test double và tích hợp",
            "content": "Dummy lấp tham số, stub trả kết quả định trước, spy ghi tương tác, mock kiểm tra kỳ vọng, fake có triển khai giản lược. Pipeline chạy kiểm tra rẻ trước và giữ artifact. Contract test xác nhận hành vi mà consumer thực sự dựa vào.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-2-tu-đong-hoa-kiem-thu-va-luong-ci-cd)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-2-1-ky-thuat-gia-lap-trong-kiem-thu)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-2-2-thiet-lap-luong-tich-hop-va-phan-phoi-lien-tuc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_7-2-3-kiem-thu-hop-đong-giua-cac-microservices-contract-testing)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Chọn hồi quy phù hợp cho từng tầng kiểm thử của ví dụ. Tạo test double cho một phụ thuộc, thêm ca biên và xuất báo cáo kiểm thử trong pipeline.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nChọn hồi quy phù hợp cho từng tầng kiểm thử của ví dụ. Tạo test double cho một phụ thuộc, thêm ca biên và xuất báo cáo kiểm thử trong pipeline.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Chọn tầng kiểm thử như thế nào? Nêu ví dụ và bằng chứng.\n- Đọc coverage như thế nào? Nêu ví dụ và bằng chứng.\n- Thiết kế pipeline và kiểm thử hợp đồng như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch07_kiem_thu_tu_dong_cicd#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Thiết kế kiểm thử"
  },
  {
    "chapterNumber": 8,
    "shortTitle": "API và dữ liệu",
    "title": "Chương 8: Thiết kế giao diện lập trình ứng dụng và quản trị dữ liệu quy mô lớn",
    "description": "Thiết kế hợp đồng API và đo hiệu quả của các lựa chọn lưu trữ, truy vấn.",
    "objectives": [
      "So sánh REST, GraphQL và gRPC",
      "Chọn chính sách cache",
      "Đánh giá mở rộng dữ liệu"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon",
    "previousTitle": "Thiết Kế API & Dữ Liệu Lớn",
    "previousDescription": "Thiết kế hợp đồng API rõ ràng và chọn cách phân trang, lưu trữ theo mẫu truy vấn.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Thiết kế hợp đồng API và đo hiệu quả của các lựa chọn lưu trữ, truy vấn.\n\n- So sánh REST, GraphQL và gRPC\n- Chọn chính sách cache\n- Đánh giá mở rộng dữ liệu\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Hợp đồng API",
            "content": "REST tổ chức theo tài nguyên và ngữ nghĩa HTTP. GraphQL cho phép chọn dữ liệu theo schema và cần kiểm soát độ phức tạp. gRPC có hợp đồng kiểu rõ và streaming. Đánh giá theo bên tiêu thụ, độ trễ, tương thích và chi phí đổi phiên bản.\n\n### Ví dụ áp dụng\n\n| Kiểu API | Câu hỏi thiết kế |\n| --- | --- |\n| REST | Tài nguyên và thao tác HTTP là gì? |\n| GraphQL | Client cần chọn trường nào? |\n| gRPC | Dịch vụ cần hợp đồng kiểu nào? |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-1-cac-kien-truc-giao-dien-lap-trinh-ung-dung-hien-đai)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-1-1-kien-truc-rest)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-1-2-cac-giao-thuc-truyen-tai-du-lieu-nang-cao)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-1-3-so-sanh-va-lua-chon-kien-truc-api-phu-hop)"
          },
          {
            "title": "Cache và dữ liệu",
            "content": "Cache-aside nạp khi thiếu; write-through cập nhật đồng bộ; write-back trì hoãn ghi. Cân nhắc TTL, độ mới và khả năng nhiều yêu cầu dồn cùng lúc. Index cải thiện đọc phù hợp với chi phí ghi. Replication có độ trễ, sharding cần khóa phân mảnh tốt. CQRS tách mô hình đọc và ghi khi cần.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-2-quan-tri-du-lieu-va-toi-uu-hieu-nang-he-thong)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-2-1-ky-thuat-luu-tru-đem-caching)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-2-2-ky-thuat-toi-uu-va-mo-rong-co-so-du-lieu)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_8-2-3-xu-huong-cqrs-cho-he-thong-co-mat-đo-đoc-cao)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Với dashboard giả định, đo thời gian từ API tới CSDL và số truy vấn. So sánh truy vấn theo lô, chỉ mục và cache. Kiểm tra điều gì xảy ra khi dữ liệu nguồn đổi.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nVới dashboard giả định, đo thời gian từ API tới CSDL và số truy vấn. So sánh truy vấn theo lô, chỉ mục và cache. Kiểm tra điều gì xảy ra khi dữ liệu nguồn đổi.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- So sánh REST, GraphQL và gRPC như thế nào? Nêu ví dụ và bằng chứng.\n- Chọn chính sách cache như thế nào? Nêu ví dụ và bằng chứng.\n- Đánh giá mở rộng dữ liệu như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch08_api_du_lieu_lon#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Hợp đồng API"
  },
  {
    "chapterNumber": 9,
    "shortTitle": "Trợ lý lập trình AI",
    "title": "Chương 9: Kỹ thuật phần mềm tăng cường trí tuệ nhân tạo và trợ lý lập trình tạo sinh",
    "description": "Dùng AI trong quy trình phát triển có kiểm duyệt, đánh giá và quản trị dữ liệu.",
    "objectives": [
      "Đọc giới hạn benchmark",
      "Viết yêu cầu có điều kiện kiểm chứng",
      "Kiểm duyệt mã và nguồn phụ thuộc"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm",
    "previousTitle": "KTPM Tăng Cường AI & LLM",
    "previousDescription": "Dùng LLM hỗ trợ kỹ thuật phần mềm với ngữ cảnh, đánh giá và bước kiểm tra của con người.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Dùng AI trong quy trình phát triển có kiểm duyệt, đánh giá và quản trị dữ liệu.\n\n- Đọc giới hạn benchmark\n- Viết yêu cầu có điều kiện kiểm chứng\n- Kiểm duyệt mã và nguồn phụ thuộc\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Đánh giá và áp dụng AI",
            "content": "HumanEval tập trung vào tác vụ hàm; SWE-bench đặt vấn đề trong kho mã. Pass@k phản ánh cơ hội có ít nhất một kết quả đúng trong k mẫu. RAG truy xuất ngữ cảnh trước khi sinh nhưng có thể chọn nguồn sai. Viết yêu cầu nêu phạm vi, quy ước và tiêu chí có thể kiểm tra.\n\n### Ví dụ áp dụng\n\n| Điều kiện | Bằng chứng |\n| --- | --- |\n| Mô hình đề xuất thư viện | Registry và tài liệu chính thức |\n| Mô hình đề xuất sửa hành vi | Test có ca biên và diff được duyệt |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-1-tri-tue-nhan-tao-trong-ky-thuat-phan-mem)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-1-1-buc-tranh-toan-canh-ai-cho-ky-thuat-phan-mem)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-1-2-tro-ly-lap-trinh-va-đai-ly-ai-tu-đong)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-1-3-tich-hop-tro-ly-ai-vao-quy-trinh-phat-trien)"
          },
          {
            "title": "Kiểm duyệt và chính sách",
            "content": "Đối chiếu API và thư viện với tài liệu thật, đọc diff, chạy test độc lập và kiểm tra bản quyền. Giới hạn dữ liệu nhạy cảm và quyền của tác tử. Tách quyết định nghiệp vụ cần tính xác định khỏi đầu ra xác suất trong ứng dụng rủi ro cao.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-2-quy-trinh-kiem-duyet-ma-nguon-va-quan-tri-rui-ro-khi-dung-ai)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-2-1-quy-trinh-kiem-duyet-ma-do-ai-sinh-ra)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-2-2-kiem-soat-an-toan-va-no-ky-thuat-do-ai)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#anti-pattern-—-tuyet-đoi-khong-ap-dung-cho-quyet-đinh-cap-cuu-phan-ve)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#du-co-hien-thi-confidence-score-va-co-human-in-the-loop-đi-kem)\n[Đọc tiểu mục 5 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#kien-truc-bat-buoc-—-rule-based-engine-tat-đinh-theo-tieu-chi-lam-sang)\n[Đọc tiểu mục 6 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#wao-eaaci-tach-biet-hoan-toan-khoi-moi-pipeline-suy-luan-ai-xac-suat)\n[Đọc tiểu mục 7 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_9-2-3-xay-dung-chinh-sach-su-dung-ai-co-trach-nhiem-trong-to-chuc)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Tình huống thư viện không được xác minh cho thấy đầu ra trôi chảy vẫn có thể sai. Viết hai prompt cho cùng nhiệm vụ, kiểm tra bằng checklist và nêu rõ bước nào người phụ trách phải duyệt.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nTình huống thư viện không được xác minh cho thấy đầu ra trôi chảy vẫn có thể sai. Viết hai prompt cho cùng nhiệm vụ, kiểm tra bằng checklist và nêu rõ bước nào người phụ trách phải duyệt.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Đọc giới hạn benchmark như thế nào? Nêu ví dụ và bằng chứng.\n- Viết yêu cầu có điều kiện kiểm chứng như thế nào? Nêu ví dụ và bằng chứng.\n- Kiểm duyệt mã và nguồn phụ thuộc như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch09_ai_augmented_se_llm#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Tương tác với LLM"
  },
  {
    "chapterNumber": 10,
    "shortTitle": "Vận hành mô hình AI",
    "title": "Chương 10: Vận hành mô hình máy tính và tích hợp hệ thống trí tuệ nhân tạo",
    "description": "Quản lý phiên bản dữ liệu và vận hành mô hình với điều kiện quay lui.",
    "objectives": [
      "Truy vết dữ liệu, mã và mô hình",
      "Phân biệt hai loại drift",
      "Đánh giá lượng tử hóa và phát hành"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai",
    "previousTitle": "Vận Hành AI & MLOps",
    "previousDescription": "Quản lý phiên bản mô hình, kiểm tra dữ liệu và theo dõi hành vi sau triển khai.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Quản lý phiên bản dữ liệu và vận hành mô hình với điều kiện quay lui.\n\n- Truy vết dữ liệu, mã và mô hình\n- Phân biệt hai loại drift\n- Đánh giá lượng tử hóa và phát hành\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Dòng đời mô hình",
            "content": "DVC theo dõi phiên bản dữ liệu và MLflow theo dõi thực nghiệm, artifact và mô hình. Kết quả phụ thuộc cả dữ liệu, mã, cấu hình và môi trường. Data drift là thay đổi phân phối đầu vào; concept drift là đổi quan hệ đầu vào với nhãn. Đo theo nhóm và kiểm tra dữ liệu thật trước khi tái huấn luyện.\n\n### Ví dụ áp dụng\n\n| Kiểu triển khai | Đặc điểm |\n| --- | --- |\n| Shadow | Đo đầu ra mới ngoài luồng trả lời |\n| Canary | Cho một phần yêu cầu dùng phiên bản mới |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-1-khung-quan-tri-van-hanh-mo-hinh-may-tinh-va-no-ky-thuat)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-1-1-tong-quan-mlops)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-1-2-quan-ly-dong-đoi-mo-hinh-va-du-lieu)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-1-3-giam-sat-va-tai-huan-luyen-mo-hinh-trong-production)"
          },
          {
            "title": "Tối ưu và triển khai",
            "content": "ONNX cung cấp biểu diễn trao đổi mô hình. Lượng tử hóa INT8 có thể giảm kích thước với đánh đổi chất lượng và hiệu năng phụ thuộc thiết bị. Cloud thuận tiện tập trung giám sát; edge giảm phụ thuộc mạng. Shadow và canary có mục đích khác nhau. Đặt ngưỡng dừng và quay lui.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-2-ky-thuat-đong-goi-toi-uu-va-trien-khai-mo-hinh-ai)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-2-1-toi-uu-hoa-va-đinh-luong-mo-hinh)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-2-2-trien-khai-ai-tren-đinh-mang-va-thiet-bi-di-đong)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_10-2-3-chien-luoc-trien-khai-an-toan-cho-mo-hinh-ai)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Ví dụ dữ liệu ảnh thay đổi theo địa điểm minh họa yêu cầu đo theo nguồn. Theo dõi hai thực nghiệm, so sánh kích thước và chất lượng rồi mô phỏng canary có điều kiện dừng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nVí dụ dữ liệu ảnh thay đổi theo địa điểm minh họa yêu cầu đo theo nguồn. Theo dõi hai thực nghiệm, so sánh kích thước và chất lượng rồi mô phỏng canary có điều kiện dừng.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Truy vết dữ liệu, mã và mô hình như thế nào? Nêu ví dụ và bằng chứng.\n- Phân biệt hai loại drift như thế nào? Nêu ví dụ và bằng chứng.\n- Đánh giá lượng tử hóa và phát hành như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch10_mlops_tich_hop_ai#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Vòng đời mô hình"
  },
  {
    "chapterNumber": 11,
    "shortTitle": "Bảo mật và quan sát",
    "title": "Chương 11: Bảo mật ứng dụng, tối ưu hiệu năng và khả năng quan sát hệ thống",
    "description": "Bảo vệ dữ liệu, xác định nút thắt và dùng tín hiệu vận hành để theo dõi độ tin cậy.",
    "objectives": [
      "Thiết kế kiểm tra quyền",
      "Đo độ trễ và tỷ lệ lỗi",
      "Xác định chỉ số mức dịch vụ"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability",
    "previousTitle": "Bảo Mật, Tối Ưu & Observability",
    "previousDescription": "Xác định quyền truy cập, đo hiệu năng và điều tra lỗi bằng dữ liệu quan sát.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Bảo vệ dữ liệu, xác định nút thắt và dùng tín hiệu vận hành để theo dõi độ tin cậy.\n\n- Thiết kế kiểm tra quyền\n- Đo độ trễ và tỷ lệ lỗi\n- Xác định chỉ số mức dịch vụ\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Bảo vệ quyền và dữ liệu",
            "content": "Xác thực xác định người dùng; phân quyền kiểm soát hành động với từng tài nguyên. RBAC nhóm các quyền chung. Truy vấn tham số hóa và mã hóa đầu ra giảm rủi ro ở các lớp tương ứng. Quản lý khóa, mã hóa xác thực và nhật ký có loại trừ dữ liệu nhạy cảm.\n\n### Ví dụ áp dụng\n\n| Tín hiệu | Dùng để |\n| --- | --- |\n| Metrics | Tìm thay đổi tỷ lệ lỗi hoặc độ trễ |\n| Logs | Hỏi chuyện gì đã xảy ra tại một bước |\n| Traces | Tìm bước chờ lâu xuyên các thành phần |\n\n### Ví dụ tính ngân sách lỗi\n\nVới mục tiêu thành công 99,9%, ngân sách lỗi theo số yêu cầu là (1 − 0,999) × tổng số yêu cầu. Với 10.000 yêu cầu trong cửa sổ đo, ngân sách là 10 yêu cầu lỗi.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-1-bao-mat-ung-dung-va-an-toan-du-lieu-y-te)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-1-1-danh-muc-lo-hong-bao-mat-hang-đau-owasp)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-1-2-bao-mat-du-lieu-y-te-nhay-cam-va-phan-quyen)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-1-3-quan-ly-bi-mat-va-xac-thuc-nang-cao)"
          },
          {
            "title": "Đo hiệu năng và độ tin cậy",
            "content": "Rate limiting bảo vệ tài nguyên hữu hạn; async I/O dành thời gian chờ cho việc khác; truy vấn theo lô giảm N+1. Metrics cho thấy xu hướng, logs ghi sự kiện, traces nối các bước. SLI là phép đo, SLO là mục tiêu và SLA là cam kết. Ngân sách lỗi là phần sai lệch chấp nhận được theo cửa sổ đo.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-2-toi-uu-hieu-nang-va-kha-nang-quan-sat-he-thong)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-2-1-toi-uu-hoa-hieu-nang-va-kha-nang-chiu-tai)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-2-2-kha-nang-quan-sat-va-thu-thap-du-lieu-tu-xa)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_11-2-3-thiet-lap-sli-slo-va-ngan-sach-loi)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Phân tích quyền sở hữu tài nguyên trong ví dụ giả định. Thiết kế kiểm tra phân quyền, kế hoạch bảo vệ khóa và biểu đồ độ trễ. Vẽ trace của yêu cầu hợp lệ đi qua nhiều dịch vụ.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nPhân tích quyền sở hữu tài nguyên trong ví dụ giả định. Thiết kế kiểm tra phân quyền, kế hoạch bảo vệ khóa và biểu đồ độ trễ. Vẽ trace của yêu cầu hợp lệ đi qua nhiều dịch vụ.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- Thiết kế kiểm tra quyền như thế nào? Nêu ví dụ và bằng chứng.\n- Đo độ trễ và tỷ lệ lỗi như thế nào? Nêu ví dụ và bằng chứng.\n- Xác định chỉ số mức dịch vụ như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch11_bao_mat_observability#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Quyền truy cập và hiệu năng"
  },
  {
    "chapterNumber": 12,
    "shortTitle": "Giao diện đa nền tảng",
    "title": "Chương 12: Kiến trúc vi giao diện và xu hướng phát triển đa nền tảng hiện đại",
    "description": "Chọn cách làm ứng dụng di động và chia giao diện theo ranh giới nghiệp vụ.",
    "objectives": [
      "So sánh cách tích hợp đa nền tảng",
      "Chọn phạm vi quản lý trạng thái",
      "Thiết kế hợp đồng vi giao diện"
    ],
    "sourceUrl": "https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform",
    "previousTitle": "Microfrontends & Đa Nền Tảng",
    "previousDescription": "Đánh giá cách chia ứng dụng frontend và duy trì trải nghiệm nhất quán trên nhiều nền tảng.",
    "modules": [
      {
        "title": "Mục tiêu và cách học",
        "lessons": [
          {
            "title": "Mục tiêu học tập",
            "content": "Chọn cách làm ứng dụng di động và chia giao diện theo ranh giới nghiệp vụ.\n\n- So sánh cách tích hợp đa nền tảng\n- Chọn phạm vi quản lý trạng thái\n- Thiết kế hợp đồng vi giao diện\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_1-muc-tieu-hoc-tap-va-khung-nang-luc-thuc-chien)"
          }
        ]
      },
      {
        "title": "Kiến thức nền tảng",
        "lessons": [
          {
            "title": "Ứng dụng đa nền tảng",
            "content": "WebView nhúng công nghệ web; cầu nối kết nối mã đa nền tảng với API thiết bị; biên dịch native dùng chuỗi xây dựng khác để tích hợp. So sánh Flutter và React Native theo thư viện, đội ngũ và phép đo. Provider, BLoC và Riverpod thiết kế luồng trạng thái khác nhau. Tải từng trang để quản lý bộ nhớ.\n\n### Ví dụ áp dụng\n\n| Cách tích hợp | Đánh đổi |\n| --- | --- |\n| Lúc build | Dễ kiểm tra tương thích trước phát hành |\n| Lúc chạy | Độc lập nhưng cần dự phòng khi remote lỗi |\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_2-noi-dung-ly-thuyet-cot-loi-core-concepts)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-1-phat-trien-ung-dung-đa-nen-tang-hien-đai-modern-cross-platform)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-1-1-cac-phuong-phap-luan-phat-trien-giao-dien-đa-nen-tang)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-1-2-quan-ly-trang-thai-va-toi-uu-hieu-nang-giao-dien-di-đong)\n[Đọc tiểu mục 4 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-1-3-so-sanh-va-lua-chon-framework-đa-nen-tang-phu-hop)"
          },
          {
            "title": "Ranh giới vi giao diện",
            "content": "Chia theo năng lực nghiệp vụ và quyền sở hữu của đội. Tích hợp lúc build đơn giản hóa tính tương thích; tích hợp lúc chạy cho phép phát hành độc lập với chi phí vận hành. Module Federation cần hợp đồng host/remote, chính sách phiên bản và fallback.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-2-kien-truc-vi-giao-dien-trong-he-thong-doanh-nghiep)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-2-1-khai-niem-va-boi-canh-xuat-hien-vi-giao-dien)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-2-2-cai-đat-vi-giao-dien-voi-module-federation)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_12-2-3-thach-thuc-va-thuc-hanh-tot-khi-van-hanh-vi-giao-dien)"
          }
        ]
      },
      {
        "title": "Ví dụ và thực hành",
        "lessons": [
          {
            "title": "Phân tích tình huống",
            "content": "Dùng dashboard giả định để xác định ranh giới của giao diện phân tích. Mô hình hóa trạng thái màn hình và tải lịch sử theo trang, rồi kiểm tra fallback khi remote không sẵn sàng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_3-case-study-thuc-te-nganh-real-world-case-study)"
          },
          {
            "title": "Thực hành theo chương",
            "content": "### Chuẩn bị\nĐọc yêu cầu và tiêu chí đánh giá ở nguồn. Xác định đầu vào, đầu ra và cách kiểm tra trước khi triển khai.\n\n### Thực hiện\nDùng dashboard giả định để xác định ranh giới của giao diện phân tích. Mô hình hóa trạng thái màn hình và tải lịch sử theo trang, rồi kiểm tra fallback khi remote không sẵn sàng.\n\n### Đối chiếu\nLưu sản phẩm cùng kết quả thử và giải thích một điểm đánh đổi đã gặp.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_4-bai-tap-thuc-hanh-xuyen-suot-hands-on-lab)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_4-1-đieu-kien-tien-đe-va-tech-stack)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_4-2-yeu-cau-cai-đat-tung-buoc)\n[Đọc tiểu mục 3 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_4-3-tieu-chi-đanh-gia-va-san-pham-đau-ra)"
          },
          {
            "title": "Câu hỏi tự kiểm tra",
            "content": "- So sánh cách tích hợp đa nền tảng như thế nào? Nêu ví dụ và bằng chứng.\n- Chọn phạm vi quản lý trạng thái như thế nào? Nêu ví dụ và bằng chứng.\n- Thiết kế hợp đồng vi giao diện như thế nào? Nêu ví dụ và bằng chứng.\n\nĐối chiếu với câu hỏi và tình huống ở cuối chương.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_5-cau-hoi-thao-luan-va-phan-tich-thuc-chien)"
          },
          {
            "title": "Tài liệu đọc thêm",
            "content": "Chọn một nguồn nền tảng trong danh mục và một công cụ phù hợp với phần thực hành. Ghi lại phần kiến thức đã kiểm chứng và dùng tài liệu chính thức của công cụ để đối chiếu cách sử dụng.\n\n### Tài liệu gốc\n[Đọc mục chính trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_6-tai-lieu-tham-khao-va-cong-cu-references-va-tech-stack)\n[Đọc tiểu mục 1 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_6-1-sach-giao-khoa-va-bai-bao-khoa-hoc-trong-tam)\n[Đọc tiểu mục 2 trong tài liệu gốc](https://fossbk-spec.github.io/ktpmud-book/ch12_microfrontends_crossplatform#_6-2-cong-cu-khuyen-nghi-recommended-tech-stack)"
          }
        ]
      }
    ],
    "previousFirstModule": "Tách phần frontend"
  }
]
$curriculum$::JSONB;
BEGIN
    FOR entry IN SELECT value FROM jsonb_array_elements(catalog) LOOP
        -- Match the previous Flyway seed only; leave instructor-created courses alone.
        SELECT c.id INTO target_course
        FROM courses c
        JOIN flyway_schema_history h ON h.version = '202606090900.1' AND h.success
        WHERE c.title = entry->>'previousTitle'
          AND c.description = entry->>'previousDescription'
          AND (c.created_at AT TIME ZONE current_setting('TimeZone')) >= h.installed_on
          AND (c.created_at AT TIME ZONE current_setting('TimeZone')) < h.installed_on + INTERVAL '10 seconds'
        ORDER BY c.created_at, c.id LIMIT 1;

        -- Flyway records installed_on after executing a migration; its seed rows can
        -- precede that timestamp. Restrict the fallback using the original modules.
        IF target_course IS NULL THEN
            SELECT c.id INTO target_course
            FROM courses c
            WHERE c.title = entry->>'previousTitle'
              AND c.description = entry->>'previousDescription'
              AND EXISTS (SELECT 1 FROM modules m
                          WHERE m.course_id = c.id AND m.title = entry->>'previousFirstModule')
            ORDER BY c.created_at, c.id LIMIT 1;
        END IF;
        IF target_course IS NULL THEN
            CONTINUE;
        END IF;

        UPDATE courses SET
            title = entry->>'title',
            short_title = entry->>'shortTitle',
            chapter_number = (entry->>'chapterNumber')::INTEGER,
            description = entry->>'description',
            source_url = entry->>'sourceUrl',
            learning_objectives = (SELECT string_agg(value, E'\n' ORDER BY ord)
                FROM jsonb_array_elements_text(entry->'objectives') WITH ORDINALITY AS goal(value, ord)),
            is_published = TRUE
        WHERE id = target_course;

        -- Keep all existing module, lesson and quiz IDs, including user-edited content.
        UPDATE modules SET "order" = "order" + jsonb_array_length(entry->'modules')
        WHERE course_id = target_course;
        module_position := 0;
        FOR section IN SELECT value FROM jsonb_array_elements(entry->'modules') LOOP
            INSERT INTO modules (course_id, title, "order")
            VALUES (target_course, section->>'title', module_position) RETURNING id INTO target_module;
            lesson_position := 0;
            FOR article IN SELECT value FROM jsonb_array_elements(section->'lessons') LOOP
                INSERT INTO lessons (module_id, title, lesson_type, "order")
                VALUES (target_module, article->>'title', 'blog', lesson_position) RETURNING id INTO target_lesson;
                INSERT INTO lesson_blogs (id, content) VALUES (target_lesson, article->>'content');
                lesson_position := lesson_position + 1;
            END LOOP;
            module_position := module_position + 1;
        END LOOP;
    END LOOP;
END
$migration$;
