import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { isDemo } from '@/lib/demo';
import type { AccessStatus, AccessStatusResponse, CourseDto } from '@/types';
import { CourseCover } from '@/components/CourseCover';
import { LessonResourceList } from '@/pages/lessons/_components/LessonResourceList';
import { AnnouncementsFeed } from './_components/AnnouncementsFeed';
import { ModuleSidebar } from './_components/ModuleSidebar';
import { CourseWorkspace } from '@/pages/classroom/CourseWorkspace';

export function CourseDetailPage() {
  const { id } = useParams();
  const auth = useAuth();
  const user = auth?.isAuthenticated ? auth.user : null;
  const [course, setCourse] = useState<CourseDto>();
  const [accessStatus, setAccessStatus] = useState<AccessStatus>('none');
  const [failed, setFailed] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      try {
        const response = await api.get<CourseDto>('/api/courses/' + id, { signal });
        const access =
          user?.roles.includes('student') &&
          response.data.requiresApproval !== false &&
          response.data.author.id !== user.id
            ? await api.get<AccessStatusResponse>('/api/courses/' + id + '/access-status', {
                signal,
              })
            : null;
        if (signal?.aborted) return;
        setAccessStatus(access?.data.status ?? 'none');
        setCourse(response.data);
        setFailed(false);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [id, user],
  );

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void fetchData(request.signal), 0);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [fetchData]);

  const handleEnrollAction = async () => {
    setActionLoading(true);
    try {
      await api.post('/api/courses/' + id + '/access-requests');
      setAccessStatus('requested');
    } catch {
      toast.error('Không thể gửi yêu cầu ghi danh.');
    } finally {
      setActionLoading(false);
    }
  };

  if (failed)
    return (
      <PageShell>
        <ErrorState message="Không thể tải khóa học." onRetry={() => fetchData()} />
      </PageShell>
    );
  if (!course || !id)
    return (
      <PageShell>
        <Skeleton className="h-44 w-full" />
      </PageShell>
    );

  const isAuthor = user?.id === course.author.id;
  const isOpen = course.isPublished && course.requiresApproval === false;
  const canLearn = isOpen || accessStatus === 'enrolled';
  const canSeeOutline = canLearn || isAuthor;
  const content = (
    <>
      <Link to={ROUTES.COURSES} className="mb-4 inline-block text-sm underline">
        Danh mục khóa học
      </Link>
      <SectionHeader title={course.title} description={course.description} />
      <div className="mb-4 max-w-sm overflow-hidden rounded-xl border">
        <CourseCover course={course} />
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Giảng viên {course.author.displayName}
        {course.isPublished && (isOpen ? ' · Học công khai' : ' · Cần giảng viên duyệt')}
      </p>
      {(course.sourceUrl || course.learningObjectives) && (
        <section className="mb-6 max-w-3xl space-y-3 rounded-lg border bg-card p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Mục tiêu học tập</h2>
          <ul className="list-disc space-y-1 pl-5">
            {course.learningObjectives
              ?.split('\n')
              .filter(Boolean)
              .map((goal) => (
                <li key={goal}>{goal}</li>
              ))}
          </ul>
          {course.sourceUrl && (
            <>
              {course.chapterNumber && (
                <p className="text-sm text-muted-foreground">
                  Bài giảng diễn giải dựa trên Kỹ thuật Phần mềm Ứng dụng (LivingBook, fossbk-spec,
                  © 2026).
                </p>
              )}
              <a
                className="text-sm font-medium text-primary underline underline-offset-4"
                href={course.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Đọc chương gốc và xem sơ đồ, mã nguồn, tài liệu tham khảo
              </a>
            </>
          )}
        </section>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {isAuthor && (
          <Button asChild>
            <Link to={ROUTES.INSTRUCTOR_COURSE_EDITOR(id)}>Quản lý khóa học</Link>
          </Button>
        )}
        {canLearn && (
          <Button asChild>
            <Link to={ROUTES.CLASSROOM(id)}>{isOpen ? 'Học ngay' : 'Vào học'}</Link>
          </Button>
        )}
        {!user && !isOpen && course.isPublished && auth !== null && (
          <Button asChild>
            <Link
              to={ROUTES.LOGIN + '?' + new URLSearchParams({ redirect: ROUTES.COURSE_DETAIL(id) })}
            >
              Đăng nhập để ghi danh
            </Link>
          </Button>
        )}
        {!isOpen && accessStatus === 'requested' && <p role="status">Đang chờ giảng viên duyệt.</p>}
        {!isOpen && accessStatus === 'rejected' && (
          <p role="status" className="mb-3">
            Yêu cầu ghi danh đã bị từ chối.
          </p>
        )}
        {course.isPublished &&
          user?.roles.includes('student') &&
          !canLearn &&
          accessStatus !== 'requested' && (
            <Button disabled={actionLoading} onClick={handleEnrollAction}>
              {accessStatus === 'rejected' ? 'Gửi lại yêu cầu' : 'Gửi yêu cầu ghi danh'}
            </Button>
          )}
      </div>
      {!isDemo && auth?.isAuthenticated === false && isOpen && (
        <p className="mt-3 text-sm text-muted-foreground">
          Học với tư cách khách, tiến độ lưu 7 ngày trên trình duyệt này. Đăng nhập để lưu lâu dài
          và đồng bộ thiết bị.
        </p>
      )}
      {canSeeOutline && (
        <>
          <div className="mt-6">
            <LessonResourceList key={id} resourceUrl={`/api/courses/${id}/resources`} />
          </div>
          {user && <AnnouncementsFeed key={id} courseId={id} isAuthor={isAuthor} />}
        </>
      )}
    </>
  );
  return canSeeOutline ? (
    <CourseWorkspace
      key={id}
      outline={<ModuleSidebar courseId={id} showProgress={user?.roles.includes('student')} />}
    >
      {content}
    </CourseWorkspace>
  ) : (
    <PageShell>{content}</PageShell>
  );
}
