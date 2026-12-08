import {
  ENROLL,
  MANAGE_COURSES,
  json,
  newId,
  query,
  readJson,
  requireCondition,
  timestamp,
} from './http';
import type { Value } from './http';

export interface Actor {
  id: string;
  permissions: string;
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  is_published: number;
  author_id: string;
  display_name: string;
  avatar_url: string | null;
  requires_approval: number;
  created_at: string;
  updated_at: string;
  thumbnail_file_id: string | null;
  chapter_number: number | null;
  sample_catalog_position: number | null;
  short_title: string | null;
  source_url: string | null;
  learning_objectives: string | null;
  suggested_level: string | null;
  estimated_minutes: number | null;
}

export interface Lesson {
  id: string;
  module_id: string;
  lesson_type: 'blog' | 'video' | 'test';
  course_id: string;
  title: string;
  order: number;
  self_checks: string | null;
  practice_due_at: string | null;
  accepts_practice_submission: number;
}

const courseSelect =
  'SELECT c.*, u.display_name, u.avatar_url FROM courses c JOIN users u ON u.id=c.author_id';
const lessonSelect = 'SELECT l.*, m.course_id FROM lessons l JOIN modules m ON m.id=l.module_id';

export function permission(actor: Actor | null, mask: number): asserts actor is Actor {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  requireCondition(
    (BigInt(actor.permissions) & BigInt(mask)) === BigInt(mask),
    403,
    'Bạn không có quyền thực hiện.',
  );
}

export function courseOwner(course: Course, actor: Actor | null) {
  permission(actor, MANAGE_COURSES);
  requireCondition(course.author_id === actor.id, 403, 'Bạn không quản lý khóa học này.');
  return actor;
}

export async function getCourse(db: D1Database, id: string, actor: Actor | null) {
  const course = await query(db, courseSelect + ' WHERE c.id=?', id).first<Course>();
  requireCondition(
    course && (course.is_published || actor?.id === course.author_id),
    404,
    'Không tìm thấy khóa học.',
  );
  return course;
}

export async function getLesson(db: D1Database, id: string, actor: Actor | null) {
  const lesson = await query(db, lessonSelect + ' WHERE l.id=?', id).first<Lesson>();
  requireCondition(lesson, 404, 'Không tìm thấy bài học.');
  return { lesson, course: await getCourse(db, lesson.course_id, actor) };
}

async function enrolled(db: D1Database, course: Course, userId: string) {
  return Boolean(
    await query(
      db,
      'SELECT 1 FROM enrollments WHERE course_id=? AND user_id=?',
      course.id,
      userId,
    ).first(),
  );
}

export async function canStudy(db: D1Database, course: Course, actor: Actor | null) {
  return Boolean(
    course.is_published &&
    (!course.requires_approval || (actor && (await enrolled(db, course, actor.id)))),
  );
}

export async function requireReader(db: D1Database, course: Course, actor: Actor | null) {
  requireCondition(
    actor?.id === course.author_id || (await canStudy(db, course, actor)),
    actor ? 403 : 401,
    'Khóa học cần được giảng viên cấp quyền.',
  );
}

function courseResponse(course: Course) {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    thumbnailUrl: course.thumbnail_file_id ? '/api/courses/' + course.id + '/thumbnail' : null,
    isPublished: !!course.is_published,
    status: course.is_published ? 'live' : 'draft',
    requiresApproval: !!course.requires_approval,
    chapterNumber: course.chapter_number,
    sampleCatalogPosition: course.sample_catalog_position,
    shortTitle: course.short_title,
    sourceUrl: course.source_url,
    learningObjectives: course.learning_objectives,
    suggestedLevel: course.suggested_level,
    estimatedMinutes: course.estimated_minutes,
    author: {
      id: course.author_id,
      displayName: course.display_name,
      avatarUrl: course.avatar_url,
    },
    createdAt: course.created_at,
    updatedAt: course.updated_at,
  };
}

function fold(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}

