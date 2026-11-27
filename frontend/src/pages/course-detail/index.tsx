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
import type { AccessStatus, AccessStatusResponse, CourseDto } from '@/types';
import { ModuleSidebar } from './_components/ModuleSidebar';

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
          user && response.data.author.id !== user.id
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
  const canLearn = accessStatus === 'enrolled';
  return (
    <PageShell>
      <Link to={ROUTES.COURSES} className="mb-4 inline-block text-sm underline">
        Danh mục khóa học
      </Link>
      <SectionHeader title={course.title} description={course.description} />
      <p className="mb-4 text-sm text-muted-foreground">Giảng viên {course.author.displayName}</p>
      {isAuthor && (
        <Button asChild>
          <Link to={ROUTES.INSTRUCTOR_COURSE_EDITOR(id)}>Quản lý khóa học</Link>
        </Button>
      )}
      {canLearn && (
        <Button asChild>
          <Link to={ROUTES.CLASSROOM(id)}>Vào học</Link>
        </Button>
      )}
      {!user && (
        <Button asChild>
          <Link to={ROUTES.LOGIN}>Đăng nhập để ghi danh</Link>
        </Button>
      )}
      {accessStatus === 'requested' && <p role="status">Đang chờ giảng viên duyệt.</p>}
      {accessStatus === 'rejected' && (
        <p role="status" className="mb-3">
          Yêu cầu ghi danh đã bị từ chối.
        </p>
      )}
      {user?.roles.includes('student') && !canLearn && accessStatus !== 'requested' && (
        <Button disabled={actionLoading} onClick={handleEnrollAction}>
          {accessStatus === 'rejected' ? 'Gửi lại yêu cầu' : 'Gửi yêu cầu ghi danh'}
        </Button>
      )}
      {(canLearn || isAuthor) && <ModuleSidebar courseId={id} visible isAuthor={isAuthor} />}
    </PageShell>
  );
}
