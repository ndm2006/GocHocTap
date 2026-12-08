import { tabSessionUrl } from '@/lib/tab-session';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpenCheck, ClipboardCheck, Clock3, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { DashboardMetrics } from '@/components/dashboard/DashboardMetrics';
import { DashboardBars } from '@/components/dashboard/DashboardBars';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { CourseDto } from '@/types';
import { isD1Live, isDemo } from '@/lib/demo';

interface Learner {
  id: string;
  name: string;
  lessonIds: string[];
  score: number | null;
  lastActivity: string | null;
  simulated: boolean;
}

interface Report {
  course: CourseDto;
  pending: number;
  lessons: { id: string; title: string; count: number }[];
  learners: Learner[];
  quizId: string | null;
}

const formatDate = (date: string | null) =>
  date
    ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(
        new Date(date),
      )
    : 'Chưa có';

export function CourseReport({ courseId }: { courseId: string }) {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [lessonFilter, setLessonFilter] = useState('');
  const [learner, setLearner] = useState<Learner>();

  useEffect(() => {
    const request = new AbortController();
    let loading = false;
    async function load() {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      try {
        const { data } = await api.get<Report>('/api/courses/' + courseId + '/report', {
          signal: request.signal,
        });
        if (!request.signal.aborted) {
          setReport(data);
          setError(false);
        }
      } catch {
        if (!request.signal.aborted) setError(true);
      } finally {
        loading = false;
      }
    }
    void load();
    const interval = isDemo ? undefined : window.setInterval(load, 5000);
    const updates =
      isDemo || isD1Live
        ? undefined
        : new EventSource(tabSessionUrl('/api/courses/' + courseId + '/progress-events'));
    updates?.addEventListener('progress', load);
    document.addEventListener('visibilitychange', load);
    return () => {
      request.abort();
      window.clearInterval(interval);
      updates?.close();
      document.removeEventListener('visibilitychange', load);
    };
  }, [courseId]);

  if (error) return <p role="alert">Không thể tải báo cáo khóa học.</p>;
  if (!report) return <Skeleton className="h-60 w-full" aria-label="Đang tải báo cáo" />;

  const { course, lessons, learners, pending, quizId } = report;
  const done = learners.filter(
    ({ lessonIds }) => lessons.length > 0 && lessonIds.length === lessons.length,
  );
  const submitted = learners.filter(({ score }) => score !== null);
  const started = learners.filter(({ lessonIds }) => lessonIds.length > 0).length;
  const average = submitted.length
    ? Math.round(submitted.reduce((sum, { score }) => sum + (score ?? 0), 0) / submitted.length)
    : null;
  const stageRows = [
    {
      id: 'not-started',
      label: 'Chưa đánh dấu bài nào',
      value: learners.length - started,
      tone: 'slate',
    },
    { id: 'in-progress', label: 'Đang học', value: started - done.length, tone: 'sky' },
    { id: 'finished', label: 'Đã học hết bài', value: done.length, tone: 'teal' },
  ] as const;
  const visible = learners.filter(
    ({ name, lessonIds, score }) =>
      name.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')) &&
      (status !== 'unfinished' || lessonIds.length < lessons.length) &&
      (status !== 'not-started' || lessonIds.length === 0) &&
      (status !== 'in-progress' || (lessonIds.length > 0 && lessonIds.length < lessons.length)) &&
      (status !== 'finished' || (lessons.length > 0 && lessonIds.length === lessons.length)) &&
      (status !== 'no-quiz' || score === null) &&
      (!lessonFilter || !lessonIds.includes(lessonFilter)),
  );
  const currentLearner = learners.find(({ id }) => id === learner?.id);

  return (
    <div className="space-y-5">
      <DashboardMetrics
        items={[
          { label: 'Học viên trong báo cáo', value: learners.length, icon: Users, color: 'blue' },
          { label: 'Đã học hết bài', value: done.length, icon: BookOpenCheck, color: 'teal' },
          { label: 'Đã nộp quiz', value: submitted.length, icon: ClipboardCheck, color: 'purple' },
          {
            label: 'Yêu cầu chờ duyệt',
            value: course.requiresApproval ? pending : '—',
            icon: Clock3,
            color: 'amber',
          },
        ]}
      />
      {course.requiresApproval && pending > 0 && (
        <Button asChild variant="outline">
          <Link to={ROUTES.INSTRUCTOR_COURSE_EDITOR(courseId) + '#yeu-cau-ghi-danh'}>
            Xem {pending} yêu cầu chờ duyệt
          </Link>
        </Button>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(17rem,2fr)_minmax(0,3fr)]">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Tiến độ khóa học</h2>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">
            Chọn một trạng thái để lọc danh sách học viên bên dưới.
          </p>
          {learners.length ? (
            <DashboardBars
              total={learners.length}
              rows={[...stageRows]}
              active={status}
              onSelect={(id) => setStatus(status === id ? '' : id)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Chưa có học viên để tính tiến độ.</p>
          )}
          {quizId && (
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Điểm quiz trung bình</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {average === null ? 'Chưa có' : `${average}/100`}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Chưa nộp quiz</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {learners.length - submitted.length}
                </dd>
              </div>
            </dl>
          )}
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Hoàn thành theo bài</h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">
            {course.requiresApproval
              ? 'Tính trên học viên đã được duyệt.'
              : 'Tính trên học viên có ghi danh hoặc đã lưu hoạt động bằng tài khoản.'}
          </p>
          {lessons.length ? (
            <DashboardBars
              total={learners.length}
              rows={lessons.map(({ id, title, count }) => ({
                id,
                label: title,
                value: count,
                tone: 'teal',
              }))}
              active={lessonFilter}
              onSelect={(id) => setLessonFilter(lessonFilter === id ? '' : id)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Khóa học chưa có bài để theo dõi.</p>
          )}
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 className="text-lg font-semibold">Tiến độ học viên</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="w-full sm:w-52"
              placeholder="Tìm theo tên"
              aria-label="Tìm học viên"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select
              aria-label="Lọc trạng thái tiến độ"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="">Mọi trạng thái</option>
              <option value="unfinished">Chưa học hết bài</option>
              <option value="not-started">Chưa đánh dấu bài nào</option>
              <option value="in-progress">Đang học</option>
              <option value="finished">Đã học hết bài</option>
              <option value="no-quiz">Chưa nộp quiz</option>
            </select>
            {lessonFilter && (
              <Button variant="outline" onClick={() => setLessonFilter('')}>
                Bỏ lọc theo bài
              </Button>
            )}
            {quizId && (
              <Button asChild variant="outline">
                <Link to={ROUTES.INSTRUCTOR_TEST_BUILDER(quizId)}>Bảng điểm quiz</Link>
              </Button>
            )}
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted-foreground">
            {query || status || lessonFilter
              ? 'Không tìm thấy học viên phù hợp.'
              : 'Chưa có học viên để hiển thị.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  {['Học viên', 'Bài đã học', 'Điểm quiz đã nộp', 'Hoạt động gần nhất'].map(
                    (column) => (
                      <th key={column} scope="col" className="px-5 py-3 font-medium">
                        {column}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {visible.map((entry) => (
                  <tr key={entry.id} className="border-t">
                    <th scope="row" className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setLearner(entry)}
                        className="text-left font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        {entry.name}
                      </button>
                      {entry.simulated && (
                        <span className="ml-2 rounded-full bg-muted px-2 py-1 text-xs font-normal text-muted-foreground">
                          Mô phỏng
                        </span>
                      )}
                    </th>
                    <td className="px-5 py-3 tabular-nums">
                      {entry.lessonIds.length}/{lessons.length}
                    </td>
                    <td className="px-5 py-3 tabular-nums">
                      {entry.score === null ? 'Chưa nộp' : Math.round(entry.score) + '/100'}
                    </td>
                    <td className="px-5 py-3">{formatDate(entry.lastActivity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(learner)}
        onOpenChange={(open) => {
          if (!open) setLearner(undefined);
        }}
      >
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{currentLearner?.name ?? learner?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Hoạt động gần nhất: {formatDate(currentLearner?.lastActivity ?? null)}
          </p>
          <ul className="space-y-2 text-sm">
            {lessons.map(({ id, title }) => (
              <li key={id} className="flex items-center justify-between gap-3 border-b pb-2">
                <span>{title}</span>
                {currentLearner?.lessonIds.includes(id) ? (
                  <span className="shrink-0 rounded-full bg-teal-100 px-2.5 py-1 text-xs text-teal-900 dark:bg-teal-950 dark:text-teal-100">
                    Đã học
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs">
                    Chưa học
                  </span>
                )}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
