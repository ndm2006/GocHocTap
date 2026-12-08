import { userById } from './auth';
import { permission, textField } from './courses';
import type { Actor } from './courses';
import { ADMIN, json, newId, query, readJson, requireCondition, timestamp } from './http';

const empty = () => new Response(null, { status: 204 });

export async function updateProfile(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  target?: string,
) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  const id = target ?? actor.id;
  if (id !== actor.id) permission(actor, ADMIN);
  const body = await readJson(request, 4096);
  const display =
    body.displayName === undefined ? null : textField(body, 'displayName', 100, 2).trim();
  const username =
    body.username === undefined ? null : textField(body, 'username', 30, 3).toLowerCase();
  requireCondition(
    !username || /^[a-z0-9_]{3,30}$/.test(username),
    422,
    'Tên người dùng không hợp lệ.',
  );
  if (username)
    requireCondition(
      !(await query(db, 'SELECT 1 FROM users WHERE username=? AND id<>?', username, id).first()),
      409,
      'Tên người dùng đã được sử dụng.',
    );
  const update = await query(
    db,
    'UPDATE users SET display_name=coalesce(?,display_name),username=coalesce(?,username),updated_at=? WHERE id=?',
    display,
    username,
    timestamp(),
    id,
  ).run();
  requireCondition(update.meta.changes, 404, 'Không tìm thấy người dùng.');
  return json({ authenticated: true, ...(await userById(db, id)) });
}

export async function listUsers(db: D1Database, url: URL, actor: Actor | null) {
  permission(actor, ADMIN);
  const number = Number(url.searchParams.get('page') ?? 0);
  const size = Number(url.searchParams.get('size') ?? 20);
  requireCondition(
    Number.isInteger(number) &&
      number >= 0 &&
      number <= 100000 &&
      Number.isInteger(size) &&
      size >= 1 &&
      size <= 100,
    400,
    'Tham số phân trang không hợp lệ.',
  );
  const [rows, counts] = await db.batch<Record<string, unknown>>([
    query(
      db,
      'SELECT u.id,u.email,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl,r.role_name' +
        ' FROM users u LEFT JOIN user_role r ON r.user_id=u.id ORDER BY julianday(u.created_at) DESC,u.id DESC LIMIT ? OFFSET ?',
      size,
      number * size,
    ),
    query(
      db,
      "SELECT (SELECT count(*) FROM users) AS total,(SELECT count(*) FROM user_role WHERE role_name='admin') AS admins",
    ),
  ]);
  const totalElements = Number(counts.results[0].total);
  const content = rows.results.map(({ role_name, ...user }) => ({
    ...user,
    roles: role_name ? [role_name] : [],
    lastAdministrator: role_name === 'admin' && counts.results[0].admins === 1,
  }));
  return json({
    content,
    totalElements,
    totalPages: Math.ceil(totalElements / size),
    size,
    number,
  });
}

export async function updateRole(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  target: string,
) {
  permission(actor, ADMIN);
  const { role: roleName } = await readJson(request, 4096);
  requireCondition(
    roleName === 'admin' || roleName === 'teacher' || roleName === 'student',
    422,
    'Vai trò không hợp lệ.',
  );
  const now = timestamp();
  const [result] = await db.batch([
    query(
      db,
      'INSERT INTO role_audit (id,actor_name,target_name,previous_roles,next_role,created_at)' +
        " SELECT ?,a.display_name,u.display_name,coalesce(old.role_name,''),?,? FROM users u JOIN users a ON a.id=?" +
        " JOIN user_role ar ON ar.user_id=a.id AND ar.role_name='admin' LEFT JOIN user_role old ON old.user_id=u.id" +
        " WHERE u.id=? AND old.role_name IS NOT ? AND (old.role_name IS NOT 'admin' OR (SELECT count(*) FROM user_role WHERE role_name='admin')>1)",
      newId(),
      roleName,
      now,
      actor.id,
      target,
      roleName,
    ),
    query(
      db,
      'INSERT INTO user_role (user_id,role_name,created_at,updated_at) SELECT ?,?,?,? WHERE changes()>0' +
        ' ON CONFLICT(user_id) DO UPDATE SET role_name=excluded.role_name,updated_at=excluded.updated_at',
      target,
      roleName,
      now,
      now,
    ),
  ]);
  if (!result.meta.changes) {
    const user = await userById(db, target);
    requireCondition(user, 404, 'Không tìm thấy người dùng.');
    requireCondition(
      user.roles.includes(roleName),
      409,
      'Không thể đổi vai trò quản trị viên cuối cùng.',
    );
  }
  return empty();
}

