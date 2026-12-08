import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import type { TestResultDto } from '@/types';
import { PageShell } from '@/components/PageShell';
import { SectionHeader } from '@/components/SectionHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Award, CheckCircle2 } from 'lucide-react';

export function QuizScore({
  result,
}: {
  result: Pick<TestResultDto, 'score' | 'correctCount' | 'totalQuestions'>;
}) {
  const score = Number(result.score.toFixed(2));
  return (
    <section
      aria-label="Kết quả quiz"
      className="rounded-2xl border border-teal-500/30 bg-linear-to-br from-teal-500/12 to-sky-500/5 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-200">
            <CheckCircle2 size={17} aria-hidden="true" /> Đã nộp bài
          </p>
          <h2 className="text-2xl font-bold">Kết quả của bạn</h2>
          <p className="mt-2 text-muted-foreground">
            Đúng {result.correctCount}/{result.totalQuestions} câu
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-background/85 px-5 py-4">
          <Award className="text-teal-700 dark:text-teal-200" aria-hidden="true" />
          <p className="text-3xl font-bold tabular-nums">
            {score}
            <span className="text-base font-medium text-muted-foreground"> / 100</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export function TestResultPage() {
  const { sessionId } = useParams();
  const [result, setResult] = useState<TestResultDto>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    api
      .get<TestResultDto>('/api/sessions/' + sessionId + '/result', { signal: request.signal })
      .then(
        ({ data }) => {
          if (!request.signal.aborted) setResult(data);
        },
        () => {
          if (!request.signal.aborted) setFailed(true);
        },
      );
    return () => request.abort();
  }, [sessionId]);

  return (
    <PageShell>
      <SectionHeader title="Kết quả quiz" />
      {failed ? (
        <ErrorState message="Không thể mở kết quả quiz." />
      ) : !result ? (
        <Skeleton className="h-32 max-w-xl" />
      ) : (
        <div className="space-y-4">
          <QuizScore result={result} />
          <Button asChild>
            <Link to={ROUTES.DASHBOARD}>Khóa của tôi</Link>
          </Button>
        </div>
      )}
    </PageShell>
  );
}
