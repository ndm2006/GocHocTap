import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardPen } from 'lucide-react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';

type Pending = {
  lessonId: string;
  lessonTitle: string;
  userId: string;
  name: string;
  submittedAt: string;
};

export function PendingPractice({ courseId }: { courseId: string }) {
  const [rows, setRows] = useState<Pending[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let request: AbortController | undefined;
    const refresh = () => {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      api.get<Pending[]>(`/api/courses/${courseId}/pending-practice`, { signal }).then(
        ({ data }) => {
          if (!signal.aborted) {
            setRows(data);
            setError(false);
          }
        },
        () => {
          if (!signal.aborted) setError(true);
        },
      );
    };
    refresh();
    const timer = window.setInterval(refresh, 8000);
    window.addEventListener('focus', refresh);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [courseId]);
  return (
    <section className="rounded-xl border bg-card p-4" aria-labelledby="pending-practice">
      <h3 id="pending-practice" className="flex items-center gap-2 font-semibold">
        <ClipboardPen size={18} aria-hidden="true" /> Bài thực hành chờ phản hồi
        {rows && !error && (
          <span className="ml-auto rounded-full bg-primary/10 px-2 text-sm text-primary">
            {rows.length}
          </span>
        )}
      </h3>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          Không thể tải bài nộp. Hệ thống sẽ tự thử lại.
        </p>
      ) : !rows ? (
        <p className="mt-2 text-sm text-muted-foreground">Đang tải…</p>
      ) : rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Khóa này chưa có bài thực hành chờ phản hồi.
        </p>
      ) : (
        <ul className="mt-3 max-h-72 divide-y overflow-y-auto rounded-lg border">
          {rows.map((row) => (
            <li key={row.lessonId + '-' + row.userId}>
              <Link
                to={ROUTES.LESSON(courseId, row.lessonId) + '#bai-nop-' + row.userId}
                className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-muted"
              >
                <span className="min-w-0 break-words">
                  <span className="block text-sm font-medium">{row.lessonTitle}</span>
                  <span className="block text-xs text-muted-foreground">
                    {row.name} · {new Date(row.submittedAt).toLocaleString('vi-VN')}
                  </span>
                </span>
                <ArrowUpRight size={15} className="shrink-0 text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