export async function listCourses(db: D1Database, params: URLSearchParams, actor: Actor | null) {
  const own = params.get('own') === 'true';
  const mine = params.get('enrolled') === 'true';
  if (own || mine) requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  const sortFields = new Map([
    ['title', 'c.title'],
    ['createdAt', 'c.created_at'],
    ['updatedAt', 'c.updated_at'],
    ['id', 'c.id'],
    ['chapterNumber', 'c.chapter_number'],
    ['sampleCatalogPosition', 'c.sample_catalog_position'],
  ]);
  const order = params
    .getAll('sort')
    .slice(0, 6)
    .map((sort) => {
      const [key, direction = 'asc'] = sort.split(',');
      const column = sortFields.get(key);
      requireCondition(
        column && ['asc', 'desc'].includes(direction),
        400,
        'Thứ tự sắp xếp không hợp lệ.',
      );
      return column + ' ' + direction + ' NULLS LAST';
    });
  order.push('c.id DESC');
  const approval = params.get('requiresApproval');
  const filters = [own ? 'c.author_id=?' : 'c.is_published=1'];
  const values: Value[] = own ? [actor!.id] : [];
  if (mine) {
    filters.push(
      '(EXISTS (SELECT 1 FROM enrollments e WHERE e.user_id=? AND e.course_id=c.id) OR (c.requires_approval=0 AND (EXISTS (SELECT 1 FROM lesson_completions lc JOIN lessons l ON l.id=lc.lesson_id JOIN modules m ON m.id=l.module_id WHERE lc.user_id=? AND m.course_id=c.id) OR EXISTS (SELECT 1 FROM test_sessions s JOIN lesson_tests t ON t.id=s.test_id WHERE s.user_id=? AND t.course_id=c.id))))',
    );
    values.push(actor!.id, actor!.id, actor!.id);
  }
  if (approval === 'true' || approval === 'false') {
    filters.push('c.requires_approval=?');
    values.push(Number(approval === 'true'));
  }
  const rows = await query(
    db,
    courseSelect + ' WHERE ' + filters.join(' AND ') + ' ORDER BY ' + order.join(', '),
    ...values,
  ).all<Course>();
  const search = fold((params.get('search') ?? '').trim().slice(0, 200));
  const results = rows.results.filter(
    (course) =>
      !search || fold(course.title).includes(search) || fold(course.display_name).includes(search),
  );
  function bounded(name: string, fallback: number, min: number, max: number) {
    const raw = params.get(name);
    const value = raw === null ? fallback : Number(raw);
    requireCondition(
      Number.isInteger(value) && value >= min && value <= max,
      400,
      'Tham số phân trang không hợp lệ.',
    );
    return value;
  }
  const size = bounded('size', 20, 1, 100);
  const number = bounded('page', 0, 0, 2147483647);
  const content = results.slice(number * size, (number + 1) * size).map(courseResponse);
  const totalPages = Math.ceil(results.length / size);
  return json({
    content,
    number,
    size,
    totalElements: results.length,
    totalPages,
    first: number === 0,
    last: number + 1 >= totalPages,
    empty: !content.length,
  });
}

export function textField(body: Record<string, unknown>, key: string, max: number, min = 1) {
  const value = body[key];
  requireCondition(
    typeof value === 'string' && value.trim().length >= min && value.length <= max,
    422,
    'Giá trị không hợp lệ: ' + key,
  );
  return value;
}

export async function editCourse(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  course?: Course,
) {
  if (course) courseOwner(course, actor);
  permission(actor, MANAGE_COURSES);
  const body = request.body ? await readJson(request) : {};
  const now = timestamp();
  const id = course?.id ?? newId();
  const columns = new Map<string, Value>([['updated_at', now]]);
  const titles = [
    ['title', 'title', 255, 1],
    ['description', 'description', 200000, 0],
    ['learningObjectives', 'learning_objectives', 8000, 0],
  ] as const;
  for (const [key, column, limit, min] of titles) {
    if (body[key] !== undefined) columns.set(column, textField(body, key, limit, min));
  }
  for (const [key, column] of [
    ['isPublished', 'is_published'],
    ['requiresApproval', 'requires_approval'],
  ]) {
    if (body[key] !== undefined) {
      requireCondition(typeof body[key] === 'boolean', 422, 'Trạng thái khóa học không hợp lệ.');
      columns.set(column, Number(body[key]));
    }
  }
  if (body.suggestedLevel !== undefined) {
    requireCondition(
      ['', 'beginner', 'intermediate', 'advanced'].some((item) => item === body.suggestedLevel),
      422,
      'Cấp độ không hợp lệ.',
    );
    columns.set('suggested_level', body.suggestedLevel ? String(body.suggestedLevel) : null);
  }
  if (body.estimatedMinutes !== undefined) {
    const minutes = body.estimatedMinutes;
    requireCondition(
      typeof minutes === 'number' && Number.isInteger(minutes) && minutes >= 0 && minutes <= 100000,
      422,
      'Thời lượng không hợp lệ.',
    );
    columns.set('estimated_minutes', minutes || null);
  }
  if (course) {
    await query(
      db,
      'UPDATE courses SET ' +
        Array.from(columns.keys(), (key) => key + '=?').join(',') +
        ' WHERE id=? AND author_id=?',
      ...columns.values(),
      id,
      actor.id,
    ).run();
  } else {
    for (const [key, value] of Object.entries({
      id,
      author_id: actor.id,
      created_at: now,
      is_published: 0,
    }))
      columns.set(key, value);
    if (!columns.has('requires_approval')) columns.set('requires_approval', 1);
    if (!columns.has('title')) columns.set('title', 'Khóa học chưa đặt tên');
    await query(
      db,
      'INSERT INTO courses (' +
        Array.from(columns.keys()).join(',') +
        ') VALUES (' +
        Array.from(columns.keys(), () => '?').join(',') +
        ')',
      ...columns.values(),
    ).run();
  }
  return json(courseResponse(await getCourse(db, id, actor)), course ? 200 : 201);
}

