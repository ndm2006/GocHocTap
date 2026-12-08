import webPush from 'web-push';
import { textField } from './courses';
import type { Actor } from './courses';
import { json, newId, query, readJson, requireCondition, timestamp } from './http';
import type { Environment } from './http';

const empty = () => new Response(null, { status: 204 });
const titles = new Map([
  ['ANNOUNCEMENT', 'Thông báo khóa học'],
  ['LESSON', 'Có bài học mới'],
  ['DEADLINE', 'Hạn nộp bài thực hành'],
  ['APPROVED', 'Yêu cầu ghi danh đã được duyệt'],
  ['REJECTED', 'Yêu cầu ghi danh đã được từ chối'],
]);

function vapid(env: Environment) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) return null;
  return {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT,
  };
}

function endpointUrl(endpoint: string) {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return null;
  }
  const host = url.hostname;
  const provider =
    host === 'fcm.googleapis.com' ||
    host === 'updates.push.services.mozilla.com' ||
    host.endsWith('.push.apple.com') ||
    host.endsWith('.notify.windows.com');
  return url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    !url.password &&
    !url.hash &&
    url.pathname.length > 1 &&
    provider
    ? url
    : null;
}

export async function pushSettings(request: Request, env: Environment, actor: Actor | null) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  const db = env.DB;
  const path = new URL(request.url).pathname;
  if (request.method === 'GET' && path === '/api/push/settings') {
    const promptAfter = await query(
      db,
      'SELECT push_prompt_after FROM users WHERE id=?',
      actor.id,
    ).first<string>('push_prompt_after');
    return json({ publicKey: vapid(env)?.publicKey ?? null, promptAfter });
  }
  if (request.method === 'POST' && path === '/api/push/defer') {
    const later = new Date(Date.now() + 7 * 86400000).toISOString();
    await query(db, 'UPDATE users SET push_prompt_after=? WHERE id=?', later, actor.id).run();
    return empty();
  }
  if (!['PUT', 'DELETE'].includes(request.method) || path !== '/api/push/subscription')
    return json({ message: 'Không tìm thấy chức năng này.' }, 404);
  const body = await readJson(request, 4096);
  const endpoint = textField(body, 'endpoint', 2048);
  if (request.method === 'DELETE') {
    await query(
      db,
      'DELETE FROM push_subscription WHERE user_id=? AND endpoint=?',
      actor.id,
      endpoint,
    ).run();
    return empty();
  }
  requireCondition(vapid(env), 503, 'Thông báo trình duyệt chưa được cấu hình.');
  requireCondition(endpointUrl(endpoint), 422, 'Dịch vụ nhận thông báo không được hỗ trợ.');
  const keys = body.keys as Record<string, unknown> | undefined;
  requireCondition(keys && typeof keys === 'object', 422, 'Khóa nhận thông báo không hợp lệ.');
  const p256dh = textField(keys, 'p256dh', 100);
  const auth = textField(keys, 'auth', 32);
  requireCondition(
    /^[\w-]{87}={0,1}$/.test(p256dh) && /^[\w-]{22}={0,2}$/.test(auth),
    422,
    'Khóa nhận thông báo không hợp lệ.',
  );
  const now = timestamp();
  await query(
    db,
    'INSERT INTO push_subscription (id,user_id,endpoint,p256dh,auth,user_agent,created_at) VALUES (?,?,?,?,?,?,?)' +
      ' ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,user_agent=excluded.user_agent,created_at=excluded.created_at',
    newId(),
    actor.id,
    endpoint,
    p256dh,
    auth,
    request.headers.get('User-Agent')?.slice(0, 255) ?? '',
    now,
  ).run();
  return empty();
}

interface Delivery {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  notificationId: string;
  courseId: string;
  lessonId: string | null;
  announcementId: string | null;
  kind: string;
  message: string;
  attempts: number;
}

export async function deliverPush(env: Environment) {
  const credentials = vapid(env);
  if (!credentials) return;
  const db = env.DB;
  const now = Math.floor(Date.now() / 1000);
  const { results } = await query(
    db,
    'UPDATE push_outbox SET available_at=?,attempts=attempts+1 WHERE (notification_id,subscription_id) IN' +
      ' (SELECT notification_id,subscription_id FROM push_outbox WHERE available_at<=? ORDER BY available_at LIMIT 8)' +
      ' RETURNING notification_id,subscription_id,attempts',
    now + 120,
    now,
  ).all<{ notification_id: string; subscription_id: string; attempts: number }>();
  await Promise.all(
    results.map(async ({ notification_id, subscription_id, attempts }) => {
      const item = await query(
        db,
        'SELECT s.id,s.endpoint,s.p256dh,s.auth,n.id AS notificationId,n.course_id AS courseId,n.lesson_id AS lessonId,' +
          'n.announcement_id AS announcementId,n.kind,n.message,? AS attempts FROM notifications n JOIN push_subscription s ON s.user_id=n.user_id WHERE n.id=? AND s.id=?',
        attempts,
        notification_id,
        subscription_id,
      ).first<Delivery>();
      const remove = query(
        db,
        'DELETE FROM push_outbox WHERE notification_id=? AND subscription_id=? AND attempts=?',
        notification_id,
        subscription_id,
        attempts,
      );
      const endpoint = item && endpointUrl(item.endpoint);
      if (!item || !endpoint) {
        await remove.run();
        return;
      }
      try {
        let path = '/courses/' + item.courseId;
        if (item.lessonId) path += '/lessons/' + item.lessonId;
        if (item.announcementId) path += '#announcement-' + item.announcementId;
        const payload = JSON.stringify({
          title: titles.get(item.kind) ?? 'Góc Học Tập',
          body: item.message.replace(/\s+/g, ' ').slice(0, 160),
          path,
          id: item.notificationId,
        });
        const details = webPush.generateRequestDetails(
          { endpoint: endpoint.href, keys: { p256dh: item.p256dh, auth: item.auth } },
          payload,
          { vapidDetails: credentials, TTL: 3600 },
        );
        const headers = new Headers(details.headers as Record<string, string>);
        headers.delete('Content-Length');
        const response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: new Uint8Array(details.body ?? []),
          redirect: 'manual',
          signal: AbortSignal.timeout(5000),
        });
        await response.body?.cancel();
        if (response.status === 404 || response.status === 410) {
          await db.batch([
            query(
              db,
              'DELETE FROM push_subscription WHERE id=? AND endpoint=? AND p256dh=? AND auth=?',
              item.id,
              item.endpoint,
              item.p256dh,
              item.auth,
            ),
            remove,
          ]);
        } else if (!response.ok && (response.status === 429 || response.status >= 500)) {
          throw new Error('Push delivery temporarily unavailable');
        } else {
          await remove.run();
        }
      } catch {
        if (item.attempts >= 3) await remove.run();
      }
    }),
  );
}
