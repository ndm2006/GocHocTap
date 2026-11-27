import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState } from '@/components/ErrorState';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import type {
  CreateQuestionRequest,
  LessonDetailDto,
  TestQuestionDto,
  TestSessionSummaryDto,
} from '@/types';
import { TestQuestionItem } from './_components/TestQuestionItem';

export function TestBuilderPage() {
  const { lessonId } = useParams();
  const basePath = '/api/tests/' + lessonId;
  const [lesson, setLesson] = useState<LessonDetailDto>();
  const [questions, setQuestions] = useState<TestQuestionDto[]>([]);
  const [sessions, setSessions] = useState<TestSessionSummaryDto[]>([]);
  const [statement, setStatement] = useState('');
  const [failed, setFailed] = useState(false);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [detail, questionResponse, grades] = await Promise.all([
          api.get<LessonDetailDto>('/api/lessons/' + lessonId, { signal }),
          api.get<TestQuestionDto[]>(basePath + '/questions', { signal }),
          api.get<TestSessionSummaryDto[]>(basePath + '/sessions', { signal }),
        ]);
        if (signal?.aborted) return;
        setLesson(detail.data);
        setStatement(detail.data.test?.statement ?? '');
        setQuestions(questionResponse.data);
        setSessions(grades.data);
        setFailed(false);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [lessonId, basePath],
  );

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void fetchData(request.signal), 0);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [fetchData]);

  const handleSave = async (request: CreateQuestionRequest, questionId?: string) => {
    try {
      const response = questionId
        ? await api.patch<TestQuestionDto>(basePath + '/questions/' + questionId, request)
        : await api.post<TestQuestionDto>(basePath + '/questions', request);
      setQuestions((previous) =>
        questionId
          ? previous.map((question) => (question.id === questionId ? response.data : question))
          : [...previous, response.data],
      );
      return true;
    } catch {
      toast.error('Không thể lưu câu hỏi.');
      return false;
    }
  };

  const handleDelete = async (questionId: string) => {
    try {
      await api.delete(basePath + '/questions/' + questionId);
      setQuestions((previous) => previous.filter(({ id }) => id !== questionId));
    } catch {
      toast.error('Không thể xóa câu hỏi.');
    }
  };

  const saveStatement = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await api.put('/api/lessons/' + lessonId + '/test', { statement });
      toast.success('Đã lưu hướng dẫn quiz.');
    } catch {
      toast.error('Không thể lưu hướng dẫn quiz.');
    }
  };

  if (failed)
    return (
      <PageShell>
        <ErrorState message="Không thể mở quiz." onRetry={() => fetchData()} />
      </PageShell>
    );
  if (!lesson || !lessonId)
    return (
      <PageShell>
        <Skeleton className="h-48" />
      </PageShell>
    );

  return (
    <PageShell>
      <Link className="mb-4 inline-block underline" to={ROUTES.INSTRUCTOR_LESSON_EDITOR(lessonId)}>
        Chỉnh sửa tiêu đề
      </Link>
      <SectionHeader title={lesson.title} />
      <div className="max-w-3xl space-y-6">
        <form onSubmit={saveStatement} className="space-y-2">
          <label htmlFor="statement" className="font-medium">
            Hướng dẫn quiz
          </label>
          <Textarea
            id="statement"
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
          />
          <Button type="submit" variant="outline">
            Lưu hướng dẫn
          </Button>
        </form>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Câu hỏi</h2>
          {questions.map((question) => (
            <TestQuestionItem
              key={question.id}
              question={question}
              onSave={(request) => handleSave(request, question.id)}
              onDelete={() => handleDelete(question.id)}
            />
          ))}
          <TestQuestionItem onSave={handleSave} />
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Bảng điểm</h2>
          {sessions.length === 0 ? (
            <p className="text-muted-foreground">Chưa có bài nộp.</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th>Học viên</th>
                  <th>Điểm / 100</th>
                  <th>Số câu đúng</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.sessionId} className="border-t">
                    <td>{session.displayName}</td>
                    <td>{Number(session.score.toFixed(2))}</td>
                    <td>
                      {session.correctCount}/{session.totalQuestions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </PageShell>
  );
}
