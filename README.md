# Góc Học Tập – Hệ thống quản lý học tập trực tuyến cho các lớp học do giảng viên tổ chức

Góc Học Tập giúp giảng viên tổ chức học liệu, duyệt quyền vào học và theo dõi kết quả. Học viên có thể học khóa công khai hoặc gửi yêu cầu vào khóa cần duyệt.

## Mở hệ thống trên Cloudflare

| Phiên bản | Địa chỉ | Dùng để làm gì |
| --- | --- | --- |
| Bản đầy đủ | [Xem danh mục](https://gochoctap-he-thong.field-halibut.workers.dev/courses) · [Đăng nhập](https://gochoctap-he-thong.field-halibut.workers.dev/login) | Học với tư cách khách hoặc đăng nhập Google. Tài khoản, tiến độ và học liệu lưu trên Cloudflare D1. |
| Bản demo đổi vai | [Mở trang chọn vai](https://gochoctap-lms.field-halibut.workers.dev/login) · [Xem danh mục mẫu](https://gochoctap-lms.field-halibut.workers.dev/courses) | Thử vai học viên, giảng viên và quản trị viên. Các thao tác ghi vào dữ liệu mẫu của phiên demo. |

Mỗi khóa là một lớp. Bảng điều khiển giảng viên theo dõi tiến độ theo khóa. Danh mục mẫu có 12 khóa, gồm 11 khóa mở và một khóa cần duyệt.

Bộ dữ liệu trình diễn có **20 học viên giả lập** trên cả hai bản. Khóa **Quản lý chi tiêu bằng bảng tính** có 6 hồ sơ mẫu, khóa **Thực hành lập ngân sách tháng** có 4 và 10 khóa còn lại có mỗi khóa 1. Báo cáo giảng viên đánh dấu các hồ sơ này bằng nhãn **Mô phỏng**. Điểm và tiến độ mẫu dùng để kiểm thử chức năng.

Bản đầy đủ phục vụ giao diện, API và callback Google trực tiếp bằng Cloudflare Workers. Cloudflare D1 lưu dữ liệu và tệp. Website tiếp tục hoạt động khi tắt máy cá nhân. Bản demo chạy riêng bằng Cloudflare Worker và Durable Object.

Bản công khai chuyển sang Workers và D1 ngày **09/12/2026**. Điểm kiểm tra trạng thái thực hiện một truy vấn D1 trước khi trả kết quả. [Kiểm tra trạng thái hệ thống](https://gochoctap-he-thong.field-halibut.workers.dev/api/health)

## Thử các luồng chính

1. **Học với tư cách khách.** Mở danh mục và xem giới thiệu, cấp độ, thời lượng, kết quả học tập và đề cương của **Quản lý chi tiêu bằng bảng tính** hoặc **Làm quen với HTML và trang web**. Bấm **Bắt đầu học**, chọn **Tiếp tục với tư cách khách**, rồi đánh dấu một bài và tải lại trang. Dữ liệu khách có hiệu lực tối đa 7 ngày trong trình duyệt hiện tại. Hoạt động thực hiện bằng tài khoản Google được lưu trên D1 để xem lại trên thiết bị khác.
2. **Gửi và duyệt ghi danh.** Trên bản demo, chọn **Vào vai học viên**, tìm **Thực hành lập ngân sách tháng** và gửi yêu cầu. Chọn **Đăng xuất** trong menu tài khoản, rồi chọn **Vào vai giảng viên** trên cùng trình duyệt để sử dụng cùng vùng dữ liệu mẫu. Mở **Yêu cầu ghi danh chờ duyệt** và chấp nhận. Quay lại vai học viên để mở bài.
3. **Thử quiz và thực hành.** Vào một trong hai khóa chuyên sâu, làm quiz và xem điểm. Với vai học viên demo, gửi bài ở mục thực hành. Đổi sang vai giảng viên để mở bài nộp và gửi phản hồi.
4. **Xem bảng điều khiển.** Ở vai giảng viên, chọn **Quản lý chi tiêu bằng bảng tính** để thử tìm tên, lọc tiến độ và mở bảng điểm. Bộ mẫu có 3/6 học viên đã học hết bài và 4 bài quiz đã nộp, gồm một bài 0 điểm. Vai quản trị viên xem danh mục, tài khoản và nhật ký đổi quyền. Hai vai này cần được cấp quyền tương ứng trên bản đầy đủ.

## Phạm vi của mã nguồn hiện tại

- Mỗi khóa tương ứng một lớp. Giảng viên chọn khóa mình phụ trách để xem học viên, tiến độ và điểm. Khóa cần duyệt đưa học viên vào báo cáo sau khi duyệt. Khóa mở ghi nhận các hoạt động đã lưu bằng tài khoản, gồm hoàn thành bài, nộp quiz hoặc nộp thực hành.
- Khóa đã xuất bản xuất hiện trong danh mục và có thể tìm theo tên khóa hoặc giảng viên. Khách được đọc học liệu mở. Khóa cần duyệt chỉ mở nội dung sau khi học viên được chấp nhận.
- Học liệu chia theo chương và bài. Giảng viên có thể soạn bài định dạng, nhúng video YouTube hoặc Vimeo, quản lý bài kiểm tra, ảnh bìa và tài liệu đính kèm.
- Câu tự kiểm tra trong bài đọc hiện giải thích ngay sau khi chọn đáp án. Chủ khóa có thể đặt hạn nộp thực hành và mở bài nộp từ hàng chờ phản hồi trên dashboard.
- Kết quả và tiến độ của tài khoản được lưu trong D1. Trang bài học và báo cáo làm mới khoảng 5 giây một lần khi tab đang hiển thị.
- Giảng viên đăng bảng tin và phản hồi bài thực hành. Học viên nhận tin qua chuông trong ứng dụng. Web Push cần cấu hình và quyền của từng thiết bị. Quản trị viên quản lý vai trò và xem lịch sử thay đổi.
- Báo cáo hoạt động quản trị lọc theo ngày và có tùy chọn loại hồ sơ mô phỏng. Một học viên hoạt động có ít nhất một lượt hoàn thành bài, nộp quiz hoặc nộp bài thực hành trong khoảng ngày đã chọn.
- Frontend dùng React, TypeScript và Vite. Bản công khai dùng Cloudflare Workers và các migration SQL của D1. Spring Boot, PostgreSQL và Flyway phục vụ môi trường phát triển theo kiến trúc ban đầu.

## Nhóm 57

Trường Điện - Điện tử, Đại học Bách khoa Hà Nội. Học phần Kỹ thuật phần mềm ứng dụng (ET3260), lớp 173820.

Giảng viên hướng dẫn ThS. Hoàng Quang Huy.

| Thành viên | MSSV | Phụ trách |
| --- | --- | --- |
| Nguyễn Đức Mười | 202414269 | Trưởng nhóm, thiết kế hệ thống và phụ trách backend. Điều phối phạm vi, thiết kế API và dữ liệu, kiểm thử nghiệp vụ phía máy chủ. |
| Nguyễn Đức Lương | 202414235 | Thành viên thực hiện, phụ trách frontend. Triển khai giao diện theo vai trò, tích hợp API và kiểm tra luồng thao tác trên trình duyệt. |

## Tài liệu bàn giao

- [Kế hoạch và tiêu chí nghiệm thu](docs/ke-hoach.md)
- [Hướng dẫn vận hành Cloudflare, Google OAuth và môi trường phát triển](docs/van-hanh.md)
- [Báo cáo cuối kỳ, gồm kiến trúc Workers và D1, kết quả kiểm thử và timeline ở mục 4.1 (Word)](docs/N57_57_Nguy%C3%AA%CC%83n%20%C4%90%C6%B0%CC%81c%20M%C6%B0%C6%A1%CC%80i_69_Nguy%C3%AA%CC%83n%20%C4%90%C6%B0%CC%81c%20L%C6%B0%C6%A1ng_baocaock.docx)
- [Đặc tả yêu cầu phần mềm (Word)](docs/Dac-ta-yeu-cau-Goc-Hoc-Tap.docx)
- [Sơ đồ thiết kế (SVG)](docs/so-do/)
