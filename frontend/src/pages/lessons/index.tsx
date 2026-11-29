import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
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

export function LessonPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const auth = useAuth();
  const [lesson, setLesson] = useState<LessonDetailDto>();
  const [course, setCourse] = useState<CourseDto>();
  const [lessons, setLessons] = useState<ModuleDto['lessons']>([]);
  const [result, setResult] = useState<MyTestSessionDto>();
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
          detail.data.type === 'test'
            ? await api.get<MyTestSessionDto[]>('/api/tests/' + lessonId + '/sessions/my', {
                signal,
              })
            : null;
        if (signal?.aborted) return;
        setLessons([
          ...ordered.filter(({ type }) => type !== 'test'),
          ...ordered.filter(({ type }) => type === 'test'),
        ]);
        setLesson(detail.data);
        setCourse(currentCourse.data);
        setResult(submission?.data[0]);
        setFailed(false);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [courseId, lessonId],
  );

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void fetchLesson(request.signal), 0);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [fetchLesson]);

  const markAsCompleted = async () => {
    setCompleting(true);
    try {
      await api.post('/api/lessons/' + lessonId + '/complete');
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
        <ErrorState message="Không thể mở bài học. Hãy kiểm tra trạng thái ghi danh." />
      </PageShell>
    );
  if (lesson?.id !== lessonId || !lesson || !course || !courseId)
    return (
      <PageShell>
        <Skeleton className="h-48 w-full" />
      </PageShell>
    );

  const index = lessons.findIndex(({ id }) => id === lessonId);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const isAuthor = auth?.isAuthenticated && auth.user.id === course.author.id;
  return (
    <PageShell>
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
      <SectionHeader title={lesson.title} />
      {lesson.type !== 'test' && (
        <div className="space-y-6">
          {lesson.type === 'video' ? (
            <VideoLessonViewer video={lesson.video} />
          ) : (
            <BlogLessonViewer
              content={lesson.blog?.content ?? ''}
              structured={Boolean(course.chapterNumber)}
              richText={lesson.blog?.richText}
            />
          )}
          {!isAuthor && (
            <Button
              variant={lesson.completed ? 'outline' : 'default'}
              disabled={completing}
              onClick={markAsCompleted}
            >
              {lesson.completed ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học'}
            </Button>
          )}
        </div>
      )}
      {lesson.type === 'test' && (
        <div className="space-y-4">
          <p className="whitespace-pre-wrap">{lesson.test?.statement}</p>
          <Button asChild>
            {isAuthor ? (
              <Link to={ROUTES.INSTRUCTOR_TEST_BUILDER(lesson.id)}>Xem bảng điểm</Link>
            ) : result ? (
              <Link to={ROUTES.TEST_RESULT(result.sessionId)}>Xem điểm quiz</Link>
            ) : (
              <Link to={ROUTES.TEST_TAKE(lesson.id)}>Làm quiz</Link>
            )}
          </Button>
        </div>
      )}
      <div className="mt-6">
        <LessonResourceList key={lesson.id} resourceUrl={`/api/lessons/${lesson.id}/resources`} />
      </div>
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
    </PageShell>
  );
}
