import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Activity, BookOpen, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { PageShell } from '@/components/PageShell';
import { DashboardMetrics } from '@/components/dashboard/DashboardMetrics';
import { DashboardBars } from '@/components/dashboard/DashboardBars';
import { Skeleton } from '@/components/ui/skeleton';
import type { CourseDto } from '@/types';
import { UserRoleTable } from './_components/UserRoleTable';
import { isDemo } from '@/lib/demo';

type AdminCourse = Pick<CourseDto, 'id' | 'title' | 'isPublished' | 'requiresApproval' | 'author'>;

interface Overview {
  users: number;
  roles: { role: string; count: number }[];
  courses: AdminCourse[];
  classCount?: number;
  weeks: { offset: number; count: number }[];
  audit: { id: string; actor: string; target: string; before: string; after: string; at: string }[];
}

const sections = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'users', label: 'Người dùng' },
  { id: 'courses', label: 'Khóa học' },
  { id: 'audit', label: 'Nhật ký quản trị' },
];
const roleName: Record<string, string> = {
  student: 'Học viên',
  teacher: 'Giảng viên',
  admin: 'Quản trị viên',
};
const courseStatus = (course: AdminCourse) =>
  !course.isPublished ? 'draft' : course.requiresApproval ? 'restricted' : 'public';
const statusName: Record<string, string> = {
  draft: 'Bản nháp',
  restricted: 'Cần giảng viên duyệt',
  public: 'Học công khai',
};
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

