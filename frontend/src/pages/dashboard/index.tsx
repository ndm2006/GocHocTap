import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import { ROUTES } from '@/lib/routes';
import { api } from '@/lib/api';
import type { PageResponse, CourseDto, CourseProgressDto, MyTestSessionDto } from '@/types';
import { PageShell } from '@/components/PageShell';
import { CourseCover } from '@/components/CourseCover';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { SkeletonCard } from '@/components/SkeletonCard';
import { ArrowRight, BookOpen, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { isDemo } from '@/lib/demo';

type EnrolledCourse = CourseDto & {
  progress?: CourseProgressDto;
};

export const Dashboard = () => {
  const auth = useAuth();

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<MyTestSessionDto[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const fetchData = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    if (!quiet) setSessionsLoading(true);
    setError(null);
    setSessionsError(null);

    const fetchCourses = async () => {
      try {
        const res = await api.get<PageResponse<CourseDto>>('/api/courses?enrolled=true');
        const pages = await Promise.all(
          Array.from({ length: Math.max(0, res.data.totalPages - 1) }, (_, index) =>
            api.get<PageResponse<CourseDto>>('/api/courses', {
              params: { enrolled: true, page: index + 1 },
            }),
          ),
        );
        const coursesData = [...res.data.content, ...pages.flatMap(({ data }) => data.content)];

        const progressPromises = coursesData.map(async (course) => {
          try {
            const progressRes = await api.get<CourseProgressDto>(
              `/api/courses/${course.id}/progress`,
            );
            return { ...course, progress: progressRes.data };
          } catch {
            return course;
          }
        });

        const coursesWithProgress = await Promise.all(progressPromises);
        setCourses(coursesWithProgress);
      } catch (err) {
        console.error('Failed to load courses', err);
        setError('Không thể tải danh sách khóa học của bạn.');
      } finally {
        setLoading(false);
      }
    };

    const fetchSessions = async () => {
      try {
        const res = await api.get<PageResponse<MyTestSessionDto>>('/api/tests/sessions/my');
        const pages = await Promise.all(
          Array.from({ length: Math.max(0, res.data.totalPages - 1) }, (_, index) =>
            api.get<PageResponse<MyTestSessionDto>>('/api/tests/sessions/my', {
              params: { page: index + 1 },
            }),
          ),
        );
        setSessions([...res.data.content, ...pages.flatMap(({ data }) => data.content)]);
      } catch (err) {
        console.error('Failed to load test sessions', err);
        setSessionsError('Không thể tải lịch sử làm bài kiểm tra.');
      } finally {
        setSessionsLoading(false);
      }
    };

    await Promise.all([fetchCourses(), fetchSessions()]);
  }, []);

  useEffect(() => {
    if (auth?.isAuthenticated) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchData();
    }
  }, [auth?.isAuthenticated, fetchData]);

  useEffect(() => {
    if (isDemo || !auth?.isAuthenticated) return;
    let refreshing = false;
    const refresh = () => {
      if (refreshing || document.visibilityState !== 'visible') return;
      refreshing = true;
      void fetchData(true).finally(() => {
        refreshing = false;
      });
    };
    const interval = window.setInterval(refresh, 8000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [auth?.isAuthenticated, fetchData]);

  if (auth === null) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (auth.isAuthenticated === false) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  const orderedSessions = sessions.toSorted(
    (first, second) => Date.parse(second.submittedAt) - Date.parse(first.submittedAt),
  );

  return (
    <>
      <div className="border-b border-study-line bg-study-surface">
        <div className="container mx-auto px-4 py-6 md:px-8 md:py-8">
          <p className="mb-1 text-sm font-semibold text-study-accent">Khóa của tôi</p>
          <h1 className="break-words text-2xl font-bold tracking-tight md:text-3xl">
            Chào {auth.user.displayName}
          </h1>
        </div>
      </div>
      <PageShell className="space-y-7 py-6 md:py-8">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-br from-[#182f62] via-[#274781] to-[#375eb2] px-5 py-6 text-white md:px-8">
          <div>
            <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Việc học của bạn</h2>
            <p className="mt-1.5 text-sm text-[#e5edff]">
              Tiếp tục từ khóa đang học hoặc chọn một chủ đề mới.
            </p>
          </div>
          <Button asChild className="bg-[#e9f0ff] text-[#1b3978] hover:bg-white">
            <Link to={ROUTES.COURSES}>
              Khám phá khóa học <ArrowRight size={16} />
            </Link>
          </Button>
        </section>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section
            aria-labelledby="my-courses"
            className="min-w-0 rounded-2xl border border-study-line bg-study-surface p-4 md:p-5"
          >
            <h2 id="my-courses" className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <BookOpen aria-hidden="true" size={19} className="text-study-accent" /> Tiến độ khóa
              học
            </h2>
            {loading && <SkeletonCard />}

            {error && <ErrorState message={error} onRetry={() => void fetchData()} />}

            {!loading && !error && courses.length === 0 && (
              <EmptyState
                icon={BookOpen}
                title="Chưa có khóa học nào"
                description="Đánh dấu một bài đã học để thấy khóa công khai ở đây."
                action={
                  <Button asChild>
                    <Link to={ROUTES.COURSES}>Khám phá khóa học</Link>
                  </Button>
                }
              />
            )}

            {!loading && !error && courses.length > 0 && (
              <div className="space-y-3">
                {courses.map((course) => (
                  <article
                    key={course.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-xl border border-study-line bg-card p-3 sm:p-4"
                  >
                    <div className="size-13 overflow-hidden rounded-lg sm:size-16">
                      <CourseCover course={course} compact />
                    </div>
                    <div className="min-w-0">
                      <h3 className="break-words text-base leading-snug font-semibold text-foreground">
                        {course.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {course.author.displayName}
                      </p>
                    </div>

                    <div className="col-span-2 flex flex-wrap items-end justify-between gap-3">
                      {course.progress ? (
                        <div className="min-w-36 flex-1 space-y-1.5">
                          <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
                            <span>
                              Đã học {course.progress.completedLessons}/
                              {course.progress.totalLessons} bài
                            </span>
                            <span className="font-semibold text-study-accent">
                              {Math.round(course.progress.percent)}%
                            </span>
                          </div>
                          <Progress
                            aria-label={`Tiến độ ${course.title}`}
                            value={course.progress.percent}
                            className="h-1.5 [&_[data-slot=progress-indicator]]:bg-study-accent"
                          />
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Không thể tải tiến độ bài học.
                        </p>
                      )}

                      <Button
                        variant="outline"
                        asChild
                        className="shrink-0 border-study-line text-study-accent"
                      >
                        <Link to={ROUTES.CLASSROOM(course.id)}>
                          {course.progress && course.progress.percent > 0
                            ? 'Tiếp tục học'
                            : 'Bắt đầu học'}
                          <ArrowRight aria-hidden="true" size={15} />
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          <section
            aria-labelledby="my-results"
            className="min-w-0 rounded-2xl border border-study-line bg-study-surface p-4 md:p-5"
          >
            <h2 id="my-results" className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <ClipboardCheck aria-hidden="true" size={19} className="text-study-accent" /> Kết quả
              quiz
            </h2>
            {sessionsError ? (
              <ErrorState message={sessionsError} onRetry={() => void fetchData()} />
            ) : sessionsLoading && orderedSessions.length === 0 ? (
              <p role="status" className="text-sm text-muted-foreground">
                Đang tải kết quả…
              </p>
            ) : orderedSessions.length === 0 ? (
              <p className="rounded-xl border border-study-line bg-card p-4 text-sm text-muted-foreground">
                Kết quả sẽ hiện ở đây sau khi bạn nộp quiz.
              </p>
            ) : (
              <ul className="space-y-3">
                {orderedSessions.map((session) => (
                  <li key={session.sessionId}>
                    <Link
                      to={ROUTES.TEST_RESULT(session.sessionId)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-study-line bg-card p-4 transition-colors hover:border-study-accent"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold">{session.testTitle}</p>
                        <p className="mt-1 break-words text-xs text-muted-foreground">
                          {session.courseTitle}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-study-surface px-2 py-1 text-xs font-semibold text-study-accent">
                        {Number(session.score.toFixed(2))}/100
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </PageShell>
    </>
  );
};
