import type { ReactNode } from 'react';

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 leading-relaxed md:px-8">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <div className="space-y-6 text-muted-foreground [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground">
        {children}
      </div>
    </article>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Điều khoản dịch vụ">
      <section>
        <h2>Phạm vi sử dụng</h2>
        <p>
          Góc Học Tập là hệ thống phục vụ dạy và học. Học viên có thể ghi danh, đọc bài, làm bài
          kiểm tra và theo dõi tiến độ. Giảng viên quản lý khóa học của mình. Quản trị viên quản lý
          tài khoản và vai trò.
        </p>
      </section>
      <section>
        <h2>Tài khoản và hành vi sử dụng</h2>
        <p>
          Hãy dùng tài khoản Google của bạn, giữ an toàn thông tin đăng nhập và đăng xuất sau khi
          dùng máy tính chung. Tôn trọng quyền truy cập của người khác và chỉ đăng nội dung bạn có
          quyền sử dụng.
        </p>
      </section>
      <section>
        <h2>Tài liệu học tập</h2>
        <p>
          Khi sử dụng lại tài liệu trong khóa học, hãy tuân theo giấy phép và ghi công theo yêu cầu
          của từng nguồn.
        </p>
      </section>
    </LegalPage>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage title="Chính sách quyền riêng tư">
      <section>
        <h2>Thông tin ứng dụng nhận từ Google</h2>
        <p>
          Khi bạn đăng nhập, Góc Học Tập dùng mã định danh tài khoản và email đã xác minh để nhận
          diện tài khoản. Tên và ảnh đại diện, nếu có, được dùng để tạo hồ sơ ban đầu. Quyền đăng
          nhập gồm danh tính, email và hồ sơ cơ bản. Ứng dụng không nhận mật khẩu Google và không
          yêu cầu truy cập Gmail, Drive hoặc danh bạ.
        </p>
      </section>
      <section>
        <h2>Thông tin được lưu và sử dụng</h2>
        <p>
          Hệ thống lưu thông tin tài khoản, vai trò, ghi danh, tiến độ và kết quả kiểm tra để vận
          hành các chức năng học tập. Giảng viên có thể xem ghi danh, điểm và câu trả lời đã nộp
          trong khóa mình phụ trách. Quản trị viên có thể xem hồ sơ cần thiết để quản lý tài khoản
          và vai trò. Cookie phiên giúp duy trì trạng thái đăng nhập.
        </p>
      </section>
      <section>
        <h2>Thông báo máy tính</h2>
        <p>
          Khi bạn bật thông báo máy tính, hệ thống lưu địa chỉ đăng ký do trình duyệt cấp, khóa mã
          hóa, thông tin trình duyệt và thời điểm đăng ký. Dịch vụ đẩy của trình duyệt chuyển thông
          báo đã mã hóa tới thiết bị. Tiêu đề và một phần nội dung có thể hiện trên màn hình khóa,
          tùy cài đặt của thiết bị. Bạn có thể tắt thông báo máy tính trong menu chuông hoặc hồ sơ.
          Thông báo trong ứng dụng vẫn có thể đọc khi bạn đăng nhập.
        </p>
      </section>
      <section>
        <h2>Lựa chọn của bạn</h2>
        <p>
          Bạn có thể chỉnh tên hiển thị và tên người dùng trong hồ sơ hoặc đăng xuất. Bạn có thể gỡ
          kết nối với ứng dụng trong{' '}
          <a
            className="text-primary underline underline-offset-4"
            href="https://myaccount.google.com/connections"
          >
            cài đặt Tài khoản Google
          </a>
          . Việc gỡ kết nối ở Google không tự xóa hồ sơ và kết quả học tập đã lưu. Hãy liên hệ quản
          trị viên của bản Góc Học Tập bạn đang sử dụng nếu cần hỏi về dữ liệu hoặc yêu cầu chỉnh
          sửa, xóa dữ liệu.
        </p>
      </section>
    </LegalPage>
  );
}
