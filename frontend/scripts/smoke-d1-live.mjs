import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const base = 'http://127.0.0.1:8789';
const tab = randomUUID();
const actors = ['teacher', 'student', 'admin', 'studentB'].map((name, index) => ({
  name,
  id: '9000' + Date.now().toString() + index,
  role: name === 'studentB' ? 'student' : name,
  token: randomBytes(32).toString('base64url'),
}));
const [teacher, student, admin, other] = actors;
if (process.argv[2] === 'seed') {
  const now = new Date().toISOString();
  for (const { name, id, role, token } of actors) {
    const hash = createHash('sha256').update(token).digest('base64url');
    console.log(
      "INSERT INTO users (id,email,display_name,username,created_at,updated_at) VALUES ('" +
        id +
        "','" +
        id +
        '@example.invalid' +
        "','" +
        name +
        "','user_" +
        id +
        "','" +
        now +
        "','" +
        now +
        "');",
    );
    console.log(
      "INSERT INTO user_role VALUES ('" + id + "','" + role + "','" + now + "','" + now + "');",
    );
    console.log("INSERT INTO browser_sessions VALUES ('" + hash + "',unixepoch()+3600);");
    console.log("INSERT INTO tab_sessions VALUES ('" + hash + "','','" + id + "');");
    if (name === 'student') {
      const second = randomBytes(32).toString('base64url');
      const secondHash = createHash('sha256').update(second).digest('base64url');
      console.log("INSERT INTO browser_sessions VALUES ('" + secondHash + "',unixepoch()+3600);");
      console.log("INSERT INTO tab_sessions VALUES ('" + secondHash + "','','" + id + "');");
      console.log('-- second ' + id + ' ' + second);
    }
    console.log('-- ' + name + ' ' + id + ' ' + token);
  }
  process.exit();
}

