import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { CreateCourseModal } from '@/pages/courses/_components/CreateCourseModal';
import type { CourseDto, PageResponse } from '@/types';

export function InstructorDashboardPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<PageResponse<CourseDto>>();
  const [failed, setFailed] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    api
      .get<PageResponse<CourseDto>>('/api/courses', {
        params: { own: true, page, sort: 'createdAt,desc' },
        signal: request.signal,
      })
      .then(
        ({ data }) => setResult(data),
        () => {
          if (!request.signal.aborted) setFailed(true);
        },
      );
    return () => request.abort();
  }, [page]);

  return (
    <PageShell>
      <SectionHeader
        title="Khóa học của giảng viên"
        action={<Button onClick={() => setShowCreate(true)}>Tạo khóa học</Button>}
      />
      {failed ? (
        <ErrorState title="Không thể tải danh sách khóa học" />
      ) : !result ? (
        <Skeleton className="h-24 w-full" />
      ) : result.content.length === 0 ? (
        <p>Bạn chưa tạo khóa học nào.</p>
      ) : (
        <ul className="grid gap-3">
          {result.content.map((course) => (
            <li
              key={course.id}
              className="flex items-center justify-between gap-3 rounded-lg border p-4"
            >
              <Link
                className="font-medium underline"
                to={ROUTES.INSTRUCTOR_COURSE_EDITOR(course.id)}
              >
                {course.title}
              </Link>
              <span className="text-sm text-muted-foreground">
                {course.isPublished ? 'Đã xuất bản' : 'Bản nháp'}
              </span>
            </li>
          ))}
        </ul>
      )}
      {result && result.totalPages > 1 && (
        <div className="mt-4 flex gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Trang trước
          </Button>
          <Button
            variant="outline"
            disabled={page + 1 >= result.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </Button>
        </div>
      )}
      <CreateCourseModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(course) => {
          setShowCreate(false);
          navigate(ROUTES.INSTRUCTOR_COURSE_EDITOR(course.id));
        }}
      />
    </PageShell>
  );
}
