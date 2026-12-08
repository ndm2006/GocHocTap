import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/routes';
import { api } from '@/lib/api';
import type { PageResponse, CourseDto, CourseProgressDto, MyTestSessionDto } from '@/types';
import { PageShell } from '@/components/PageShell';
import { CourseCover } from '@/components/CourseCover';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { SkeletonCard } from '@/components/SkeletonCard';
import { BookOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { isDemo } from '@/lib/demo';

type EnrolledCourse = CourseDto & {
  progress?: CourseProgressDto;
};

export const Dashboard = () => {
  const auth = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<MyTestSessionDto[]>([]);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const fetchData = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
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

  const scoreByCourse = new Map(sessions.map((session) => [session.courseId, session]));

  return (
    <PageShell>
      <SectionHeader
        title="Khóa của tôi"
        description="Xem các khóa đã vào học, tiến độ bài học và kết quả quiz."
        action={
          <Button asChild>
            <Link to={ROUTES.COURSES}>Khám phá thêm khóa học</Link>
          </Button>
        }
      />

      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Card
              key={course.id}
              className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <CourseCover course={course} />
              <CardContent className="p-5 flex-1 flex flex-col">
                <h3 className="font-semibold text-lg line-clamp-2 mb-2 flex-1 text-foreground">
                  {course.title}
                </h3>

                {course.progress ? (
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>
                        Đã học {course.progress.completedLessons}/{course.progress.totalLessons} bài
                      </span>
                      <span className="font-medium text-primary">
                        {Math.round(course.progress.percent)}%
                      </span>
                    </div>
                    <Progress value={course.progress.percent} className="h-2" />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Không thể tải tiến độ bài học.</p>
                )}

                {scoreByCourse.has(course.id) && (
                  <Link
                    to={ROUTES.TEST_RESULT(scoreByCourse.get(course.id)!.sessionId)}
                    className="mt-3 text-sm underline"
                  >
                    Điểm quiz {Number(scoreByCourse.get(course.id)!.score.toFixed(2))}/100
                  </Link>
                )}
                <Button
                  className="w-full mt-6"
                  onClick={() => navigate(ROUTES.CLASSROOM(course.id))}
                >
                  {course.progress && course.progress.percent > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {sessionsError && <ErrorState message={sessionsError} onRetry={() => void fetchData()} />}
    </PageShell>
  );
};
