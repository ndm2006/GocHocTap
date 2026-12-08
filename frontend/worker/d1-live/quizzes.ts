import { reorder } from './curriculum';
import { canStudy, courseOwner, getLesson, permission, textField } from './courses';
import type { Actor } from './courses';
import {
  ACCESS_TESTS,
  MANAGE_TESTS,
  json,
  newId,
  query,
  readJson,
  requireCondition,
  timestamp,
} from './http';

interface Question {
  id: string;
  statement: string;
  choices: string[];
  correctChoice: number;
  order: number;
}

interface Session {
  sessionId: string;
  userId: string;
  testId: string;
  startedAt: string;
  submittedAt: string | null;
  isDone: number;
  correctCount: number | null;
  totalQuestions: number | null;
  score: number | null;
  questionResults: string | null;
  displayName: string;
}

const sessionSelect =
  'SELECT s.id AS sessionId,s.user_id AS userId,s.test_id AS testId,s.started_at AS startedAt,s.submitted_at AS submittedAt,' +
  's.is_done AS isDone,s.correct_count AS correctCount,s.total_questions AS totalQuestions,s.score,s.question_results AS questionResults,u.display_name AS displayName' +
  ' FROM test_sessions s JOIN users u ON u.id=s.user_id';

async function questions(db: D1Database, testId: string) {
  const { results } = await query(
    db,
    'SELECT question_id AS id,statement,choices,correct_choice AS correctChoice,"order" FROM test_question WHERE test_id=? ORDER BY "order"',
    testId,
  ).all<Omit<Question, 'choices'> & { choices: string }>();
  return results.map((item) => ({ ...item, choices: JSON.parse(item.choices) as string[] }));
}

function studentQuestions(items: Question[]) {
  return items.map(({ id, statement, choices, order }) => ({ id, statement, choices, order }));
}

async function score(request: Request, items: Question[]) {
  const { answers } = await readJson(request, 32768);
  requireCondition(
    items.length && answers && typeof answers === 'object' && !Array.isArray(answers),
    400,
    'Vui lòng trả lời tất cả câu hỏi.',
  );
  const selected = answers as Record<string, unknown>;
  requireCondition(
    Object.keys(selected).length === items.length,
    400,
    'Vui lòng trả lời tất cả câu hỏi.',
  );
  const questionResults = items.map(({ id, statement, choices, correctChoice }) => {
    const selectedChoice = selected[id];
    requireCondition(
      Object.hasOwn(selected, id) &&
        typeof selectedChoice === 'number' &&
        Number.isInteger(selectedChoice) &&
        selectedChoice >= 0 &&
        selectedChoice < choices.length,
      400,
      'Đáp án không hợp lệ.',
    );
    return { statement, choices, correctChoice, selectedChoice };
  });
  const correctCount = questionResults.filter(
    ({ correctChoice, selectedChoice }) => correctChoice === selectedChoice,
  ).length;
  return {
    questionResults,
    correctCount,
    totalQuestions: items.length,
    score: (correctCount * 100) / items.length,
  };
}

export async function guestQuiz(db: D1Database, request: Request, id: string) {
  const { course, lesson } = await getLesson(db, id, null);
  requireCondition(
    lesson.lesson_type === 'test' && course.is_published && !course.requires_approval,
    404,
    'Không tìm thấy quiz công khai.',
  );
  const items = await questions(db, id);
  if (request.method === 'GET') return json(studentQuestions(items));
  const result = await score(request, items);
  return json({
    testId: id,
    score: result.score,
    correctCount: result.correctCount,
    totalQuestions: result.totalQuestions,
  });
}

async function testCourse(db: D1Database, testId: string, actor: Actor | null) {
  const { lesson, course } = await getLesson(db, testId, actor);
  requireCondition(lesson.lesson_type === 'test', 404, 'Không tìm thấy quiz.');
  return course;
}

