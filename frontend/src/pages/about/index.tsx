import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';

export function AboutPage() {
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
          <li>Nguyễn Đức Mười (MSSV 202414269) – Backend</li>
          <li>Nguyễn Đức Lương (MSSV 202414235) – Frontend</li>
        </ul>
      </div>
    </PageShell>
  );
}
