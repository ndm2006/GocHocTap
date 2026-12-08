# Kế hoạch và phạm vi

**Góc Học Tập – Hệ thống quản lý học tập trực tuyến cho các lớp học do giảng viên tổ chức**

Trường Điện - Điện tử, Đại học Bách khoa Hà Nội. Học phần Kỹ thuật phần mềm ứng dụng (ET3260), lớp 173820.

Giảng viên hướng dẫn ThS. Hoàng Quang Huy.

| Thành viên | MSSV | Phụ trách |
| --- | --- | --- |
| Nguyễn Đức Mười | 202414269 | Trưởng nhóm, thiết kế hệ thống và phụ trách backend. Điều phối phạm vi, thiết kế API và dữ liệu, kiểm thử nghiệp vụ phía máy chủ. |
| Nguyễn Đức Lương | 202414235 | Thành viên thực hiện, phụ trách frontend. Triển khai giao diện theo vai trò, tích hợp API và kiểm tra luồng thao tác trên trình duyệt. |

## Môi trường bàn giao

- [Bản đầy đủ công khai](https://gochoctap-he-thong.field-halibut.workers.dev/courses) dùng Workers và D1. Khách xem danh mục và chi tiết khóa, rồi chọn chế độ khách hoặc đăng nhập khi bắt đầu học. Quyền giảng viên và quản trị viên do hệ thống cấp.
- [Bản demo đổi vai](https://gochoctap-lms.field-halibut.workers.dev/login) dùng để thử luồng ghi danh và duyệt, giao diện quản lý, bài nộp và phân quyền với dữ liệu mẫu.
- Xem [tình trạng triển khai trong README](../README.md#mở-hệ-thống-trên-cloudflare) trước khi nghiệm thu. Hai bản Cloudflare áp dụng mô hình mỗi khóa tương ứng một lớp. Khi nghiệm thu, chọn khóa giảng viên phụ trách để xem tiến độ và học viên của khóa.
- [Hướng dẫn vận hành](van-hanh.md) dành cho người bảo trì cần cấu hình lại hệ thống hoặc chạy môi trường phát triển.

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

Mỗi khóa là một lớp do giảng viên tổ chức. Ghi danh, báo cáo học viên và thông báo dùng mã khóa.

## Kiểm tra nghiệm thu

| Mục | Kiểm tra |
| --- | --- |
| 1 | Từ bản đầy đủ, nút Google chuyển đến Google với callback HTTPS của Worker. Sau khi đăng nhập, hệ thống hiển thị đúng vai trò. Giảng viên khác bị từ chối thao tác sửa khóa. |
| 2 | Khóa nháp chỉ chủ sở hữu truy cập được. Sau khi xuất bản, khóa xuất hiện trong danh mục. |
| 3 | Khách học trực tiếp khóa công khai. Với khóa cần duyệt, API chặn nội dung trước khi có ghi danh. Sau khi được chấp nhận, học viên vào học và xuất hiện trong báo cáo của khóa. |
| 4 | Các chương và bài hiển thị theo thứ tự giảng viên đặt. Bài dạng văn bản giữ nguyên ký tự. Bài định dạng và bài video được kiểm tra riêng ở mục 8. |
| 5 | Quiz cuối khóa cho một lượt nộp, mỗi câu cùng điểm. API đề học viên không gửi đáp án. Điểm và chi tiết bài nộp không đổi khi nộp lại hoặc sửa câu hỏi sau đó. Chỉ chủ khóa xem được chi tiết từng câu. |
| 6 | Khách đánh dấu bài rồi tải lại trên cùng trình duyệt. Với cùng một tài khoản trên hai thiết bị, cập nhật tiến độ ở thiết bị thứ nhất rồi đối chiếu ở thiết bị thứ hai. Chủ khóa kiểm tra danh sách, tiến độ và điểm theo khóa. Ghi lại phiên bản và thời gian cập nhật khi nghiệm thu. |
| 7 | Quản trị viên đổi vai trò và lần đăng nhập Google tiếp theo giữ vai trò mới. Hệ thống chặn hạ quyền quản trị viên cuối cùng. Học viên gọi API quản trị nhận 403. Người dùng chỉnh được hồ sơ của mình. |
| 8 | Bài viết hỗ trợ định dạng, công thức và khối mã. Bài video nhúng YouTube/Vimeo. API lọc HTML và giữ quyền truy cập khóa học. |
| 9 | Chủ khóa tải, thay và gỡ ảnh bìa. Với khóa cần duyệt, học viên chưa được chấp nhận tải tài liệu nhận 403. Khách tải được tài liệu khóa mở. Giảng viên khác không gỡ được tệp. Tệp sai định dạng hoặc quá cỡ bị từ chối. |
| 10 | Chủ khóa quản lý bảng tin. Học viên nhận thông báo của khóa theo quyền và hoạt động đã lưu, cùng kết quả ghi danh của mình. Mời bật trước khi xin quyền trình duyệt. Thông báo máy tính hiển thị nội dung xem trước im lặng và mở đúng khóa, bài hoặc thông báo khi bấm. Tắt trên từng thiết bị dừng push và giữ thông báo trong ứng dụng. |
| 11 | Trang khóa đã xuất bản hiển thị cấp độ, thời lượng, kết quả và đề cương công khai trên một trang. Bài đọc có câu tự kiểm tra hiển thị giải thích sau khi chọn. |
| 12 | Chủ khóa đặt hoặc gỡ hạn nộp. Học viên thấy hạn, trạng thái và thông báo theo quyền. Hàng chờ giảng viên mở đúng bài nộp của khóa được chọn. |
| 13 | Báo cáo quản trị thay đổi theo khoảng ngày UTC+7 và tùy chọn loại hồ sơ mô phỏng. Đếm học viên hoạt động theo lượt hoàn thành, nộp quiz hoặc nộp thực hành. |

## Ghi nhận khi kiểm thử

- Bộ mẫu gồm 20 hồ sơ có tên hư cấu trên 12 khóa, tạo 54 lượt hoàn thành bài và 11 bài quiz đã nộp. Khóa bảng tính có 6 học viên, 3 người học hết 7 bài, 4 bài nộp và điểm trung bình hiển thị 56/100. Điểm các bài nộp là 100, 75, 50 và 0.
- Khóa ngân sách tháng có 4 học viên đã duyệt, trong đó một người chưa học. Hai người học hết 2 bài, hai người nộp quiz và điểm trung bình là 50/100. Bản demo sạch có 23 tài khoản (20 hồ sơ mẫu và 3 vai dùng thử). Bản đầy đủ cộng hồ sơ mẫu vào tổng tài khoản hiện có.
- Khi đối chiếu, đếm theo nhãn **Mô phỏng**. Lần nhập lại trên cơ sở dữ liệu kiểm thử thêm 0 hồ sơ. Biểu đồ hoạt động theo tuần thay đổi theo thời gian và hoạt động của người dùng.
- Ghi lại môi trường, thời gian, vai trò, khóa dùng thử và kết quả. Dùng hồ sơ mẫu của demo khi thử đổi quyền hoặc đăng nội dung mẫu.
- Để kiểm tra đồng bộ, mở cùng bài học bằng cùng một tài khoản trên hai trình duyệt hoặc hai thiết bị. Để kiểm tra đổi vai độc lập giữa hai tab, thử trên demo hoặc dùng các tài khoản đã được cấp quyền ở bản đầy đủ. Hai kịch bản kiểm tra hai hành vi riêng.
- Bộ thử `frontend/scripts/smoke-d1-live.mjs` đã kiểm tra API của Worker với D1 cục bộ, gồm hai phiên học, duyệt ghi danh, quiz, thực hành, tệp và báo cáo. Kiểm tra riêng bằng hai thiết bị thật và nhận Web Push ở cấp hệ điều hành vẫn thuộc nghiệm thu mở rộng.
- Trên bản công khai, ngày 09/12/2026 đã kiểm tra tình trạng D1, danh mục và chuyển hướng OAuth khi đường hầm cũ đã dừng. Người dùng xác nhận đăng nhập Google thành công.
- Với backend Spring Boot phục vụ phát triển, dùng PostgreSQL thử nghiệm riêng và bộ kiểm thử Java.

## Hướng phát triển

- Bình luận và thảo luận
- Ngân hàng câu hỏi và chế độ thi nâng cao