export async function questionBank(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  testId: string,
  id?: string,
  order?: string,
) {
  if (request.method === 'GET') {
    permission(actor, ACCESS_TESTS);
    const course = await testCourse(db, testId, actor);
    if (
      course.author_id === actor.id &&
      (BigInt(actor.permissions) & BigInt(MANAGE_TESTS)) !== 0n
    ) {
      return json(await questions(db, testId));
    }
    requireCondition(await canStudy(db, course, actor), 403, 'Bạn chưa được cấp quyền học.');
    return json(studentQuestions(await questions(db, testId)));
  }
  permission(actor, MANAGE_TESTS);
  const course = await testCourse(db, testId, actor);
  courseOwner(course, actor);
  if (id)
    requireCondition(
      await query(
        db,
        'SELECT 1 FROM test_question WHERE question_id=? AND test_id=?',
        id,
        testId,
      ).first(),
      404,
      'Không tìm thấy câu hỏi.',
    );
  if (order) return reorder(db, request, 'test_question', id!, testId);
  if (request.method === 'DELETE') {
    await query(
      db,
      'DELETE FROM test_question WHERE question_id=? AND test_id=?',
      id!,
      testId,
    ).run();
    return new Response(null, { status: 204 });
  }
  const body = await readJson(request, 32768);
  const statement = textField(body, 'statement', 8000).trim();
  const { choices, correctChoice } = body;
  requireCondition(
    Array.isArray(choices) &&
      choices.length >= 2 &&
      choices.length <= 10 &&
      choices.every(
        (choice) => typeof choice === 'string' && choice.trim() && choice.length <= 4000,
      ) &&
      typeof correctChoice === 'number' &&
      Number.isInteger(correctChoice) &&
      correctChoice >= 0 &&
      correctChoice < choices.length,
    422,
    'Câu hỏi và đáp án không hợp lệ.',
  );
  const result = id
    ? await query(
        db,
        'UPDATE test_question SET statement=?,choices=?,correct_choice=? WHERE question_id=? AND test_id=? RETURNING "order"',
        statement,
        JSON.stringify(choices),
        correctChoice,
        id,
        testId,
      ).first<number>('order')
    : await insertQuestion();
  async function insertQuestion() {
    id = newId();
    const item = await query(
      db,
      'INSERT INTO test_question (question_id,test_id,statement,choices,correct_choice,"order")' +
        ' SELECT ?,?,?,?,?,coalesce(max("order")+1,0) FROM test_question WHERE test_id=? HAVING count(*)<100 RETURNING "order"',
      id,
      testId,
      statement,
      JSON.stringify(choices),
      Number(correctChoice),
      testId,
    ).first<{ order: number }>();
    requireCondition(item, 409, 'Một quiz có tối đa 100 câu hỏi.');
    return item.order;
  }
  return json(
    { id, statement, choices, correctChoice, order: result },
    request.method === 'POST' ? 201 : 200,
  );
}

function result(session: Session) {
  const { sessionId, testId, score, correctCount, totalQuestions, startedAt, submittedAt } =
    session;
  return { sessionId, testId, score, correctCount, totalQuestions, startedAt, submittedAt };
}

export async function testSessions(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  testId: string,
) {
  if (request.method === 'GET') {
    permission(actor, MANAGE_TESTS);
    courseOwner(await testCourse(db, testId, actor), actor);
    const { results } = await query(
      db,
      sessionSelect + ' WHERE s.test_id=? ORDER BY julianday(s.started_at) DESC',
      testId,
    ).all<Session>();
    return json(
      results.map((session) => ({
        ...result(session),
        userId: session.userId,
        displayName: session.displayName,
        isDone: !!session.isDone,
      })),
    );
  }
  permission(actor, ACCESS_TESTS);
  const course = await testCourse(db, testId, actor);
  requireCondition(await canStudy(db, course, actor), 403, 'Bạn chưa được cấp quyền học.');
  const sessionId = newId();
  const now = timestamp();
  const create = await query(
    db,
    'INSERT INTO test_sessions (id,user_id,test_id,started_at,is_done,created_at,updated_at)' +
      ' SELECT ?,?,?,?,0,?,? WHERE EXISTS (SELECT 1 FROM test_question WHERE test_id=?) ON CONFLICT(user_id,test_id) DO NOTHING',
    sessionId,
    actor.id,
    testId,
    now,
    now,
    now,
    testId,
  ).run();
  const session = await query(
    db,
    sessionSelect + ' WHERE s.test_id=? AND s.user_id=?',
    testId,
    actor.id,
  ).first<Session>();
  requireCondition(session, 409, 'Quiz chưa có câu hỏi.');
  return json(
    {
      id: session.sessionId,
      userId: actor.id,
      testId,
      startedAt: session.startedAt,
      submittedAt: session.submittedAt,
      questions: session.isDone ? [] : studentQuestions(await questions(db, testId)),
    },
    create.meta.changes ? 201 : 200,
  );
}

