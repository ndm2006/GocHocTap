import { currentUser, googleLogin, logout } from './d1-live/auth';
import { activityReport, listUsers, overview, updateProfile, updateRole } from './d1-live/admin';
import { announcements, courseReport, inbox, practices } from './d1-live/activity';
import {
  accessStatus,
  completeLesson,
  courseModules,
  courseOwner,
  courseResponse,
  decideAccess,
  editCourse,
  enroll,
  getCourse,
  getProgress,
  lessonDetail,
  listCourses,
  listRequests,
  pendingRequests,
} from './d1-live/courses';
import { createModule, editLesson, editModule } from './d1-live/curriculum';
import { deleteFile, download, resources, thumbnail, uploadFile } from './d1-live/files';
import {
  guestQuiz,
  mySessions,
  questionBank,
  sessionResult,
  testSessions,
} from './d1-live/quizzes';
import { ApiError, json, query, requireCondition } from './d1-live/http';
import type { Environment } from './d1-live/http';
import { deliverPush, pushSettings } from './d1-live/push';

async function route(request: Request, env: Environment) {
  const url = new URL(request.url);
  const { pathname } = url;
  const { DB: db } = env;
  const method = request.method;
  const get = method === 'GET';
  const post = method === 'POST';
  const put = method === 'PUT';
  const patch = method === 'PATCH';
  const remove = method === 'DELETE';
  if (get && ['/oauth2/authorization/google', '/login/oauth2/code/google'].includes(pathname))
    return googleLogin(request, env);
  if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

  if (!get && method !== 'HEAD') {
    requireCondition(
      request.headers.get('Origin') === url.origin &&
        !['cross-site', 'same-site'].includes(request.headers.get('Sec-Fetch-Site') ?? ''),
      403,
      'Yêu cầu đến từ nguồn khác.',
    );
  }
  if (get && pathname === '/api/health') {
    await query(db, 'SELECT 1 FROM courses LIMIT 1').first();
    return json({ status: 'ok', storage: 'd1' });
  }
  const actor = await currentUser(request, db);
  if (get && pathname === '/api/users/me')
    return actor ? json({ authenticated: true, ...actor }) : json({ authenticated: false }, 401);
  if (patch && pathname === '/api/users/me') return updateProfile(db, request, actor);
  if (post && pathname === '/api/logout') return logout(request, db);
  if (get && pathname === '/api/courses') return listCourses(db, url.searchParams, actor);
  if (post && pathname === '/api/courses') return editCourse(db, request, actor);
  if (get && pathname === '/api/courses/pending-access-requests') return pendingRequests(db, actor);
  if (get && pathname === '/api/admin/overview') return overview(db, actor);
  if (get && pathname === '/api/admin/activity') return activityReport(db, url, actor);
  if (get && pathname === '/api/admin/users') return listUsers(db, url, actor);
  if (get && pathname === '/api/tests/sessions/my') return mySessions(db, url, actor);
  if (post && pathname === '/api/files/upload') return uploadFile(db, request, actor);
  if (get && pathname === '/api/notifications') return inbox(db, request, actor);
  if (patch && pathname === '/api/notifications/read') return inbox(db, request, actor);

  let match: RegExpExecArray | null;
  if ((match = /^\/api\/users\/(\d{1,19})$/.exec(pathname)) && patch)
    return updateProfile(db, request, actor, match[1]);
  if ((match = /^\/api\/admin\/users\/(\d{1,19})\/role$/.exec(pathname)) && put)
    return updateRole(db, request, actor, match[1]);
  if ((match = /^\/api\/notifications\/(\d{1,19})\/read$/.exec(pathname)) && patch)
    return inbox(db, request, actor, match[1]);
  if ((match = /^\/api\/files\/serve\/(\d{1,19})$/.exec(pathname)) && (get || method === 'HEAD'))
    return download(request, env, actor, match[1]);
  if ((match = /^\/api\/files\/(\d{1,19})$/.exec(pathname)) && remove)
    return deleteFile(db, actor, match[1]);
  if (
    (match = /^\/api\/(courses|lessons)\/(\d{1,19})\/resources(?:\/(\d{1,19}))?$/.exec(pathname)) &&
    (match[3] ? remove : get || post)
  )
    return resources(db, request, actor, match[2], match[1], match[3]);

  if ((match = /^\/api\/courses\/(\d{1,19})(?:\/(.*))?$/.exec(pathname))) {
    const [, id, action] = match;
    const course = await getCourse(db, id, actor);
    if (!action && get) return json(courseResponse(course));
    if (!action && (put || patch)) return editCourse(db, request, actor, course);
    if (!action && remove) {
      courseOwner(course, actor);
      await query(db, 'DELETE FROM courses WHERE id=?', id).run();
      return new Response(null, { status: 204 });
    }
    if (action === 'thumbnail' && (get || put || remove || method === 'HEAD'))
      return thumbnail(request, env, course, actor);
    if (action === 'modules' && get) return courseModules(db, course, actor);
    if (action === 'modules' && post) return createModule(db, request, course, actor);
    if (action === 'progress' && get) return getProgress(db, course, actor);
    if (action === 'access-status' && get) return accessStatus(db, course, actor);
    if (action === 'access-requests' && get) return listRequests(db, course, actor);
    if (action === 'access-requests' && post) return enroll(db, course, actor);
    if (action === 'report' && get) return courseReport(db, course, actor, false);
    if (action === 'pending-practice' && get) return courseReport(db, course, actor, true);
    if (
      (match = /^access-requests\/(\d{1,19})(\/approve)?$/.exec(action ?? '')) &&
      (match[2] ? post : remove)
    ) {
      return decideAccess(db, course, actor, match[1], Boolean(match[2]));
    }
    if (
      (match = /^announcements(?:\/(\d{1,19}))?$/.exec(action ?? '')) &&
      (match[1] ? get || put || remove : get || post)
    ) {
      return announcements(db, request, course, actor, match[1]);
    }
  }
  if (
    (match = /^\/api\/modules\/(\d{1,19})(?:\/(order|lessons))?$/.exec(pathname)) &&
    (match[2] === 'order' ? patch : match[2] === 'lessons' ? post : put || remove)
  ) {
    return editModule(db, request, actor, match[1], match[2]);
  }
  if (
    (match = /^\/api\/lessons\/(\d{1,19})(?:\/(complete|blog|video|test|order))?$/.exec(pathname))
  ) {
    if (!match[2] && get) return lessonDetail(db, match[1], actor);
    if (match[2] === 'complete' && (post || put))
      return completeLesson(db, request, match[1], actor);
    if (match[2] === 'order' ? patch : match[2] ? put : put || remove)
      return editLesson(db, request, actor, match[1], match[2]);
  }
  if (
    (match = /^\/api\/lessons\/(\d{1,19})\/practice(?:\/(deadline|(\d{1,19})\/feedback))?$/.exec(
      pathname,
    )) &&
    (put || (get && !match[3]))
  )
    return practices(db, request, actor, match[1], match[2], match[3]);
  if ((match = /^\/api\/practice-quizzes\/(\d{1,19})$/.exec(pathname)) && (get || post))
    return guestQuiz(db, request, match[1]);
  if (
    (match = /^\/api\/tests\/(\d{1,19})\/questions(?:\/(\d{1,19})(\/order)?)?$/.exec(pathname)) &&
    (match[3] ? patch : match[2] ? patch || remove : get || post)
  )
    return questionBank(db, request, actor, match[1], match[2], match[3]);
  if (
    (match = /^\/api\/tests\/(\d{1,19})\/sessions(\/my)?$/.exec(pathname)) &&
    (get || (post && !match[2]))
  ) {
    return match[2]
      ? mySessions(db, url, actor, match[1])
      : testSessions(db, request, actor, match[1]);
  }
  if (
    (match = /^\/api\/sessions\/(\d{1,19})\/(result|submission|submit)$/.exec(pathname)) &&
    (match[2] === 'submit' ? post : get)
  ) {
    return sessionResult(db, request, actor, match[1], match[2]);
  }
  if (pathname.startsWith('/api/push/')) return pushSettings(request, env, actor);
  return json({ message: 'Không tìm thấy chức năng này.' }, 404);
}

