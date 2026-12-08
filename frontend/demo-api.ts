import { extractEmbed } from './src/lib/lesson-video';
import { spendingCsv } from './demo-courses';
import { sampleCatalog } from './sample-catalog';
import sampleLearners from './sample-learners.json';
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import type { AccessStatus, CourseDto, LessonDetailDto, ModuleDto } from './src/types/course';
import type { FileDto } from './src/types/file';
import type { TestQuestionDto, TestSessionSummaryDto } from './src/types/question';
import type { AnnouncementDto, NotificationDto } from './src/types/notification';
import type { PageResponse } from './src/types/api';

interface DemoModule extends Omit<ModuleDto, 'lessons'> {
  lessons: LessonDetailDto[];
}

interface QuizResult {
  score: number;
  correctCount: number;
  totalQuestions: number;
  submittedAt: string;
}

const stamp = () => {
  const now = new Date().toISOString();
  return { createdAt: now, updatedAt: now };
};

const foldSearch = (text: string) =>
  text
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replaceAll('đ', 'd');

class DemoError extends Error {
  status: number;

  constructor(status: number) {
    super('Yêu cầu demo không hợp lệ.');
    this.status = status;
  }
}

function check(condition: unknown, status: number): asserts condition {
  if (!condition) throw new DemoError(status);
}

async function readBytes(request: Request, limit: number) {
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  if (reader) {
    try {
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        length += part.value.byteLength;
        if (length > limit) {
          void reader.cancel().catch(() => undefined);
          throw new DemoError(413);
        }
        chunks.push(part.value);
      }
    } finally {
      reader.releaseLock();
    }
  }
  return Buffer.concat(chunks, length);
}

async function readBody<T>(request: Request): Promise<T> {
  const body = await readBytes(request, 256_000);
  try {
    return JSON.parse(body.toString('utf8')) as T;
  } catch {
    throw new DemoError(400);
  }
}

interface DemoFile {
  metadata: FileDto;
  bytes: Uint8Array;
}

async function readUpload(request: Request, thumbnail: boolean, cap: number): Promise<DemoFile> {
  const contentType = request.headers.get('content-type');
  check(contentType?.startsWith('multipart/form-data;'), 415);
  const maxBytes = Math.min(cap, (thumbnail ? 5 : 50) * 1024 * 1024);
  const bytesIn = await readBytes(request, maxBytes + 64 * 1024);
  const body = await new Response(new Uint8Array(bytesIn), {
    headers: { 'Content-Type': contentType as string },
  })
    .formData()
    .catch(() => {
      throw new DemoError(400);
    });
  const file = body.get('file');
  check(file && typeof file !== 'string' && file.size, 400);
  check(file.size <= maxBytes, 413);
  const ext = file.name.split('.').at(-1)?.toLowerCase();
  const bytes = Buffer.from(await file.arrayBuffer());
  const start = bytes.toString('ascii', 0, 12);
  const signatures: Record<string, [string, boolean]> = {
    png: ['image/png', bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))],
    jpg: ['image/jpeg', bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))],
    jpeg: ['image/jpeg', bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))],
    gif: ['image/gif', /^(GIF87a|GIF89a)/.test(start)],
    webp: ['image/webp', /^RIFF....WEBP/s.test(start)],
    pdf: ['application/pdf', start.startsWith('%PDF-')],
    zip: ['application/zip', start.startsWith('PK')],
    txt: ['text/plain', !bytes.includes(0)],
  };
  const spec = ext && Object.hasOwn(signatures, ext) ? signatures[ext] : undefined;
  check(spec?.[1] && (!thumbnail || spec[0].startsWith('image/')), 415);
  const id = randomUUID();
  return {
    bytes,
    metadata: {
      id,
      filename: file.name,
      originalName: file.name,
      url: '/api/files/serve/' + id,
      mimeType: spec[0],
      sizeBytes: String(file.size),
    },
  };
}

function page<T>(items: T[], params: URLSearchParams): PageResponse<T> {
  const number = Math.max(0, Math.trunc(Number(params.get('page'))) || 0);
  const size = Math.max(1, Math.min(100, Math.trunc(Number(params.get('size'))) || 20));
  const content = items.slice(number * size, (number + 1) * size);
  const totalPages = Math.ceil(items.length / size);
  return {
    content,
    number,
    size,
    totalPages,
    totalElements: items.length,
    first: number === 0,
    last: number + 1 >= totalPages,
    empty: !content.length,
  };
}

function move<T extends { id: string; order: number }>(items: T[], id: string, direction: string) {
  check(direction === 'up' || direction === 'down', 400);
  const index = items.findIndex((item) => item.id === id);
  const target = index + (direction === 'up' ? -1 : 1);
  if (!items[target]) return;
  [items[index], items[target]] = [items[target], items[index]];
  items.forEach((item, order) => (item.order = order));
}