export async function courseModules(db: D1Database, course: Course, actor: Actor | null) {
  await requireReader(db, course, actor);
  const [modules, lessons] = await db.batch<Record<string, unknown>>([
    query(db, 'SELECT id,title,"order" FROM modules WHERE course_id=? ORDER BY "order"', course.id),
    query(
      db,
      'SELECT l.id,l.module_id,l.title,l.lesson_type AS type,l."order", (co.user_id IS NOT NULL) AS completed' +
        ' FROM lessons l JOIN modules m ON m.id=l.module_id LEFT JOIN lesson_completions co ON co.lesson_id=l.id AND co.user_id=?' +
        ' WHERE m.course_id=? ORDER BY l."order"',
      actor?.id ?? null,
      course.id,
    ),
  ]);
  const grouped = new Map<unknown, Record<string, unknown>[]>();
  for (const { module_id, completed, ...lesson } of lessons.results) {
    const items = grouped.get(module_id) ?? [];
    items.push({ ...lesson, moduleId: module_id, completed: actor ? Boolean(completed) : null });
    grouped.set(module_id, items);
  }
  return json(
    modules.results.map((module) => ({ ...module, lessons: grouped.get(module.id) ?? [] })),
  );
}

export async function lessonDetail(db: D1Database, id: string, actor: Actor | null) {
  const { lesson, course } = await getLesson(db, id, actor);
  await requireReader(db, course, actor);
  const [detail, completion] = await db.batch<Record<string, unknown>>([
    query(
      db,
      'SELECT l.id,b.content,b.rich_text,v.provider,v.provider_value,t.statement,t.guest_practice FROM lessons l' +
        ' LEFT JOIN lesson_blogs b ON b.id=l.id LEFT JOIN lesson_videos v ON v.id=l.id LEFT JOIN lesson_tests t ON t.id=l.id WHERE l.id=?',
      id,
    ),
    query(
      db,
      'SELECT 1 FROM lesson_completions WHERE user_id=? AND lesson_id=?',
      actor?.id ?? null,
      id,
    ),
  ]);
  const row = detail.results[0];
  return json({
    id,
    moduleId: lesson.module_id,
    title: lesson.title,
    type: lesson.lesson_type,
    order: lesson.order,
    blog: row.content == null ? null : { content: row.content, richText: !!row.rich_text },
    video:
      row.provider == null ? null : { provider: row.provider, providerValue: row.provider_value },
    test:
      row.statement == null
        ? null
        : { statement: row.statement, guestPractice: !!row.guest_practice },
    completed: actor ? !!completion.results.length : null,
    practiceDueAt: lesson.practice_due_at,
    acceptsPracticeSubmission: !!lesson.accepts_practice_submission,
    selfChecks: JSON.parse(lesson.self_checks ?? '[]'),
  });
}

export async function getProgress(db: D1Database, course: Course, actor: Actor | null) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  await requireReader(db, course, actor);
  const result = await query(
    db,
    'SELECT count(*) AS totalLessons, count(co.user_id) AS completedLessons FROM lessons l' +
      ' JOIN modules m ON m.id=l.module_id LEFT JOIN lesson_completions co ON co.lesson_id=l.id AND co.user_id=? WHERE l.lesson_type<>? AND m.course_id=?',
    actor.id,
    'test',
    course.id,
  ).first<{ totalLessons: number; completedLessons: number }>();
  const { totalLessons, completedLessons } = result!;
  return json({
    totalLessons,
    completedLessons,
    percent: totalLessons ? Math.floor((100 * completedLessons) / totalLessons) : 0,
  });
}