export async function overview(db: D1Database, actor: Actor | null) {
  permission(actor, ADMIN);
  const [users, roles, courses, weeks, audit] = await db.batch<Record<string, unknown>>([
    query(db, 'SELECT count(*) AS count FROM users'),
    query(
      db,
      'SELECT r.name AS role,count(ur.user_id) AS count FROM roles r LEFT JOIN user_role ur ON r.name=ur.role_name GROUP BY r.name ORDER BY r.name',
    ),
    query(
      db,
      'SELECT c.id,c.title,c.is_published AS isPublished,c.requires_approval AS requiresApproval,u.id AS authorId,u.display_name AS displayName' +
        ' FROM courses c JOIN users u ON u.id=c.author_id ORDER BY julianday(c.created_at) DESC,c.id DESC',
    ),
    query(
      db,
      'WITH weeks(offset) AS (VALUES (3),(2),(1),(0)), activity AS (' +
        ' SELECT user_id, julianday(created_at) AS at FROM lesson_completions UNION ALL' +
        ' SELECT user_id, julianday(submitted_at) FROM test_sessions WHERE is_done=1)' +
        " SELECT w.offset,count(DISTINCT a.user_id) AS count FROM weeks w LEFT JOIN activity a ON a.at>julianday('now')-7*(w.offset+1)" +
        " AND a.at<=julianday('now')-7*w.offset GROUP BY w.offset ORDER BY w.offset DESC",
    ),
    query(
      db,
      'SELECT id,actor_name AS actor,target_name AS target,previous_roles AS "before",next_role AS "after",created_at AS at FROM role_audit ORDER BY julianday(created_at) DESC,id DESC LIMIT 100',
    ),
  ]);
  return json({
    users: users.results[0].count,
    roles: roles.results,
    courses: courses.results.map(
      ({ id, title, isPublished, requiresApproval, authorId, displayName }) => ({
        id,
        title,
        isPublished: !!isPublished,
        requiresApproval: !!requiresApproval,
        author: { id: authorId, displayName },
      }),
    ),
    weeks: weeks.results,
    audit: audit.results,
  });
}

export async function activityReport(db: D1Database, url: URL, actor: Actor | null) {
  permission(actor, ADMIN);
  function date(name: string) {
    const value = url.searchParams.get(name) ?? '';
    requireCondition(
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        Number.isFinite(Date.parse(value)) &&
        new Date(value).toISOString().slice(0, 10) === value,
      400,
      'Ngày không hợp lệ.',
    );
    return value;
  }
  const from = date('from');
  const to = date('to');
  requireCondition(
    Date.parse(to) >= Date.parse(from) && Date.parse(to) - Date.parse(from) <= 365 * 86400000,
    400,
    'Chọn khoảng thời gian tối đa 366 ngày.',
  );
  const exclude = url.searchParams.get('excludeSimulated') !== 'false';
  const { results } = await query(
    db,
    "WITH RECURSIVE days(day) AS (SELECT ?1 UNION ALL SELECT date(day,'+1 day') FROM days WHERE day<?2)," +
      ' events AS (SELECT user_id,lesson_id,created_at AS at FROM lesson_completions UNION ALL' +
      ' SELECT user_id,test_id,submitted_at FROM test_sessions WHERE is_done=1 UNION ALL SELECT user_id,lesson_id,submitted_at FROM practice_submissions),' +
      " activity AS (SELECT e.user_id,m.course_id,date(e.at,'+7 hours') AS day FROM events e JOIN user_role r ON r.user_id=e.user_id AND r.role_name='student'" +
      ' JOIN users u ON u.id=e.user_id JOIN lessons l ON l.id=e.lesson_id JOIN modules m ON m.id=l.module_id' +
      " WHERE date(e.at,'+7 hours') BETWEEN ?1 AND ?2 AND (?3=0 OR u.google_subject IS NOT NULL OR u.email NOT LIKE 'learner-%@gochoctap.invalid'))" +
      ' SELECT NULL AS day,count(DISTINCT user_id) AS learners,count(*) AS actions,count(DISTINCT course_id) AS courses FROM activity' +
      ' UNION ALL SELECT days.day,count(DISTINCT a.user_id),0,0 FROM days LEFT JOIN activity a ON a.day=days.day GROUP BY days.day ORDER BY day',
    from,
    to,
    Number(exclude),
  ).all();
  const [{ learners, actions, courses }, ...daily] = results;
  return json({
    learners,
    actions,
    courses,
    daily: daily.map(({ day, learners: count }) => ({ day, count })),
  });
}
