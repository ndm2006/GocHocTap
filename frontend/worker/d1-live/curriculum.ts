import { notifyLearners } from './activity';
import { courseOwner, getCourse, getLesson, textField } from './courses';
import type { Actor, Course } from './courses';
import { json, newId, query, readJson, requireCondition, timestamp } from './http';

const empty = () => new Response(null, { status: 204 });
type OrderedTable = 'modules' | 'lessons' | 'test_question';

export async function reorder(
  db: D1Database,
  request: Request,
  table: OrderedTable,
  id: string,
  groupId: string,
) {
  const { direction } = await readJson(request, 4096);
  requireCondition(
    direction === 'up' || direction === 'down',
    422,
    'Hướng di chuyển không hợp lệ.',
  );
  const key = table === 'test_question' ? 'question_id' : 'id';
  const parent = table === 'modules' ? 'course_id' : table === 'lessons' ? 'module_id' : 'test_id';
  const operator = direction === 'up' ? '<' : '>';
  const ordering = direction === 'up' ? 'DESC' : 'ASC';
  const rows = await query(
    db,
    'SELECT ' +
      key +
      ' AS id, "order" FROM ' +
      table +
      ' WHERE ' +
      parent +
      '=? AND "order"' +
      operator +
      '(SELECT "order" FROM ' +
      table +
      ' WHERE ' +
      key +
      '=?) ORDER BY "order" ' +
      ordering +
      ' LIMIT 1',
    groupId,
    id,
  ).first<{ id: string; order: number }>();
  if (!rows) return empty();
  // A temporary negative position avoids SQLite's immediate uniqueness check.
  const update = 'UPDATE ' + table + ' SET "order"=';
  // Preserve the original position of the selected item for the last write.
  const oldOrder = await query(
    db,
    'SELECT "order" FROM ' + table + ' WHERE ' + key + '=?',
    id,
  ).first<number>('order');
  requireCondition(oldOrder !== null, 404, 'Không tìm thấy mục đã chọn.');
  const statements = [
    query(
      db,
      update +
        '-1-"order" WHERE ' +
        key +
        ' IN (?,?) AND EXISTS (SELECT 1 FROM ' +
        table +
        ' a JOIN ' +
        table +
        ' b ON b.' +
        key +
        '=? WHERE a.' +
        key +
        '=? AND a."order"=? AND b."order"=?)',
      id,
      rows.id,
      rows.id,
      id,
      oldOrder,
      rows.order,
    ),
    query(db, update + '? WHERE ' + key + '=? AND "order"<0', rows.order, id),
    query(db, update + '? WHERE ' + key + '=? AND "order"<0', oldOrder, rows.id),
  ];
  const [result] = await db.batch(statements);
  requireCondition(result.meta.changes === 2, 409, 'Thứ tự vừa thay đổi. Vui lòng thử lại.');
  return empty();
}

export async function createModule(
  db: D1Database,
  request: Request,
  course: Course,
  actor: Actor | null,
) {
  courseOwner(course, actor);
  const title = textField(await readJson(request, 4096), 'title', 200).trim();
  const id = newId();
  const now = timestamp();
  const module = await query(
    db,
    'INSERT INTO modules (id,course_id,title,"order",created_at,updated_at)' +
      ' SELECT ?,?,?,coalesce(max("order")+1,0),?,? FROM modules WHERE course_id=? RETURNING id,title,"order"',
    id,
    course.id,
    title,
    now,
    now,
    course.id,
  ).first();
  return json({ ...module, lessons: [] }, 201);
}

export async function editModule(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  id: string,
  action?: string,
) {
  const courseId = await query(db, 'SELECT course_id FROM modules WHERE id=?', id).first<string>(
    'course_id',
  );
  requireCondition(courseId, 404, 'Không tìm thấy chương.');
  const course = await getCourse(db, courseId, actor);
  courseOwner(course, actor);
  if (action === 'order') return reorder(db, request, 'modules', id, course.id);
  if (action === 'lessons') {
    const body = await readJson(request, 4096);
    const title = textField(body, 'title', 200).trim();
    const type = textField(body, 'type', 10);
    requireCondition(['blog', 'video', 'test'].includes(type), 422, 'Loại bài học không hợp lệ.');
    const lessonId = newId();
    const now = timestamp();
    const create = query(
      db,
      'INSERT INTO lessons (id,module_id,title,lesson_type,"order",created_at,updated_at,new_lesson_notification_sent,accepts_practice_submission)' +
        ' SELECT ?,?,?,?,coalesce(max("order")+1,0),?,?,0,0 FROM lessons WHERE module_id=? RETURNING id,module_id AS moduleId,title,lesson_type AS type,"order"',
      lessonId,
      id,
      title,
      type,
      now,
      now,
      id,
    );
    if (type === 'test') {
      const [rows] = await db.batch([
        create,
        query(
          db,
          'INSERT INTO lesson_tests (id,statement,course_id,created_at,updated_at,guest_practice) VALUES (?,?,?,?,?,?)',
          lessonId,
          '',
          course.id,
          now,
          now,
          Number(!course.requires_approval),
        ),
      ]);
      return json(rows.results[0], 201);
    }
    const lesson = await create.first();
    return json(lesson, 201);
  }
  if (request.method === 'DELETE') {
    await query(db, 'DELETE FROM modules WHERE id=?', id).run();
    return empty();
  }
  const title = textField(await readJson(request, 4096), 'title', 200).trim();
  const module = await query(
    db,
    'UPDATE modules SET title=?,updated_at=? WHERE id=? RETURNING id,title,"order"',
    title,
    timestamp(),
    id,
  ).first();
  return json({ ...module, lessons: [] });
}

