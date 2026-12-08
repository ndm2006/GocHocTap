import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { ClipboardPen } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

function vietnamDate(value: string) {
  return new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

function localInput(value: string) {
  return new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 16);
}

function submissionStatus(dueAt: string | null, submittedAt?: string) {
  if (submittedAt) {
    if (!dueAt) return 'Đã nộp';
    return Date.parse(submittedAt) <= Date.parse(dueAt) ? 'Đã nộp đúng hạn' : 'Đã nộp muộn';
  }
  return dueAt && Date.now() > Date.parse(dueAt) ? 'Quá hạn · chưa nộp' : 'Chưa nộp';
}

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
  const { hash } = useLocation();
  const [dueAt, setDueAt] = useState<string | null>(null);
  const [dueInput, setDueInput] = useState<string>();
  const [rows, setRows] = useState<Submission[]>();
  const [failed, setFailed] = useState(false);
  const [work, setWork] = useState<string>();
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const path = '/api/lessons/' + lessonId + '/practice';

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [{ data }, { data: settings }] = await Promise.all([
          api.get<Submission[]>(path, { signal }),
          api.get<{ dueAt: string | null }>(path + '/deadline', { signal }),
        ]);
        if (signal?.aborted) return;
        setRows(data);
        setDueAt(settings.dueAt);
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

  const linkedId =
    hash.startsWith('#bai-nop-') && rows?.find((row) => '#bai-nop-' + row.userId === hash)?.userId;
  useEffect(() => {
    if (linkedId)
      document.getElementById('bai-nop-' + linkedId)?.scrollIntoView({ block: 'start' });
  }, [linkedId]);

  async function saveDeadline(value: string | null) {
    if (saving) return;
    setSaving(true);
    try {
      await api.put(path + '/deadline', { dueAt: value ? value + ':00+07:00' : null });
      await refresh();
      setDueInput(undefined);
      toast.success(value ? 'Đã lưu hạn nộp.' : 'Đã bỏ hạn nộp.');
    } catch {
      toast.error('Không thể cập nhật hạn nộp.');
    } finally {
      setSaving(false);
    }
  }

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
      {rows && !failed && (
        <div className="rounded-lg border bg-muted/40 p-3 text-sm">
          <p>
            <strong>Hạn nộp</strong> · {dueAt ? vietnamDate(dueAt) + ' (UTC+7)' : 'Không đặt hạn'}
          </p>
          {!instructor && (
            <p className="mt-1 font-medium">{submissionStatus(dueAt, own?.submittedAt)}</p>
          )}
          {!instructor && dueAt && (
            <p className="mt-1 text-muted-foreground">Bạn vẫn có thể nộp bài sau hạn.</p>
          )}
          {instructor && (
            <form
              className="mt-3 flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void saveDeadline(dueInput ?? (dueAt ? localInput(dueAt) : ''));
              }}
            >
              <label className="grid gap-1">
                Ngày và giờ hết hạn (UTC+7)
                <Input
                  required
                  type="datetime-local"
                  value={dueInput ?? (dueAt ? localInput(dueAt) : '')}
                  onChange={(event) => setDueInput(event.target.value)}
                />
              </label>
              <Button disabled={saving} type="submit">
                Lưu hạn nộp
              </Button>
              {dueAt && (
                <Button
                  disabled={saving}
                  type="button"
                  variant="outline"
                  onClick={() => void saveDeadline(null)}
                >
                  Bỏ hạn nộp
                </Button>
              )}
            </form>
          )}
        </div>
      )}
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
              id={'bai-nop-' + row.userId}
              className="scroll-mt-24 space-y-3 border-t pt-4 target:rounded-lg target:bg-primary/5 target:p-3"
              onSubmit={(event) =>
                void save(event, feedback[row.userId] ?? row.feedback ?? '', row)
              }
            >
              <div className="flex flex-wrap justify-between gap-2">
                <h3 className="font-semibold">{row.name}</h3>
                <time className="text-sm text-muted-foreground" dateTime={row.submittedAt}>
                  {vietnamDate(row.submittedAt)} · {submissionStatus(dueAt, row.submittedAt)}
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
              Đã nộp {vietnamDate(own.submittedAt)}. Khi nộp nội dung mới, giảng viên sẽ xem lại.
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
