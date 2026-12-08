# Vận hành Góc Học Tập

## Địa chỉ và luồng kết nối

- [Bản đầy đủ](https://gochoctap-he-thong.field-halibut.workers.dev/courses) dùng Worker `gochoctap-he-thong` phục vụ React, API và Google OAuth. D1 `goc-hoc-tap-system` lưu tài khoản, học liệu, tệp, tiến độ và thông báo. Hệ thống chạy trên Cloudflare khi máy cá nhân tắt.
- [Demo đổi vai](https://gochoctap-lms.field-halibut.workers.dev/login) dùng Worker `gochoctap-lms`. Durable Object quản lý trạng thái demo theo phiên trình duyệt trong tối đa 7 ngày. Giới hạn tải lên của demo công khai là 128 KiB mỗi tệp. [Đường dẫn /he-thong](https://gochoctap-lms.field-halibut.workers.dev/he-thong) chuyển sang trang đăng nhập của Worker hệ thống.
- [Tình trạng phiên bản đã triển khai](../README.md#mở-hệ-thống-trên-cloudflare) nằm trong README. Đẩy commit lên GitHub và triển khai Worker là hai thao tác riêng.
- [Bản xem trước D1](https://gochoctap-d1.field-halibut.workers.dev/courses) phục vụ danh mục và học khách trực tiếp từ Cloudflare. Tiến độ khách lưu trên trình duyệt. Dữ liệu công khai được chụp tại thời điểm xuất từ bản đầy đủ.

Ngày 09/12/2026, bản đầy đủ chuyển từ Quick Tunnel sang Workers và D1. Sau khi dừng đường hầm, API danh mục vẫn trả 12 khóa và luồng đăng nhập Google đã được người dùng xác nhận. [Sơ đồ hai môi trường](so-do/09-trien-khai.svg)

## Bản xem trước Cloudflare D1

Worker `gochoctap-d1` chỉ đọc danh mục, bài giảng công khai và bộ câu hỏi thực hành từ D1. Đáp án quiz được dùng để chấm ở Worker. Các khóa cần duyệt chỉ có thông tin giới thiệu. Tài khoản, ghi danh, bài nộp, báo cáo và tiến độ đăng nhập dùng địa chỉ bản đầy đủ.

Từ gốc kho, chạy [công cụ xuất danh mục](../backend/scripts/export-d1-public-catalog.py) khi backend và database nguồn đang hoạt động. Đặt tệp SQL trong thư mục bỏ qua bởi Git.

```powershell
python backend/scripts/export-d1-public-catalog.py --output frontend/.wrangler/d1-catalog-import.sql psql -h 127.0.0.1 -p <port> -U <user> -d gochoctap
```

Trong `frontend`, tạo thư mục tài nguyên, chạy migration và nạp bản chụp vào **DB của bản xem trước**. Lệnh import thay thế danh mục hiện có trong các bảng bản xem trước. Tệp CSV mẫu lấy cùng nguồn với Spring Boot.

```powershell
pnpm exec vite build --mode d1-preview --outDir .wrangler/d1-preview-assets
Copy-Item ../backend/src/main/resources/sample-materials/bang-chi-tieu-mau.csv .wrangler/d1-preview-assets/materials
pnpm exec wrangler d1 migrations apply DB --config wrangler.d1-preview.jsonc --remote
pnpm exec wrangler d1 execute DB --config wrangler.d1-preview.jsonc --remote --file .wrangler/d1-catalog-import.sql
pnpm exec wrangler deploy --config wrangler.d1-preview.jsonc
```

## Cấu hình Google OAuth công khai

1. Trong [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients), chọn OAuth client loại **Web application** của hệ thống.
2. Trong **Authorized redirect URIs**, thêm `https://gochoctap-he-thong.field-halibut.workers.dev/login/oauth2/code/google`. Callback này trỏ trực tiếp vào Worker bản đầy đủ.
3. Đặt `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trong Worker secrets của bản đầy đủ. Nếu OAuth ở chế độ thử nghiệm, thêm tài khoản dùng thử trong Google Auth Platform. Vai trò hiện có được chuyển từ database nguồn. Tài khoản mới nhận vai trò học viên và quản trị viên có thể đổi vai trò trong mục **Quản lý người dùng**.
4. Mở trang đăng nhập công khai, chọn **Đăng nhập với Google**, chọn tài khoản và kiểm tra ứng dụng trở lại đúng tên miền. Trang [Điều khoản dịch vụ](https://gochoctap-he-thong.field-halibut.workers.dev/terms) và [Chính sách quyền riêng tư](https://gochoctap-he-thong.field-halibut.workers.dev/privacy) có liên kết trên trang đăng nhập.

### Tên ứng dụng và liên kết trên màn hình đồng ý của Google

1. Mở [Google Auth Platform → Branding](https://console.cloud.google.com/auth/branding) và chọn đúng dự án chứa OAuth client đang dùng trên bản đầy đủ.
2. Điền **App name** là **Góc Học Tập**, chọn email hỗ trợ và thêm logo nếu có. Trong **App domain**, nhập trang chủ `https://gochoctap-he-thong.field-halibut.workers.dev/`, chính sách quyền riêng tư `https://gochoctap-he-thong.field-halibut.workers.dev/privacy` và điều khoản `https://gochoctap-he-thong.field-halibut.workers.dev/terms`.
3. Thêm tên miền vào **Authorized domains**, lưu và gửi **Brand verification** theo hướng dẫn của Google. Nếu Google yêu cầu quyền sở hữu tên miền và địa chỉ `workers.dev` không xác minh được, gắn tên miền riêng có thể xác minh rồi cập nhật cả ba URL và URI callback trên OAuth client.
4. Thử bằng tài khoản Google chưa từng cấp quyền cho ứng dụng để xác nhận màn hình đồng ý hiển thị tên và hai liên kết. Tài khoản đã cấp quyền có thể được Google đưa thẳng về website sau khi chọn.

Google điều khiển giao diện chọn tài khoản và đồng ý chia sẻ. Ứng dụng yêu cầu các scope `openid`, `email` và `profile`. [Tài liệu xác minh thương hiệu của Google](https://developers.google.com/identity/verification/authentication-verification)

Khi Google đưa trình duyệt về trang đăng nhập, kiểm tra giá trị `error` trong URL. `session` yêu cầu bắt đầu lại từ nút đăng nhập trong cùng một tab. `configuration` yêu cầu kiểm tra OAuth client, secret và địa chỉ Worker. `provider` báo lỗi trong quá trình trao đổi với Google hoặc xác minh tài khoản. Nếu Google hiển thị lỗi ngay trên trang của Google, đối chiếu mã lỗi với OAuth client, URI callback và danh sách tài khoản thử nghiệm. [Tài liệu lỗi OAuth của Google](https://developers.google.com/identity/protocols/oauth2/web-server)

## Phát hành lên Cloudflare

### Bản đầy đủ

Trong `frontend`, cài thư viện, build frontend, đóng gói học liệu mẫu và chạy migration trước khi phát hành. Cấu hình D1 dùng cùng tên Worker với địa chỉ công khai hiện tại. Trong lần thiết lập đầu, đặt nhóm Worker secrets gồm hai khóa Google OAuth và ba giá trị VAPID. Các lần phát hành tiếp theo có thể dùng lại secrets đã lưu.

```powershell
pnpm install --frozen-lockfile
pnpm exec tsc -b
pnpm exec vite build --mode d1-live --outDir .wrangler/d1-live-assets
New-Item -ItemType Directory -Force .wrangler/d1-live-assets/materials | Out-Null
Copy-Item ../backend/src/main/resources/sample-materials/bang-chi-tieu-mau.csv .wrangler/d1-live-assets/materials/
pnpm exec wrangler d1 migrations apply DB --config wrangler.d1-live.jsonc --remote
pnpm exec wrangler deploy --config wrangler.d1-live.jsonc
```

Sau khi triển khai, kiểm tra [tình trạng D1](https://gochoctap-he-thong.field-halibut.workers.dev/api/health), danh mục, truy cập khách, đăng nhập bằng Google, một phiên học trên hai thiết bị và quyền giảng viên, quản trị viên. Tiến độ được làm mới khoảng 5 giây khi tab đang hiển thị.

### Chuyển dữ liệu từ PostgreSQL

[Công cụ xuất dữ liệu](../backend/scripts/export-d1-application.py) đọc một bản chụp PostgreSQL nhất quán, giữ ID dạng chuỗi và kiểm tra ràng buộc SQLite. Công cụ nhận diện tệp CSV mẫu đi kèm. Nếu nguồn có tệp tải lên khác, công cụ báo lỗi để nội dung tệp được chuyển trước. Chỉ import bản chụp vào D1 đã áp dụng migration và chưa có dữ liệu. Bản SQL chứa dữ liệu thật, đặt ngoài Git trong thư mục `frontend/.wrangler`.

```powershell
# Chạy từ thư mục gốc
python backend/scripts/export-d1-application.py --output frontend/.wrangler/d1-application-snapshot.sql psql -h 127.0.0.1 -p <port> -U <user> -d gochoctap
# Chạy từ thư mục frontend với D1 mới
pnpm exec wrangler d1 execute DB --config wrangler.d1-live.jsonc --remote --file .wrangler/d1-application-snapshot.sql
```

Các bản nâng cấp lưu thay đổi qua migration D1. Giữ bản chụp ban đầu để đối chiếu nếu cần và sao lưu D1 trước khi thay đổi dữ liệu lớn. Nếu cần quay lại phiên bản Worker trước, kiểm tra tương thích lược đồ và nguồn dữ liệu trước khi đổi tuyến. [Tài liệu nhập và xuất dữ liệu D1](https://developers.cloudflare.com/d1/best-practices/import-export-data/)

### Bản demo

Trong `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm deploy:cloudflare` để build chế độ Cloudflare và triển khai với [cấu hình demo](../frontend/wrangler.jsonc). Kiểm tra các vai mẫu trên địa chỉ demo. Bản này không cần Google OAuth, Java hoặc PostgreSQL.

## Nạp bộ học viên trình diễn

Bản demo tự đọc [danh sách mẫu](../frontend/sample-learners.json). Phiên đang dùng giữ nội dung đã sửa và các vai trò mẫu đã đổi. Báo cáo giảng viên bổ sung danh sách mới khi tải lại trang.

Dữ liệu mẫu trong PostgreSQL được chuyển sang D1 cùng bản chụp. Để nạp mẫu vào PostgreSQL cho môi trường phát triển, dùng công cụ bên dưới. Sau khi Flyway đã tạo danh mục, sao lưu database và chạy lệnh ở gốc kho bằng Python 3 và PostgreSQL client. Điền tên máy, cổng, tài khoản và database tương ứng với môi trường đích.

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

Bản đầy đủ giới hạn ảnh bìa 5 MiB và tài liệu 50 MiB. Worker kiểm tra định dạng và lưu tệp theo từng khối trong D1. Giảng viên quản lý tệp của khóa mình sở hữu. Người dùng tải tài liệu theo quyền của khóa.

Chuông trong ứng dụng đọc thông báo từ D1. Để nhận Web Push trên bản đầy đủ, đặt `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` và `VAPID_SUBJECT` trong Worker secrets. Đăng nhập qua HTTPS và bật thông báo cho trình duyệt đang dùng. Cloudflare Cron gửi thông báo đã xếp hàng mỗi phút. Khi kiểm tra, đối chiếu riêng bản ghi trong chuông và thông báo của hệ điều hành. Giữ khóa bí mật và tệp `.env` ngoài GitHub.
