import { useCallback, useEffect, useState } from 'react';
import { ClipboardPen } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface Submission {
  userId: string;
  name: string;
  work: string;
  feedback: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

export function PracticeSubmissions({
  lessonId,
  instructor,
}: {
  lessonId: string;
  instructor: boolean;
}) {
  const [rows, setRows] = useState<Submission[]>();
  const [failed, setFailed] = useState(false);
  const [work, setWork] = useState<string>();
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const path = '/api/lessons/' + lessonId + '/practice';

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const { data } = await api.get<Submission[]>(path, { signal });
        if (signal?.aborted) return;
        setRows(data);
        setFailed(false);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [path],
  );

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void refresh(request.signal), 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh(request.signal);
    }, 8000);
    return () => {
      request.abort();
      clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, [refresh]);

  async function save(event: React.FormEvent, text: string, row?: Submission) {
    event.preventDefault();
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      await api.put(row ? path + '/' + row.userId + '/feedback' : path, {
        text: text.trim(),
        ...(row && { submittedAt: row.submittedAt }),
      });
      await refresh();
      if (row) {
        setFeedback((previous) => {
          const next = { ...previous };
          delete next[row.userId];
          return next;
        });
      } else {
        setWork(undefined);
      }
      toast.success(row ? 'Đã lưu phản hồi.' : 'Đã nộp bài thực hành.');
    } catch {
      toast.error(
        row
          ? 'Không thể lưu phản hồi. Kiểm tra bài nộp mới nhất rồi thử lại.'
          : 'Không thể nộp bài thực hành.',
      );
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  const own = rows?.[0];
  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ClipboardPen aria-hidden="true" size={19} />{' '}
        {instructor ? 'Bài thực hành đã nộp' : 'Nộp bài thực hành'}
      </h2>
      {failed ? (
        <p role="alert">
          Không thể tải bài nộp.{' '}
          <Button variant="link" onClick={() => void refresh()}>
            Thử lại
          </Button>
        </p>
      ) : !rows ? (
        <p className="text-sm text-muted-foreground">Đang tải bài nộp…</p>
      ) : instructor ? (
        rows.length ? (
          rows.map((row) => (
            <form
              key={row.userId}
              className="space-y-3 border-t pt-4"
              onSubmit={(event) =>
                void save(event, feedback[row.userId] ?? row.feedback ?? '', row)
              }
            >
              <div className="flex flex-wrap justify-between gap-2">
                <h3 className="font-semibold">{row.name}</h3>
                <time className="text-sm text-muted-foreground" dateTime={row.submittedAt}>
                  {new Date(row.submittedAt).toLocaleString('vi-VN')}
                </time>
              </div>
              <p className="whitespace-pre-wrap wrap-break-word rounded-lg bg-muted p-3 text-sm">
                {row.work}
              </p>
              <label className="grid gap-2 text-sm font-medium">
                Phản hồi cho {row.name}
                <Textarea
                  value={feedback[row.userId] ?? row.feedback ?? ''}
                  onChange={(event) =>
                    setFeedback((previous) => ({ ...previous, [row.userId]: event.target.value }))
                  }
                  maxLength={3000}
                  required
                />
              </label>
              <Button type="submit" disabled={saving}>
                Lưu phản hồi
              </Button>
            </form>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có học viên nộp bài này.</p>
        )
      ) : (
        <form className="space-y-3" onSubmit={(event) => void save(event, work ?? own?.work ?? '')}>
          <label className="grid gap-2 text-sm font-medium">
            Kết quả thực hành hoặc liên kết sản phẩm
            <Textarea
              className="min-h-28"
              value={work ?? own?.work ?? ''}
              onChange={(event) => setWork(event.target.value)}
              maxLength={6000}
              required
            />
          </label>
          {own && (
            <p className="text-sm text-muted-foreground">
              Đã nộp {new Date(own.submittedAt).toLocaleString('vi-VN')}. Khi nộp nội dung mới,
              giảng viên sẽ xem lại.
            </p>
          )}
          {own?.feedback && (
            <div className="rounded-lg bg-teal-500/10 p-3">
              <h3 className="font-semibold">Phản hồi của giảng viên</h3>
              <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm">{own.feedback}</p>
            </div>
          )}
          <Button type="submit" disabled={saving || !(work ?? own?.work ?? '').trim()}>
            {own ? 'Cập nhật bài nộp' : 'Nộp bài'}
          </Button>
        </form>
      )}
    </section>
  );
}
