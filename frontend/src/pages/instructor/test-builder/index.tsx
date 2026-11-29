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
  TestSubmissionDetailDto,
} from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TestQuestionItem } from './_components/TestQuestionItem';

export function TestBuilderPage() {
  const { lessonId } = useParams();
  const basePath = '/api/tests/' + lessonId;
  const [lesson, setLesson] = useState<LessonDetailDto>();
  const [questions, setQuestions] = useState<TestQuestionDto[]>([]);
  const [sessions, setSessions] = useState<TestSessionSummaryDto[]>([]);
  const [submissionId, setSubmissionId] = useState<string>();
  const [submission, setSubmission] = useState<TestSubmissionDetailDto>();
  const [submissionFailed, setSubmissionFailed] = useState(false);
  useEffect(() => {
    if (!submissionId) return;
    const request = new AbortController();
    api
      .get<TestSubmissionDetailDto>(`/api/sessions/${submissionId}/submission`, {
        signal: request.signal,
      })
      .then(({ data }) => setSubmission(data))
      .catch(() => {
        if (!request.signal.aborted) setSubmissionFailed(true);
      });
    return () => request.abort();
  }, [submissionId]);

  function openSubmission(id: string) {
    setSubmission(undefined);
    setSubmissionFailed(false);
    setSubmissionId(id);
  }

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
            <p className="text-muted-foreground">Chưa có học viên bắt đầu quiz.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th>Học viên</th>
                    <th>Trạng thái</th>
                    <th>Điểm / 100</th>
                    <th>Số câu đúng</th>
                    <th>Bắt đầu</th>
                    <th>Ngày nộp</th>
                    <th>
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => (
                    <tr key={session.sessionId} className="border-t">
                      <td>{session.displayName}</td>
                      <td>{session.isDone ? 'Đã nộp' : 'Chưa nộp'}</td>
                      <td>{session.score === null ? '—' : Number(session.score.toFixed(2))}</td>
                      <td>
                        {session.isDone ? `${session.correctCount}/${session.totalQuestions}` : '—'}
                      </td>
                      <td>{new Date(session.startedAt).toLocaleString('vi-VN')}</td>
                      <td>
                        {session.submittedAt
                          ? new Date(session.submittedAt).toLocaleString('vi-VN')
                          : '—'}
                      </td>
                      <td>
                        {session.isDone && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openSubmission(session.sessionId)}
                            aria-label={`Chi tiết bài nộp của ${session.displayName}`}
                          >
                            Chi tiết
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <Dialog
          open={!!submissionId}
          onOpenChange={(open) => {
            if (!open) setSubmissionId(undefined);
          }}
        >
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Chi tiết bài nộp</DialogTitle>
              <DialogDescription>
                {submission
                  ? `${submission.displayName} · ${submission.result.score.toFixed(2)}/100`
                  : 'Kết quả theo từng câu'}
              </DialogDescription>
            </DialogHeader>
            {submissionFailed ? (
              <ErrorState message="Không thể tải chi tiết bài nộp." />
            ) : !submission ? (
              <Skeleton className="h-24" />
            ) : submission.questionResults ? (
              <ol className="space-y-3">
                {submission.questionResults.map((question, index) => (
                  <li key={index} className="space-y-2 rounded-lg border p-3 break-words">
                    <p className="font-medium whitespace-pre-wrap">
                      {index + 1}. {question.statement}
                    </p>
                    <p>
                      Học viên chọn:{' '}
                      {question.selectedChoice === null
                        ? 'Bỏ trống'
                        : question.choices[question.selectedChoice]}
                    </p>
                    <p>Đáp án đúng: {question.choices[question.correctChoice]}</p>
                    <p className="text-sm text-muted-foreground">
                      {question.selectedChoice === question.correctChoice
                        ? 'Đúng'
                        : question.selectedChoice === null
                          ? 'Chưa trả lời'
                          : 'Sai'}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p>Bài nộp trước khi có tính năng này chỉ lưu điểm và số câu đúng.</p>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}
