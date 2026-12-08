# Góc Học Tập – Hệ thống quản lý học tập trực tuyến cho các lớp học do giảng viên tổ chức

Góc Học Tập giúp giảng viên tổ chức học liệu, duyệt quyền vào học và theo dõi kết quả. Học viên có thể học khóa công khai hoặc gửi yêu cầu vào khóa cần duyệt.

## Mở hệ thống trên Cloudflare

| Phiên bản | Địa chỉ | Dùng để làm gì |
| --- | --- | --- |
| Bản đầy đủ | [Mở bản đầy đủ](https://gochoctap-he-thong.field-halibut.workers.dev/login) | Chọn **Tiếp tục với tư cách khách** hoặc **Đăng nhập với Google**. Tài khoản lưu dữ liệu qua Spring Boot và PostgreSQL. |
| Bản demo đổi vai | [Mở trang chọn vai](https://gochoctap-lms.field-halibut.workers.dev/login) · [Xem danh mục mẫu](https://gochoctap-lms.field-halibut.workers.dev/courses) | Thử vai học viên, giảng viên và quản trị viên. Các thao tác ghi vào dữ liệu mẫu của phiên demo. |

**Tình trạng kiểm tra ngày 08/12/2026.** Hai bản Cloudflare đã được cập nhật theo mô hình mỗi khóa là một lớp. Bảng điều khiển giảng viên theo dõi tiến độ trực tiếp theo khóa. Mỗi danh mục có 12 khóa, gồm 11 khóa mở và một khóa cần duyệt. Điểm vào đăng nhập của bản đầy đủ chuyển hướng đến Google với callback công khai.

Bộ dữ liệu trình diễn có **20 học viên giả lập** trên cả hai bản. Khóa **Quản lý chi tiêu bằng bảng tính** có 6 hồ sơ mẫu, khóa **Thực hành lập ngân sách tháng** có 4 và 10 khóa còn lại có mỗi khóa 1. Báo cáo giảng viên đánh dấu các hồ sơ này bằng nhãn **Mô phỏng**. Điểm và tiến độ mẫu dùng để kiểm thử chức năng.

Bản đầy đủ dùng Cloudflare Worker để phân phối giao diện và chuyển API, OAuth đến Spring Boot qua Cloudflare Quick Tunnel. Backend và PostgreSQL nằm trên máy chủ nguồn. Khi máy chủ hoặc đường hầm gặp sự cố, trang có thể vẫn mở trong khi API và đăng nhập gián đoạn. Bản demo chạy riêng bằng Cloudflare Worker và Durable Object.

## Thử các luồng chính

1. **Học với tư cách khách.** Mở bản đầy đủ, chọn **Tiếp tục với tư cách khách** và tìm **Quản lý chi tiêu bằng bảng tính** hoặc **Làm quen với HTML và trang web**. Mở bài có mục lục bên trái, đánh dấu đã học và tải lại trang để kiểm tra tiến độ. Dữ liệu khách có hiệu lực tối đa 7 ngày trong trình duyệt hiện tại. Tài khoản Google lưu các hoạt động thực hiện bằng tài khoản và cho phép xem lại trên thiết bị khác.
2. **Gửi và duyệt ghi danh.** Trên bản demo, chọn **Vào vai học viên**, tìm **Thực hành lập ngân sách tháng** và gửi yêu cầu. Chọn **Đăng xuất** trong menu tài khoản, rồi chọn **Vào vai giảng viên** trên cùng trình duyệt để sử dụng cùng vùng dữ liệu mẫu. Mở **Yêu cầu ghi danh chờ duyệt** và chấp nhận. Quay lại vai học viên để mở bài.
3. **Thử quiz và thực hành.** Vào một trong hai khóa chuyên sâu, làm quiz và xem điểm. Với vai học viên demo, gửi bài ở mục thực hành. Đổi sang vai giảng viên để mở bài nộp và gửi phản hồi.
4. **Xem bảng điều khiển.** Ở vai giảng viên, chọn **Quản lý chi tiêu bằng bảng tính** để thử tìm tên, lọc tiến độ và mở bảng điểm. Bộ mẫu có 3/6 học viên đã học hết bài và 4 bài quiz đã nộp, gồm một bài 0 điểm. Vai quản trị viên xem danh mục, tài khoản và nhật ký đổi quyền. Hai vai này cần được cấp quyền tương ứng trên bản đầy đủ.

## Phạm vi của mã nguồn hiện tại

- Mỗi khóa tương ứng một lớp. Giảng viên chọn khóa mình phụ trách để xem học viên, tiến độ và điểm. Khóa cần duyệt đưa học viên vào báo cáo sau khi duyệt. Khóa mở ghi nhận các hoạt động đã lưu bằng tài khoản, gồm hoàn thành bài, nộp quiz hoặc nộp thực hành.
- Khóa đã xuất bản xuất hiện trong danh mục và có thể tìm theo tên khóa hoặc giảng viên. Khách được đọc học liệu mở. Khóa cần duyệt chỉ mở nội dung sau khi học viên được chấp nhận.
- Học liệu chia theo chương và bài. Giảng viên có thể soạn bài định dạng, nhúng video YouTube hoặc Vimeo, quản lý bài kiểm tra, ảnh bìa và tài liệu đính kèm.
- Kết quả và tiến độ của tài khoản được lưu trong PostgreSQL. Trang bài học và báo cáo làm mới định kỳ. Bản web đi qua Quick Tunnel dùng polling khoảng 5 giây khi tab đang hiển thị.
- Giảng viên đăng bảng tin và phản hồi bài thực hành. Học viên nhận tin qua chuông trong ứng dụng. Web Push cần cấu hình và quyền của từng thiết bị. Quản trị viên quản lý vai trò và xem lịch sử thay đổi.
- Frontend dùng React, TypeScript và Vite. Backend dùng Java 21, Spring Boot và PostgreSQL. Flyway quản lý các thay đổi lược đồ.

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
- [Báo cáo cuối kỳ, cập nhật dữ liệu và kiểm thử (Word)](docs/N57_57_Nguy%C3%AA%CC%83n%20%C4%90%C6%B0%CC%81c%20M%C6%B0%C6%A1%CC%80i_69_Nguy%C3%AA%CC%83n%20%C4%90%C6%B0%CC%81c%20L%C6%B0%C6%A1ng_baocaock.docx)
- [Sơ đồ thiết kế (SVG)](docs/so-do/)