function AdminPanel({ section }: { section: string }) {
  const [data, setData] = useState<Overview>();
  const [error, setError] = useState(false);
  const [params, setParams] = useSearchParams();
  const access = params.get('access') ?? '';
  const [owner, setOwner] = useState('');
  useEffect(() => {
    if (section === 'users') return;
    const request = new AbortController();
    api.get<Overview>('/api/admin/overview', { signal: request.signal }).then(
      ({ data }) => setData(data),
      () => {
        if (!request.signal.aborted) setError(true);
      },
    );
    return () => request.abort();
  }, [section]);

  if (section === 'users')
    return (
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-2 text-lg font-semibold">Quản lý người dùng</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          {isDemo
            ? 'Bạn có thể thử đổi quyền trên các hồ sơ giả lập.'
            : 'Kiểm tra tài khoản và cập nhật vai trò. Thao tác được ghi vào nhật ký quản trị.'}
        </p>
        <UserRoleTable />
      </section>
    );
  if (error) return <p role="alert">Không thể tải dữ liệu quản trị.</p>;
  if (!data) return <Skeleton className="h-64 w-full" aria-label="Đang tải dữ liệu quản trị" />;

  if (section === 'audit')
    return (
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">Lịch sử thay đổi vai trò</h2>
        {!data.audit.length ? (
          <p className="text-sm text-muted-foreground">
            Chưa có thao tác. Thử đổi một vai trò trong mục Người dùng.
          </p>
        ) : (
          <ul className="divide-y">
            {data.audit.map(({ id, actor, target, before, after, at }) => (
              <li key={id} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold">{target}</p>
                  <p>
                    {before
                      ? before
                          .split(',')
                          .map((role) => roleName[role] ?? role)
                          .join(', ')
                      : 'Chưa có vai trò'}{' '}
                    → {roleName[after] ?? after}
                  </p>
                </div>
                <div className="text-muted-foreground">
                  <p>{actor}</p>
                  <time dateTime={at}>{dateTime.format(new Date(at))}</time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    );

  if (section === 'courses') {
    const owners = new Map(data.courses.map(({ author }) => [author.id, author.displayName]));
    const courses = data.courses.filter(
      (course) =>
        (!access || courseStatus(course) === access) && (!owner || course.author.id === owner),
    );
    return (
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">Danh sách khóa học</h2>
        <div className="mb-5 flex flex-wrap gap-3">
          <label className="grid gap-1 text-sm">
            Trạng thái
            <select
              className="rounded-md border bg-background px-3 py-2"
              value={access}
              onChange={(event) => {
                const next = new URLSearchParams(params);
                if (event.target.value) next.set('access', event.target.value);
                else next.delete('access');
                setParams(next);
              }}
            >
              <option value="">Tất cả</option>
              {Object.entries(statusName).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Giảng viên
            <select
              className="rounded-md border bg-background px-3 py-2"
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
            >
              <option value="">Tất cả giảng viên</option>
              {[...owners].map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!courses.length ? (
          <p className="text-sm text-muted-foreground">Không có khóa học phù hợp.</p>
        ) : (
          <ul className="divide-y">
            {courses.map((course) => (
              <li
                key={course.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  {course.isPublished ? (
                    <Link
                      className="font-semibold text-primary hover:underline"
                      to={ROUTES.COURSE_DETAIL(course.id)}
                    >
                      {course.title}
                    </Link>
                  ) : (
                    <p className="font-semibold">{course.title}</p>
                  )}
                  <p className="mt-1 text-muted-foreground">{course.author.displayName}</p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  {statusName[courseStatus(course)]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  const published = data.courses.filter(({ isPublished }) => isPublished);
  const publicCount = published.filter(({ requiresApproval }) => !requiresApproval).length;
  const activeWeek = data.weeks.find(({ offset }) => offset === 0)?.count ?? 0;
  const maxCount = Math.max(1, ...data.weeks.map(({ count }) => count));
  return (
    <div className="space-y-5">
      <DashboardMetrics
        items={[
          { label: 'Tài khoản', value: data.users, icon: Users, color: 'blue' },
          { label: 'Khóa đã xuất bản', value: published.length, icon: BookOpen, color: 'purple' },
          {
            label: 'Học viên hoạt động · 7 ngày',
            value: activeWeek,
            icon: Activity,
            color: 'teal',
          },
          ...(data.classCount !== undefined
            ? [
                {
                  label: 'Lớp học',
                  value: data.classCount,
                  icon: GraduationCap,
                  color: 'purple' as const,
                },
              ]
            : []),
        ]}
      />
      <div className="flex flex-wrap gap-3 text-sm">
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          to={ROUTES.ADMIN_DASHBOARD + '?section=users'}
        >
          Mở danh sách tài khoản
        </Link>
        <Link
          className="font-medium text-primary underline-offset-4 hover:underline"
          to={ROUTES.ADMIN_DASHBOARD + '?section=courses'}
        >
          Mở danh sách khóa học
        </Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(16rem,2fr)]">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Hoạt động trong 4 tuần</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Số học viên khác nhau có hoàn thành bài hoặc nộp quiz trong mỗi khoảng 7 ngày.
          </p>
          <ul
            className="mt-5 grid grid-cols-4 gap-2 sm:gap-5"
            aria-label="Số học viên hoạt động theo tuần"
          >
            {data.weeks.map(({ offset, count }) => (
              <li key={offset} className="grid content-end gap-2 text-center">
                <div
                  aria-hidden="true"
                  className="flex h-36 items-end rounded-t-lg border-b bg-muted/70 p-1 pb-0 sm:p-2 sm:pb-0"
                >
                  <div
                    className={`w-full rounded-t ${offset === 0 ? 'bg-teal-600 dark:bg-teal-400' : 'bg-sky-500/65'}`}
                    style={{ height: (100 * count) / maxCount + '%' }}
                  />
                </div>
                <span className="text-lg font-semibold tabular-nums">{count}</span>
                <span className="text-xs text-muted-foreground">
                  {offset === 0 ? '7 ngày gần đây' : offset + ' tuần trước'}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Trạng thái danh mục</h2>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">
            Chọn một trạng thái để mở danh sách khóa tương ứng.
          </p>
          <DashboardBars
            total={data.courses.length}
            rows={[
              { id: 'public', label: statusName.public, value: publicCount, tone: 'teal' },
              {
                id: 'restricted',
                label: statusName.restricted,
                value: published.length - publicCount,
                tone: 'amber',
              },
              {
                id: 'draft',
                label: statusName.draft,
                value: data.courses.length - published.length,
                tone: 'slate',
              },
            ]}
            onSelect={(id) => setParams({ section: 'courses', access: id })}
          />
        </section>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Tài khoản theo vai trò</h2>
          <dl className="mt-3 divide-y">
            {data.roles.map(({ role, count }) => (
              <div key={role} className="flex justify-between py-3 text-sm">
                <dt>{roleName[role]}</dt>
                <dd className="font-semibold tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Thay đổi vai trò gần đây</h2>
          {data.audit.length ? (
            <ul className="my-2 divide-y text-sm">
              {data.audit.slice(0, 3).map(({ id, target, after, at }) => (
                <li key={id} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <span>
                    {target}{' '}
                    <span className="text-muted-foreground">· {roleName[after] ?? after}</span>
                  </span>
                  <time dateTime={at} className="text-muted-foreground">
                    {dateTime.format(new Date(at))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="my-3 text-sm text-muted-foreground">Chưa có thay đổi vai trò.</p>
          )}
          <Link
            className="text-sm font-medium text-primary hover:underline"
            to={ROUTES.ADMIN_DASHBOARD + '?section=audit'}
          >
            Xem nhật ký quản trị
          </Link>
        </section>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const [params] = useSearchParams();
  const location = useLocation();
  const requested = location.pathname === ROUTES.ADMIN_USERS ? 'users' : params.get('section');
  const section = sections.find(({ id }) => id === requested)?.id ?? 'overview';
  return (
    <PageShell>
      <header className="mb-5 rounded-2xl bg-linear-to-br from-[#23213e] via-[#37315f] to-[#55417a] p-5 text-white sm:px-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShieldCheck className="text-violet-200" aria-hidden="true" size={24} /> Bảng điều khiển
          quản trị
        </h1>
        <p className="mt-2 text-sm text-violet-100">
          {isDemo
            ? 'Theo dõi hoạt động, khóa học và phân quyền tài khoản mẫu.'
            : 'Theo dõi hoạt động học tập, danh mục khóa học và phân quyền trên hệ thống.'}
        </p>
      </header>
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Mục quản trị">
        {sections.map(({ id, label }) => (
          <Link
            key={id}
            to={
              id === 'overview' ? ROUTES.ADMIN_DASHBOARD : ROUTES.ADMIN_DASHBOARD + '?section=' + id
            }
            aria-current={id === section ? 'page' : undefined}
            className={
              'rounded-lg border px-3 py-2 text-sm font-semibold ' +
              (id === section
                ? 'border-violet-200 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-100'
                : 'hover:bg-muted')
            }
          >
            {label}
          </Link>
        ))}
      </nav>
      <AdminPanel key={section} section={section} />
    </PageShell>
  );
}
