import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import type { QuestionStudentDto, TestResultDto, TestSessionDto } from '@/types';

export function TestTakePage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<QuestionStudentDto[]>();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    api
      .get<QuestionStudentDto[]>('/api/tests/' + testId + '/questions', { signal: request.signal })
      .then(
        ({ data }) => {
          if (!request.signal.aborted) setQuestions(data);
        },
        () => {
          if (!request.signal.aborted) setFailed(true);
        },
      );
    return () => request.abort();
  }, [testId]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { data: session } = await api.post<TestSessionDto>(
        '/api/tests/' + testId + '/sessions',
      );
      if (!session.submittedAt) {
        await api.post<TestResultDto>('/api/sessions/' + session.id + '/submit', { answers });
      }
      navigate(ROUTES.TEST_RESULT(session.id), { replace: true });
    } catch {
      toast.error('Không thể nộp quiz. Kiểm tra quyền ghi danh và thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <SectionHeader title="Bài kiểm tra cuối khóa" />
      {failed ? (
        <ErrorState message="Không thể tải câu hỏi." />
      ) : !questions ? (
        <Skeleton className="h-48" />
      ) : !questions.length ? (
        <p>Giảng viên đang soạn quiz.</p>
      ) : (
        <form onSubmit={submit} className="max-w-3xl space-y-6">
          {questions.map((question, index) => (
            <fieldset
              key={question.id}
              disabled={submitting}
              className="space-y-3 rounded-lg border p-4"
            >
              <legend className="px-2 font-semibold">
                {index + 1}. {question.statement}
              </legend>
              {question.choices.map((choice, option) => (
                <label key={option} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={question.id}
                    checked={answers[question.id] === option}
                    onChange={() =>
                      setAnswers((previous) => ({ ...previous, [question.id]: option }))
                    }
                    required
                  />
                  <span>{choice}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Đang nộp…' : 'Nộp quiz'}
          </Button>
        </form>
      )}
    </PageShell>
  );
}
