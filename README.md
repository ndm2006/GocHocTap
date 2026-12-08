# Góc Học Tập

Góc Học Tập là hệ thống quản lý học tập cho lớp học nhỏ. Frontend dùng React, TypeScript và Vite. Backend dùng Java 21, Spring Boot và PostgreSQL, với Flyway quản lý schema. API backend đi qua các lớp controller → service → repository.

## Nhóm 57

Trường Điện - Điện tử, Đại học Bách khoa Hà Nội. Học phần Kỹ thuật phần mềm ứng dụng (ET3260), lớp 173820.

Giảng viên hướng dẫn ThS. Hoàng Quang Huy.

| Thành viên | MSSV | Phụ trách |
| --- | --- | --- |
| Nguyễn Đức Mười | 202414269 | Trưởng nhóm, thiết kế hệ thống và phụ trách backend. Điều phối phạm vi, thiết kế API và dữ liệu, kiểm thử nghiệp vụ phía máy chủ. |
| Nguyễn Đức Lương | 202414235 | Thành viên thực hiện, phụ trách frontend. Triển khai giao diện theo vai trò, tích hợp API và kiểm tra luồng thao tác trên trình duyệt. |

## Tính năng

1. Đăng nhập và phân quyền
2. Quản lý và xuất bản khóa học
3. Học công khai hoặc ghi danh có duyệt theo cài đặt từng khóa
4. Chương và bài học
5. Quiz và lưu kết quả
6. Tiến độ học
7. Quản trị và hồ sơ nâng cao
8. Soạn nội dung nâng cao
9. Tải và quản lý tệp
10. Thông báo khóa học

## Chạy thử nhanh với dữ liệu mẫu

Cài Git, Node.js 24 và pnpm 10. Chế độ này dùng dữ liệu mẫu, chạy độc lập với Java, PostgreSQL, Docker và Google OAuth. Mở terminal rồi chạy:

