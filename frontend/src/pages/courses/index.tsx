import { useState, useCallback, useEffect, useRef } from 'react';
import { ArrowRight, BookOpen, Plus, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PageShell } from '@/components/PageShell';
import { SkeletonCard } from '@/components/SkeletonCard';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { PERMISSION, usePermission } from '@/lib/permissions';
import { ROUTES } from '@/lib/routes';
import { isDemo } from '@/lib/demo';
import type { PageResponse, CourseDto } from '@/types';
import { CourseCard } from './_components/CourseCard';
import { CreateCourseModal } from './_components/CreateCourseModal';

export function CourseListPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<PageResponse<CourseDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [approval, setApproval] = useState('');
  const [page, setPage] = useState(0);
  const [showCreate, setShowCreate] = useState(false);

  const requestRef = useRef(0);

  // Debounce search query
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    const reqId = ++requestRef.current;
    try {
      const params = new URLSearchParams([
        ['search', debouncedSearch],
        ['page', String(page)],
        ['size', '12'],
        ['sort', 'sampleCatalogPosition,asc'],
        ['sort', 'chapterNumber,asc'],
        ['sort', 'createdAt,desc'],
      ]);
      if (approval) params.set('requiresApproval', approval);
      const res = await api.get<PageResponse<CourseDto>>('/api/courses', { params });
      if (reqId === requestRef.current) {
        setCourses(res.data);
      }
    } catch {
      if (reqId === requestRef.current) {
        setError('Không thể tải danh sách khóa học. Vui lòng thử lại.');
      }
    } finally {
      if (reqId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [approval, debouncedSearch, page]);

  // Avoid fetching with stale search while debounce is still pending
  useEffect(() => {
    if (search !== debouncedSearch) return;
    const t = setTimeout(() => {
      fetchCourses();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchCourses, search, debouncedSearch]);

  const canCreateCourse = usePermission(PERMISSION.MANAGE_OWN_COURSES);
  const canViewEnrollment = usePermission(PERMISSION.ENROLL_COURSE);

  return (
    <PageShell>
      <div
        id="danh-sach-khoa-hoc"
        className="mb-4 flex scroll-mt-24 flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Khám phá khóa học</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tìm theo tên khóa học hoặc giảng viên, rồi chọn khóa phù hợp với bạn.
          </p>
        </div>
        {canCreateCourse && (
          <Button id="btn-create-course" onClick={() => setShowCreate(true)}>
            <Plus size={16} className="mr-1" /> Tạo khóa học
          </Button>
        )}
      </div>

      <div className="mb-4 grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-medium" htmlFor="input-course-search">
          Tìm khóa học hoặc giảng viên
          <span className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="input-course-search"
              type="search"
              placeholder="Nhập tên khóa học hoặc tên giảng viên"
              className="h-10 pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </span>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Quyền vào học
          <select
            value={approval}
            onChange={(event) => {
              setApproval(event.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border bg-background px-3 text-sm font-normal sm:min-w-47"
          >
            <option value="">Tất cả khóa học</option>
            <option value="false">Học công khai</option>
            <option value="true">Cần giảng viên duyệt</option>
          </select>
        </label>
      </div>
      {!search && !approval && page === 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-linear-to-r from-[#122a47] to-[#17615d] px-5 py-4 text-white">
          <div>
            <p className="font-semibold">Khóa học công khai</p>
            <p className="text-sm text-teal-50">
              Mở bài học ngay. Bạn có thể lưu tiến độ khi bắt đầu học.
            </p>
          </div>
          {canViewEnrollment && (
            <Button asChild className="bg-teal-100 text-teal-950 hover:bg-teal-200">
              <Link to={ROUTES.DASHBOARD}>
                Khóa của tôi <ArrowRight size={16} />
              </Link>
            </Button>
          )}
        </div>
      )}
      <p role="status" className="mb-4 text-sm text-muted-foreground">
        {loading || search !== debouncedSearch
          ? 'Đang tìm khóa học…'
          : !error && courses
            ? `${courses.totalElements} khóa học`
            : ''}
      </p>

      {/* Grid */}
      {error ? (
        <ErrorState message={error} onRetry={fetchCourses} />
      ) : loading ? (
        <div
          className={
            isDemo
              ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }
        >
          {Array.from({ length: isDemo ? 2 : 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : !courses?.content || courses.content.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            debouncedSearch || approval ? 'Không tìm thấy khóa học' : 'Chưa có khóa học đã xuất bản'
          }
          description={
            debouncedSearch || approval ? 'Thử tên khác hoặc thay đổi quyền vào học.' : undefined
          }
        />
      ) : (
        <div
          className={
            isDemo
              ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }
        >
          {courses.content.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {courses && courses.totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <Button
            variant="outline"
            aria-label="Trang trước"
            disabled={page === 0}
            onClick={() => {
              setPage((p) => p - 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            ←
          </Button>
          <span className="flex items-center px-4 text-sm text-muted-foreground">
            Trang {page + 1} / {courses.totalPages}
          </span>
          <Button
            variant="outline"
            aria-label="Trang sau"
            disabled={page >= courses.totalPages - 1}
            onClick={() => {
              setPage((p) => p + 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            →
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
