self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload;
  try {
    payload = event.data.json();
  } catch {
    return;
  }
  if (!payload.title || !payload.id) return;
  event.waitUntil(
    self.registration.pushManager.getSubscription().then((subscription) => {
      if (!subscription) return;
      return self.registration.showNotification(payload.title, {
        body: payload.body,
        silent: true,
        icon: '/notification-icon.png',
        badge: '/notification-icon.png',
        tag: `gochoctap-${payload.id}`,
        data: { path: payload.path },
      });
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path;
  const valid =
    typeof path === 'string' && /^\/courses\/\d+(?:\/lessons\/\d+|#announcement-\d+)?$/.test(path);
  const destination = new URL(valid ? path : '/courses', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const matching = tabs.find((tab) => tab.url === destination);
      if (matching) return matching.focus();
      for (const tab of tabs) {
        if (new URL(tab.url).origin !== self.location.origin) continue;
        const navigated = await tab.navigate(destination).catch(() => null);
        if (navigated) return navigated.focus();
      }
      return self.clients.openWindow(destination);
    })(),
  );
});
