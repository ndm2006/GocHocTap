import { canStudy, courseOwner, courseResponse, getLesson, textField } from './courses';
import type { Actor, Course } from './courses';
import { json, newId, query, readJson, requireCondition, timestamp } from './http';

const empty = () => new Response(null, { status: 204 });

export function notifyLearners(
  db: D1Database,
  course: Course,
  kind: string,
  message: string,
  lessonId: string | null,
  announcementId: string | null,
  firstLessonPublish = false,
) {
  // An enrollment is sufficient for a restricted course. For public courses also
  // notify learners who have already started studying under a signed-in account.
  return query(
    db,
    'INSERT INTO notifications (id,user_id,course_id,lesson_id,announcement_id,kind,message,created_at)' +
      ' SELECT CAST((random() & 2305843009213693951) | 4611686018427387904 AS TEXT), user_id, ?1, ?2, ?3, ?4, ?5, ?6 FROM (' +
      ' SELECT user_id FROM enrollments WHERE course_id=?1 UNION' +
      ' SELECT c.user_id FROM lesson_completions c JOIN lessons l ON l.id=c.lesson_id JOIN modules m ON m.id=l.module_id WHERE ?7=0 AND m.course_id=?1 UNION' +
      ' SELECT s.user_id FROM test_sessions s JOIN lesson_tests t ON t.id=s.test_id WHERE ?7=0 AND t.course_id=?1)' +
      ' WHERE user_id<>?8 AND ?9=1 AND (?10=0 OR EXISTS (SELECT 1 FROM lessons WHERE id=?2 AND new_lesson_notification_sent=0))',
    course.id,
    lessonId,
    announcementId,
    kind,
    message,
    timestamp(),
    course.requires_approval,
    course.author_id,
    course.is_published,
    Number(firstLessonPublish),
  );
}

export async function inbox(db: D1Database, request: Request, actor: Actor | null, id?: string) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  if (request.method === 'PATCH') {
    const clause = id ? ' AND id=?' : '';
    await query(
      db,
      'UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL' + clause,
      timestamp(),
      actor.id,
      ...(id ? [id] : []),
    ).run();
    return empty();
  }
  const page = Number(new URL(request.url).searchParams.get('page') ?? '0');
  requireCondition(
    Number.isInteger(page) && page >= 0 && page <= 10000,
    400,
    'Trang không hợp lệ.',
  );
  const [rows, count] = await db.batch<Record<string, unknown>>([
    query(
      db,
      'SELECT id,course_id AS courseId,lesson_id AS lessonId,announcement_id AS announcementId,kind,message,created_at AS createdAt,read_at AS readAt' +
        ' FROM notifications WHERE user_id=? ORDER BY julianday(created_at) DESC,id DESC LIMIT 21 OFFSET ?',
      actor.id,
      page * 20,
    ),
    query(
      db,
      'SELECT count(*) AS unreadCount FROM notifications WHERE user_id=? AND read_at IS NULL',
      actor.id,
    ),
  ]);
  return json({
    items: rows.results.slice(0, 20),
    unread: count.results[0].unreadCount,
    hasMore: rows.results.length > 20,
  });
}

export async function announcements(
  db: D1Database,
  request: Request,
  course: Course,
  actor: Actor | null,
  id?: string,
) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  const owner = actor.id === course.author_id;
  requireCondition(owner || (await canStudy(db, course, actor)), 403, 'Bạn chưa được cấp quyền.');
  const select =
    "SELECT a.id,a.title,a.content,a.course_id AS courseId,json_object('id',a.author_id,'displayName',u.display_name,'avatarUrl',u.avatar_url) AS author," +
    'a.created_at AS createdAt,a.updated_at AS updatedAt FROM announcements a JOIN users u ON u.id=a.author_id WHERE a.course_id=?';
  function response(row: { author: string; [key: string]: unknown }) {
    return { ...row, author: JSON.parse(row.author) };
  }
  if (request.method === 'GET') {
    if (!id)
      return json(
        (
          await query(db, select + ' ORDER BY julianday(a.created_at) DESC', course.id).all<{
            author: string;
            [key: string]: unknown;
          }>()
        ).results.map(response),
      );
    const row = await query(db, select + ' AND a.id=?', course.id, id).first<{
      author: string;
      [key: string]: unknown;
    }>();
    requireCondition(row, 404, 'Không tìm thấy thông báo.');
    return json(response(row));
  }
  courseOwner(course, actor);
  if (id)
    requireCondition(
      await query(
        db,
        'SELECT 1 FROM announcements WHERE id=? AND course_id=?',
        id,
        course.id,
      ).first(),
      404,
      'Không tìm thấy thông báo.',
    );
  if (request.method === 'DELETE') {
    await query(db, 'DELETE FROM announcements WHERE id=? AND course_id=?', id!, course.id).run();
    return empty();
  }
  const body = await readJson(request);
  const title = textField(body, 'title', 255).trim();
  const content = textField(body, 'content', 200000);
  const now = timestamp();
  const announcementId = id ?? newId();
  if (id) {
    await query(
      db,
      'UPDATE announcements SET title=?,content=?,updated_at=? WHERE id=? AND course_id=?',
      title,
      content,
      now,
      id,
      course.id,
    ).run();
  } else {
    await db.batch([
      query(
        db,
        'INSERT INTO announcements (id,course_id,author_id,title,content,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',
        announcementId,
        course.id,
        actor.id,
        title,
        content,
        now,
        now,
      ),
      notifyLearners(db, course, 'ANNOUNCEMENT', title, null, announcementId),
    ]);
  }
  const row = await query(db, select + ' AND a.id=?', course.id, announcementId).first<{
    author: string;
    [key: string]: unknown;
  }>();
  requireCondition(row, 404, 'Không tìm thấy thông báo.');
  return json(response(row), id ? 200 : 201);
}

