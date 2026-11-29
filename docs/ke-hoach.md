# Kế hoạch và phạm vi Góc Học Tập

Trường Điện - Điện tử, Đại học Bách khoa Hà Nội · Môn Kỹ thuật phần mềm ứng dụng · Mã lớp 173820.

Giảng viên hướng dẫn ThS. Hoàng Quang Huy.

| Thành viên | MSSV | Phụ trách |
| --- | --- | --- |
| Nguyễn Đức Mười | 202414269 | Backend |
| Nguyễn Đức Lương | 202414235 | Frontend |

## Phạm vi hiện tại

1. Đăng nhập và phân quyền
2. Quản lý và xuất bản khóa học
3. Ghi danh có duyệt
4. Chương và bài học
5. Quiz và lưu kết quả
6. Tiến độ học
7. Quản trị và hồ sơ nâng cao
8. Soạn nội dung nâng cao
9. Tải và quản lý tệp

## Kiểm tra nghiệm thu

| Mục | Kiểm tra |
| --- | --- |
| 1 | Hai tài khoản Google nhận đúng vai trò. Giảng viên khác không sửa được khóa. |
| 2 | Khóa nháp chỉ chủ sở hữu truy cập được. Sau khi xuất bản, khóa xuất hiện trong danh mục. |
| 3 | API nội dung chặn học viên khi chưa ghi danh, đang chờ hoặc đã bị từ chối. Sau khi chủ khóa chấp nhận, học viên mở được nội dung. |
| 4 | Các chương và bài hiển thị theo thứ tự giảng viên đặt. Ký tự trong nội dung hiển thị dưới dạng văn bản. |
| 5 | Quiz cuối khóa cho một lượt nộp, mỗi câu cùng điểm. API đề học viên không gửi đáp án. Điểm và chi tiết bài nộp không đổi khi nộp lại hoặc sửa câu hỏi sau đó. Chỉ chủ khóa xem được chi tiết từng câu. |
| 6 | Tải lại **Khóa của tôi** hiển thị đúng số bài đã hoàn thành, tổng số bài và điểm quiz nếu đã nộp. |
| 7 | Admin đổi vai trò và lần đăng nhập Google tiếp theo giữ vai trò mới. Học viên gọi API quản trị nhận 403. Người dùng chỉnh được hồ sơ của mình. |
| 8 | Bài viết hỗ trợ định dạng, công thức và khối mã. Bài video nhúng YouTube/Vimeo. API lọc HTML và giữ quyền truy cập khóa học. |
| 9 | Chủ khóa tải, thay và gỡ ảnh bìa. Học viên chưa duyệt tải tài liệu nhận 403, sau khi duyệt tải được. Giảng viên khác không gỡ được tệp. Tệp sai định dạng hoặc quá cỡ bị từ chối. |
| 10 | Chủ khóa quản lý bảng tin. Học viên nhận tin khóa mình đã được duyệt và kết quả ghi danh của mình. Mời bật trước khi xin quyền trình duyệt. Tắt trên từng thiết bị dừng push và giữ thông báo trong ứng dụng. |

## Hướng phát triển
11. Bình luận và thảo luận
12. Ngân hàng câu hỏi và chế độ thi nâng cao
