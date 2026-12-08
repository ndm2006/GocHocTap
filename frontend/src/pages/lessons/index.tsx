import { tabSessionUrl } from '@/lib/tab-session';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, ChevronRight, CloudDownload } from 'lucide-react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { isD1Live, isD1Preview, isDemo } from '@/lib/demo';
import { PERMISSION, usePermission } from '@/lib/permissions';
import { useAuth } from '@/contexts/AuthContext';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import type { CourseDto, LessonDetailDto, ModuleDto, MyTestSessionDto } from '@/types';
import { BlogLessonViewer } from './_components/BlogLessonViewer';
import { LessonResourceList } from './_components/LessonResourceList';
import { VideoLessonViewer } from './_components/VideoLessonViewer';
import { CourseOutline } from '@/pages/classroom/CourseOutline';
import { CourseWorkspace } from '@/pages/classroom/CourseWorkspace';
import { QuizRunner } from '@/pages/test-take';
import { QuizScore } from '@/pages/test-result';
import { SelfCheck } from './_components/LessonSelfChecks';
import { PracticeSubmissions } from './_components/PracticeSubmissions';
import {
  guestQuizResult,
  startGuest,
  toggleGuestLesson,
  useGuestProgress,
  withGuestProgress,
  type GuestQuizResult,
} from '@/lib/guest-progress';