const fixture = readFileSync(join('.wrangler', 'd1-live-fixture.sql'), 'utf8');
function actorFor(name) {
  const data = fixture.match(new RegExp('^-- ' + name + ' (\\d+) ([\\w-]{43})', 'm'));
  return { id: data[1], token: data[2] };
}
const t = actorFor('teacher');
const s = actorFor('student');
const s2 = actorFor('second');
const a = actorFor('admin');
const b = actorFor('studentB');
async function call(
  path,
  { actor, body, method = 'GET', status = 200, tabId = tab, origin = base } = {},
) {
  const headers = { Origin: origin, 'X-GHT-Tab': tabId };
  if (actor) headers.Cookie = '__Host-ght=' + actor.token;
  if (body !== undefined && !(body instanceof FormData))
    headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {
    method,
    headers,
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  const text = await response.text();
  assert.equal(response.status, status, method + ' ' + path + ' returned ' + text);
  return response.headers.get('content-type')?.startsWith('application/json')
    ? JSON.parse(text)
    : text;
}
const guest = await call('/api/courses');
assert.ok(guest.totalElements >= 12);
assert.ok(guest.content.every((course) => !('email' in course.author)));
assert.equal((await call('/api/users/me', { status: 401 })).authenticated, false);
assert.equal((await call('/api/users/me', { actor: t })).id, t.id);
assert.equal((await call('/api/users/me', { actor: s })).id, s.id);
assert.equal((await call('/api/users/me', { actor: s2 })).id, s.id);
await call('/api/admin/overview', { actor: s, status: 403 });
assert.ok((await call('/api/admin/overview', { actor: a })).users >= 4);
const activity = await call(
  '/api/admin/activity?from=2026-11-01&to=2026-11-02&excludeSimulated=true',
  { actor: a },
);
assert.equal(activity.daily.length, 2);
await call('/api/admin/users/' + b.id + '/role', {
  actor: a,
  method: 'PUT',
  body: { role: 'teacher' },
  status: 204,
});
assert.ok((await call('/api/users/me', { actor: b })).roles.includes('teacher'));
await call('/api/admin/users/' + b.id + '/role', {
  actor: a,
  method: 'PUT',
  body: { role: 'student' },
  status: 204,
});
await call('/api/courses', { actor: s, method: 'POST', body: { title: 'Forbidden' }, status: 403 });
const course = await call('/api/courses', {
  actor: t,
  method: 'POST',
  body: { title: 'Kiểm thử D1' },
  status: 201,
});
const path = '/api/courses/' + course.id;
assert.equal(course.isPublished, false);
await call(path, { status: 404 });
const createModule = async (title) =>
  call(path + '/modules', { actor: t, method: 'POST', body: { title }, status: 201 });
const first = await createModule('Chương 1');
const second = await createModule('Chương 2');
await call('/api/modules/' + second.id + '/order', {
  actor: t,
  method: 'PATCH',
  body: { direction: 'up' },
  status: 204,
});
assert.equal((await call(path + '/modules', { actor: t }))[0].id, second.id);
const read = await call('/api/modules/' + first.id + '/lessons', {
  actor: t,
  method: 'POST',
  body: { title: 'Đọc và làm', type: 'blog' },
  status: 201,
});
const learn = '/api/lessons/' + read.id;
await call(learn + '/blog', {
  actor: t,
  method: 'PUT',
  body: { content: 'Bài đọc.' },
  status: 204,
});
await call(learn, {
  actor: t,
  method: 'PUT',
  body: { title: 'Đọc và làm', acceptsPracticeSubmission: true },
});
const quiz = await call('/api/modules/' + first.id + '/lessons', {
  actor: t,
  method: 'POST',
  body: { title: 'Quiz', type: 'test' },
  status: 201,
});
const quizPath = '/api/tests/' + quiz.id;
const question = await call(quizPath + '/questions', {
  actor: t,
  method: 'POST',
  body: { statement: 'Chọn đáp án', choices: ['A', 'B'], correctChoice: 1 },
  status: 201,
});
await call(path, {
  actor: t,
  method: 'PATCH',
  body: {
    isPublished: true,
    requiresApproval: true,
    suggestedLevel: 'beginner',
    estimatedMinutes: 30,
  },
});
await call(path + '/modules', { actor: s, status: 403 });
await call('/api/practice-quizzes/' + quiz.id, { status: 404 });
await call(path + '/access-requests', {
  actor: s,
  method: 'POST',
  origin: 'https://example.invalid',
  status: 403,
});
await call(path + '/access-requests', { actor: s, method: 'POST', status: 201 });
assert.equal((await call('/api/courses/pending-access-requests', { actor: t }))[0].pending, 1);
await call(path + '/access-requests/' + s.id + '/approve', {
  actor: b,
  method: 'POST',
  status: 403,
});
await call(path + '/access-requests/' + s.id + '/approve', {
  actor: t,
  method: 'POST',
  status: 201,
});
assert.equal((await call(path + '/access-status', { actor: s })).status, 'enrolled');
assert.equal((await call(learn, { actor: s })).blog.content, 'Bài đọc.');
await call(learn + '/complete?completed=true', { actor: s, method: 'PUT', status: 204 });
assert.deepEqual(await call(path + '/progress', { actor: s2 }), {
  totalLessons: 1,
  completedLessons: 1,
  percent: 100,
});
assert.ok((await call(path + '/report', { actor: t })).learners[0].lessonIds.includes(read.id));
assert.equal((await call(quizPath + '/questions', { actor: s }))[0].correctChoice, undefined);
const session = await call(quizPath + '/sessions', { actor: s, method: 'POST', status: 201 });
await call('/api/sessions/' + session.id + '/submit', {
  actor: s2,
  method: 'POST',
  body: { answers: { [question.id]: 1 } },
});
assert.equal((await call('/api/sessions/' + session.id + '/result', { actor: s })).score, 100);
await call('/api/sessions/' + session.id + '/result', { actor: b, status: 403 });
assert.equal(
  (await call('/api/sessions/' + session.id + '/submission', { actor: t })).questionResults[0]
    .correctChoice,
  1,
);
await call(learn + '/practice/deadline', {
  actor: t,
  method: 'PUT',
  body: { dueAt: '2027-01-01T06:00:00.000Z' },
  status: 204,
});
await call(learn + '/practice', {
  actor: s,
  method: 'PUT',
  body: { text: 'Bài làm' },
  status: 204,
});
assert.equal((await call(path + '/pending-practice', { actor: t })).length, 1);
const [work] = await call(learn + '/practice', { actor: t });
await call(learn + '/practice/' + s.id + '/feedback', {
  actor: t,
  method: 'PUT',
  body: { text: 'Đạt', submittedAt: work.submittedAt },
  status: 204,
});
assert.equal((await call(learn + '/practice', { actor: s2 }))[0].feedback, 'Đạt');
assert.equal((await call(path + '/pending-practice', { actor: t })).length, 0);
const announcement = await call(path + '/announcements', {
  actor: t,
  method: 'POST',
  body: { title: 'Thông báo mới', content: 'Nội dung' },
  status: 201,
});
assert.ok(
  (await call('/api/notifications', { actor: s })).items.some(
    ({ announcementId, kind }) => announcementId === announcement.id && kind === 'ANNOUNCEMENT',
  ),
);
const file = new FormData();
file.set('file', new Blob(['only enrolled users can read this']), 'lesson.txt');
const upload = await call('/api/files/upload', {
  actor: t,
  method: 'POST',
  body: file,
  status: 201,
});
await call(learn + '/resources', {
  actor: t,
  method: 'POST',
  body: { fileId: upload.id },
  status: 204,
});
await call(upload.url, { actor: b, status: 403 });
assert.equal(await call(upload.url, { actor: s2 }), 'only enrolled users can read this');
await call('/api/logout', { actor: s, method: 'POST' });
await call('/api/users/me', { actor: s, status: 401 });
assert.equal((await call('/api/users/me', { actor: s2 })).id, s.id);
console.log(
  'D1: catalog, isolation, two devices, quizzes, practice, notifications, uploads and admin passed.',
);
