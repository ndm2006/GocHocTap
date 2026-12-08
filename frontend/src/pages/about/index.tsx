import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { isHosted } from '@/lib/demo';

export function AboutPage() {
  if (isHosted) {
    return (
      <PageShell>
        <SectionHeader title="Giới thiệu về Góc Học Tập" />
        <p className="max-w-3xl leading-relaxed">
          Góc Học Tập là thư viện khóa ngắn về kỹ năng học tập, dữ liệu và công cụ số. Bài học và
          câu hỏi thực hành do nhóm dự án biên soạn. Ba vai mẫu cho phép thử cách học, theo dõi tiến
          độ và quản lý quyền truy cập.
        </p>
      </PageShell>
    );
  }
  return (
    <PageShell>
      <SectionHeader
        title="Giới thiệu về Góc Học Tập"
        description="Đồ án môn Kỹ thuật phần mềm ứng dụng, mã lớp 173820."
      />
      <div className="max-w-3xl space-y-4">
        <p>Trường Điện - Điện tử, Đại học Bách khoa Hà Nội</p>
        <p>Giảng viên hướng dẫn ThS. Hoàng Quang Huy</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Nguyễn Đức Mười (MSSV 202414269) – Trưởng nhóm, thiết kế hệ thống và backend</li>
          <li>Nguyễn Đức Lương (MSSV 202414235) – Thành viên thực hiện, phụ trách frontend</li>
        </ul>
      </div>
    </PageShell>
  );
}
