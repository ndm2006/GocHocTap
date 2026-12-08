import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { api } from '@/lib/api';
import { ROUTES } from '@/lib/routes';
import type { NotificationDto, NotificationInbox } from '@/types/notification';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DesktopPushToggle } from './DesktopPushToggle';

const labels: Record<NotificationDto['kind'], string> = {
  DEADLINE: 'Hạn nộp bài thực hành',
  ANNOUNCEMENT: 'Thông báo khóa học',
  LESSON: 'Có bài học mới',
  APPROVED: 'Yêu cầu ghi danh đã được duyệt',
  REJECTED: 'Yêu cầu ghi danh đã được từ chối',
};

function href(item: NotificationDto) {
  if (item.lessonId) return ROUTES.LESSON(item.courseId, item.lessonId);
  const courseUrl = ROUTES.COURSE_DETAIL(item.courseId);
  return item.announcementId ? `${courseUrl}#announcement-${item.announcementId}` : courseUrl;
}

export function NotificationMenu() {
  const [inbox, setInbox] = useState<NotificationInbox>();
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const browsingOlder = useRef(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const { data } = await api.get<NotificationInbox>('/api/notifications', { signal });
      if (signal?.aborted) return;
      setInbox(data);
      setPage(0);
      setHasMore(data.items.length === 20);
      setFailed(false);
    } catch {
      if (!signal?.aborted) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const request = new AbortController();
    const load = () => {
      if (document.visibilityState === 'visible' && !browsingOlder.current)
        void refresh(request.signal);
    };
    load();
    const interval = window.setInterval(load, 8000);
    document.addEventListener('visibilitychange', load);
    return () => {
      request.abort();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', load);
    };
  }, [refresh]);

  async function markRead(id?: string) {
    try {
      await api.patch(id ? `/api/notifications/${id}/read` : '/api/notifications/read');
      if (browsingOlder.current) {
        const { data } = await api.get<NotificationInbox>('/api/notifications');
        setInbox(
          (previous) =>
            previous && {
              unread: data.unread,
              items: previous.items.map((item) =>
                !id || item.id === id
                  ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
                  : item,
              ),
            },
        );
      } else {
        await refresh();
      }
    } catch {
      setFailed(true);
    }
  }

  async function loadMore() {
    setLoadingMore(true);
    browsingOlder.current = true;
    try {
      const nextPage = page + 1;
      const { data } = await api.get<NotificationInbox>('/api/notifications', {
        params: { page: nextPage },
      });
      setInbox((previous) => ({
        unread: data.unread,
        items: [
          ...(previous?.items ?? []),
          ...data.items.filter((item) => !previous?.items.some(({ id }) => id === item.id)),
        ],
      }));
      setPage(nextPage);
      setHasMore(data.items.length === 20);
    } catch {
      setFailed(true);
    } finally {
      setLoadingMore(false);
    }
  }

  const unread = inbox?.unread ?? 0;
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        browsingOlder.current = false;
        if (open) void refresh();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? `Thông báo (${unread} chưa đọc)` : 'Thông báo'}
        >
          <Bell className="size-5" />
          {!!unread && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(24rem,calc(100vw-2rem))]">
        <div className="p-2">
          <DesktopPushToggle menu />
        </div>
        <DropdownMenuSeparator />
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <span className="font-semibold">Thông báo</span>
          {!!unread && (
            <Button size="sm" variant="ghost" onClick={() => void markRead()}>
              Đọc tất cả
            </Button>
          )}
        </div>
        <div className="max-h-[45dvh] overflow-auto">
          {failed ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">Không thể tải thông báo.</p>
          ) : !inbox ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">Đang tải...</p>
          ) : !inbox.items.length ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">Chưa có thông báo.</p>
          ) : (
            inbox.items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                asChild
                onSelect={() => {
                  if (!item.readAt) void markRead(item.id);
                }}
              >
                <Link
                  to={href(item)}
                  className={`flex cursor-pointer flex-col items-start gap-1 px-3 py-2 ${item.readAt ? '' : 'bg-muted'}`}
                >
                  <span className="font-medium">{labels[item.kind]}</span>
                  <span className="w-full break-words">{item.message}</span>
                  <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString('vi-VN')}
                  </time>
                </Link>
              </DropdownMenuItem>
            ))
          )}
          {hasMore && (
            <Button
              size="sm"
              variant="ghost"
              className="w-full"
              disabled={loadingMore}
              onClick={() => void loadMore()}
            >
              Xem thêm
            </Button>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
