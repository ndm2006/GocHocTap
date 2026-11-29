import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { DesktopPushContext } from '@/contexts/DesktopPushContext';
import { getPushRegistration, preference, pushSupported, savePreference } from '@/lib/desktop-push';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

type Settings = { publicKey: string | null; promptAfter: string | null };

export function DesktopPushProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  if (!auth?.isAuthenticated) return children;
  return (
    <DesktopPushSession key={auth.user.id} userId={auth.user.id}>
      {children}
    </DesktopPushSession>
  );
}

function DesktopPushSession({ userId, children }: { userId: string; children: ReactNode }) {
  const [supported] = useState(pushSupported);
  const [settings, setSettings] = useState<Settings>();
  const [worker, setWorker] = useState<ServiceWorkerRegistration>();
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const [permission, setPermission] = useState(() =>
    supported ? Notification.permission : 'default',
  );

  useEffect(() => {
    if (!supported) return;
    const request = new AbortController();
    api
      .get<Settings>('/api/push/settings', { signal: request.signal })
      .then(async ({ data }) => {
        if (request.signal.aborted) return;
        setSettings(data);
        if (!data.publicKey) return;
        await navigator.serviceWorker.register('/notification-worker.js');
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (request.signal.aborted) return;
        setWorker(registration);
        const saved = preference(userId);
        const active =
          !!subscription &&
          saved.endpoint === subscription.endpoint &&
          Notification.permission === 'granted';
        setEnabled(active);
        const retryAfter = Math.max(
          saved.retryAfter ?? 0,
          data.promptAfter ? Date.parse(data.promptAfter) : 0,
        );
        if (
          !active &&
          !saved.off &&
          Notification.permission !== 'denied' &&
          Date.now() >= retryAfter
        ) {
          setPrompt(true);
        }
      })
      .catch(() => {});
    const syncPermission = async () => {
      setPermission(Notification.permission);
      const saved = preference(userId);
      if (!saved.endpoint) return;
      try {
        const registration = await getPushRegistration();
        const current = await registration?.pushManager.getSubscription();
        if (request.signal.aborted) return;
        if (current?.endpoint !== saved.endpoint || Notification.permission !== 'granted') {
          await api.delete('/api/push/subscription', { data: { endpoint: saved.endpoint } });
          if (current?.endpoint === saved.endpoint) await current.unsubscribe();
          if (!request.signal.aborted) {
            savePreference(userId, { off: true });
            setEnabled(false);
          }
        } else {
          setEnabled(true);
        }
      } catch {
        if (!request.signal.aborted && Notification.permission !== 'granted') setEnabled(false);
      }
    };
    window.addEventListener('focus', syncPermission);
    return () => {
      request.abort();
      window.removeEventListener('focus', syncPermission);
    };
  }, [supported, userId]);

  async function defer() {
    savePreference(userId, { ...preference(userId), retryAfter: Date.now() + WEEK_IN_MS });
    setPrompt(false);
    await api.post('/api/push/defer').catch(() => {});
  }

  async function enable() {
    if (!worker || !settings?.publicKey || pending) return;
    setPending(true);
    setPrompt(false);
    try {
      const granted =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission;
      setPermission(granted);
      if (granted !== 'granted') {
        await defer();
        return;
      }
      const base64 = settings.publicKey.replace(/-/g, '+').replace(/_/g, '/');
      const applicationServerKey = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      let subscription = await worker.pushManager.getSubscription();
      const saved = preference(userId);
      if (subscription && saved.endpoint !== subscription.endpoint) {
        await subscription.unsubscribe();
        subscription = null;
      }
      subscription ??= await worker.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
      try {
        await api.put('/api/push/subscription', subscription.toJSON());
      } catch (error) {
        await subscription.unsubscribe();
        throw error;
      }
      savePreference(userId, { endpoint: subscription.endpoint });
      setEnabled(true);
    } catch {
      toast.error('Không thể bật thông báo máy tính. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }

  async function disable() {
    setPending(true);
    try {
      const saved = preference(userId);
      if (saved.endpoint)
        await api.delete('/api/push/subscription', { data: { endpoint: saved.endpoint } });
      const subscription = await worker?.pushManager.getSubscription();
      try {
        await subscription?.unsubscribe();
        const displayed = await worker?.getNotifications();
        displayed?.forEach((item) => item.close());
      } catch {
        toast.info('Máy chủ đã tắt thông báo. Bạn có thể xóa quyền trong trình duyệt.');
      }
      savePreference(userId, { off: true });
      setEnabled(false);
    } catch {
      toast.error('Chưa tắt được thông báo máy tính. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }

  const hint = !supported
    ? 'Trình duyệt này chưa hỗ trợ. Trên iPhone hoặc iPad, mở ứng dụng từ Màn hình chính.'
    : permission === 'denied'
      ? 'Trình duyệt đã chặn thông báo. Mở cài đặt quyền của trang, cho phép thông báo rồi quay lại.'
      : settings && !settings.publicKey
        ? 'Máy chủ chưa bật Web Push. Bạn vẫn nhận thông báo trong ứng dụng.'
        : '';
  const value = {
    enabled,
    pending,
    unavailable: !worker || permission === 'denied',
    hint,
    toggle: () => {
      if (enabled) void disable();
      else void enable();
    },
  };

  return (
    <DesktopPushContext.Provider value={value}>
      {children}
      <Dialog
        open={prompt}
        onOpenChange={(open) => {
          if (!open) void defer();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bật thông báo máy tính?</DialogTitle>
            <DialogDescription>
              Góc Học Tập có thể báo kết quả ghi danh, bài học mới và tin của khóa học khi bạn ở tab
              khác. Nội dung xem trước hiển thị im lặng trên thiết bị. Bạn có thể tắt trong menu
              chuông hoặc hồ sơ.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => void defer()}>
              Để sau
            </Button>
            <Button onClick={() => void enable()}>Cho phép</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DesktopPushContext.Provider>
  );
}
