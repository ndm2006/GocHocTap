import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ClipboardCheck, GraduationCap } from 'lucide-react';
import { PageShell } from '@/components/PageShell';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { CreateCourseModal } from '@/pages/courses/_components/CreateCourseModal';
import type { CourseDto, PageResponse } from '@/types';
import { PendingPractice } from './PendingPractice';
import { CourseReport } from './CourseReport';

export function InstructorDashboardPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<PageResponse<CourseDto>>();
  const [failed, setFailed] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [params, setParams] = useSearchParams();
  const [pending, setPending] = useState<{ courseId: string; title: string; pending: number }[]>();
  const [pendingError, setPendingError] = useState(false);
  const selected =
    result?.content.find(({ id }) => id === params.get('course')) ?? result?.content[0];

  const selectedPending = pending?.filter(({ courseId }) => courseId === selected?.id);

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

  useEffect(() => {
    let request: AbortController;
    const refresh = () => {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      void api.get<typeof pending>('/api/courses/pending-access-requests', { signal }).then(
        ({ data }) => {
          setPending(data);
          setPendingError(false);
        },
        () => {
          if (!signal.aborted) setPendingError(true);
        },
      );
    };
    refresh();
    const timer = window.setInterval(refresh, 8000);
    window.addEventListener('focus', refresh);
    return () => {
      request.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return (
    <PageShell>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-br from-[#122a47] via-[#17395d] to-[#195961] p-5 text-white sm:px-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <GraduationCap aria-hidden="true" className="text-teal-200" size={24} /> Bảng điều khiển
            giảng viên
          </h1>
          <p className="mt-2 text-sm text-slate-200">
            Theo dõi tiến độ và quản lý các khóa do bạn phụ trách.
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-teal-100 text-teal-950 hover:bg-teal-200"
        >
          Tạo khóa học
        </Button>
      </div>
      {selected && (
        <>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
              Khóa đang xem
              <select
                value={selected.id}
                onChange={(event) => setParams({ course: event.target.value })}
                className="max-w-full rounded-lg border bg-background px-3 py-2.5 text-sm font-normal"
              >
                {result?.content.map(({ id, title }) => (
                  <option value={id} key={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <Button asChild variant="outline">
              <Link to={ROUTES.INSTRUCTOR_COURSE_EDITOR(selected.id)}>
                Quản lý khóa học <ArrowUpRight size={16} />
              </Link>
            </Button>
          </div>
          <h2 className="mb-2 text-lg font-semibold">Việc cần xử lý</h2>
          <div className="mb-5 grid gap-3 md:grid-cols-2">
            <PendingPractice key={selected.id} courseId={selected.id} />
            <section
              className="rounded-xl border bg-card px-4 py-4"
              aria-labelledby="pending-access-title"
            >
              <h2 id="pending-access-title" className="flex items-center gap-2 font-semibold">
                <ClipboardCheck size={18} aria-hidden="true" /> Yêu cầu ghi danh chờ duyệt
              </h2>
              {pendingError ? (
                <p className="mt-2 text-sm text-destructive">
                  Chưa thể tải yêu cầu ghi danh. Hệ thống sẽ tự thử lại.
                </p>
              ) : selectedPending === undefined ? (
                <Skeleton className="mt-3 h-6 w-48" />
              ) : selectedPending.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Khóa này chưa có yêu cầu đang chờ.
                </p>
              ) : (
                <ul className="mt-3 divide-y rounded-lg border">
                  {selectedPending.map(({ courseId, title, pending: count }) => (
                    <li key={courseId}>
                      <Link
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm hover:bg-muted"
                        to={`${ROUTES.INSTRUCTOR_COURSE_EDITOR(courseId)}#yeu-cau-ghi-danh`}
                      >
                        <span className="font-medium">{title}</span>
                        <span className="flex items-center gap-2 text-primary">
                          {count} yêu cầu <ArrowUpRight size={15} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
      {failed ? (
        <ErrorState title="Không thể tải danh sách khóa học" />
      ) : !result ? (
        <Skeleton className="h-24 w-full" />
      ) : result.content.length === 0 ? (
        <p>Bạn chưa tạo khóa học nào.</p>
      ) : selected ? (
        <>
          <CourseReport key={selected.id} courseId={selected.id} />
        </>
      ) : null}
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