```sh
git clone https://github.com/ndm2006/GocHocTap.git
cd GocHocTap
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Giữ terminal chạy và mở [danh mục mẫu](http://localhost:5174/courses). Nếu cổng 5174 đang bận, chạy `pnpm dev --port 5175` và mở [danh mục ở cổng 5175](http://localhost:5175/courses).

1. Mở **Quản lý chi tiêu bằng bảng tính**, bấm **Học ngay** và tải CSV trong bài đầu. Đăng nhập bằng vai học viên để lưu tiến độ, xem **Khóa của tôi** và làm quiz.
2. Mở **Thực hành lập ngân sách tháng** và gửi yêu cầu ghi danh. Đổi sang vai giảng viên, chọn khóa này, mở **Quản lý khóa học** và duyệt yêu cầu. Đổi lại vai học viên để vào bài.
3. Trong bảng điều khiển giảng viên, chọn khóa để xem tỷ lệ hoàn thành theo bài, tra học viên hoặc mở bảng điểm quiz.
4. Vào vai quản trị viên để lọc danh sách khóa học, đổi vai trò của một hồ sơ giả lập, rồi xem thao tác trong **Nhật ký quản trị**.

Vite phục vụ nội dung tự biên soạn và API demo trong bộ nhớ. Các báo cáo có sẵn hồ sơ giả lập và cập nhật theo thao tác trong phiên demo. Backend Spring Boot và dữ liệu Flyway phục vụ chế độ kết nối thật. Bấm `Ctrl+C` để dừng. Khởi động lại Vite sẽ đặt lại dữ liệu mẫu. `pnpm dev:demo` chạy cùng chế độ với `pnpm dev`.

### Bản xem thử trên Cloudflare Workers

Bản public có 12 khóa tự biên soạn. Khách mở bài của 11 khóa công khai ngay từ danh mục. Ba vai mẫu dùng dữ liệu giả lập riêng theo trình duyệt trong tối đa 7 ngày. Có thể nộp bài thực hành với vai học viên rồi chuyển sang vai giảng viên để thử phản hồi. Hãy sử dụng tên và tệp mẫu khi thử chỉnh hồ sơ hoặc tải tài liệu.

Chạy trong thư mục `frontend`:

```sh
pnpm build:cloudflare
pnpm dev:cloudflare
```

Worker phục vụ giao diện từ `dist` và xử lý `/api/*`. Durable Object lưu các thay đổi khi chuyển vai hoặc tải lại trang. Giới hạn tải lên trên bản public là 128 KB mỗi tệp.

Với tài khoản Cloudflare đã cấp quyền Workers, chạy `pnpm exec wrangler login` rồi `pnpm deploy:cloudflare`. Có thể thử triển khai tạm thời sau bước build bằng `pnpm exec wrangler deploy --temporary`. Cloudflare duy trì bản tạm trong 60 phút để chủ tài khoản xác nhận quyền sở hữu.

### Quyền vào học

Giảng viên mở **Quản lý khóa học → Cài đặt → Quyền vào học sau khi xuất bản**.
Bản nháp chỉ mở cho chủ khóa. Sau khi xuất bản, chọn một trong hai chế độ:

- **Học công khai** cho phép khách mở bài và tải tài liệu ngay. Trong bản kết nối backend, chọn **Tiếp tục với tư cách khách** để lưu bài đã học và điểm quiz của hai khóa công khai mẫu trong tối đa 7 ngày trên trình duyệt hiện tại. Tài khoản Google lưu tiến độ lâu dài và nộp bài thực hành.
- **Giảng viên duyệt ghi danh** cho phép xem giới thiệu trong danh mục. Để mở bài, học viên gửi yêu cầu và chờ giảng viên duyệt.

Khóa hiện có giữ chế độ duyệt ghi danh sau migration. Trong demo, **Quản lý chi tiêu bằng bảng tính** mở công khai và **Thực hành lập ngân sách tháng** yêu cầu giảng viên duyệt.

## Chạy backend, DB và frontend thật

Cần thêm Java 21, PostgreSQL 18 và Google OAuth client loại **Web application**. Cài Docker Compose nếu muốn dùng Compose để chạy riêng DB.

1. Sao chép `.env.example` thành `.env` ở thư mục gốc bằng `cp .env.example .env` trên macOS/Linux hoặc `Copy-Item .env.example .env` trong PowerShell. Điền `POSTGRES_USER`, `POSTGRES_PASSWORD`, `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`. Điền `ADMIN_EMAILS` và `TEACHER_EMAILS` bằng email Google, phân cách bằng dấu phẩy nếu có nhiều địa chỉ. Tài khoản mới ngoài hai danh sách mặc định là học viên.
2. Đăng ký callback `http://localhost:5173/login/oauth2/code/google` vào danh sách URI chuyển hướng được phép trong Google Cloud Console. Nếu đổi `FRONTEND_PORT`, dùng cổng tương ứng trong callback. Nếu ứng dụng OAuth ở chế độ thử nghiệm, thêm các tài khoản dùng để kiểm tra vào danh sách người dùng thử nghiệm.

### Google OAuth trên bản web công khai

1. Mở [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients) và chọn client loại **Web application** của Góc Học Tập. Trong **Authorized redirect URIs**, thêm `https://gochoctap-he-thong.field-halibut.workers.dev/login/oauth2/code/google` rồi lưu.
2. Đặt Client ID và Client secret vào `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trong môi trường chạy Spring Boot. Với bản thử chạy từ máy, dùng tệp `.env` ở thư mục dự án và khởi động lại backend. Đặt `ADMIN_EMAILS` và `TEACHER_EMAILS` trước khi đăng nhập lần đầu để cấp vai trò. Tài khoản kiểm thử vai trò quản trị viên và giảng viên nên là hai địa chỉ khác nhau. Ba email giảng viên đầu tiên trong `TEACHER_EMAILS`, theo thứ tự, tiếp nhận các khóa chưa được tiếp nhận của Giảng viên A, B và C khi đăng nhập.
3. Mở [bản đầy đủ](https://gochoctap-lms.field-halibut.workers.dev/he-thong), đăng nhập cùng một tài khoản học viên trên hai thiết bị, mở cùng một khóa và đánh dấu một bài đã học. Bản thử công khai làm mới tiến độ khoảng mỗi 5 giây. Chế độ khách lưu trên trình duyệt trong 7 ngày.

Danh mục mẫu dùng `frontend/sample-catalog.ts`. Lệnh `node frontend/scripts/export-sample-catalog.mjs` xuất nội dung đã chuẩn hóa để tạo bản chụp khi viết migration mới. Các bản Flyway đã áp dụng giữ nguyên để bảo toàn lịch sử.
3. Chạy riêng PostgreSQL từ thư mục gốc. Có thể dùng PostgreSQL cài sẵn với database `gochoctap` và thông tin kết nối tương ứng trong `.env`.

   ```sh
   docker compose -f docker-compose.dev.yml up -d --wait db
   ```

4. Trong terminal khác, vào `backend` và chạy `./mvnw spring-boot:run` hoặc `.\mvnw.cmd spring-boot:run` trên Windows. Backend mặc định ở cổng 8080 và Flyway tự áp dụng migration. Có thể kiểm tra trực tiếp ở [API khóa học](http://localhost:8080/api/courses).
5. Trong terminal thứ ba, vào `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm dev:live`. Mở [frontend kết nối backend](http://localhost:5173). Hai chế độ frontend có thể mở song song với cổng mặc định.

Để thiết lập admin đầu tiên trên cơ sở dữ liệu đang dùng, thêm email Google của bạn vào `ADMIN_EMAILS`, khởi động lại backend rồi đăng xuất và đăng nhập lại. Khi hệ thống chưa có admin, tài khoản đã tồn tại trong danh sách này có thể trở thành admin đầu tiên trong lần đăng nhập kế tiếp. Khi đã có admin, vai trò của tài khoản cũ được quản lý từ **Quản lý người dùng**. Hãy dùng email admin riêng với tài khoản giảng viên sở hữu các khóa mẫu.

Compose dùng volume riêng cho `gochoctap-dev` và `gochoctap-prod`. Dùng database `gochoctap` cho bộ migration của dự án này.

### Quản lý lớp và đồng bộ tiến độ

- Trong **Bảng điều khiển giảng viên**, chọn khóa, tạo một lớp và thêm học viên qua email Google đã đăng ký. Với khóa cần duyệt, giảng viên duyệt quyền vào khóa trước khi thêm vào lớp. Mỗi giảng viên quản lý các khóa mình sở hữu. Các lớp thuộc cùng khóa dùng chung nội dung, trạng thái hoàn thành bài và điểm quiz của học viên.
- Báo cáo từng lớp và màn hình bài học nghe sự kiện SSE cùng nguồn. Spring Boot phát sự kiện sau khi PostgreSQL ghi thành công. Giao diện kiểm tra lại mỗi 5 giây khi màn hình đang mở để khôi phục sau mất kết nối. Trên triển khai nhiều bản sao backend, dữ liệu vẫn đồng bộ qua lần kiểm tra lại. Sự kiện SSE tức thời được phát trong từng bản sao.
- Chuông trong ứng dụng nhận thông báo của khóa đang học và kết quả duyệt ghi danh. Khóa công khai gửi thông báo tới học viên đã lưu tiến độ, nộp quiz hoặc được thêm vào lớp. Thông báo ngoài trình duyệt cần cấu hình Web Push riêng.
- Màn hình **Quản trị** có biểu đồ hoạt động bốn tuần, danh mục, phân quyền và lịch sử đổi vai trò. Các số liệu đọc từ PostgreSQL.

| Thao tác | Frontend mẫu (5174) | Cả hệ thống (5173) |
| --- | --- | --- |
| Xem danh mục, ảnh bìa và bài học | Xem dữ liệu mẫu | Đọc dữ liệu hiện có trong PostgreSQL |
| Đăng nhập | Chọn vai trò mẫu | Đăng nhập Google và cấp vai trò ban đầu từ cấu hình |
| Tạo và xuất bản khóa, yêu cầu và duyệt ghi danh | Thử thao tác với các tài khoản mẫu | Backend kiểm tra vai trò, quyền sở hữu và lưu trạng thái cho từng tài khoản |
| Đánh dấu đã học, nộp quiz và xem bảng điểm | Thử với dữ liệu trong bộ nhớ | Backend chấm và lưu vào PostgreSQL, dữ liệu còn sau khi khởi động lại ứng dụng |
| Sửa hồ sơ và phân quyền | Sửa tên trên tài khoản mẫu | Lưu hồ sơ và đổi vai trò từ **Quản lý người dùng** |
| Tải bìa và đính kèm tài liệu | Thử với tệp trong bộ nhớ, xóa khi dừng frontend mẫu | Lưu tệp trong `UPLOAD_DIR`, lưu quyền truy cập trong PostgreSQL |
| Nhận thông báo | Thử chuông thông báo trong ứng dụng | Nhận bảng tin, nhắc bài, kết quả ghi danh và xem trước trên máy tính khi đã bật Web Push |
| Kiểm tra API và Flyway | Dùng API mô phỏng | Kiểm tra API Spring Boot, migration và ràng buộc PostgreSQL |

### Dữ liệu mẫu

Bản kết nối backend cài sẵn hai khóa công khai **Quản lý chi tiêu bằng bảng tính** và **Làm quen với HTML và trang web**. Hai khóa dùng ví dụ và bài tập tự soạn, có liên kết tới LibreOffice, OpenStax và MDN. Flyway gán quyền sở hữu cho giảng viên đầu tiên đã cấu hình khi tìm thấy tài khoản đó, hoặc gán cho hồ sơ danh mục của nhóm. Bài cuối mỗi khóa có chỗ nộp sản phẩm phải đăng nhập và có phản hồi giảng viên nếu khóa thuộc giảng viên.

Flyway cập nhật 12 khóa theo chương 1–12 của [giáo trình Kỹ thuật phần mềm ứng dụng](https://fossbk-spec.github.io/ktpmud-book/syllabus), do LivingBook (fossbk-spec) công bố. Chương 0 là phần dẫn nhập. Bản công khai ghi bản quyền © 2026. Góc Học Tập dùng bài giảng diễn giải, ví dụ tự biên soạn và liên kết trực tiếp tới từng phần của giáo trình.

Mỗi khóa có mục tiêu, phần lý thuyết, tình huống, thực hành, câu hỏi tự kiểm tra và tài liệu đọc thêm. Giáo trình chứa thêm sơ đồ, mã và bài tập chi tiết. Migration giữ nguyên ID của các bài ôn tập và quiz đã có để bảo toàn tiến độ và điểm. Danh mục bản đầy đủ có ba nhóm khóa mẫu do Giảng viên A, B và C phụ trách. Các hồ sơ mẫu dùng để hiển thị trước khi giảng viên thật đăng nhập và tiếp nhận nhóm khóa.

### Ảnh bìa và tài liệu

- Trong **Quản lý khóa học**, giảng viên tải hoặc thay ảnh bìa cho cả khóa. Dùng **Dùng bìa mặc định** để gỡ ảnh đã tải. Khóa mới có chung một mẫu bìa. Các khóa giáo trình có mẫu theo chương. Ảnh bìa của khóa đã xuất bản hiển thị trong danh mục công khai.
- Giảng viên thêm hoặc gỡ tệp ở mục **Tài liệu đính kèm** trong trang quản lý khóa hoặc trang chỉnh sửa bài học. Học viên tải tài liệu khi có quyền xem khóa đã xuất bản. Tài liệu trong khóa công khai mở cho khách.
- Ảnh bìa nhận PNG, JPEG, WebP và GIF tối đa 5 MB. Tài liệu nhận thêm PDF, TXT và ZIP tối đa 50 MB. Backend dùng Apache Tika để đối chiếu nội dung với đuôi tệp.
- Cấu hình `UPLOAD_DIR` trong `.env` nếu muốn đổi nơi lưu, mặc định là `./uploads` tính từ thư mục chạy Java. Giữ thư mục này ngoài thư mục phục vụ web. Docker Compose production gắn volume `uploads` tại `/app/uploads`. Sao lưu cả volume tệp và PostgreSQL khi di chuyển hệ thống.

### Đóng gói

1. Trong `frontend`, chạy `pnpm install --frozen-lockfile` và `pnpm build`.
2. Chép nội dung `frontend/dist` vào `backend/src/main/resources/static`. Trong `backend`, chạy `./mvnw clean package` hoặc `.\mvnw.cmd clean package` trên Windows để đóng gói giao diện cùng JAR. Bộ kiểm thử mặc định dùng Docker.
3. Từ thư mục gốc, chạy `docker compose -f docker-compose.prod.yml up --build -d`. Đăng ký callback HTTPS tương ứng với địa chỉ triển khai.

## Kiểm tra

- Frontend chạy `pnpm lint`, `pnpm format:check` và `pnpm build`.
- Backend chạy `./mvnw spotless:check verify` với Docker để Testcontainers khởi tạo PostgreSQL 18. Chạy `.\mvnw.cmd spotless:check verify` trên Windows.
- Thử Google bằng hai phiên trình duyệt riêng. Giảng viên vào trang quản lý, học viên vào **Khóa của tôi**.
- Tạo khóa nháp, xuất bản, gửi yêu cầu ghi danh rồi thử từ chối và chấp nhận. Dùng thêm tài khoản giảng viên khác để thử quyền sửa khóa và xem bảng điểm.
- Mở bài học, đánh dấu đã học, nộp quiz và tải lại **Khóa của tôi** để đối chiếu tiến độ và điểm. Chủ khóa xem trạng thái, thời gian và chi tiết từng câu trong bảng điểm quiz. Bài nộp trước migration vẫn hiển thị điểm đã lưu. Chi tiết đáp án được lưu từ các lượt nộp mới.
- Dùng tài khoản admin mở **Quản lý người dùng** và chuyển một học viên thành giảng viên. Quay lại tab của học viên hoặc tải lại. Menu giảng viên xuất hiện và vai trò vẫn giữ sau lần đăng nhập Google tiếp theo.
- Với tài khoản học viên, mở `/admin/users` để kiểm tra ứng dụng tự chuyển về **Khóa của tôi**. Gọi trực tiếp `GET /api/admin/users` vẫn trả HTTP 403. Giảng viên mở cùng trang sẽ về bảng điều khiển giảng viên. Khách được chuyển đến trang đăng nhập.
- Nếu chỉ có một quản trị viên, bảng người dùng khóa lựa chọn đổi vai trò của tài khoản đó. API cũng từ chối với HTTP 409. Để bàn giao, cấp quyền cho một tài khoản thứ hai và xác nhận tài khoản đó mở được bảng quản trị trước khi hạ quyền tài khoản cũ.
- Đọc **Điều khoản dịch vụ** (`/terms`) và **Chính sách quyền riêng tư** (`/privacy`) từ trang đăng nhập hoặc cuối trang. Trang đăng nhập hiển thị hai liên kết ngay dưới nút đăng nhập bằng Google. Khi triển khai trên tên miền công khai đã xác minh, điền URL của hai trang này và địa chỉ hỗ trợ trong Google Auth Platform, phần Branding.
- Mở **Hồ sơ cá nhân**, đổi tên hiển thị và tên người dùng, rồi đăng nhập lại để kiểm tra dữ liệu đã lưu.

- **Soạn nội dung nâng cao (8).** Giảng viên tạo bài viết định dạng bằng BlockNote hoặc chọn bài video YouTube/Vimeo. Gõ `/` trong bài viết để thêm công thức MathLive hoặc khối mã. Bài giáo trình hiện có giữ nguyên cách hiển thị cho đến khi giảng viên chủ động chuyển định dạng. Nội dung HTML được lọc trước khi lưu, và video được tính vào tiến độ như bài đọc.

- **Tải và quản lý tệp (9).** Chủ khóa quản lý ảnh bìa và tài liệu. API kiểm tra quyền sở hữu khi ghi và kiểm tra ghi danh khi đọc tài liệu.

### Thông báo khóa học (10)

Chủ khóa đăng, sửa hoặc xóa thông báo trong **Bảng tin khóa học**. Học viên đã duyệt nhận tin mới và nhắc bài mới khi giảng viên lưu bài đọc/video có nội dung hoặc thêm câu hỏi đầu tiên cho quiz mới trên khóa đã xuất bản. Kết quả duyệt hoặc từ chối ghi danh chỉ gửi cho người đã yêu cầu. Các thông báo cá nhân xuất hiện ở chuông trên thanh điều hướng. Demo frontend chỉ mô phỏng thông báo trong ứng dụng.

#### Bật Web Push

1. Chạy `pnpm dlx web-push generate-vapid-keys` một lần. Chép khóa công khai vào `VAPID_PUBLIC_KEY`, khóa bí mật vào `VAPID_PRIVATE_KEY` trong `.env`. Điền `VAPID_SUBJECT=mailto:địa-chỉ-liên-hệ` bằng email hỗ trợ thực tế. Giữ khóa bí mật ngoài Git và giữ cùng cặp khóa qua các lần triển khai.
2. Khởi động lại backend. Dùng trang qua HTTPS, hoặc dùng localhost khi phát triển. Safari trên iOS cần thêm ứng dụng vào Màn hình chính và mở từ biểu tượng đó.
3. Sau khi đăng nhập, chọn **Cho phép** trong hộp thoại của Góc Học Tập rồi xác nhận với trình duyệt. Chọn **Để sau** để hoãn 7 ngày. Bật hoặc tắt từng thiết bị trong menu chuông hoặc **Hồ sơ cá nhân**. Khi đã chặn trong trình duyệt, dùng cài đặt quyền của trang để bật lại.
4. Dùng hai tài khoản và hai phiên trình duyệt. Học viên bật thông báo, chuyển tab, giảng viên duyệt ghi danh. Bấm thông báo hệ thống để mở khóa. Tắt công tắc, lưu bài mới rồi kiểm tra chuông trong ứng dụng vẫn nhận tin. Bật lại và thử với một bài mới khác. Vị trí và khả năng hiển thị thông báo do trình duyệt và hệ điều hành điều khiển.
5. Thông báo máy tính hiển thị im lặng. Thông báo ngắn có tiêu đề và nội dung cụ thể. Với thông báo dài, phần xem trước được rút gọn và có thể bấm để mở mục tương ứng. Có thể bật hoặc tắt trong menu chuông hoặc trang hồ sơ. Web Push dùng dịch vụ của trình duyệt. Nếu bỏ trống cấu hình VAPID, bảng tin và chuông trong ứng dụng vẫn hoạt động.

## Hướng phát triển
11. Bình luận và thảo luận
12. Ngân hàng câu hỏi và chế độ thi nâng cao

## Tài liệu bàn giao

- [Kế hoạch và tiêu chí nghiệm thu](docs/ke-hoach.md)
- [Báo cáo cuối kỳ (Word)](docs/bao-cao.docx)
- [Slide trình bày (PowerPoint)](docs/slide.pptx) · [Bản PDF](docs/slide.pdf)