export function createDemoApi({ hosted = false } = {}) {
  const teacher = {
    id: 'demo-teacher',
    displayName: 'Giảng viên mẫu',
    avatarUrl: null,
    email: 'teacher@example.org',
    username: 'giang_vien_mau',
  };
  const student = {
    id: 'demo-student',
    displayName: 'Học viên mẫu',
    avatarUrl: null,
    email: 'student@example.org',
    username: 'hoc_vien_mau',
  };
  const admin = {
    id: 'demo-admin',
    displayName: 'Quản trị mẫu',
    email: 'admin@example.org',
    username: 'quan_tri_mau',
    avatarUrl: null,
  };
  const sampleStudents = sampleLearners.map(({ name: displayName }, index) => ({
    id: 'sample-' + index,
    displayName,
    username: 'hoc_vien_' + (index + 1),
    avatarUrl: null,
    email: 'learner-' + (index + 1) + '@gochoctap.invalid',
    roles: ['student'],
  }));
  const fixedUsers = [
    { user: admin, role: 'admin' },
    { user: teacher, role: 'teacher' },
    { user: student, role: 'student' },
  ];
  const audit: {
    id: string;
    actor: string;
    target: string;
    before: string;
    after: string;
    at: string;
  }[] = [];
  const courses: CourseDto[] = [];
  const modules: DemoModule[] = [];
  const questions = new Map<string, TestQuestionDto[]>();
  const enrollment = new Map<string, AccessStatus>();
  const requestDates = new Map<string, string>();
  const completed = new Map<string, string>();
  const announcements = new Map<string, AnnouncementDto[]>();
  const inbox: NotificationDto[] = [];
  const practice = new Map<
    string,
    {
      userId: string;
      name: string;
      work: string;
      feedback: string | null;
      submittedAt: string;
      reviewedAt: string | null;
    }
  >();
  const pendingLessonReminders = new Set<string>();

  function notify(
    course: CourseDto,
    kind: NotificationDto['kind'],
    message: string,
    lessonId: string | null = null,
    announcementId: string | null = null,
  ) {
    if (
      kind !== 'APPROVED' &&
      kind !== 'REJECTED' &&
      (!course.isPublished ||
        (course.requiresApproval
          ? enrollment.get(course.id) !== 'enrolled'
          : !getCourseLessons(course.id).some(
              ({ id }) => completed.has(id) || sessions.get(id)?.result || practice.has(id),
            )))
    )
      return;
    inbox.unshift({
      id: randomUUID(),
      courseId: course.id,
      lessonId,
      announcementId,
      kind,
      message,
      createdAt: stamp().createdAt,
      readAt: null,
    });
  }

  function notifyNewLesson(course: CourseDto, lesson: LessonDetailDto) {
    if (course.isPublished && pendingLessonReminders.delete(lesson.id)) {
      notify(course, 'LESSON', lesson.title, lesson.id);
    }
  }

  const sessions = new Map<
    string,
    {
      startedAt: string;
      result?: QuizResult;
      questionResults?: {
        statement: string;
        choices: string[];
        selectedChoice: number | null;
        correctChoice: number;
      }[];
    }
  >();

  sampleCatalog.forEach((item, index) => {
    const courseId = 'demo-course-' + item.position;
    courses.push({
      id: courseId,
      title: item.title,
      description: item.description,
      isPublished: true,
      requiresApproval: item.requiresApproval,
      shortTitle: item.shortTitle,
      sampleCatalogPosition: item.position,
      learningObjectives: item.objectives.join('\n'),
      ...(['Quản lý chi tiêu bằng bảng tính', 'Làm quen với HTML và trang web'].includes(
        item.title,
      ) && {
        suggestedLevel: 'beginner' as const,
        estimatedMinutes: item.title === 'Quản lý chi tiêu bằng bảng tính' ? 90 : 120,
      }),
      author: teacher,
      ...stamp(),
    });
    item.modules.forEach((chapter, order) => {
      const moduleId = courseId + '-chapter-' + (order + 1);
      const lessons: LessonDetailDto[] = chapter.lessons.map(
        ({ title, content, acceptsPracticeSubmission }, order) => ({
          id:
            index === 0 && chapter === item.modules[1] && order === 0
              ? courseId + '-chapter-1-lesson-3'
              : moduleId + '-lesson-' + (order + 1),
          title,
          type: 'blog',
          acceptsPracticeSubmission,
          ...(title === 'Tạo bảng chi tiêu một tuần' && {
            selfChecks: [
              {
                prompt: 'Khi nhập số tiền vào bảng tính, nên nhập như thế nào?',
                options: [
                  '360000 dưới dạng số',
                  '360.000 đồng dưới dạng chữ',
                  'Gộp số tiền và tên khoản chi trong một ô',
                ],
                correct: 0,
                explanation:
                  'Nhập dưới dạng số để SUM và SUMIF tính được. Dùng định dạng tiền tệ để hiển thị đơn vị.',
              },
              {
                prompt: 'Ăn uống 360.000 đồng trên tổng chi 1.200.000 đồng chiếm bao nhiêu?',
                options: ['25%', '30%', '36%'],
                correct: 1,
                explanation: 'Chia 360.000 cho 1.200.000 rồi đổi sang phần trăm. Kết quả là 30%.',
              },
            ],
          }),
          order,
          moduleId,
          blog: { content },
          ...stamp(),
        }),
      );
      if (order === item.modules.length - 1) {
        const id = courseId + '-quiz';
        lessons.push({
          id,
          title: 'Quiz cuối khóa',
          type: 'test',
          order: lessons.length,
          moduleId,
          test: { statement: 'Chọn một đáp án đúng cho mỗi câu hỏi.' },
          ...stamp(),
        });
        questions.set(
          id,
          item.questions.map((question, order) => ({
            ...question,
            id: id + '-question-' + (order + 1),
            order,
          })),
        );
      }
      modules.push({ id: moduleId, courseId, title: chapter.title, order, lessons, ...stamp() });
    });
  });

  const workshops = courses
    .filter(({ id }) => id === 'demo-course-1' || id === 'demo-course-12')
    .map((course) => ({
      course: { ...course },
      module: modules.filter(({ courseId }) => courseId === course.id).at(-1)!,
    }));

  const getCourse = (id: string) => {
    const course = courses.find((item) => item.id === id);
    check(course, 404);
    return course;
  };

  const getModule = (id: string) => {
    const module = modules.find((item) => item.id === id);
    check(module, 404);
    return module;
  };

  const getLesson = (id: string) => {
    for (const module of modules) {
      const lesson = module.lessons.find((item) => item.id === id);
      if (lesson) return { lesson, module };
    }
    throw new DemoError(404);
  };

  const getMyResults = () =>
    [...sessions]
      .flatMap(([testId, session]) => {
        if (!session.result || !questions.has(testId)) return [];
        const { lesson, module } = getLesson(testId);
        return [
          {
            ...session.result,
            sessionId: testId,
            testId,
            testTitle: lesson.title,
            courseTitle: getCourse(module.courseId).title,
            courseId: module.courseId,
          },
        ];
      })
      .reverse();

  const uploads = new Map<string, DemoFile>();
  const thumbnails = new Map<string, DemoFile>();
  const attachments = new Map<string, { course: CourseDto; ids: Set<string> }>();
  const csv = Buffer.from(spendingCsv);
  const sampleFile: FileDto = {
    id: 'demo-spending-csv',
    filename: 'bang-chi-tieu-mau.csv',
    originalName: 'bang-chi-tieu-mau.csv',
    url: '/api/files/serve/demo-spending-csv',
    mimeType: 'text/csv; charset=utf-8',
    sizeBytes: String(csv.length),
  };
  uploads.set(sampleFile.id, { metadata: sampleFile, bytes: csv });
  attachments.set('lessons/demo-course-1-chapter-1-lesson-1', {
    course: getCourse('demo-course-1'),
    ids: new Set([sampleFile.id]),
  });

  const exampleActivity = sampleLearners.map(
    ({ course, completed, correct, daysAgo }, userIndex) => {
      const courseId = 'demo-course-' + course;
      const lessons = getCourseLessons(courseId).filter(({ type }) => type !== 'test');
      return {
        userIndex,
        courseId,
        correct,
        daysAgo,
        enrolled: getCourse(courseId).requiresApproval,
        lessonIds: lessons.slice(0, completed).map(({ id }) => id),
      };
    },
  );

  function sampleActivityDate(courseId: string, daysAgo: number | null) {
    const course = courses.find(({ id }) => id === courseId);
    return daysAgo === null || !course
      ? null
      : new Date(Date.parse(course.createdAt) - daysAgo * 86400000).toISOString();
  }

  function getCourseLessons(courseId: string) {
    return modules
      .filter((module) => module.courseId === courseId)
      .flatMap(({ lessons }) => lessons);
  }

  function sampleSubmissions() {
    return exampleActivity.flatMap(({ userIndex, courseId, correct, daysAgo }) => {
      const quiz = getCourseLessons(courseId).find(
        ({ id, type }) => type === 'test' && id === courseId + '-quiz',
      );
      const at = sampleActivityDate(courseId, daysAgo);
      const quizQuestions = questions.get(quiz?.id ?? '');
      if (!quiz || correct === null || !at || !quizQuestions?.length) return [];
      const profile = sampleStudents[userIndex];
      const totalQuestions = quizQuestions.length;
      const correctCount = Math.min(correct, totalQuestions);
      return [
        {
          id: quiz.id + '-' + profile.id,
          testId: quiz.id,
          profile,
          result: {
            score: (correctCount * 100) / totalQuestions,
            correctCount,
            totalQuestions,
            submittedAt: at,
          },
          startedAt: new Date(Date.parse(at) - 180000).toISOString(),
          questionResults: quizQuestions.map(({ statement, choices, correctChoice }, index) => ({
            statement,
            choices,
            correctChoice,
            selectedChoice:
              index < correctCount ? correctChoice : (correctChoice + 1) % choices.length,
          })),
        },
      ];
    });
  }

  function courseReport(course: CourseDto) {
    const lessons = getCourseLessons(course.id);
    const reading = lessons.filter(({ type }) => type !== 'test');
    const quiz = lessons.find(({ type }) => type === 'test');
    const held = quiz ? sessions.get(quiz.id)?.result : undefined;
    const lessonIds = reading.filter(({ id }) => completed.has(id)).map(({ id }) => id);
    const latest = [...completed].filter(([id]) => lessonIds.includes(id)).map(([, at]) => at);
    if (held) latest.push(held.submittedAt);
    for (const { id } of lessons) {
      const submission = practice.get(id);
      if (submission) latest.push(submission.submittedAt);
    }
    const lastActivity = latest.sort().at(-1);
    const sampleScores = new Map(
      sampleSubmissions()
        .filter(({ testId }) => testId === quiz?.id)
        .map(({ profile, result }) => [profile.id, result.score]),
    );
    const learners = exampleActivity
      .filter(
        ({ courseId, enrolled, daysAgo }) =>
          courseId === course.id &&
          (course.requiresApproval ? enrolled : enrolled || daysAgo !== null),
      )
      .map(({ userIndex, lessonIds: ids, daysAgo }) => ({
        id: sampleStudents[userIndex].id,
        name: sampleStudents[userIndex].displayName,
        lessonIds: ids.filter((id) => reading.some((lesson) => lesson.id === id)),
        score: sampleScores.get(sampleStudents[userIndex].id) ?? null,
        lastActivity: sampleActivityDate(course.id, daysAgo),
        simulated: true,
      }));
    if (enrollment.get(course.id) === 'enrolled' || (!course.requiresApproval && lastActivity)) {
      learners.push({
        id: student.id,
        name: student.displayName,
        lessonIds,
        score: held?.score ?? null,
        lastActivity: lastActivity ?? null,
        simulated: false,
      });
    }
    return {
      course,
      pending: Number(course.requiresApproval && enrollment.get(course.id) === 'requested'),
      lessons: reading.map(({ id, title }) => ({
        id,
        title,
        count: learners.filter((learner) => learner.lessonIds.includes(id)).length,
      })),
      learners,
      quizId: quiz?.id ?? null,
    };
  }

  const linked = (fileId: string) => [...attachments.values()].some(({ ids }) => ids.has(fileId));

  async function handle(request: Request) {
    const url = new URL(request.url);
    const [, , resource, id, action, key, operation] = url.pathname.split('/');
    const method = request.method;
    const cookie = request.headers.get('cookie') ?? '';
    const browserRole = cookie.match(
      /(?:^|;\s*)gochoctap_demo=(student|teacher|admin)(?:;|$)/,
    )?.[1];
    const candidate = request.headers.get('X-GHT-Tab') ?? url.searchParams.get('ght_tab');
    const tab = candidate && /^[0-9a-f-]{36}$/.test(candidate) ? candidate : null;
    const tabCookie = tab && 'gochoctap_demo_' + tab;
    const tabRole = tabCookie
      ? cookie.match(
          new RegExp('(?:^|;\\s*)' + tabCookie + '=(student|teacher|admin|guest)(?:;|$)'),
        )?.[1]
      : undefined;
    const activeRole = tabRole ?? browserRole;
    const role = activeRole === 'guest' ? undefined : activeRole;
    const user = fixedUsers.find((entry) => entry.role === role)?.user;
    const isTeacher = role === 'teacher';
    const permissions = isTeacher ? '18' : role === 'admin' ? '1' : '36';
    const reply = (data: unknown, status = 200) =>
      Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
    const roleCookie = (value: string, name = 'gochoctap_demo') =>
      name +
      '=' +
      value +
      '; Path=/; HttpOnly; SameSite=Lax' +
      (url.protocol === 'https:' ? '; Secure' : '');
    const requireUser = () => check(user, 401);
    const requireTeacher = () => {
      requireUser();
      check(isTeacher, 403);
    };
    const requireStudent = () => {
      requireUser();
      check(role === 'student', 403);
    };
    const canReadCourse = (course: CourseDto) =>
      isTeacher ||
      (course.isPublished &&
        (!course.requiresApproval ||
          (role === 'student' && enrollment.get(course.id) === 'enrolled')));
    const requireCourseAccess = (course: CourseDto) =>
      check(canReadCourse(course), user ? 403 : 401);

    const sendFile = ({ metadata, bytes }: DemoFile, inline: boolean) => {
      const filename = encodeURIComponent(metadata.originalName).replace(
        /['()*]/g,
        (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase(),
      );
      return new Response(new Uint8Array(bytes), {
        headers: {
          'Content-Type': metadata.mimeType,
          'Content-Length': String(bytes.length),
          'Content-Disposition':
            (inline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + filename,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "sandbox; default-src 'none'",
        },
      });
    };

    if (resource === 'demo-login' && method === 'POST') {
      check(id === 'student' || id === 'teacher' || id === 'admin', 400);
      const redirect = URL.parse(url.searchParams.get('redirect') ?? '/', url.origin);
      const studentHome =
        redirect?.origin === url.origin && /^\/courses(?:\/|$)/.test(redirect.pathname)
          ? redirect.pathname + redirect.search + redirect.hash
          : '/dashboard';
      const response = new Response(null, {
        status: 303,
        headers: {
          Location: id === 'teacher' ? '/instructor' : id === 'admin' ? '/admin' : studentHome,
          'Set-Cookie': roleCookie(id),
          'Cache-Control': 'no-store',
        },
      });
      if (tabCookie) response.headers.append('Set-Cookie', roleCookie(id, tabCookie));
      return response;
    }
    if (resource === 'users' && id === 'me' && method === 'GET') {
      const response = reply(
        user
          ? { ...user, authenticated: true, roles: [role], permissions }
          : { authenticated: false },
      );
      if (tabCookie && !tabRole) {
        response.headers.append('Set-Cookie', roleCookie(browserRole ?? 'guest', tabCookie));
      }
      return response;
    }
    if (resource === 'users' && id === 'me' && method === 'PATCH') {
      check(user, 401);
      const body = await readBody<{ displayName?: string; username?: string }>(request);
      const displayName =
        typeof body.displayName === 'string' ? body.displayName.trim() : user.displayName;
      const username =
        typeof body.username === 'string' ? body.username.toLowerCase() : user.username;
      check(displayName.length >= 2 && displayName.length <= 100, 400);
      check(/^[a-z0-9_]{3,30}$/.test(username), 400);
      check(
        ![...fixedUsers.map((entry) => entry.user), ...sampleStudents].some(
          (profile) => profile.id !== user.id && profile.username === username,
        ),
        409,
      );
      user.displayName = displayName;
      user.username = username;
      return reply({
        ...user,
        authenticated: true,
        roles: [role],
        permissions,
      });
    }
    if (resource === 'admin') {
      requireUser();
      check(role === 'admin', 403);
      const people = [
        ...fixedUsers.map(({ user, role }) => ({
          ...user,
          roles: [role],
          lastAdministrator: role === 'admin',
          roleLocked: true,
        })),
        ...sampleStudents.map((profile) => ({ ...profile, lastAdministrator: false })),
      ];
      if (id === 'users' && !action && method === 'GET')
        return reply(page(people, url.searchParams));
      if (id === 'users' && key === 'role' && method === 'PUT') {
        const target = sampleStudents.find((profile) => profile.id === action);
        check(target, 403);
        const { role: next } = await readBody<{ role: string }>(request);
        check(['student', 'teacher', 'admin'].includes(next), 400);
        const [before] = target.roles;
        if (next !== before) {
          target.roles = [next];
          audit.unshift({
            id: randomUUID(),
            actor: admin.displayName,
            target: target.displayName,
            before,
            after: next,
            at: stamp().createdAt,
          });
        }
        return reply(null);
      }
      if (id === 'activity' && method === 'GET') {
        const from = url.searchParams.get('from') ?? '';
        const to = url.searchParams.get('to') ?? '';
        const pattern = /^\d{4}-\d{2}-\d{2}$/;
        const start = Date.parse(from);
        const end = Date.parse(to);
        check(
          pattern.test(from) && pattern.test(to) && end >= start && end - start <= 365 * 86400000,
          400,
        );
        const includeExamples = url.searchParams.get('excludeSimulated') !== 'true';
        const events = [
          ...(includeExamples
            ? exampleActivity.flatMap(({ userIndex, courseId, lessonIds, correct, daysAgo }) => {
                const at = sampleActivityDate(courseId, daysAgo);
                if (!at) return [];
                return [...lessonIds, ...(correct === null ? [] : [courseId + '-quiz'])].map(
                  () => ({ learner: sampleStudents[userIndex].id, courseId, at }),
                );
              })
            : []),
          ...[...completed].flatMap(([lessonId, at]) => {
            const chapter = modules.find((module) =>
              module.lessons.some(({ id }) => id === lessonId),
            );
            return chapter ? [{ learner: student.id, courseId: chapter.courseId, at }] : [];
          }),
          ...[...practice].flatMap(([lessonId, row]) => {
            const chapter = modules.find((module) =>
              module.lessons.some(({ id }) => id === lessonId),
            );
            return chapter
              ? [{ learner: row.userId, courseId: chapter.courseId, at: row.submittedAt }]
              : [];
          }),
          ...[...sessions].flatMap(([testId, { result }]) => {
            const chapter = modules.find((module) =>
              module.lessons.some(({ id }) => id === testId),
            );
            return chapter && result
              ? [{ learner: student.id, courseId: chapter.courseId, at: result.submittedAt }]
              : [];
          }),
        ];
        const days = new Map<string, Set<string>>();
        for (let at = start; at <= end; at += 86400000) {
          days.set(new Date(at).toISOString().slice(0, 10), new Set());
        }
        const learners = new Set<string>();
        const activeCourses = new Set<string>();
        let actions = 0;
        for (const event of events) {
          const day = new Date(Date.parse(event.at) + 7 * 3600000).toISOString().slice(0, 10);
          const active = days.get(day);
          if (!active) continue;
          active.add(event.learner);
          learners.add(event.learner);
          activeCourses.add(event.courseId);
          actions++;
        }
        return reply({
          learners: learners.size,
          courses: activeCourses.size,
          actions,
          daily: [...days].map(([day, members]) => ({ day, count: members.size })),
        });
      }
      if (id === 'overview' && method === 'GET') {
        const events = [
          ...exampleActivity.flatMap(({ userIndex, courseId, daysAgo }) => {
            const at = sampleActivityDate(courseId, daysAgo);
            return at ? [{ id: sampleStudents[userIndex].id, at }] : [];
          }),
          ...[...completed.values()].map((at) => ({ id: student.id, at })),
          ...[...sessions.values()].flatMap(({ result }) =>
            result ? [{ id: student.id, at: result.submittedAt }] : [],
          ),
        ];
        const weeks = [3, 2, 1, 0].map((offset) => {
          const end = Date.now() - offset * 7 * 86400000;
          const start = end - 7 * 86400000;
          const ids = new Set(
            events
              .filter(({ at }) => {
                const date = Date.parse(at);
                return date >= start && (offset === 0 ? date <= end : date < end);
              })
              .map(({ id }) => id),
          );
          return { offset, count: ids.size };
        });
        return reply({
          users: people.length,
          roles: ['student', 'teacher', 'admin'].map((role) => ({
            role,
            count: people.filter(({ roles }) => roles.includes(role)).length,
          })),
          courses,
          weeks,
          audit,
        });
      }
      throw new DemoError(404);
    }
    if (resource === 'logout' && method === 'POST') {
      const response = reply(null);
      if (tabCookie) response.headers.append('Set-Cookie', roleCookie('guest', tabCookie));
      if (!tabCookie || (role && role === browserRole)) {
        response.headers.append('Set-Cookie', roleCookie('') + '; Max-Age=0');
      }
      return response;
    }

    if (resource === 'push' && id === 'settings' && method === 'GET') {
      requireUser();
      return reply({ publicKey: null, promptAfter: null });
    }
    if (resource === 'notifications') {
      requireUser();
      const items =
        role !== 'student'
          ? []
          : inbox.filter((item) =>
              courses.some(
                (course) =>
                  course.id === item.courseId &&
                  (item.kind === 'APPROVED' ||
                    item.kind === 'REJECTED' ||
                    (course.isPublished &&
                      (!course.requiresApproval || enrollment.get(course.id) === 'enrolled'))),
              ),
            );
      if (method === 'PATCH' && (id === 'read' || action === 'read')) {
        items
          .filter((item) => id === 'read' || item.id === id)
          .forEach((item) => {
            item.readAt ??= stamp().createdAt;
          });
        return reply(null);
      }
      check(method === 'GET', 404);
      const offset = 20 * Math.max(0, Number(url.searchParams.get('page') ?? '0'));
      return reply({
        items: items.slice(offset, offset + 20),
        unread: items.filter((item) => !item.readAt).length,
      });
    }

    if (resource === 'files') {
      if (id === 'upload' && method === 'POST') {
        requireTeacher();
        const file = await readUpload(request, false, hosted ? 128 * 1024 : Infinity);
        uploads.set(file.metadata.id, file);
        return reply(file.metadata, 201);
      }
      if (id === 'serve' && method === 'GET') {
        const file = uploads.get(action);
        check(file, 404);
        check(
          isTeacher ||
            [...attachments.values()].some(
              ({ course, ids }) => ids.has(action) && canReadCourse(course),
            ),
          user ? 403 : 401,
        );
        return sendFile(file, false);
      }
      if (method === 'DELETE') {
        requireTeacher();
        check(uploads.has(id), 404);
        check(!linked(id), 409);
        uploads.delete(id);
        return reply(null);
      }
    }

    if ((resource === 'courses' || resource === 'lessons') && action === 'resources') {
      const course = getCourse(resource === 'courses' ? id : getLesson(id).module.courseId);
      const resourceKey = resource + '/' + id;
      const ids = attachments.get(resourceKey)?.ids ?? new Set<string>();
      if (method === 'GET') {
        requireCourseAccess(course);
        return reply([...ids].map((fileId) => uploads.get(fileId)?.metadata));
      }
      requireTeacher();
      if (method === 'POST') {
        const { fileId } = await readBody<{ fileId: string }>(request);
        check(uploads.has(fileId), 404);
        ids.add(fileId);
        attachments.set(resourceKey, { course, ids });
        return reply(null);
      }
      if (method === 'DELETE') {
        check(ids.delete(key), 404);
        if (!linked(key)) uploads.delete(key);
        return reply(null);
      }
    }

    if (resource === 'courses') {
      if (id === 'pending-access-requests' && !action && method === 'GET') {
        requireTeacher();
        return reply(
          courses
            .filter(
              (course) =>
                course.isPublished &&
                course.requiresApproval &&
                enrollment.get(course.id) === 'requested',
            )
            .map(({ id: courseId, title }) => ({ courseId, title, pending: 1 })),
        );
      }
      if (!id && method === 'GET') {
        const own = url.searchParams.get('own') === 'true';
        const enrolled = url.searchParams.get('enrolled') === 'true';
        if (own) requireTeacher();
        if (enrolled) requireStudent();
        const search = foldSearch(url.searchParams.get('search')?.trim() ?? '');
        const approval = url.searchParams.get('requiresApproval');
        return reply(
          page(
            courses.filter(
              (course) =>
                (own || course.isPublished) &&
                (!enrolled ||
                  (course.requiresApproval
                    ? enrollment.get(course.id) === 'enrolled'
                    : getCourseLessons(course.id).some(
                        ({ id }) =>
                          completed.has(id) || sessions.get(id)?.result || practice.has(id),
                      ))) &&
                (approval === null || String(course.requiresApproval) === approval) &&
                [course.title, course.author.displayName].some((field) =>
                  foldSearch(field).includes(search),
                ),
            ),
            url.searchParams,
          ),
        );
      }
      if (!id && method === 'POST') {
        requireTeacher();
        const { title, description = '' } =
          await readBody<Pick<CourseDto, 'title' | 'description'>>(request);
        const course = {
          id: randomUUID(),
          title,
          description,
          author: teacher,
          isPublished: false,
          requiresApproval: true,
          ...stamp(),
        };
        courses.unshift(course);
        return reply(course, 201);
      }
      const course = getCourse(id);
      if (action === 'pending-practice' && method === 'GET') {
        requireTeacher();
        check(course.author.id === user?.id, 403);
        return reply(
          getCourseLessons(id)
            .flatMap((lesson) => {
              const row = practice.get(lesson.id);
              return lesson.acceptsPracticeSubmission && row && !row.reviewedAt
                ? [
                    {
                      lessonId: lesson.id,
                      lessonTitle: lesson.title,
                      userId: row.userId,
                      name: row.name,
                      submittedAt: row.submittedAt,
                    },
                  ]
                : [];
            })
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
        );
      }
      if (action === 'report' && method === 'GET') {
        requireTeacher();
        check(course.author.id === user?.id, 403);
        return reply(courseReport(course));
      }
      if (action === 'thumbnail') {
        if (method === 'GET') {
          const file = thumbnails.get(id);
          check(file && (course.isPublished || isTeacher), 404);
          return sendFile(file, true);
        }
        requireTeacher();
        if (method === 'PUT') {
          const file = await readUpload(request, true, hosted ? 128 * 1024 : Infinity);
          thumbnails.set(id, file);
          course.thumbnailUrl = '/api/courses/' + id + '/thumbnail?v=' + file.metadata.id;
          return reply({ thumbnailUrl: course.thumbnailUrl });
        }
        if (method === 'DELETE') {
          thumbnails.delete(id);
          course.thumbnailUrl = null;
          return reply(null);
        }
      }
      const chapters = modules.filter((module) => module.courseId === id);
      if (!action && method === 'GET') {
        check(course.isPublished || isTeacher, 404);
        return reply(course);
      }
      if (!action && method === 'PATCH') {
        requireTeacher();
        const {
          title,
          description,
          isPublished,
          requiresApproval,
          suggestedLevel,
          estimatedMinutes,
          learningObjectives,
        } = await readBody<Partial<CourseDto>>(request);
        course.title = title ?? course.title;
        course.description = description ?? course.description;
        course.isPublished = isPublished ?? course.isPublished;
        course.requiresApproval = requiresApproval ?? course.requiresApproval;
        if (suggestedLevel !== undefined) course.suggestedLevel = suggestedLevel || null;
        if (estimatedMinutes !== undefined) course.estimatedMinutes = estimatedMinutes || null;
        if (learningObjectives !== undefined) course.learningObjectives = learningObjectives;
        course.updatedAt = new Date().toISOString();
        return reply(course);
      }
      if (action === 'access-status' && method === 'GET') {
        requireStudent();
        return reply({ status: enrollment.get(id) ?? 'none' });
      }
      if (action === 'access-requests') {
        if (method === 'GET' && !key) {
          requireTeacher();
          return reply(
            course.isPublished && course.requiresApproval && enrollment.get(id) === 'requested'
              ? [
                  {
                    userId: student.id,
                    userDisplayName: student.displayName,
                    courseId: id,
                    requestedAt: requestDates.get(id) ?? course.createdAt,
                  },
                ]
              : [],
          );
        }
        if (method === 'POST' && !key) {
          requireStudent();
          check(course.isPublished, 404);
          check(course.requiresApproval, 409);
          check(!['requested', 'enrolled'].includes(enrollment.get(id) ?? 'none'), 409);
          enrollment.set(id, 'requested');
          requestDates.set(id, stamp().createdAt);
          return reply(null, 201);
        }
        if (
          key === student.id &&
          (method === 'DELETE' || (method === 'POST' && operation === 'approve'))
        ) {
          requireTeacher();
          check(
            course.isPublished && course.requiresApproval && enrollment.get(id) === 'requested',
            404,
          );
          enrollment.set(id, method === 'DELETE' ? 'rejected' : 'enrolled');
          requestDates.delete(id);
          notify(course, method === 'DELETE' ? 'REJECTED' : 'APPROVED', course.title);
          return reply(null);
        }
      }
      if (action === 'announcements') {
        const items = announcements.get(id) ?? [];
        if (method === 'GET') {
          requireUser();
          requireCourseAccess(course);
          if (!key) return reply(page(items, url.searchParams));
          const item = items.find(({ id }) => id === key);
          check(item, 404);
          return reply(item);
        }
        requireTeacher();
        if (method === 'POST' || method === 'PUT') {
          const { title, content } = await readBody<{ title: string; content: string }>(request);
          check(
            title?.trim() && content?.trim() && title.length <= 200 && content.length <= 10000,
            400,
          );
          if (method === 'POST') {
            const item = {
              id: randomUUID(),
              title,
              content,
              courseId: id,
              author: teacher,
              ...stamp(),
            };
            announcements.set(id, [item, ...items]);
            notify(course, 'ANNOUNCEMENT', title, null, item.id);
            return reply(item, 201);
          }
          const item = items.find(({ id }) => id === key);
          check(item, 404);
          Object.assign(item, { title, content, updatedAt: stamp().updatedAt });
          return reply(item);
        }
        if (method === 'DELETE') {
          check(
            items.some(({ id }) => id === key),
            404,
          );
          announcements.set(
            id,
            items.filter(({ id }) => id !== key),
          );
          const index = inbox.findIndex((item) => item.announcementId === key);
          if (index >= 0) inbox.splice(index, 1);
          return reply(null);
        }
      }
      if (action === 'modules' && method === 'GET') {
        requireCourseAccess(course);
        return reply(
          chapters
            .sort((a, b) => a.order - b.order)
            .map((chapter) => ({
              ...chapter,
              lessons: chapter.lessons.map(
                ({ id, title, type, order, moduleId, createdAt, updatedAt }) => ({
                  id,
                  title,
                  type,
                  order,
                  moduleId,
                  createdAt,
                  updatedAt,
                  completed: role === 'student' && completed.has(id),
                }),
              ),
            })),
        );
      }
      if (action === 'modules' && method === 'POST') {
        requireTeacher();
        const { title } = await readBody<{ title: string }>(request);
        const module = {
          id: randomUUID(),
          courseId: id,
          title,
          order: chapters.length,
          lessons: [],
          ...stamp(),
        };
        modules.push(module);
        return reply(module, 201);
      }
      if (action === 'progress' && method === 'GET') {
        requireStudent();
        requireCourseAccess(course);
        const lessons = chapters
          .flatMap((chapter) => chapter.lessons)
          .filter(({ type }) => type !== 'test');
        const totalLessons = lessons.length;
        const completedLessons = lessons.filter((lesson) => completed.has(lesson.id)).length;
        return reply({
          totalLessons,
          completedLessons,
          percent: totalLessons ? Math.floor((completedLessons * 100) / totalLessons) : 0,
        });
      }
    }

    if (resource === 'modules') {
      requireTeacher();
      const module = getModule(id);
      if (!action && method === 'PUT') {
        const { title } = await readBody<{ title: string }>(request);
        module.title = title;
        return reply(module);
      }
      if (!action && method === 'DELETE') {
        module.lessons.forEach((lesson) => questions.delete(lesson.id));
        modules.splice(modules.indexOf(module), 1);
        modules
          .filter((item) => item.courseId === module.courseId && item.order > module.order)
          .forEach((item) => item.order--);
        return reply(null);
      }
      if (action === 'order' && method === 'PATCH') {
        const { direction } = await readBody<{ direction: string }>(request);
        const chapters = modules
          .filter((item) => item.courseId === module.courseId)
          .sort((a, b) => a.order - b.order);
        move(chapters, id, direction);
        return reply(null);
      }
      if (action === 'lessons' && method === 'POST') {
        const { title, type } = await readBody<Pick<LessonDetailDto, 'title' | 'type'>>(request);
        check(type === 'blog' || type === 'video' || type === 'test', 400);
        if (type === 'test') {
          check(
            !modules.some(
              (chapter) =>
                chapter.courseId === module.courseId &&
                chapter.lessons.some((lesson) => lesson.type === 'test'),
            ),
            409,
          );
        }
        const lesson: LessonDetailDto = {
          id: randomUUID(),
          title,
          type,
          order: module.lessons.length,
          moduleId: id,
          ...stamp(),
          ...(type === 'blog' && { blog: { content: '', richText: true } }),
          ...(type === 'video' && { video: { provider: 'youtube', providerValue: '' } }),
          ...(type === 'test' && { test: { statement: '' } }),
        };
        module.lessons.push(lesson);
        pendingLessonReminders.add(lesson.id);
        if (type === 'test') questions.set(lesson.id, []);
        return reply(lesson, 201);
      }
    }

    if (resource === 'lessons') {
      const { lesson, module } = getLesson(id);
      if (action === 'practice') {
        requireUser();
        requireCourseAccess(getCourse(module.courseId));
        check(lesson.acceptsPracticeSubmission, 404);
        check(role === 'student' || isTeacher, 403);
        if (key === 'deadline' && method === 'GET')
          return reply({ dueAt: lesson.practiceDueAt ?? null });
        if (key === 'deadline' && method === 'PUT') {
          requireTeacher();
          const course = getCourse(module.courseId);
          check(course.author.id === user?.id, 403);
          const { dueAt } = await readBody<{ dueAt: string | null }>(request);
          check(
            dueAt === null || (typeof dueAt === 'string' && Number.isFinite(Date.parse(dueAt))),
            400,
          );
          const deadline = dueAt ? new Date(dueAt).toISOString() : null;
          if (deadline !== (lesson.practiceDueAt ?? null)) {
            lesson.practiceDueAt = deadline;
            const date = deadline
              ? new Date(deadline).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
              : null;
            notify(
              course,
              'DEADLINE',
              lesson.title + (date ? ' · Hạn nộp ' + date + ' (UTC+7)' : ' · Đã bỏ hạn nộp'),
              id,
            );
          }
          return reply(null);
        }
        const existing = practice.get(id);
        if (method === 'GET' && !key) {
          return reply(existing ? [{ ...existing, name: student.displayName }] : []);
        }
        check(method === 'PUT', 405);
        const body = await readBody<{ text?: string; submittedAt?: string }>(request);
        const work = typeof body.text === 'string' ? body.text.trim() : '';
        if (isTeacher) {
          check(existing && key === student.id && operation === 'feedback', 404);
          check(existing.submittedAt === body.submittedAt, 409);
          check(work.length > 0 && work.length <= 3000, 400);
          existing.feedback = work;
          existing.reviewedAt = stamp().createdAt;
        } else {
          check(!key && work.length > 0 && work.length <= 6000, 400);
          if (work !== existing?.work)
            practice.set(id, {
              userId: student.id,
              name: student.displayName,
              work,
              feedback: null,
              submittedAt: stamp().createdAt,
              reviewedAt: null,
            });
        }
        return reply(null);
      }
      if (!action && method === 'GET') {
        requireCourseAccess(getCourse(module.courseId));
        return reply({ ...lesson, completed: role === 'student' && completed.has(id) });
      }
      if (action === 'complete' && (method === 'POST' || method === 'PUT')) {
        requireStudent();
        requireCourseAccess(getCourse(module.courseId));
        check(lesson.type !== 'test', 400);
        const marking =
          method === 'PUT' ? url.searchParams.get('completed') === 'true' : !completed.has(id);
        if (!marking) completed.delete(id);
        else if (!completed.has(id)) completed.set(id, stamp().createdAt);
        return reply({ completed: completed.has(id) });
      }
      requireTeacher();
      if (!action && method === 'PUT') {
        const { title, acceptsPracticeSubmission, selfChecks } = await readBody<{
          title: string;
          acceptsPracticeSubmission?: boolean;
          selfChecks?: LessonDetailDto['selfChecks'];
        }>(request);
        lesson.title = title;
        if (lesson.type !== 'test' && Array.isArray(selfChecks)) lesson.selfChecks = selfChecks;
        if (lesson.type !== 'test' && typeof acceptsPracticeSubmission === 'boolean') {
          lesson.acceptsPracticeSubmission = acceptsPracticeSubmission;
        }
        return reply(lesson);
      }
      if (!action && method === 'DELETE') {
        module.lessons.splice(module.lessons.indexOf(lesson), 1);
        module.lessons.forEach((item, index) => (item.order = index));
        questions.delete(id);
        practice.delete(id);
        return reply(null);
      }
      if (action === 'order' && method === 'PATCH') {
        const { direction } = await readBody<{ direction: string }>(request);
        move(module.lessons, id, direction);
        return reply(null);
      }
      if (action === 'blog' && method === 'PUT') {
        check(lesson.type === 'blog', 400);
        lesson.blog = await readBody<NonNullable<LessonDetailDto['blog']>>(request);
        if (lesson.blog.content.trim()) notifyNewLesson(getCourse(module.courseId), lesson);
        return reply(lesson);
      }
      if (action === 'video' && method === 'PUT') {
        check(lesson.type === 'video', 400);
        const { provider, providerValue } =
          await readBody<NonNullable<LessonDetailDto['video']>>(request);
        check(provider === 'youtube' || provider === 'vimeo', 400);
        const video = extractEmbed(providerValue, provider);
        check(video, 400);
        lesson.video = { provider: video.provider, providerValue: video.providerValue };
        notifyNewLesson(getCourse(module.courseId), lesson);
        return reply(lesson);
      }
      if (action === 'test' && method === 'PUT') {
        check(lesson.type === 'test', 400);
        lesson.test = await readBody<{ statement: string }>(request);
        return reply(lesson);
      }
    }

    if (resource === 'tests') {
      if (id === 'sessions' && action === 'my' && method === 'GET') {
        requireStudent();
        return reply(page(getMyResults(), url.searchParams));
      }
      requireUser();
      const quiz = questions.get(id);
      check(quiz, 404);
      const { module, lesson } = getLesson(id);
      requireCourseAccess(getCourse(module.courseId));
      if (action === 'questions') {
        if (method === 'GET') {
          return reply(
            isTeacher
              ? quiz
              : quiz.map(({ id, statement, choices, order }) => ({
                  id,
                  statement,
                  choices,
                  order,
                })),
          );
        }
        requireTeacher();
        if (method === 'POST' || method === 'PATCH') {
          const existing = quiz.find((question) => question.id === key);
          if (method === 'PATCH') check(existing, 404);
          const { statement, choices, correctChoice } = await readBody<TestQuestionDto>(request);
          const question = {
            id: existing?.id ?? randomUUID(),
            statement,
            choices,
            correctChoice,
            order: existing?.order ?? quiz.length,
          };
          if (existing) quiz[quiz.indexOf(existing)] = question;
          else {
            quiz.push(question);
            notifyNewLesson(getCourse(module.courseId), lesson);
          }
          return reply(question, existing ? 200 : 201);
        }
        if (method === 'DELETE') {
          const index = quiz.findIndex((question) => question.id === key);
          check(index >= 0, 404);
          quiz.splice(index, 1);
          quiz.forEach((question, order) => (question.order = order));
          return reply(null);
        }
      }
      if (action === 'sessions') {
        if (method === 'GET' && key === 'my') {
          requireStudent();
          return reply(getMyResults().filter(({ testId }) => testId === id));
        }
        if (method === 'GET') {
          requireTeacher();
          const session = sessions.get(id);
          const items: TestSessionSummaryDto[] = sampleSubmissions()
            .filter(({ testId }) => testId === id)
            .map((entry) => ({
              sessionId: entry.id,
              userId: entry.profile.id,
              displayName: entry.profile.displayName,
              startedAt: entry.startedAt,
              isDone: true,
              ...entry.result,
            }));
          if (session) {
            const { result } = session;
            items.unshift({
              sessionId: id,
              userId: student.id,
              displayName: student.displayName,
              startedAt: session.startedAt,
              isDone: !!result,
              submittedAt: result?.submittedAt ?? null,
              score: result?.score ?? null,
              correctCount: result?.correctCount ?? null,
              totalQuestions: result?.totalQuestions ?? null,
            });
          }
          return reply(items);
        }
        if (method === 'POST') {
          requireStudent();
          check(quiz.length, 409);
          const session = sessions.get(id) ?? { startedAt: new Date().toISOString() };
          sessions.set(id, session);
          return reply({
            id,
            testId: id,
            userId: student.id,
            startedAt: session.startedAt,
            submittedAt: session.result?.submittedAt ?? null,
          });
        }
      }
    }

    if (resource === 'sessions') {
      if (action === 'submission' && method === 'GET') {
        requireTeacher();
        const session = sessions.get(id);
        const sample = sampleSubmissions().find((entry) => entry.id === id);
        if (sample)
          return reply({
            displayName: sample.profile.displayName,
            result: {
              ...sample.result,
              sessionId: id,
              testId: sample.testId,
              startedAt: sample.startedAt,
            },
            questionResults: sample.questionResults,
          });
        check(session?.result, 404);
        return reply({
          displayName: student.displayName,
          result: { ...session.result, sessionId: id, testId: id, startedAt: session.startedAt },
          questionResults: session.questionResults ?? null,
        });
      }
      requireStudent();
      const session = sessions.get(id);
      const quiz = questions.get(id);
      check(session && quiz, 404);
      const { module } = getLesson(id);
      requireCourseAccess(getCourse(module.courseId));
      if (action === 'submit' && method === 'POST') {
        const { answers } = await readBody<{ answers: Record<string, number> }>(request);
        if (!session.result) {
          const totalQuestions = quiz.length;
          check(totalQuestions, 409);
          const correctCount = quiz.filter(
            (question) => question.correctChoice === answers[question.id],
          ).length;
          session.questionResults = quiz.map(({ id, statement, choices, correctChoice }) => ({
            statement,
            choices,
            correctChoice,
            selectedChoice: answers[id] ?? null,
          }));
          session.result = {
            correctCount,
            totalQuestions,
            score: (correctCount * 100) / totalQuestions,
            submittedAt: new Date().toISOString(),
          };
        }
      } else {
        check(action === 'result' && method === 'GET', 404);
      }
      check(session.result, 404);
      return reply({ ...session.result, sessionId: id, testId: id, startedAt: session.startedAt });
    }

    throw new DemoError(404);
  }

  const state = {
    teacher,
    student,
    admin,
    sampleStudents,
    audit,
    courses,
    modules,
    questions,
    enrollment,
    requestDates,
    completed,
    announcements,
    inbox,
    practice,
    pendingLessonReminders,
    sessions,
    uploads,
    thumbnails,
    attachments,
  };

  return {
    snapshot: () => state,
    restore(saved: typeof state) {
      const defaultMetadata = new Map(
        courses.filter((course) => course.suggestedLevel).map((course) => [course.id, course]),
      );
      const defaultChecks = new Map(
        modules
          .flatMap(({ lessons }) => lessons)
          .filter((lesson) => lesson.selfChecks?.length)
          .map((lesson) => [lesson.id, lesson.selfChecks]),
      );
      for (const key of Object.keys(state) as (keyof typeof state)[]) {
        if (key === 'sampleStudents') continue;
        const current: unknown = state[key];
        const value: unknown = saved[key];
        if (current instanceof Map && value instanceof Map) {
          current.clear();
          for (const [id, entry] of value) current.set(id, entry);
        } else if (current instanceof Set && value instanceof Set) {
          current.clear();
          for (const entry of value) current.add(entry);
        } else if (Array.isArray(current) && Array.isArray(value)) {
          current.splice(0, current.length, ...value);
        } else if (current && typeof current === 'object') {
          Object.assign(current, value);
        }
      }
      const savedRoles = new Map(saved.sampleStudents?.map(({ id, roles }) => [id, roles]));
      for (const profile of sampleStudents) {
        profile.roles = savedRoles.get(profile.id) ?? profile.roles;
      }
      for (const course of courses) {
        const defaults = defaultMetadata.get(course.id);
        if (defaults && !Object.hasOwn(course, 'suggestedLevel'))
          course.suggestedLevel = defaults.suggestedLevel;
        if (defaults && !Object.hasOwn(course, 'estimatedMinutes'))
          course.estimatedMinutes = defaults.estimatedMinutes;
      }
      for (const { lessons } of modules) {
        for (const lesson of lessons) {
          if (!Object.hasOwn(lesson, 'selfChecks') && defaultChecks.has(lesson.id)) {
            lesson.selfChecks = defaultChecks.get(lesson.id);
          }
        }
      }
      for (const course of courses) if (course.author.id === teacher.id) course.author = teacher;
      for (const { course: sample, module } of workshops) {
        const course = courses.find(({ id }) => id === sample.id);
        if (!course || modules.some(({ id }) => id === module.id)) continue;
        const quizId = course.id + '-quiz';
        const previous = modules.find((chapter) => chapter.lessons.some(({ id }) => id === quizId));
        const existingQuiz = previous?.lessons.find(({ id }) => id === quizId);
        if (previous && existingQuiz)
          previous.lessons = previous.lessons.filter(({ id }) => id !== quizId);
        const lastOrder = Math.max(
          -1,
          ...modules.filter(({ courseId }) => courseId === course.id).map(({ order }) => order),
        );
        const lessons = module.lessons.filter(({ id }) => id !== quizId);
        if (existingQuiz)
          lessons.push({ ...existingQuiz, order: lessons.length, moduleId: module.id });
        modules.push({ ...module, lessons, order: lastOrder + 1 });
        if (course.createdAt === course.updatedAt) {
          course.description = sample.description;
          course.learningObjectives = sample.learningObjectives;
        }
      }
      for (const attachment of attachments.values())
        attachment.course = getCourse(attachment.course.id);
    },
    async fetch(request: Request) {
      try {
        return await handle(request);
      } catch (error) {
        const status = error instanceof DemoError ? error.status : 500;
        return Response.json(
          { status, message: 'Yêu cầu demo không thành công.' },
          {
            status,
            headers: { 'Cache-Control': 'no-store' },
          },
        );
      }
    },
  };
}
