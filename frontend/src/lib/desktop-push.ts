import { api } from '@/lib/api';

export interface DesktopPreference {
  endpoint?: string;
  off?: boolean;
  retryAfter?: number;
}

export function preference(userId: string): DesktopPreference {
  try {
    return JSON.parse(localStorage.getItem(`gochoctap:push:${userId}`) ?? '{}');
  } catch {
    return {};
  }
}

export function savePreference(userId: string, value: DesktopPreference) {
  localStorage.setItem(`gochoctap:push:${userId}`, JSON.stringify(value));
}

export function pushSupported() {
  return (
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getPushRegistration() {
  return navigator.serviceWorker.getRegistration('/');
}

export async function disconnectPushOnLogout(userId: string) {
  if (!pushSupported()) return;
  const saved = preference(userId);
  if (!saved.endpoint) return;
  try {
    await api.delete('/api/push/subscription', {
      data: { endpoint: saved.endpoint },
      timeout: 4000,
    });
  } finally {
    const registration = await getPushRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription?.endpoint === saved.endpoint) await subscription.unsubscribe();
    savePreference(userId, { off: saved.off, retryAfter: saved.retryAfter });
  }
}
