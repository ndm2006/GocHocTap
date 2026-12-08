# Vận hành Góc Học Tập

## Địa chỉ và luồng kết nối

- [Bản đầy đủ](https://gochoctap-he-thong.field-halibut.workers.dev/login) dùng Worker `gochoctap-he-thong`. Worker phục vụ React và chuyển `/api/*`, `/oauth2/*` và `/login/oauth2/*` đến origin cấu hình qua `PREVIEW_ORIGIN`. Spring Boot xử lý nghiệp vụ, PostgreSQL lưu dữ liệu, và thư mục `UPLOAD_DIR` lưu tệp.
- [Demo đổi vai](https://gochoctap-lms.field-halibut.workers.dev/login) dùng Worker `gochoctap-lms`. Durable Object quản lý trạng thái demo theo phiên trình duyệt trong tối đa 7 ngày. Giới hạn tải lên của demo công khai là 128 KiB mỗi tệp. [Đường dẫn /he-thong](https://gochoctap-lms.field-halibut.workers.dev/he-thong) chuyển sang trang đăng nhập của Worker hệ thống.
- [Tình trạng phiên bản đã triển khai](../README.md#mở-hệ-thống-trên-cloudflare) nằm trong README. Đẩy commit lên GitHub và triển khai Worker là hai thao tác riêng.

## Cấu hình Google OAuth công khai

1. Trong [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients), chọn OAuth client loại **Web application** của hệ thống.
2. Trong **Authorized redirect URIs**, thêm `https://gochoctap-he-thong.field-halibut.workers.dev/login/oauth2/code/google`. Khi đổi đích Quick Tunnel, callback vẫn dùng địa chỉ công khai của Worker.
3. Đặt `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trong môi trường chạy Spring Boot. Nếu OAuth ở chế độ thử nghiệm, thêm tài khoản dùng thử trong Google Auth Platform. Quản trị viên thiết lập ban đầu qua `ADMIN_EMAILS`; giảng viên qua `TEACHER_EMAILS`. Sau khi đã có quản trị viên, quyền của tài khoản hiện hữu được quản lý qua mục **Quản lý người dùng**.
4. Mở trang đăng nhập công khai, chọn **Đăng nhập với Google**, chọn tài khoản và kiểm tra ứng dụng trở lại đúng tên miền. Trang [Điều khoản dịch vụ](https://gochoctap-he-thong.field-halibut.workers.dev/terms) và [Chính sách quyền riêng tư](https://gochoctap-he-thong.field-halibut.workers.dev/privacy) có liên kết trên trang đăng nhập.

## Phát hành lên Cloudflare

### Bản đầy đủ

1. Đóng gói backend cùng frontend của cùng một commit. Khởi động Spring Boot với profile `prod` và cấu hình PostgreSQL, OAuth, thư mục tệp. Kiểm tra API danh mục trực tiếp trên máy chủ nguồn trước khi cập nhật Worker.
2. Khởi động Cloudflare Tunnel trỏ tới cổng Spring Boot. Nếu dùng Quick Tunnel, giữ tiến trình `cloudflared` chạy và lấy URL HTTPS đang hoạt động. Sao lưu PostgreSQL và `UPLOAD_DIR` trước khi nâng cấp dữ liệu. Giữ các migration Flyway đã áp dụng để kiểm tra lịch sử.
3. Trong `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm build`. Đặt nội dung của `dist` vào thư mục staging `.wrangler/public-preview-assets` như khai báo trong [cấu hình Worker bản đầy đủ](../frontend/wrangler.full-preview.jsonc). Triển khai bằng `pnpm exec wrangler deploy --config wrangler.full-preview.jsonc --var "PREVIEW_ORIGIN:<URL-HTTPS-của-origin>"` với tài khoản Cloudflare đã có quyền. Dùng build mặc định của Vite cho bản đầy đủ.
4. Kiểm tra [trang đăng nhập](https://gochoctap-he-thong.field-halibut.workers.dev/login), [API danh mục](https://gochoctap-he-thong.field-halibut.workers.dev/api/courses?size=50), học khách và đăng nhập Google. Với bản mã nguồn sau khi bỏ chia lớp, xác nhận bảng điều khiển giảng viên hiển thị tiến độ theo khóa, duyệt ghi danh và dữ liệu báo cáo.

Quick Tunnel cấp địa chỉ tạm và có thể đổi khi khởi động lại. Nếu trang vẫn mở nhưng API trả 503 hoặc 530, kiểm tra lần lượt Spring Boot, PostgreSQL và địa chỉ origin. Nếu URL tunnel đã thay đổi, cập nhật `PREVIEW_ORIGIN` rồi kiểm tra lại API và điểm vào Google. Bản đầy đủ làm mới tiến độ định kỳ qua API vì Quick Tunnel không hỗ trợ SSE. [Tài liệu Quick Tunnels của Cloudflare](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).

### Bản demo

Trong `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm deploy:cloudflare` để build chế độ Cloudflare và triển khai với [cấu hình demo](../frontend/wrangler.jsonc). Kiểm tra các vai mẫu trên địa chỉ demo. Bản này không cần Google OAuth, Java hoặc PostgreSQL.

## Nạp bộ học viên trình diễn

Bản demo tự đọc [danh sách mẫu](../frontend/sample-learners.json). Phiên đang dùng giữ nội dung đã sửa và các vai trò mẫu đã đổi. Báo cáo giảng viên bổ sung danh sách mới khi tải lại trang.

Bản đầy đủ nạp dữ liệu mẫu riêng cho môi trường trình diễn. Sau khi Flyway đã tạo danh mục, sao lưu database và chạy lệnh ở gốc kho bằng Python 3 và PostgreSQL client. Điền tên máy, cổng, tài khoản và database tương ứng với môi trường đích.

```powershell
python backend/scripts/seed-sample-learners.py psql -h <host> -p <port> -U <user> -d <database>
```

Lệnh tạo hồ sơ có địa chỉ `@gochoctap.invalid` và vai trò học viên. Hồ sơ mới có dữ liệu hoàn thành bài, điểm quiz hoặc ghi danh đã duyệt theo danh sách. Khi chạy lại, chương trình giữ những hồ sơ và thời điểm đã tạo. Đối chiếu số lượng và điểm theo [tiêu chí nghiệm thu](ke-hoach.md#ghi-nhận-khi-kiểm-thử).

## Chạy riêng cho phát triển

Các địa chỉ máy cục bộ dưới đây phục vụ phát triển hoặc kiểm thử. Dùng các URL Cloudflare trong README khi trải nghiệm web đã triển khai.

| Môi trường | Cách chạy | Địa chỉ mặc định |
| --- | --- | --- |
| Demo cục bộ | Trong `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm dev`. Dữ liệu mẫu đặt lại khi dừng Vite. | `http://localhost:5174/courses` |
| Kết nối backend | Khởi động PostgreSQL và Spring Boot, rồi chạy `pnpm dev:live` trong `frontend`. Dùng Node.js 24, pnpm 10 và Java 21. | `http://localhost:5173` |
| API backend | Port Spring Boot mặc định là 8080. | `http://localhost:8080/api/courses` |

Để chạy backend cục bộ, sao chép [`.env.example`](../.env.example) thành `.env` ở gốc kho và điền thông tin PostgreSQL, Google OAuth và vai trò. Khởi động PostgreSQL bằng `docker compose -f docker-compose.dev.yml up -d --wait db` hoặc dùng database `gochoctap` đã cấu hình. Trong `backend`, chạy `./mvnw spring-boot:run` trên macOS/Linux hoặc `.\mvnw.cmd spring-boot:run` trên Windows. Khi thử Google ở cổng frontend mặc định, đăng ký URI `http://localhost:5173/login/oauth2/code/google` cho môi trường phát triển. Điều chỉnh URI nếu thay `FRONTEND_PORT`.

Frontend kiểm tra bằng `pnpm lint`, `pnpm format:check` và `pnpm build`. Backend kiểm tra bằng `./mvnw spotless:check verify` hoặc `.\mvnw.cmd spotless:check verify`; bộ kiểm thử mặc định dùng Docker để khởi tạo PostgreSQL thử nghiệm. Để đóng gói JAR phục vụ cả giao diện, chép build `frontend/dist` vào `backend/src/main/resources/static` rồi chạy `./mvnw clean package`. Tệp [Compose cho bản đóng gói](../docker-compose.prod.yml) dùng các volume riêng cho PostgreSQL và tệp tải lên.

## Tệp và thông báo

Bản đầy đủ giới hạn ảnh bìa 5 MiB và tài liệu 50 MiB. FileService kiểm tra định dạng trước khi lưu. Giảng viên quản lý tệp của khóa mình sở hữu. Người dùng tải tài liệu theo quyền của khóa.

Chuông trong ứng dụng dùng cơ sở dữ liệu. Để nhận Web Push trên bản đầy đủ, đặt `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` và `VAPID_SUBJECT` trong môi trường backend. Khởi động lại backend, đăng nhập qua HTTPS và bật thông báo cho trình duyệt đang dùng. Khi kiểm tra, đối chiếu riêng bản ghi trong chuông và thông báo của hệ điều hành. Giữ khóa bí mật và tệp `.env` ngoài GitHub.
