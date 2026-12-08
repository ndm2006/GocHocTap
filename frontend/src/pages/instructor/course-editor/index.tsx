import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { ROUTES } from '@/lib/routes';
import { Plus, ArrowLeft, Settings } from 'lucide-react';
import type { AccessRequestDto, CourseDto, ModuleDto } from '@/types';
import { ModuleList } from './_components/ModuleList';
import { CreateModuleDialog } from './_components/CreateModuleDialog';
import { EditCourseModal } from './_components/EditCourseModal';
import { Skeleton } from '@/components/ui/skeleton';
import { ThumbnailUpload } from '@/pages/courses/_components/ThumbnailUpload';
import { AnnouncementsFeed } from '@/pages/course-detail/_components/AnnouncementsFeed';
import { LessonResourceList } from '@/pages/lessons/_components/LessonResourceList';
import { useAuth } from '@/contexts/AuthContext';

export function CourseEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const auth = useAuth();

  const [course, setCourse] = useState<CourseDto | null>(null);
  const [requests, setRequests] = useState<AccessRequestDto[]>([]);
  const [deciding, setDeciding] = useState(false);
  const [modules, setModules] = useState<ModuleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModuleOpen, setIsAddModuleOpen] = useState(false);
  const [isEditCourseOpen, setIsEditCourseOpen] = useState(false);

  const fetchData = useCallback(
    async (isInitial = false) => {
      if (!id) return;
      if (isInitial) {
        setLoading(true);
      }
      setError(null);
      try {
        const [courseRes, modulesRes, requestsRes] = await Promise.all([
          api.get<CourseDto>(`/api/courses/${id}`),
          api.get<ModuleDto[]>(`/api/courses/${id}/modules`),
          api.get<AccessRequestDto[]>(`/api/courses/${id}/access-requests`),
        ]);
        setCourse(courseRes.data);
        setRequests(requestsRes.data);

        // Sort modules by order
        const sortedModules = modulesRes.data.sort((a, b) => a.order - b.order);
        // Sort lessons inside modules by order
        sortedModules.forEach((m) => m.lessons.sort((a, b) => a.order - b.order));
        setModules(sortedModules);
      } catch {
        setError('Lỗi khi tải thông tin khóa học');
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchData(true);
    }, 0);
    return () => clearTimeout(t);
  }, [fetchData]);

  useEffect(() => {
    if (!loading && hash === '#yeu-cau-ghi-danh') {
      document.getElementById('yeu-cau-ghi-danh')?.scrollIntoView({ block: 'start' });
    }
  }, [loading, hash]);

  const handleDecision = async (userId: string, approve: boolean) => {
    setDeciding(true);
    try {
      const url = '/api/courses/' + id + '/access-requests/' + userId;
      if (approve) await api.post(url + '/approve');
      else await api.delete(url);
      setRequests((previous) => previous.filter((request) => request.userId !== userId));
      toast.success(approve ? 'Đã chấp nhận ghi danh.' : 'Đã từ chối yêu cầu ghi danh.');
    } catch {
      toast.error('Không thể xử lý yêu cầu ghi danh.');
    } finally {
      setDeciding(false);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <div className="space-y-4">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-[200px] w-full" />
        </div>
      </PageShell>
    );
  }

  if (error || !course) {
    return (
      <PageShell>
        <ErrorState
          title="Không tìm thấy khóa học"
          message={error || 'Đã có lỗi xảy ra'}
          action={{
            label: 'Quay lại dashboard',
            onClick: () => navigate(ROUTES.INSTRUCTOR_DASHBOARD),
          }}
        />
      </PageShell>
    );
  }

  if (auth && auth.isAuthenticated && course.author.id !== auth.user.id) {
    return (
      <PageShell>
        <ErrorState
          title="Từ chối truy cập"
          message="Bạn không có quyền chỉnh sửa khóa học này"
          action={{
            label: 'Quay lại dashboard',
            onClick: () => navigate(ROUTES.INSTRUCTOR_DASHBOARD),
          }}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mb-6">
        <Button variant="ghost" onClick={() => navigate(ROUTES.COURSES)} className="mb-4 -ml-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Quay lại danh sách khóa học
        </Button>
        <SectionHeader
          title={`Chỉnh sửa: ${course.title}`}
          description={course.description}
          action={
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setIsEditCourseOpen(true)}>
                <Settings className="w-4 h-4 mr-2" />
                Cài đặt
              </Button>
              <Button onClick={() => setIsAddModuleOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Thêm chương
              </Button>
            </div>
          }
        />
      </div>

      <div className="space-y-4">
        <ThumbnailUpload
          key={'cover-' + course.id}
          course={course}
          onChange={(thumbnailUrl) =>
            setCourse((previous) => previous && { ...previous, thumbnailUrl })
          }
        />
        <LessonResourceList
          key={course.id}
          resourceUrl={`/api/courses/${course.id}/resources`}
          editable
        />
      </div>

      {course.requiresApproval === false ? (
        <p className="py-6 text-sm text-muted-foreground">
          Khóa học mở công khai sau khi xuất bản.
        </p>
      ) : (
        <section id="yeu-cau-ghi-danh" className="scroll-mt-24 space-y-3 py-6">
          <h2 className="text-xl font-semibold">Yêu cầu ghi danh</h2>
          {requests.length === 0 && (
            <p className="text-muted-foreground">Chưa có yêu cầu chờ duyệt.</p>
          )}
          {requests.map(({ userId, userDisplayName, requestedAt }) => (
            <div key={userId} className="flex flex-wrap items-center gap-2">
              <div className="mr-auto">
                <p className="font-medium">{userDisplayName}</p>
                <time className="text-sm text-muted-foreground" dateTime={requestedAt}>
                  {new Date(requestedAt).toLocaleString('vi-VN')}
                </time>
              </div>
              <Button disabled={deciding} onClick={() => handleDecision(userId, true)}>
                Chấp nhận
              </Button>
              <Button
                variant="outline"
                disabled={deciding}
                onClick={() => handleDecision(userId, false)}
              >
                Từ chối
              </Button>
            </div>
          ))}
        </section>
      )}
      <AnnouncementsFeed key={course.id} courseId={course.id} isAuthor />
      <ModuleList modules={modules} onModulesChange={fetchData} />

      <CreateModuleDialog
        courseId={course.id}
        open={isAddModuleOpen}
        onOpenChange={setIsAddModuleOpen}
        onSuccess={fetchData}
      />
      <EditCourseModal
        course={course}
        open={isEditCourseOpen}
        onClose={() => setIsEditCourseOpen(false)}
        onUpdated={(updatedCourse) => {
          setCourse(updatedCourse);
          void fetchData();
        }}
      />
    </PageShell>
  );
}
