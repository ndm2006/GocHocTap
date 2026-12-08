import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { isHosted } from '@/lib/demo';

export function AboutPage() {
  if (isHosted) {
    return (
      <PageShell>
        <SectionHeader title="Giới thiệu về Góc Học Tập" />
        <p className="max-w-3xl leading-relaxed">
          Góc Học Tập là hệ thống quản lý học tập trực tuyến cho các lớp học do giảng viên tổ chức.
          Mỗi khóa là một lớp có học liệu, quyền truy cập và tiến độ riêng. Ba vai mẫu cho phép thử
          học bài, quản lý khóa và quản trị tài khoản.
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
        <p>
          Góc Học Tập là hệ thống quản lý học tập trực tuyến cho các lớp học do giảng viên tổ chức.
          Mỗi khóa là một lớp có học liệu, quyền truy cập và tiến độ riêng.
        </p>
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
