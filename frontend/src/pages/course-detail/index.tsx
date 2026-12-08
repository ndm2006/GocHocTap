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
import { isD1Preview, isDemo } from '@/lib/demo';
import type { AccessStatus, AccessStatusResponse, CourseDto } from '@/types';
import { CourseCover } from '@/components/CourseCover';
import { LessonResourceList } from '@/pages/lessons/_components/LessonResourceList';
import { AnnouncementsFeed } from './_components/AnnouncementsFeed';
import { PublicOutline, CourseContents } from './_components/PublicOutline';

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
  if (!course || !id || course.id !== id)
    return (
      <PageShell>
        <Skeleton className="h-44 w-full" />
      </PageShell>
    );

  const isAuthor = user?.id === course.author.id;
  const isOpen = course.isPublished && course.requiresApproval === false;
  const canLearn = isOpen || accessStatus === 'enrolled';
  const canSeeOutline = canLearn || isAuthor;
  const level = { beginner: 'Sơ cấp', intermediate: 'Trung cấp', advanced: 'Nâng cao' };
  const duration = course.estimatedMinutes;
  const time = duration
    ? [
        Math.floor(duration / 60) && Math.floor(duration / 60) + ' giờ',
        duration % 60 && (duration % 60) + ' phút',
      ]
        .filter(Boolean)
        .join(' ')
    : 'Chưa công bố';
  const [intro, results, syllabus] = ['gioi-thieu', 'ket-qua', 'noi-dung'];
  return (
    <PageShell>
      <Link to={ROUTES.COURSES} className="mb-4 inline-block text-sm text-primary underline">
        ← Danh mục khóa học
      </Link>
      <div className="grid items-center gap-5 rounded-2xl bg-muted/60 p-5 lg:grid-cols-[1.4fr_1fr] lg:p-7">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">
            {course.isPublished
              ? isOpen
                ? 'Khóa học công khai'
                : 'Cần duyệt ghi danh'
              : 'Bản nháp'}
          </p>
          <SectionHeader title={course.title} />
          <div className="flex flex-wrap items-center gap-2">
            {canLearn && (
              <Button asChild>
                <Link to={ROUTES.CLASSROOM(id)}>Bắt đầu học</Link>
              </Button>
            )}
            {isAuthor && (
              <Button variant={canLearn ? 'outline' : 'default'} asChild>
                <Link to={ROUTES.INSTRUCTOR_COURSE_EDITOR(id)}>Quản lý khóa học</Link>
              </Button>
            )}
            {!user && !isOpen && course.isPublished && auth !== null && (
              <Button asChild>
                {isD1Preview ? (
                  <a
                    href={
                      'https://gochoctap-he-thong.field-halibut.workers.dev' +
                      ROUTES.COURSE_DETAIL(id)
                    }
                  >
                    Mở bản đầy đủ để ghi danh
                  </a>
                ) : (
                  <Link
                    to={
                      ROUTES.LOGIN +
                      '?' +
                      new URLSearchParams({ redirect: ROUTES.COURSE_DETAIL(id) })
                    }
                  >
                    Đăng nhập để ghi danh
                  </Link>
                )}
              </Button>
            )}
            {course.isPublished &&
              user?.roles.includes('student') &&
              !canLearn &&
              !isAuthor &&
              accessStatus !== 'requested' && (
                <Button disabled={actionLoading} onClick={handleEnrollAction}>
                  {accessStatus === 'rejected' ? 'Gửi lại yêu cầu' : 'Gửi yêu cầu ghi danh'}
                </Button>
              )}
          </div>
          {!isOpen && accessStatus === 'requested' && (
            <p className="mt-2" role="status">
              Đang chờ giảng viên duyệt.
            </p>
          )}
          {!isOpen && accessStatus === 'rejected' && (
            <p className="mt-2" role="status">
              Yêu cầu ghi danh đã bị từ chối.
            </p>
          )}
          {!isDemo && auth?.isAuthenticated === false && isOpen && (
            <p className="mt-3 text-sm text-muted-foreground">
              Bạn có thể chọn học với tư cách khách. Tiến độ khách lưu 7 ngày trên trình duyệt này.
            </p>
          )}
        </div>
        <div className="overflow-hidden rounded-xl border">
          <CourseCover course={course} />
        </div>
      </div>
      <CourseContents
        key={id}
        sections={canSeeOutline ? [intro, results, syllabus] : [intro, results]}
      />
      <section id={intro} className="scroll-mt-32 space-y-4 border-b py-5">
        <h2 className="text-xl font-semibold">Giới thiệu</h2>
        <dl className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted-foreground">Giảng viên</dt>
            <dd className="font-semibold">{course.author.displayName}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Trình độ đề xuất</dt>
            <dd className="font-semibold">
              {course.suggestedLevel ? level[course.suggestedLevel] : 'Chưa công bố'}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Thời lượng ước tính</dt>
            <dd className="font-semibold">{time}</dd>
          </div>
        </dl>
        <p className="max-w-4xl whitespace-pre-wrap">{course.description}</p>
        {course.sourceUrl && (
          <a
            className="text-sm font-medium text-primary underline underline-offset-4"
            href={course.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Xem tài liệu gốc
          </a>
        )}
      </section>
      <section id={results} className="scroll-mt-32 space-y-3 border-b py-5">
        <h2 className="text-xl font-semibold">Kết quả</h2>
        {course.learningObjectives?.trim() ? (
          <ul className="list-disc space-y-2 pl-5">
            {course.learningObjectives
              .split('\n')
              .map((goal) => goal.trim())
              .filter(Boolean)
              .map((goal, i) => (
                <li key={i}>{goal}</li>
              ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">Giảng viên chưa công bố kết quả học tập.</p>
        )}
      </section>
      {canSeeOutline && (
        <section id={syllabus} className="scroll-mt-32 space-y-4 py-5">
          <h2 className="text-xl font-semibold">Khóa học</h2>
          <PublicOutline key={id} courseId={id} />
          <LessonResourceList key={id} resourceUrl={`/api/courses/${id}/resources`} />
          {user && <AnnouncementsFeed key={id} courseId={id} isAuthor={isAuthor} />}
        </section>
      )}
    </PageShell>
  );
}