export function LessonPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const auth = useAuth();
  const userId = auth?.isAuthenticated ? auth.user.id : undefined;
  const guestProgress = useGuestProgress();
  const canTakeQuiz = usePermission(PERMISSION.ACCESS_TESTS);
  const canMarkCompleted = usePermission(PERMISSION.ENROLL_COURSE);
  const [lesson, setLesson] = useState<LessonDetailDto>();
  const [course, setCourse] = useState<CourseDto>();
  const [modules, setModules] = useState<ModuleDto[]>([]);
  const [result, setResult] = useState<MyTestSessionDto>();
  const [submitted, setSubmitted] = useState<{ owner?: string; result: GuestQuizResult }>();
  const [failed, setFailed] = useState(false);
  const [completing, setCompleting] = useState(false);

  const fetchLesson = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [detail, currentCourse, modules] = await Promise.all([
          api.get<LessonDetailDto>('/api/lessons/' + lessonId, { signal }),
          api.get<CourseDto>('/api/courses/' + courseId, { signal }),
          api.get<ModuleDto[]>('/api/courses/' + courseId + '/modules', { signal }),
        ]);
        const ordered = modules.data.flatMap((module) => module.lessons);
        if (!ordered.some(({ id }) => id === lessonId))
          throw new Error('Lesson does not belong to this course');
        const submission =
          detail.data.type === 'test' && userId && canTakeQuiz
            ? await api.get<MyTestSessionDto[]>('/api/tests/' + lessonId + '/sessions/my', {
                signal,
              })
            : null;
        if (signal?.aborted) return;
        setModules(modules.data);
        setLesson(detail.data);
        setCourse(currentCourse.data);
        setResult(submission?.data[0]);
        setFailed(false);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [courseId, lessonId, canTakeQuiz, userId],
  );

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void fetchLesson(request.signal), 0);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [fetchLesson]);

  useEffect(() => {
    if (isDemo || !userId || !courseId) return;
    let pending: AbortController | undefined;
    const refresh = () => {
      if (document.visibilityState !== 'visible' || pending) return;
      pending = new AbortController();
      void fetchLesson(pending.signal).finally(() => {
        pending = undefined;
      });
    };
    const interval = window.setInterval(refresh, 5000);
    const updates = isD1Live
      ? undefined
      : new EventSource(tabSessionUrl('/api/courses/' + courseId + '/progress-events'));
    updates?.addEventListener('progress', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      pending?.abort();
      window.clearInterval(interval);
      updates?.close();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId, courseId, fetchLesson]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [courseId, lessonId]);

  const markAsCompleted = async () => {
    setCompleting(true);
    try {
      await api.put('/api/lessons/' + lessonId + '/complete', undefined, {
        params: { completed: !lesson?.completed },
      });
      await fetchLesson();
    } catch {
      toast.error('Không thể cập nhật tiến độ.');
    } finally {
      setCompleting(false);
    }
  };

  if (failed)
    return (
      <PageShell>
        <ErrorState message="Không thể mở bài học. Hãy kiểm tra quyền truy cập khóa học." />
        {courseId && (
          <Link className="underline" to={ROUTES.COURSE_DETAIL(courseId)}>
            Về trang khóa học
          </Link>
        )}
      </PageShell>
    );
  if (!course || !courseId || course.id !== courseId)
    return (
      <PageShell>
        <Skeleton className="h-48 w-full" />
      </PageShell>
    );

  const canUseGuest =
    !isDemo && auth?.isAuthenticated === false && course.isPublished && !course.requiresApproval;
  const visibleModules = canUseGuest ? withGuestProgress(courseId, modules) : modules;
  const ordered = visibleModules.flatMap((module) => module.lessons);
  const lessons = [
    ...ordered.filter(({ type }) => type !== 'test'),
    ...ordered.filter(({ type }) => type === 'test'),
  ];
  const outline = (
    <CourseOutline
      courseId={courseId}
      modules={visibleModules}
      activeLessonId={lessonId}
      showProgress={canMarkCompleted || canUseGuest}
    />
  );

  if (!lesson || lesson.id !== lessonId) {
    return (
      <CourseWorkspace key={courseId} outline={outline}>
        <Skeleton className="h-48 w-full" aria-label="Đang tải bài học" />
      </CourseWorkspace>
    );
  }

  const index = lessons.findIndex(({ id }) => id === lessonId);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const isAuthor = Boolean(auth?.isAuthenticated && auth.user.id === course.author.id);
  const guestQuiz = canUseGuest && lesson.test?.guestPractice === true;
  const quizResult = guestQuiz
    ? ((guestProgress ? guestQuizResult(lesson.id) : undefined) ??
      (submitted?.owner === undefined && submitted?.result.testId === lesson.id
        ? submitted.result
        : undefined))
    : submitted?.owner === userId && submitted?.result.testId === lesson.id
      ? submitted.result
      : result?.testId === lesson.id
        ? result
        : undefined;
  const showQuiz = lesson.type === 'test' && (canTakeQuiz || guestQuiz) && !isAuthor && !quizResult;
  const loginUrl =
    ROUTES.LOGIN +
    '?' +
    new URLSearchParams({
      redirect: ROUTES.LESSON(courseId, lesson.id),
    });
  return (
    <CourseWorkspace key={courseId} outline={outline}>
      {/* Breadcrumb inspired by Lucian UX/UI Prompt #103. */}
      <nav aria-label="Đường dẫn bài học" className="mb-4 text-sm">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
          <li className="min-w-0">
            <Link
              className="inline-block break-words rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              to={ROUTES.COURSE_DETAIL(courseId)}
            >
              {course.shortTitle || course.title}
            </Link>
          </li>
          <li className="inline-flex items-center gap-2" aria-current="page">
            <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
            <span className="font-medium text-foreground">
              {lesson.type === 'test'
                ? 'Bài kiểm tra cuối khóa'
                : `Bài ${index + 1}/${lessons.filter(({ type }) => type !== 'test').length}`}
            </span>
          </li>
        </ol>
      </nav>
      {canUseGuest && (
        <aside className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm dark:border-sky-900 dark:bg-sky-950/70">
          <div className="flex items-start gap-2">
            <CloudDownload
              aria-hidden="true"
              size={18}
              className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-300"
            />
            <p>
              <strong>Bạn đang học với tư cách khách.</strong> Tiến độ lưu trên trình duyệt này
              trong 7 ngày.
              {!isD1Preview && ' Đăng nhập để lưu tiến độ dài hạn và học tiếp trên thiết bị khác.'}
            </p>
          </div>
          {!isD1Preview && (
            <Button asChild variant="outline" size="sm">
              <Link to={loginUrl}>Đăng nhập</Link>
            </Button>
          )}
        </aside>
      )}
      {!showQuiz && <SectionHeader title={lesson.title} />}
      {lesson.type !== 'test' && (
        <div className="space-y-6">
          {lesson.type === 'video' ? (
            <VideoLessonViewer video={lesson.video} />
          ) : (
            <BlogLessonViewer
              content={lesson.blog?.content ?? ''}
              structured={
                Boolean(course.chapterNumber || course.sourceUrl || course.sampleCatalogPosition) ||
                (isDemo && /^demo-course-\d+$/.test(course.id))
              }
              richText={lesson.blog?.richText}
            />
          )}
          {canMarkCompleted && !isAuthor && (
            <Button
              variant={lesson.completed ? 'outline' : 'default'}
              disabled={completing}
              onClick={markAsCompleted}
            >
              {lesson.completed ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học'}
            </Button>
          )}
          {canUseGuest && (
            <Button
              variant={
                ordered.find(({ id }) => id === lesson.id)?.completed ? 'outline' : 'default'
              }
              onClick={() => {
                try {
                  startGuest();
                  toggleGuestLesson(courseId, lesson.id);
                } catch {
                  toast.error('Không thể lưu tiến độ trên trình duyệt này.');
                }
              }}
            >
              {ordered.find(({ id }) => id === lesson.id)?.completed
                ? 'Bỏ đánh dấu đã học'
                : 'Đánh dấu đã học'}
            </Button>
          )}
          {auth?.isAuthenticated === false && !canUseGuest && (
            <Button asChild variant="outline">
              <Link to={loginUrl}>
                {isDemo ? 'Đăng nhập để lưu tiến độ' : 'Lưu tiến độ với tư cách khách'}
              </Link>
            </Button>
          )}
        </div>
      )}
      {lesson.type === 'test' && (
        <div className="space-y-4">
          {quizResult ? (
            <QuizScore result={quizResult} />
          ) : showQuiz ? (
            <QuizRunner
              key={lesson.id}
              testId={lesson.id}
              title={lesson.title}
              guest={guestQuiz}
              onComplete={(result) => setSubmitted({ owner: userId, result })}
            />
          ) : (
            <p className="whitespace-pre-wrap">{lesson.test?.statement}</p>
          )}
          {((!userId && !guestQuiz) || isAuthor) && (
            <Button asChild>
              {isAuthor ? (
                <Link to={ROUTES.INSTRUCTOR_TEST_BUILDER(lesson.id)}>Xem bảng điểm</Link>
              ) : (
                <Link to={loginUrl}>Đăng nhập để làm quiz</Link>
              )}
            </Button>
          )}
        </div>
      )}
      <div className="mt-6">
        <LessonResourceList key={lesson.id} resourceUrl={`/api/lessons/${lesson.id}/resources`} />
      </div>
      {!!lesson.selfChecks?.length && (
        <div className="mt-6 space-y-3" aria-label="Câu tự kiểm tra">
          {lesson.selfChecks.map((check, index) => (
            <SelfCheck key={lesson.id + '-' + index} check={check} index={index} />
          ))}
        </div>
      )}
      {lesson.acceptsPracticeSubmission && (isAuthor || canMarkCompleted) && (
        <div className="mt-6">
          <PracticeSubmissions key={lesson.id} lessonId={lesson.id} instructor={isAuthor} />
        </div>
      )}
      {(previous || next) && (
        <nav aria-label="Chuyển bài" className="mt-8 grid gap-3 border-t pt-4 sm:grid-cols-2">
          {previous && (
            <Button
              asChild
              variant="outline"
              className="h-auto min-h-12 min-w-0 justify-start gap-3 px-3 py-2 text-left whitespace-normal"
            >
              <Link to={ROUTES.LESSON(courseId, previous.id)}>
                <ArrowLeft aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">Bài trước</span>
                  <span className="block break-words">{previous.title}</span>
                </span>
              </Link>
            </Button>
          )}
          {next && (
            <Button
              asChild
              variant="outline"
              className="h-auto min-h-12 min-w-0 justify-between gap-3 px-3 py-2 text-left whitespace-normal sm:col-start-2"
            >
              <Link to={ROUTES.LESSON(courseId, next.id)}>
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">Bài tiếp theo</span>
                  <span className="block break-words">{next.title}</span>
                </span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          )}
        </nav>
      )}
    </CourseWorkspace>
  );
}
