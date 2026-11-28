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

## Chạy riêng frontend với dữ liệu mẫu

Cần Node.js 24, pnpm 10 và bản checkout của dự án. Từ thư mục gốc, chạy:

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Mở [danh mục mẫu](http://localhost:5174/courses) để xem 12 khóa và ảnh bìa. Chọn **Bắt đầu ngay** để vào vai học viên hoặc giảng viên. Học viên mẫu đã có một khóa được duyệt và một yêu cầu chờ duyệt. Đăng xuất để đổi vai trò.

Vite đọc dữ liệu mẫu Flyway từ mã nguồn và phục vụ API mô phỏng trong bộ nhớ. Chế độ này chạy được khi cả Spring Boot và PostgreSQL đều tắt. Khởi động lại Vite sẽ đặt lại dữ liệu mẫu. Có thể dùng `pnpm dev:demo` tương đương `pnpm dev`.

## Chạy backend, DB và frontend thật

Cần thêm Java 21, PostgreSQL 18 và Google OAuth client loại **Web application**. Cài Docker Compose nếu muốn dùng Compose để chạy riêng DB.

1. Sao chép `.env.example` thành `.env` ở thư mục gốc. Điền biến PostgreSQL, Google OAuth và `TEACHER_EMAILS` (danh sách email Google phân cách bằng dấu phẩy). Các tài khoản Google còn lại đăng nhập với vai trò học viên.
2. Đăng ký callback `http://localhost:5173/login/oauth2/code/google` trong Google Cloud Console. Nếu đổi `FRONTEND_PORT`, dùng cổng tương ứng trong callback.
3. Chạy riêng PostgreSQL từ thư mục gốc. Có thể dùng PostgreSQL cài sẵn với database `gochoctap` và thông tin kết nối tương ứng trong `.env`.

   ```sh
   docker compose -f docker-compose.dev.yml up -d --wait db
   ```

4. Trong terminal khác, vào `backend` và chạy `./mvnw spring-boot:run` hoặc `.\mvnw.cmd spring-boot:run` trên Windows. Backend mặc định ở cổng 8080 và Flyway tự áp dụng migration. Có thể kiểm tra trực tiếp ở [API khóa học](http://localhost:8080/api/courses).
5. Trong terminal thứ ba, vào `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm dev:live`. Mở [frontend kết nối backend](http://localhost:5173). Hai chế độ frontend có thể mở song song với cổng mặc định.

Compose dùng volume riêng cho `gochoctap-dev` và `gochoctap-prod`. Dùng database `gochoctap` cho bộ migration của dự án này.

| Thao tác | Frontend mẫu (5174) | Cả hệ thống (5173) |
| --- | --- | --- |
| Xem danh mục, ảnh bìa và bài học | Xem dữ liệu mẫu | Đọc dữ liệu hiện có trong PostgreSQL |
| Đăng nhập | Chọn vai trò mẫu | Đăng nhập Google, phân vai qua `TEACHER_EMAILS` |
| Tạo và xuất bản khóa, yêu cầu và duyệt ghi danh | Thử thao tác với các tài khoản mẫu | Backend kiểm tra vai trò, quyền sở hữu và lưu trạng thái cho từng tài khoản |
| Đánh dấu đã học, nộp quiz và xem bảng điểm | Thử với dữ liệu trong bộ nhớ | Backend chấm và lưu vào PostgreSQL, dữ liệu còn sau khi khởi động lại ứng dụng |
| Kiểm tra API và Flyway | Dùng API mô phỏng | Kiểm tra API Spring Boot, migration và ràng buộc PostgreSQL |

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