export default {
  async fetch(request: Request, env: Environment) {
    try {
      return await route(request, env);
    } catch (error) {
      if (error instanceof ApiError) return json({ message: error.message }, error.status);
      const message = error instanceof Error ? error.message : '';
      if (message.includes('SQLITE_CONSTRAINT'))
        return json({ message: 'Dữ liệu đã thay đổi hoặc trùng lặp.' }, 409);
      const path = new URL(request.url).pathname;
      console.error(
        'D1 request failed',
        request.method,
        path,
        error instanceof Error ? error.name : 'unknown',
      );
      return json({ message: 'Không thể hoàn thành yêu cầu.' }, 503);
    }
  },
  async scheduled(event: ScheduledController, env: Environment) {
    if (event.cron === '* * * * *') return deliverPush(env);
    await env.DB.batch([
      query(
        env.DB,
        'DELETE FROM browser_sessions WHERE expires_at<=?',
        Math.floor(Date.now() / 1000),
      ),
      query(
        env.DB,
        'DELETE FROM oauth_requests WHERE expires_at<=?',
        Math.floor(Date.now() / 1000),
      ),
      query(
        env.DB,
        "DELETE FROM files WHERE provider='pending_d1' AND julianday(created_at)<julianday('now','-1 hour')",
      ),
    ]);
  },
} satisfies ExportedHandler<Environment>;
