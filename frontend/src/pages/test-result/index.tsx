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
          <p className="text-3xl font-semibold">{Number(result.score.toFixed(2))}/100</p>
          <p>
            Đúng {result.correctCount}/{result.totalQuestions} câu
          </p>
          <Button asChild>
            <Link to={ROUTES.DASHBOARD}>Khóa của tôi</Link>
          </Button>
        </div>
      )}
    </PageShell>
  );
}
