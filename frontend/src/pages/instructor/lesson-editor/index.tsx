import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import type { LessonDetailDto } from '@/types';
import type { LessonSelfCheck } from '@/types/course';
import { SelfCheckEditor } from './_components/SelfCheckEditor';
import { PageShell } from '@/components/PageShell';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { BlogLessonForm } from './_components/BlogLessonForm';
import { VideoLessonForm } from './_components/VideoLessonForm';
import { extractEmbed } from '@/lib/lesson-video';
import { LessonResourceList } from '@/pages/lessons/_components/LessonResourceList';
import { Input } from '@/components/ui/input';
import { PracticeSubmissions } from '@/pages/lessons/_components/PracticeSubmissions';

export function LessonEditorPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState<LessonDetailDto | null>(null);
  const [title, setTitle] = useState('');
  const [checks, setChecks] = useState<LessonSelfCheck[]>([]);
  const [acceptsPractice, setAcceptsPractice] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const blogDataRef = useRef({ content: '', richText: false });
  const videoDataRef = useRef('');

  const fetchLesson = useCallback(async () => {
    if (!lessonId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<LessonDetailDto>(`/api/lessons/${lessonId}`);
      setLesson(res.data);
      setTitle(res.data.title);
      setChecks(res.data.selfChecks ?? []);
      setAcceptsPractice(Boolean(res.data.acceptsPracticeSubmission));
      blogDataRef.current = {
        content: res.data.blog?.content ?? '',
        richText: res.data.blog?.richText ?? false,
      };
      videoDataRef.current = res.data.video?.providerValue ?? '';
    } catch {
      setError('Không thể tải thông tin bài học.');
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchLesson();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchLesson]);

  const handleSave = async () => {
    if (!lesson || !title.trim()) return;
    if (
      checks.some(
        ({ prompt, options, explanation }) =>
          !prompt.trim() || !explanation.trim() || options.some((option) => !option.trim()),
      )
    ) {
      toast.error('Điền đủ câu hỏi, ba lựa chọn và giải thích tự kiểm tra.');
      return;
    }
    const video = lesson.type === 'video' ? extractEmbed(videoDataRef.current) : null;
    if (lesson.type === 'video' && !video) {
      toast.error('Hãy nhập liên kết HTTPS hợp lệ của YouTube hoặc Vimeo.');
      return;
    }
    setIsSaving(true);
    try {
      // 1. Lưu tiêu đề bài học chung
      await api.put(`/api/lessons/${lesson.id}`, {
        title: title.trim(),
        acceptsPracticeSubmission: acceptsPractice,
        selfChecks: checks,
      });

      // 2. Lưu nội dung chi tiết theo loại bài học
      if (lesson.type === 'blog') {
        await api.put(`/api/lessons/${lesson.id}/blog`, blogDataRef.current);
      } else if (video) {
        await api.put(`/api/lessons/${lesson.id}/video`, {
          provider: video.provider,
          providerValue: video.providerValue,
        });
      }
      setLesson({ ...lesson, acceptsPracticeSubmission: acceptsPractice });
      toast.success('Đã lưu các thay đổi của bài học!');
    } catch {
      toast.error('Lỗi khi lưu bài học.');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <div className="space-y-6">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-[500px] w-full rounded-xl" />
        </div>
      </PageShell>
    );
  }

  if (error || !lesson) {
    return (
      <PageShell>
        <ErrorState message={error || 'Không tìm thấy bài học.'} onRetry={fetchLesson} />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Button
              variant="ghost"
              className="pl-0 gap-2 text-muted-foreground hover:text-foreground"
              onClick={() => navigate(-1)} // Navigate back to Course Editor
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại quản lý chương
            </Button>
            <div className="space-y-2 max-w-xl">
              <h1 className="text-3xl font-bold tracking-tight">Chỉnh sửa bài học</h1>
              <div className="space-y-1.5">
                <label htmlFor="lesson-title" className="text-sm font-medium text-muted-foreground">
                  Tiêu đề bài học
                </label>
                <Input
                  id="lesson-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nhập tên bài học..."
                  className="font-semibold text-lg"
                />
              </div>
              {lesson.type !== 'test' && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={acceptsPractice}
                    onChange={(event) => setAcceptsPractice(event.target.checked)}
                  />
                  Nhận bài thực hành để phản hồi
                </label>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Loại bài học:{' '}
              <span className="font-semibold text-foreground uppercase">{lesson.type}</span>
            </p>
          </div>

          <Button onClick={handleSave} disabled={isSaving} className="gap-2">
            <Save className="w-4 h-4" />
            {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
        </div>

        {/* Content Form */}
        <div className="bg-card border rounded-xl shadow-sm p-6">
          {lesson.type === 'blog' && (
            <BlogLessonForm
              key={lesson.id}
              lesson={lesson}
              onChange={(content, richText) => {
                blogDataRef.current = { content, richText };
              }}
            />
          )}
          {lesson.type === 'video' && (
            <VideoLessonForm
              key={lesson.id}
              lesson={lesson}
              onChange={(value) => {
                videoDataRef.current = value;
              }}
            />
          )}
          {lesson.type === 'test' && (
            <Button asChild>
              <Link to={ROUTES.INSTRUCTOR_TEST_BUILDER(lesson.id)}>Soạn quiz và xem bảng điểm</Link>
            </Button>
          )}
        </div>
        {lesson.type !== 'test' && <SelfCheckEditor checks={checks} onChange={setChecks} />}
        {lesson.acceptsPracticeSubmission && (
          <PracticeSubmissions lessonId={lesson.id} instructor />
        )}
        <LessonResourceList
          key={lesson.id}
          resourceUrl={`/api/lessons/${lesson.id}/resources`}
          editable
        />
      </div>
    </PageShell>
  );
}