export async function completeLesson(
  db: D1Database,
  request: Request,
  id: string,
  actor: Actor | null,
) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  const { lesson, course } = await getLesson(db, id, actor);
  requireCondition(await canStudy(db, course, actor), 403, 'Bạn chưa được cấp quyền học.');
  requireCondition(lesson.lesson_type !== 'test', 400, 'Quiz được ghi nhận qua bài nộp.');
  if (request.method === 'POST') {
    // A single SQL statement flips only this user's completion.
    await query(
      db,
      'INSERT INTO completion_toggles VALUES (?,?,?)',
      actor.id,
      id,
      timestamp(),
    ).run();
  } else {
    const completed = new URL(request.url).searchParams.get('completed');
    requireCondition(
      completed === 'true' || completed === 'false',
      422,
      'Trạng thái hoàn thành không hợp lệ.',
    );
    const statement =
      completed === 'true'
        ? query(
            db,
            'INSERT INTO lesson_completions VALUES (?,?,?) ON CONFLICT DO NOTHING',
            actor.id,
            id,
            timestamp(),
          )
        : query(db, 'DELETE FROM lesson_completions WHERE user_id=? AND lesson_id=?', actor.id, id);
    await statement.run();
  }
  return new Response(null, { status: 204 });
}

export async function accessStatus(db: D1Database, course: Course, actor: Actor | null) {
  requireCondition(actor, 401, 'Vui lòng đăng nhập.');
  if (await enrolled(db, course, actor.id)) return json({ status: 'enrolled' });
  const access = await query(
    db,
    'SELECT rejected FROM course_access_requests WHERE user_id=? AND course_id=?',
    actor.id,
    course.id,
  ).first<number>('rejected');
  return json({ status: access === null ? 'none' : access ? 'rejected' : 'requested' });
}

export async function enroll(db: D1Database, course: Course, actor: Actor | null) {
  permission(actor, ENROLL);
  requireCondition(
    course.is_published && course.author_id !== actor.id,
    403,
    'Không thể ghi danh vào khóa học này.',
  );
  if (await enrolled(db, course, actor.id)) return new Response(null, { status: 201 });
  const now = timestamp();
  if (course.requires_approval) {
    await query(
      db,
      'INSERT INTO course_access_requests VALUES (?,?,0,?) ON CONFLICT(user_id,course_id) DO UPDATE SET rejected=0, created_at=excluded.created_at WHERE rejected=1',
      actor.id,
      course.id,
      now,
    ).run();
  } else {
    await query(
      db,
      'INSERT INTO enrollments VALUES (?,?,?,?) ON CONFLICT DO NOTHING',
      actor.id,
      course.id,
      now,
      now,
    ).run();
  }
  return new Response(null, { status: 201 });
}

export async function listRequests(db: D1Database, course: Course, actor: Actor | null) {
  courseOwner(course, actor);
  const { results } = await query(
    db,
    'SELECT r.user_id AS userId,r.course_id AS courseId,u.display_name AS userDisplayName,r.created_at AS requestedAt' +
      ' FROM course_access_requests r JOIN users u ON u.id=r.user_id WHERE r.course_id=? AND r.rejected=0 ORDER BY r.created_at',
    course.id,
  ).all();
  return json(results);
}

export async function pendingRequests(db: D1Database, actor: Actor | null) {
  permission(actor, MANAGE_COURSES);
  const { results } = await query(
    db,
    'SELECT c.id AS courseId,c.title,count(*) AS pending FROM courses c JOIN course_access_requests r ON r.course_id=c.id WHERE c.author_id=? AND r.rejected=0 GROUP BY c.id ORDER BY c.title',
    actor.id,
  ).all();
  return json(results);
}

export async function decideAccess(
  db: D1Database,
  course: Course,
  actor: Actor | null,
  userId: string,
  approved: boolean,
) {
  courseOwner(course, actor);
  const now = timestamp();
  const pending = ' FROM course_access_requests WHERE user_id=? AND course_id=? AND rejected=0';
  const notification = query(
    db,
    'INSERT INTO notifications (id,user_id,course_id,kind,message,created_at) SELECT ?,user_id,course_id,?,?,?' +
      pending,
    newId(),
    approved ? 'APPROVED' : 'REJECTED',
    approved ? 'Yêu cầu ghi danh đã được duyệt.' : 'Yêu cầu ghi danh chưa được chấp thuận.',
    now,
    userId,
    course.id,
  );
  const update = approved
    ? [
        query(
          db,
          'INSERT INTO enrollments SELECT user_id,course_id,?,?' +
            pending +
            ' ON CONFLICT DO NOTHING',
          now,
          now,
          userId,
          course.id,
        ),
        query(db, 'DELETE' + pending, userId, course.id),
      ]
    : [
        query(
          db,
          'UPDATE course_access_requests SET rejected=1 WHERE user_id=? AND course_id=? AND rejected=0',
          userId,
          course.id,
        ),
      ];
  const [created] = await db.batch([notification, ...update]);
  requireCondition(created.meta.changes, 404, 'Không tìm thấy yêu cầu đang chờ duyệt.');
  return new Response(null, { status: approved ? 201 : 204 });
}

export { courseResponse };