export async function sessionResult(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  id: string,
  action: string,
) {
  permission(actor, action === 'submission' ? MANAGE_TESTS : ACCESS_TESTS);
  let session = await query(db, sessionSelect + ' WHERE s.id=?', id).first<Session>();
  requireCondition(session, 404, 'Không tìm thấy lượt làm bài.');
  if (action === 'submission') {
    courseOwner(await testCourse(db, session.testId, actor), actor);
    requireCondition(session.isDone, 404, 'Quiz chưa nộp.');
    return json({
      displayName: session.displayName,
      result: result(session),
      questionResults: JSON.parse(session.questionResults ?? 'null'),
    });
  }
  requireCondition(session.userId === actor.id, 403, 'Bạn không có quyền xem lượt làm bài này.');
  if (action === 'submit' && !session.isDone) {
    requireCondition(
      await canStudy(db, await testCourse(db, session.testId, actor), actor),
      403,
      'Bạn chưa được cấp quyền học.',
    );
    const scored = await score(request, await questions(db, session.testId));
    const now = timestamp();
    await query(
      db,
      'UPDATE test_sessions SET submitted_at=?,is_done=1,score=?,correct_count=?,total_questions=?,updated_at=?,question_results=?' +
        ' WHERE id=? AND user_id=? AND is_done=0',
      now,
      scored.score,
      scored.correctCount,
      scored.totalQuestions,
      now,
      JSON.stringify(scored.questionResults),
      id,
      actor.id,
    ).run();
    session = await query(db, sessionSelect + ' WHERE s.id=?', id).first<Session>();
  }
  requireCondition(session?.isDone, 404, 'Quiz chưa nộp.');
  return json(result(session));
}

export async function mySessions(db: D1Database, url: URL, actor: Actor | null, testId?: string) {
  permission(actor, ACCESS_TESTS);
  const select =
    'SELECT s.id AS sessionId,s.test_id AS testId,l.title AS testTitle,c.title AS courseTitle,c.id AS courseId,' +
    's.score,s.correct_count AS correctCount,s.total_questions AS totalQuestions,s.submitted_at AS submittedAt' +
    ' FROM test_sessions s JOIN lesson_tests t ON t.id=s.test_id JOIN lessons l ON l.id=t.id JOIN courses c ON c.id=t.course_id WHERE s.user_id=? AND s.is_done=1';
  if (testId)
    return json((await query(db, select + ' AND s.test_id=?', actor.id, testId).all()).results);
  const size = Number(url.searchParams.get('size') ?? 20);
  const number = Number(url.searchParams.get('page') ?? 0);
  requireCondition(
    Number.isInteger(size) &&
      size >= 1 &&
      size <= 100 &&
      Number.isInteger(number) &&
      number >= 0 &&
      number <= 100000,
    400,
    'Tham số phân trang không hợp lệ.',
  );
  const [count, rows] = await db.batch<Record<string, unknown>>([
    query(
      db,
      'SELECT count(*) AS count FROM test_sessions WHERE user_id=? AND is_done=1',
      actor.id,
    ),
    query(
      db,
      select + ' ORDER BY julianday(s.submitted_at) DESC,s.id DESC LIMIT ? OFFSET ?',
      actor.id,
      size,
      number * size,
    ),
  ]);
  const totalElements = Number(count.results[0].count);
  return json({
    content: rows.results,
    totalElements,
    totalPages: Math.ceil(totalElements / size),
    number,
    size,
  });
}
