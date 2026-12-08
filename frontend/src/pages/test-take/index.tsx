import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Send } from 'lucide-react';
import { toast } from 'sonner';
import { PageShell } from '@/components/PageShell';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { QuestionStudentDto, TestResultDto, TestSessionDto } from '@/types';
import { saveGuestQuizResult, startGuest, type GuestQuizResult } from '@/lib/guest-progress';

export function QuizRunner({
  testId,
  title,
  guest = false,
  onComplete,
}: {
  testId: string;
  title: string;
  guest?: boolean;
  onComplete: (result: GuestQuizResult & { sessionId?: string }) => void;
}) {
  const [questions, setQuestions] = useState<QuestionStudentDto[]>();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const request = new AbortController();
    api
      .get<QuestionStudentDto[]>(
        guest ? '/api/practice-quizzes/' + testId : '/api/tests/' + testId + '/questions',
        { signal: request.signal },
      )
      .then(
        ({ data }) => {
          if (!request.signal.aborted) setQuestions(data);
        },
        () => {
          if (!request.signal.aborted) setFailed(true);
        },
      );
    return () => request.abort();
  }, [testId, guest]);

  if (failed) return <ErrorState message="Không thể tải câu hỏi." />;
  if (!questions) return <Skeleton className="h-64" aria-label="Đang tải quiz" />;
  const question = questions[current];
  if (!question) return <p className="rounded-xl border p-5">Giảng viên đang soạn quiz.</p>;
  const answered = questions.filter(({ id }) => Object.hasOwn(answers, id)).length;
  const ready = answered === questions.length;

  function goTo(index: number) {
    if (index === current) return;
    setCurrent(index);
    requestAnimationFrame(() => questionHeading.current?.focus());
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || submitting) return;
    setSubmitting(true);
    try {
      if (guest) {
        const { data } = await api.post<GuestQuizResult>('/api/practice-quizzes/' + testId, {
          answers,
        });
        try {
          startGuest();
          saveGuestQuizResult(data);
        } catch {
          toast.error('Trình duyệt đang chặn lưu kết quả. Điểm vẫn được hiển thị bên dưới.');
        }
        onComplete(data);
        return;
      }
      const { data: session } = await api.post<TestSessionDto>(
        '/api/tests/' + testId + '/sessions',
      );
      const { data } = session.submittedAt
        ? await api.get<TestResultDto>('/api/sessions/' + session.id + '/result')
        : await api.post<TestResultDto>('/api/sessions/' + session.id + '/submit', { answers });
      onComplete(data);
    } catch {
      toast.error('Không thể nộp quiz. Các lựa chọn vẫn ở đây để bạn thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <header className="rounded-2xl bg-linear-to-br from-[#102b47] via-[#16435b] to-[#16534e] p-5 text-white sm:p-7">
        <p className="mb-2 flex items-center gap-2 text-sm font-medium text-teal-100">
          <ClipboardCheck aria-hidden="true" size={17} />{' '}
          {guest ? 'Quiz luyện tập cho khách' : 'Bài kiểm tra'}
        </p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <div className="mt-5 flex items-center gap-4">
          <Progress
            value={(answered / questions.length) * 100}
            aria-label="Tiến độ trả lời"
            className="h-2 bg-white/20 [&>[data-slot=progress-indicator]]:bg-teal-200"
          />
          <span className="shrink-0 text-sm font-semibold tabular-nums">
            {answered}/{questions.length} đã trả lời
          </span>
        </div>
      </header>

      <nav aria-label="Chọn câu hỏi" className="flex flex-wrap gap-2">
        {questions.map(({ id }, index) => {
          const done = Object.hasOwn(answers, id);
          return (
            <button
              key={id}
              type="button"
              aria-label={`Câu ${index + 1}${done ? ', đã trả lời' : ', chưa trả lời'}`}
              aria-current={current === index ? 'step' : undefined}
              onClick={() => goTo(index)}
              className={cn(
                'inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-lg border px-2.5 font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                current === index
                  ? 'border-primary bg-primary text-primary-foreground'
                  : done
                    ? 'border-teal-500/40 bg-teal-500/10'
                    : 'hover:bg-muted',
              )}
            >
              {index + 1}
              {done && <Check size={13} aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      <section className="rounded-2xl border bg-card p-4 sm:p-6">
        <p className="mb-2 text-sm font-semibold text-muted-foreground">
          Câu {current + 1} / {questions.length}
        </p>
        <h2
          ref={questionHeading}
          tabIndex={-1}
          className="mb-5 whitespace-pre-wrap text-xl font-semibold outline-none"
        >
          {question.statement}
        </h2>
        <fieldset disabled={submitting} className="grid gap-2.5">
          <legend className="sr-only">Chọn một đáp án</legend>
          {question.choices.map((choice, option) => {
            const selected = answers[question.id] === option;
            return (
              <label
                key={option}
                className={cn(
                  'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-ring sm:px-4',
                  selected
                    ? 'border-teal-500 bg-teal-500/10'
                    : 'border-border bg-background hover:border-teal-500/60 hover:bg-muted/50',
                )}
              >
                <input
                  type="radio"
                  className="sr-only"
                  aria-label={choice}
                  name={question.id}
                  checked={selected}
                  onChange={() =>
                    setAnswers((previous) => ({ ...previous, [question.id]: option }))
                  }
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-lg border text-sm font-bold',
                    selected && 'border-teal-700 bg-teal-700 text-white',
                  )}
                >
                  {String.fromCharCode(65 + option)}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap wrap-break-word">{choice}</span>
                {selected && <Check size={18} aria-hidden="true" />}
              </label>
            );
          })}
        </fieldset>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={current === 0}
          onClick={() => goTo(current - 1)}
        >
          <ArrowLeft aria-hidden="true" /> Câu trước
        </Button>
        <div className="flex flex-wrap gap-2">
          {current < questions.length - 1 && (
            <Button type="button" variant="outline" onClick={() => goTo(current + 1)}>
              Câu tiếp theo <ArrowRight aria-hidden="true" />
            </Button>
          )}
          <Button type="submit" disabled={!ready || submitting}>
            <Send aria-hidden="true" /> {submitting ? 'Đang nộp…' : 'Nộp quiz'}
          </Button>
        </div>
        {!ready && (
          <p className="basis-full text-right text-sm text-muted-foreground">
            Còn {questions.length - answered} câu chưa trả lời.
          </p>
        )}
      </div>
    </form>
  );
}

export function TestTakePage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  return (
    <PageShell className="max-w-4xl">
      {testId && (
        <QuizRunner
          key={testId}
          testId={testId}
          title="Bài kiểm tra"
          onComplete={({ sessionId }) => {
            if (sessionId) navigate(ROUTES.TEST_RESULT(sessionId), { replace: true });
          }}
        />
      )}
    </PageShell>
  );
}