export async function practices(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  lessonId: string,
  action?: string,
  target?: string,
) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  const { course, lesson } = await getLesson(db, lessonId, actor);
  requireCondition(lesson.accepts_practice_submission, 404, 'Bài học không nhận bài thực hành.');
  const owner = actor.id === course.author_id;
  requireCondition(owner || (await canStudy(db, course, actor)), 403, 'Bạn chưa được cấp quyền.');
  if (action === 'deadline') {
    if (request.method === 'GET') return json({ dueAt: lesson.practice_due_at });
    courseOwner(course, actor);
    const { dueAt: value } = await readJson(request, 4096);
    requireCondition(
      value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value))),
      422,
      'Hạn nộp không hợp lệ.',
    );
    const dueAt = typeof value === 'string' ? new Date(value).toISOString() : null;
    if (dueAt === lesson.practice_due_at) return empty();
    const message =
      lesson.title +
      (dueAt
        ? ' · Hạn nộp ' +
          new Intl.DateTimeFormat('vi-VN', {
            dateStyle: 'short',
            timeStyle: 'short',
            timeZone: 'Asia/Ho_Chi_Minh',
          }).format(new Date(dueAt)) +
          ' (UTC+7)'
        : ' · Đã bỏ hạn nộp');
    // Insert only for the request that actually changes the deadline.
    await db.batch([
      query(
        db,
        'UPDATE lessons SET practice_due_at=? WHERE id=? AND practice_due_at IS NOT ?',
        dueAt,
        lessonId,
        dueAt,
      ),
      noticeOnlyIfChanged(db, course, message, lessonId),
    ]);
    return empty();
  }
  if (request.method === 'GET') {
    const { results } = await query(
      db,
      'SELECT p.user_id AS userId,u.display_name AS name,p.work,p.feedback,p.submitted_at AS submittedAt,p.reviewed_at AS reviewedAt' +
        ' FROM practice_submissions p JOIN users u ON u.id=p.user_id WHERE p.lesson_id=? AND (? OR p.user_id=?) ORDER BY julianday(p.submitted_at) DESC',
      lessonId,
      Number(owner),
      actor.id,
    ).all();
    return json(results);
  }
  const body = await readJson(request, 32 * 1024);
  const now = timestamp();
  if (target) {
    courseOwner(course, actor);
    const submittedAt = textField(body, 'submittedAt', 64);
    const text = textField(body, 'text', 3000).trim();
    const result = await query(
      db,
      'UPDATE practice_submissions SET feedback=?,reviewed_at=? WHERE lesson_id=? AND user_id=? AND submitted_at=?',
      text,
      now,
      lessonId,
      target,
      submittedAt,
    ).run();
    requireCondition(result.meta.changes, 409, 'Bài nộp đã thay đổi. Tải lại trước khi phản hồi.');
  } else {
    requireCondition(!owner, 403, 'Chủ khóa không được nộp bài cho lớp của mình.');
    const text = textField(body, 'text', 6000).trim();
    await query(
      db,
      'INSERT INTO practice_submissions (lesson_id,user_id,work,submitted_at) VALUES (?,?,?,?)' +
        ' ON CONFLICT(lesson_id,user_id) DO UPDATE SET work=excluded.work,submitted_at=excluded.submitted_at,feedback=NULL,reviewed_at=NULL WHERE work<>excluded.work',
      lessonId,
      actor.id,
      text,
      now,
    ).run();
  }
  return empty();
}

