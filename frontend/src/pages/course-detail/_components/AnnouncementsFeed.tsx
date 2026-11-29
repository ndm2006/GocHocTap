import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import type { PageResponse } from '@/types';
import type { AnnouncementDto } from '@/types/notification';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ErrorState';

export function AnnouncementsFeed({ courseId, isAuthor }: { courseId: string; isAuthor: boolean }) {
  const path = `/api/courses/${courseId}/announcements`;
  const { hash } = useLocation();
  const selectedId = /^#announcement-([\w-]+)$/.exec(hash)?.[1];
  const [data, setData] = useState<PageResponse<AnnouncementDto>>();
  const [selected, setSelected] = useState<AnnouncementDto>();
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(0);
  const [form, setForm] = useState<{ id?: string; title: string; content: string }>();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AnnouncementDto>();
  const [removing, setRemoving] = useState(false);

  const fetchAnnouncements = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const { data } = await api.get<PageResponse<AnnouncementDto>>(path, {
          params: { page },
          signal,
        });
        if (signal?.aborted) return;
        setData(data);
        setFailed(false);
      } catch {
        if (!signal?.aborted) setFailed(true);
      }
    },
    [page, path],
  );

  useEffect(() => {
    const request = new AbortController();
    const timer = setTimeout(() => void fetchAnnouncements(request.signal), 0);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [fetchAnnouncements]);

  const missingSelected = selectedId && data && !data.content.some(({ id }) => id === selectedId);
  useEffect(() => {
    if (!selectedId || !missingSelected) return;
    const request = new AbortController();
    api
      .get<AnnouncementDto>(`${path}/${selectedId}`, { signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted) setSelected(data);
      })
      .catch(() => {});
    return () => request.abort();
  }, [missingSelected, path, selectedId]);

  useEffect(() => {
    if (
      selectedId &&
      (selected?.id === selectedId || data?.content.some(({ id }) => id === selectedId))
    ) {
      document.getElementById(`announcement-${selectedId}`)?.scrollIntoView({ block: 'start' });
    }
  }, [data, selected, selectedId]);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!form || !form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      const payload = { title: form.title.trim(), content: form.content.trim() };
      if (form.id) {
        const { data } = await api.put<AnnouncementDto>(`${path}/${form.id}`, payload);
        if (data.id === selected?.id) setSelected(data);
      } else {
        await api.post(path, payload);
      }
      setForm(undefined);
      if (!form.id && page !== 0) setPage(0);
      else await fetchAnnouncements();
      toast.success(form.id ? 'Đã cập nhật thông báo.' : 'Đã đăng thông báo.');
    } catch {
      toast.error('Không thể lưu thông báo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setRemoving(true);
    try {
      await api.delete(`${path}/${deleting.id}`);
      if (deleting.id === selected?.id) setSelected(undefined);
      setDeleting(undefined);
      if (page > 0 && data?.content.length === 1) setPage(page - 1);
      else await fetchAnnouncements();
      toast.success('Đã xóa thông báo.');
    } catch {
      toast.error('Không thể xóa thông báo.');
    } finally {
      setRemoving(false);
    }
  }

  const announcements = data?.content ?? [];
  const visible =
    missingSelected && selected?.id === selectedId ? [selected, ...announcements] : announcements;
  return (
    <section className="space-y-4 py-6" aria-label="Bảng tin khóa học">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Bảng tin khóa học</h2>
        {isAuthor && !form && (
          <Button variant="outline" onClick={() => setForm({ title: '', content: '' })}>
            <Plus className="size-4" /> Đăng thông báo
          </Button>
        )}
      </div>
      {form && (
        <form className="space-y-3 rounded-lg border bg-card p-4" onSubmit={handleSave}>
          <label className="block space-y-1">
            <span>Tiêu đề thông báo</span>
            <Input
              required
              maxLength={200}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label className="block space-y-1">
            <span>Nội dung thông báo</span>
            <Textarea
              required
              maxLength={10000}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {form.id ? 'Lưu thông báo' : 'Đăng tin'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={() => setForm(undefined)}
            >
              Hủy
            </Button>
          </div>
        </form>
      )}
      {failed ? (
        <ErrorState message="Không thể tải bảng tin." onRetry={() => fetchAnnouncements()} />
      ) : !data ? (
        <Skeleton className="h-16" />
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có thông báo nào.</p>
      ) : (
        visible.map((announcement) => (
          <Card
            key={announcement.id}
            id={`announcement-${announcement.id}`}
            className="scroll-mt-24"
          >
            <CardHeader>
              <CardTitle>
                <h3>{announcement.title}</h3>
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {announcement.author?.displayName} ·{' '}
                {new Date(announcement.createdAt).toLocaleString('vi-VN')}
              </p>
            </CardHeader>
            <CardContent className="space-y-3 break-words">
              <p className="whitespace-pre-wrap">{announcement.content}</p>
              {isAuthor &&
                (deleting?.id === announcement.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Xóa thông báo này?</span>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={removing}
                      onClick={handleDelete}
                    >
                      Xác nhận xóa
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={removing}
                      onClick={() => setDeleting(undefined)}
                    >
                      Hủy
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!!form}
                      onClick={() =>
                        setForm({
                          id: announcement.id,
                          title: announcement.title,
                          content: announcement.content,
                        })
                      }
                    >
                      Sửa
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(announcement)}>
                      Xóa
                    </Button>
                  </div>
                ))}
            </CardContent>
          </Card>
        ))
      )}
      {data && data.totalPages > 1 && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page + 1 >= data.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </Button>
        </div>
      )}
    </section>
  );
}
