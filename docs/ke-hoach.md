# Kế hoạch và phạm vi

**Góc Học Tập – Hệ thống quản lý học tập trực tuyến cho các lớp học do giảng viên tổ chức**

Trường Điện - Điện tử, Đại học Bách khoa Hà Nội. Học phần Kỹ thuật phần mềm ứng dụng (ET3260), lớp 173820.

Giảng viên hướng dẫn ThS. Hoàng Quang Huy.

| Thành viên | MSSV | Phụ trách |
| --- | --- | --- |
| Nguyễn Đức Mười | 202414269 | Trưởng nhóm, thiết kế hệ thống và phụ trách backend. Điều phối phạm vi, thiết kế API và dữ liệu, kiểm thử nghiệp vụ phía máy chủ. |
| Nguyễn Đức Lương | 202414235 | Thành viên thực hiện, phụ trách frontend. Triển khai giao diện theo vai trò, tích hợp API và kiểm tra luồng thao tác trên trình duyệt. |

## Phạm vi hiện tại

1. Đăng nhập và phân quyền
2. Quản lý và xuất bản khóa học
3. Học công khai hoặc ghi danh cấp khóa có duyệt
4. Chương và bài học
5. Quiz và lưu kết quả
6. Tiến độ học, báo cáo của khóa và bài thực hành có phản hồi
7. Quản trị và hồ sơ nâng cao
8. Soạn nội dung nâng cao
9. Tải và quản lý tệp
10. Thông báo khóa học

Mỗi khóa là một lớp do giảng viên tổ chức. Phạm vi quản lý học viên, tiến độ và thông báo dùng mã khóa.

## Kiểm tra nghiệm thu

| Mục | Kiểm tra |
| --- | --- |
| 1 | Tài khoản Google nhận đúng vai trò. Khách mở trang riêng được chuyển đến đăng nhập. Nếu callback lỗi, trang đăng nhập hiển thị hướng dẫn thử lại. Giảng viên khác không sửa được khóa. |
| 2 | Khóa nháp chỉ chủ sở hữu truy cập được. Sau khi xuất bản, khóa xuất hiện trong danh mục. |
| 3 | Khách học trực tiếp khóa công khai. Với khóa cần duyệt, API chặn nội dung trước khi có ghi danh. Sau khi được chấp nhận, học viên vào học và xuất hiện trong báo cáo của khóa. |
| 4 | Các chương và bài hiển thị theo thứ tự giảng viên đặt. Bài dạng văn bản giữ nguyên ký tự. Bài định dạng và bài video được kiểm tra riêng ở mục 8. |
| 5 | Quiz cuối khóa cho một lượt nộp, mỗi câu cùng điểm. API đề học viên không gửi đáp án. Điểm và chi tiết bài nộp không đổi khi nộp lại hoặc sửa câu hỏi sau đó. Chỉ chủ khóa xem được chi tiết từng câu. |
| 6 | Học viên tải lại **Khóa của tôi** để đối chiếu tiến độ và điểm. Chủ khóa xem báo cáo tổng hợp và chi tiết của người học. Kiểm tra lưu tiến độ khách trên cùng trình duyệt và tiến độ tài khoản trên nhiều thiết bị. |
| 7 | Quản trị viên đổi vai trò và lần đăng nhập Google tiếp theo giữ vai trò mới. Hệ thống chặn hạ quyền quản trị viên cuối cùng. Học viên gọi API quản trị nhận 403. Người dùng chỉnh được hồ sơ của mình. |
| 8 | Bài viết hỗ trợ định dạng, công thức và khối mã. Bài video nhúng YouTube/Vimeo. API lọc HTML và giữ quyền truy cập khóa học. |
| 9 | Chủ khóa tải, thay và gỡ ảnh bìa. Với khóa cần duyệt, học viên chưa được chấp nhận tải tài liệu nhận 403. Khách tải được tài liệu khóa mở. Giảng viên khác không gỡ được tệp. Tệp sai định dạng hoặc quá cỡ bị từ chối. |
| 10 | Chủ khóa quản lý bảng tin. Học viên nhận thông báo của khóa theo quyền và hoạt động đã lưu, cùng kết quả ghi danh của mình. Mời bật trước khi xin quyền trình duyệt. Thông báo máy tính hiển thị nội dung xem trước im lặng và mở đúng khóa, bài hoặc thông báo khi bấm. Tắt trên từng thiết bị dừng push và giữ thông báo trong ứng dụng. |

## Môi trường kiểm thử

- Chế độ frontend mẫu ở cổng 5174 dùng vai học viên, giảng viên và quản trị viên. Các thao tác mô phỏng lưu trong bộ nhớ. Dùng chế độ kết nối backend ở cổng 5173 để kiểm thử Google, quản trị, lưu dữ liệu và Web Push.
- Bộ kiểm thử Java dùng PostgreSQL riêng. Tài khoản và tệp thử nghiệm tách khỏi dữ liệu sử dụng.
- Khi nghiệm thu thật, dùng ba phiên trình duyệt cho quản trị viên, giảng viên và học viên. Dùng Chrome hoặc Edge thông thường để thử quyền thông báo, nhận tin khi chuyển tab rồi bật và tắt theo từng thiết bị.

## Hướng phát triển
11. Bình luận và thảo luận
12. Ngân hàng câu hỏi và chế độ thi nâng cao