function noticeOnlyIfChanged(db: D1Database, course: Course, message: string, lessonId: string) {
  return query(
    db,
    'INSERT INTO notifications (id,user_id,course_id,lesson_id,kind,message,created_at)' +
      " SELECT CAST((random() & 2305843009213693951) | 4611686018427387904 AS TEXT), user_id, ?1, ?2, 'DEADLINE', ?3, ?4 FROM (" +
      ' SELECT user_id FROM enrollments WHERE course_id=?1 UNION' +
      ' SELECT c.user_id FROM lesson_completions c JOIN lessons l ON l.id=c.lesson_id JOIN modules m ON m.id=l.module_id WHERE ?5=0 AND m.course_id=?1)' +
      ' WHERE user_id<>?6 AND ?7=1 AND changes()>0',
    course.id,
    lessonId,
    message,
    timestamp(),
    course.requires_approval,
    course.author_id,
    course.is_published,
  );
}

export async function courseReport(
  db: D1Database,
  course: Course,
  actor: Actor | null,
  pendingOnly: boolean,
) {
  courseOwner(course, actor);
  if (pendingOnly) {
    const { results } = await query(
      db,
      'SELECT l.id AS lessonId,l.title AS lessonTitle,u.id AS userId,u.display_name AS name,p.submitted_at AS submittedAt' +
        ' FROM practice_submissions p JOIN lessons l ON l.id=p.lesson_id JOIN modules m ON m.id=l.module_id JOIN users u ON u.id=p.user_id' +
        ' WHERE m.course_id=? AND l.accepts_practice_submission=1 AND p.reviewed_at IS NULL ORDER BY julianday(p.submitted_at) DESC',
      course.id,
    ).all();
    return json(results);
  }
  const activitySql =
    'WITH lessons_for_course AS (SELECT l.id,l.lesson_type FROM lessons l JOIN modules m ON m.id=l.module_id WHERE m.course_id=?1),' +
    " events AS (SELECT user_id,lesson_id AS item,created_at AS at,NULL AS score,'lesson' AS kind FROM lesson_completions WHERE lesson_id IN (SELECT id FROM lessons_for_course WHERE lesson_type<>'test')" +
    " UNION ALL SELECT user_id,test_id,submitted_at,score,'quiz' FROM test_sessions WHERE is_done=1 AND test_id IN (SELECT id FROM lessons_for_course)" +
    " UNION ALL SELECT user_id,lesson_id,submitted_at,NULL,'practice' FROM practice_submissions WHERE lesson_id IN (SELECT id FROM lessons_for_course))," +
    ' roster AS (SELECT user_id FROM enrollments WHERE course_id=?1 UNION SELECT user_id FROM events WHERE ?2=0)' +
    " SELECT u.id,u.display_name AS name,(u.google_subject IS NULL AND u.email LIKE 'learner-%@gochoctap.invalid') AS simulated," +
    ' e.kind,e.item,e.at,e.score FROM roster JOIN users u ON u.id=roster.user_id LEFT JOIN events e ON e.user_id=u.id ORDER BY u.display_name,u.id';
  const [activity, lessons, pending] = await db.batch<Record<string, unknown>>([
    query(db, activitySql, course.id, course.requires_approval),
    query(
      db,
      'SELECT l.id,l.title,l.lesson_type FROM lessons l JOIN modules m ON m.id=l.module_id WHERE m.course_id=? ORDER BY m."order",l."order"',
      course.id,
    ),
    query(
      db,
      'SELECT count(*) AS count FROM course_access_requests WHERE course_id=? AND rejected=0',
      course.id,
    ),
  ]);
  const users = new Map<
    string,
    {
      id: string;
      name: string;
      simulated: boolean;
      lastActivity: string | null;
      lessonIds: string[];
      scores: number[];
    }
  >();
  const completionCounts = new Map<string, number>();
  for (const row of activity.results) {
    const id = String(row.id);
    const user = users.get(id) ?? {
      id,
      name: String(row.name),
      simulated: Boolean(row.simulated),
      lastActivity: null,
      lessonIds: [],
      scores: [],
    };
    if (
      typeof row.at === 'string' &&
      (!user.lastActivity || Date.parse(row.at) > Date.parse(user.lastActivity))
    )
      user.lastActivity = row.at;
    if (row.kind === 'lesson') {
      const lesson = String(row.item);
      user.lessonIds.push(lesson);
      completionCounts.set(lesson, (completionCounts.get(lesson) ?? 0) + 1);
    }
    if (typeof row.score === 'number') user.scores.push(row.score);
    users.set(id, user);
  }
  const quizzes = lessons.results.filter((lesson) => lesson.lesson_type === 'test');
  return json({
    course: courseResponse(course),
    pending: pending.results[0].count,
    quizId: quizzes.length === 1 ? quizzes[0].id : null,
    lessons: lessons.results
      .filter((lesson) => lesson.lesson_type !== 'test')
      .map(({ id, title }) => ({ id, title, count: completionCounts.get(String(id)) ?? 0 })),
    learners: Array.from(users.values(), ({ scores, ...user }) => ({
      ...user,
      score: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    })),
  });
}
