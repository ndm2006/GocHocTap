import { useState, useCallback, useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Compass, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageShell } from '@/components/PageShell';
import { SkeletonCard } from '@/components/SkeletonCard';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { PERMISSION, usePermission } from '@/lib/permissions';
import { ROUTES } from '@/lib/routes';
import { isDemo } from '@/lib/demo';
import type { PageResponse, CourseDto } from '@/types';
import { CourseCard } from './_components/CourseCard';
import { CreateCourseModal } from './_components/CreateCourseModal';

export function CourseListPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useSearchParams();
  const [courses, setCourses] = useState<PageResponse<CourseDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const search = (filters.get('q') ?? '').trim();
  const approvalFilter = filters.get('access');
  const approval = approvalFilter === 'true' || approvalFilter === 'false' ? approvalFilter : '';
  const pageFilter = Number(filters.get('page'));
  const page =
    Number.isSafeInteger(pageFilter) && pageFilter > 0 && pageFilter <= 2_147_483_646
      ? pageFilter
      : 0;
  const [showCreate, setShowCreate] = useState(false);

  const requestRef = useRef(0);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    const reqId = ++requestRef.current;
    try {
      const params = new URLSearchParams([
        ['search', search],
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
  }, [approval, search, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCourses();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchCourses]);

  const canCreateCourse = usePermission(PERMISSION.MANAGE_OWN_COURSES);
  const canViewEnrollment = usePermission(PERMISSION.ENROLL_COURSE);
  const showIntro = !search && !approval && page === 0;

  const changePage = (next: number) => {
    const params = new URLSearchParams(filters);
    if (next > 0) params.set('page', String(next));
    else params.delete('page');
    setFilters(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div className="border-b border-study-line bg-study-surface">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-8 md:py-8">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Khám phá khóa học</h1>
          {canCreateCourse && (
            <Button id="btn-create-course" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Tạo khóa học
            </Button>
          )}
        </div>
      </div>
      <PageShell className="py-6 md:py-8">
        {showIntro && (
          <section className="relative isolate mb-8 flex min-h-36 flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl bg-linear-to-br from-[#182f62] via-[#274781] to-[#375eb2] p-5 text-white md:px-8 md:py-7">
            <Compass
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 right-1/4 -z-10 size-56 -rotate-12 text-white/10"
              strokeWidth={0.5}
            />
            <div className="max-w-xl">
              <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
                Bắt đầu từ một khóa học công khai
              </h2>
              <p className="mt-2 text-sm text-[#e5edff]">
                Xem nội dung khóa học và học theo tiến độ của bạn.
              </p>
            </div>
            {canViewEnrollment ? (
              <Button asChild className="bg-[#e9f0ff] text-[#1b3978] hover:bg-white">
                <Link to={ROUTES.DASHBOARD}>
                  Khóa của tôi <ArrowRight size={16} />
                </Link>
              </Button>
            ) : (
              <Button asChild className="bg-[#e9f0ff] text-[#1b3978] hover:bg-white">
                <a href="#danh-sach-khoa-hoc">
                  Xem danh mục <ArrowDown size={16} />
                </a>
              </Button>
            )}
          </section>
        )}
        <section aria-labelledby="danh-sach-khoa-hoc">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-study-line pb-4">
            <div className="min-w-0">
              <h2
                id="danh-sach-khoa-hoc"
                className="scroll-mt-24 text-xl font-semibold tracking-tight [overflow-wrap:anywhere]"
              >
                {search ? `Kết quả cho “${search}”` : 'Danh mục khóa học'}
              </h2>
              <p role="status" className="mt-1 text-sm text-muted-foreground">
                {loading
                  ? 'Đang tìm khóa học…'
                  : !error && courses
                    ? `${courses.totalElements} khóa học`
                    : ''}
              </p>
            </div>
            <label className="grid gap-1.5 text-sm font-medium">
              Quyền vào học
              <select
                value={approval}
                onChange={(event) => {
                  const params = new URLSearchParams(filters);
                  if (event.target.value) params.set('access', event.target.value);
                  else params.delete('access');
                  params.delete('page');
                  setFilters(params);
                }}
                className="h-10 rounded-lg border bg-background px-3 text-sm font-normal sm:min-w-47"
              >
                <option value="">Tất cả khóa học</option>
                <option value="false">Học công khai</option>
                <option value="true">Cần giảng viên duyệt</option>
              </select>
            </label>
          </div>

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
                search || approval ? 'Không tìm thấy khóa học' : 'Chưa có khóa học đã xuất bản'
              }
              description={
                search || approval ? 'Thử tên khác hoặc thay đổi quyền vào học.' : undefined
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
                onClick={() => changePage(page - 1)}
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
                onClick={() => changePage(page + 1)}
              >
                →
              </Button>
            </div>
          )}
        </section>

        <CreateCourseModal
          open={showCreate}
          onClose={() => setShowCreate(false)}
          onCreated={(course) => {
            setShowCreate(false);
            navigate(ROUTES.INSTRUCTOR_COURSE_EDITOR(course.id));
          }}
        />
      </PageShell>
    </>
  );
}