function checks(value: unknown) {
  requireCondition(
    Array.isArray(value) && value.length <= 12,
    422,
    'Danh sách tự kiểm tra không hợp lệ.',
  );
  const results = value.map((item: Record<string, unknown>) => {
    requireCondition(item && typeof item === 'object', 422, 'Câu hỏi tự kiểm tra không hợp lệ.');
    const { options, correct } = item;
    requireCondition(
      Array.isArray(options) &&
        options.length >= 2 &&
        options.length <= 10 &&
        options.every(
          (choice) => typeof choice === 'string' && choice.trim() && choice.length <= 500,
        ) &&
        typeof correct === 'number' &&
        Number.isInteger(correct) &&
        correct >= 0 &&
        correct < options.length,
      422,
      'Đáp án tự kiểm tra không hợp lệ.',
    );
    return {
      prompt: textField(item, 'prompt', 1000),
      options,
      correct,
      explanation: textField(item, 'explanation', 3000),
    };
  });
  return JSON.stringify(results);
}

export async function editLesson(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  id: string,
  action?: string,
) {
  const { lesson, course } = await getLesson(db, id, actor);
  courseOwner(course, actor);
  if (action === 'order') return reorder(db, request, 'lessons', id, lesson.module_id);
  if (request.method === 'DELETE') {
    await query(db, 'DELETE FROM lessons WHERE id=?', id).run();
    return empty();
  }
  const body = await readJson(request);
  const now = timestamp();
  if (!action) {
    const title = textField(body, 'title', 200).trim();
    requireCondition(
      body.acceptsPracticeSubmission === undefined ||
        typeof body.acceptsPracticeSubmission === 'boolean',
      422,
      'Trạng thái bài thực hành không hợp lệ.',
    );
    await query(
      db,
      'UPDATE lessons SET title=?,accepts_practice_submission=?,self_checks=?,updated_at=? WHERE id=?',
      title,
      body.acceptsPracticeSubmission === undefined
        ? lesson.accepts_practice_submission
        : Number(body.acceptsPracticeSubmission),
      body.selfChecks === undefined ? lesson.self_checks : checks(body.selfChecks),
      now,
      id,
    ).run();
    return json({ id, title, type: lesson.lesson_type, order: lesson.order });
  }
  requireCondition(action === lesson.lesson_type, 400, 'Nội dung không khớp loại bài học.');
  if (action === 'test') {
    const statement = textField(body, 'statement', 10000, 0);
    await query(
      db,
      'UPDATE lesson_tests SET statement=?,updated_at=? WHERE id=?',
      statement,
      now,
      id,
    ).run();
    return json({ statement, guestPractice: !course.requires_approval });
  }
  const write =
    action === 'blog'
      ? query(
          db,
          'INSERT INTO lesson_blogs (id,content,rich_text,created_at,updated_at) VALUES (?,?,?,?,?)' +
            ' ON CONFLICT(id) DO UPDATE SET content=excluded.content,rich_text=excluded.rich_text,updated_at=excluded.updated_at',
          id,
          textField(body, 'content', 300000, 0),
          Number(body.richText === true),
          now,
          now,
        )
      : query(
          db,
          'INSERT INTO lesson_videos (id,provider,provider_value,created_at,updated_at) VALUES (?,?,?,?,?)' +
            ' ON CONFLICT(id) DO UPDATE SET provider=excluded.provider,provider_value=excluded.provider_value,updated_at=excluded.updated_at',
          id,
          videoProvider(body),
          textField(body, 'providerValue', 2048),
          now,
          now,
        );
  await db.batch([
    write,
    notifyLearners(db, course, 'LESSON', lesson.title, id, null, true),
    query(
      db,
      'UPDATE lessons SET new_lesson_notification_sent=1 WHERE id=? AND ?=1',
      id,
      course.is_published,
    ),
  ]);
  return empty();
}

function videoProvider(body: Record<string, unknown>) {
  const provider = textField(body, 'provider', 10);
  requireCondition(['youtube', 'vimeo'].includes(provider), 422, 'Nguồn video không hợp lệ.');
  return provider;
}
