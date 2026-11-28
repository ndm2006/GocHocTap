# Góc Học Tập

Góc Học Tập là hệ thống quản lý học tập cho lớp học nhỏ. Frontend dùng React, TypeScript và Vite. Backend dùng Java 21, Spring Boot và PostgreSQL, với Flyway quản lý schema. API backend đi qua các lớp controller → service → repository.

## Nhóm 57

Trường Điện - Điện tử, Đại học Bách khoa Hà Nội · Môn Kỹ thuật phần mềm ứng dụng · Mã lớp 173820.

Giảng viên hướng dẫn ThS. Hoàng Quang Huy.

| Thành viên | MSSV | Phụ trách |
| --- | --- | --- |
| Nguyễn Đức Mười | 202414269 | Backend |
| Nguyễn Đức Lương | 202414235 | Frontend |

## Tính năng

1. Đăng nhập và phân quyền
2. Quản lý và xuất bản khóa học
3. Ghi danh có duyệt
4. Chương và bài học
5. Quiz và lưu kết quả
6. Tiến độ học

## Xem thử giao diện

Trong thư mục frontend, chạy **pnpm install --frozen-lockfile** rồi **pnpm dev:demo**. Mở [http://localhost:5173/courses](http://localhost:5173/courses) để xem 12 khóa đã xuất bản theo thứ tự chương.

Chọn **Bắt đầu ngay** để vào vai học viên hoặc giảng viên mẫu. Học viên đã ghi danh một khóa và có một yêu cầu đang chờ duyệt. Hãy đăng xuất để đổi vai trò. Mọi thao tác demo được lưu trong bộ nhớ đến khi khởi động lại Vite.

Chế độ này dùng API mô phỏng và dữ liệu từ seed Flyway. Dùng **pnpm dev** cùng backend để kiểm thử Google, PostgreSQL và phân quyền thực tế.

## Chạy trên máy

Cần Java 21, Node.js 24, pnpm 10, Docker Compose và Google OAuth client loại **Web application**.

1. Sao chép `.env.example` thành `.env` ở thư mục gốc. Điền thông tin PostgreSQL, Google OAuth và `TEACHER_EMAILS`, danh sách email Google của giảng viên phân cách bằng dấu phẩy. Các tài khoản khác có vai trò học viên.
2. Đăng ký URL chuyển hướng `http://localhost:5173/login/oauth2/code/google` trong Google Cloud Console.
3. Chạy PostgreSQL từ thư mục gốc.

   ```sh
   docker compose -f docker-compose.dev.yml up -d
   ```

4. Trong `backend`, chạy `./mvnw spring-boot:run` hoặc `.\mvnw.cmd spring-boot:run` trên Windows. Flyway tự khởi tạo schema.
5. Trong `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm dev`. Mở [http://localhost:5173](http://localhost:5173).

Compose dùng tên dự án riêng `gochoctap-dev` và `gochoctap-prod` với volume PostgreSQL riêng cho từng môi trường. Hãy dùng cơ sở dữ liệu mới cho bộ migration này.

### Dữ liệu mẫu

Flyway cập nhật 12 khóa theo chương 1–12 của [giáo trình Kỹ thuật phần mềm ứng dụng](https://fossbk-spec.github.io/ktpmud-book/syllabus), do LivingBook (fossbk-spec) công bố. Chương 0 là phần dẫn nhập. Bản công khai ghi bản quyền © 2026. Góc Học Tập dùng bài giảng diễn giải, ví dụ tự biên soạn và liên kết trực tiếp tới từng phần của bản gốc.

Mỗi khóa có mục tiêu, phần lý thuyết, tình huống, thực hành, câu hỏi tự kiểm tra và tài liệu đọc thêm. Bản gốc chứa thêm sơ đồ, mã và bài tập chi tiết. Migration giữ nguyên ID của các bài ôn tập và quiz đã có để bảo toàn tiến độ và điểm. Các khóa thuộc email đầu tiên trong `TEACHER_EMAILS` khi khởi tạo DB mới.

### Đóng gói

Chạy `pnpm build`, chép nội dung `frontend/dist` vào `backend/src/main/resources/static` và tạo JAR bằng Maven. Chạy `docker compose -f docker-compose.prod.yml up --build -d`. Đăng ký callback HTTPS tương ứng với địa chỉ triển khai.

## Kiểm tra

- Frontend chạy `pnpm lint`, `pnpm format:check` và `pnpm build`.
- Backend chạy `./mvnw verify` với Docker để Testcontainers khởi tạo PostgreSQL 18.
- Thử Google bằng hai phiên trình duyệt riêng. Giảng viên vào trang quản lý, học viên vào **Khóa của tôi**.
- Tạo khóa nháp, xuất bản, gửi yêu cầu ghi danh rồi thử từ chối và chấp nhận. Dùng thêm tài khoản giảng viên khác để thử quyền sửa khóa và xem bảng điểm.
- Mở bài học, đánh dấu đã học, nộp quiz và tải lại **Khóa của tôi** để đối chiếu tiến độ và điểm.

## Hướng phát triển

7. Quản trị và hồ sơ nâng cao
8. Soạn nội dung nâng cao
9. Tải và quản lý tệp
10. Thông báo khóa học
11. Bình luận và thảo luận
12. Ngân hàng câu hỏi và chế độ thi nâng cao

[Xem kế hoạch và tiêu chí nghiệm thu](docs/ke-hoach.md)
