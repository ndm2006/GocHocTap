import { extractEmbed } from './src/lib/lesson-video';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { AccessStatus, CourseDto, LessonDetailDto, ModuleDto } from './src/types/course';
import type { FileDto } from './src/types/file';
import type { TestQuestionDto } from './src/types/question';
import type { AnnouncementDto, NotificationDto } from './src/types/notification';
import type { PageResponse } from './src/types/api';

interface SeedCourse {
  title: string;
  description: string;
  modules: { title: string; lessons: { title: string; content: string }[] }[];
  questions: Pick<TestQuestionDto, 'statement' | 'choices' | 'correctChoice'>[];
}

interface CurriculumCourse extends Omit<SeedCourse, 'questions'> {
  chapterNumber: number;
  shortTitle: string;
  sourceUrl: string;
  objectives: string[];
  previousTitle: string;
}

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

async function readBody<T>(request: IncomingMessage): Promise<T> {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    check(body.length <= 256_000, 413);
  }
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new DemoError(400);
  }
}

interface DemoFile {
  metadata: FileDto;
  bytes: Buffer;
}

async function readUpload(request: IncomingMessage, thumbnail: boolean): Promise<DemoFile> {
  const contentType = request.headers['content-type'];
  check(contentType?.startsWith('multipart/form-data;'), 415);
  const maxBytes = (thumbnail ? 5 : 50) * 1024 * 1024;
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length <= maxBytes + 64 * 1024) chunks.push(chunk);
  }
  check(length <= maxBytes + 64 * 1024, 413);
  const body = await new Response(new Uint8Array(Buffer.concat(chunks)), {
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

export function demoApi(): Plugin {
  const migration = readFileSync(
    new URL(
      '../backend/src/main/resources/db/migration/V202606090900_1__seed_software_engineering_courses.sql',
      import.meta.url,
    ),
    'utf8',
  );
  const catalog = migration.split('$catalog$')[1];
  if (!catalog) throw new Error('Không tìm thấy dữ liệu mẫu Flyway.');
  const seed: SeedCourse[] = JSON.parse(catalog);
  const curriculumSql = readFileSync(
    new URL(
      '../backend/src/main/resources/db/migration/V202611280900_1__expand_applied_software_engineering_curriculum.sql',
      import.meta.url,
    ),
    'utf8',
  );
  const curriculum: CurriculumCourse[] = JSON.parse(curriculumSql.split('$curriculum$')[1]);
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
  const courses: CourseDto[] = [];
  const modules: DemoModule[] = [];
  const questions = new Map<string, TestQuestionDto[]>();
  const enrollment = new Map<string, AccessStatus>([
    ['demo-course-1', 'enrolled'],
    ['demo-course-2', 'requested'],
  ]);
  const completed = new Set<string>(['demo-course-1-chapter-1-lesson-1']);
  const announcements = new Map<string, AnnouncementDto[]>();
  const inbox: NotificationDto[] = [];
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
      (!course.isPublished || enrollment.get(course.id) !== 'enrolled')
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

  curriculum.forEach((item, index) => {
    const previous = seed.find(({ title }) => title === item.previousTitle);
    if (!previous) throw new Error('Không tìm thấy quiz của chương ' + item.chapterNumber);
    const courseModules = [...item.modules, ...previous.modules];
    const courseId = 'demo-course-' + (index + 1);
    courses.push({
      id: courseId,
      title: item.title,
      description: item.description,
      isPublished: true,
      chapterNumber: item.chapterNumber,
      shortTitle: item.shortTitle,
      sourceUrl: item.sourceUrl,
      learningObjectives: item.objectives.join('\n'),
      author: teacher,
      ...stamp(),
    });
    courseModules.forEach((chapter, order) => {
      const moduleId = courseId + '-chapter-' + (order + 1);
      const lessons: LessonDetailDto[] = chapter.lessons.map(({ title, content }, order) => ({
        id: moduleId + '-lesson-' + (order + 1),
        title,
        type: 'blog',
        order,
        moduleId,
        blog: { content },
        ...stamp(),
      }));
      if (order === courseModules.length - 1) {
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
          previous.questions.map((question, order) => ({
            ...question,
            id: id + '-question-' + (order + 1),
            order,
          })),
        );
      }
      modules.push({ id: moduleId, courseId, title: chapter.title, order, lessons, ...stamp() });
    });
  });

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

  const linked = (fileId: string) => [...attachments.values()].some(({ ids }) => ids.has(fileId));

  async function handle(request: IncomingMessage, response: ServerResponse, url: URL) {
    const [, , resource, id, action, key, operation] = url.pathname.split('/');
    const method = request.method;
    const role = request.headers.cookie?.match(
      /(?:^|;\s*)gochoctap_demo=(student|teacher)(?:;|$)/,
    )?.[1];
    const user = role === 'teacher' ? teacher : role === 'student' ? student : undefined;
    const isTeacher = role === 'teacher';
    const reply = (data: unknown, status = 200) => {
      response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end(JSON.stringify(data));
    };
    const requireUser = () => check(user, 401);
    const requireTeacher = () => {
      requireUser();
      check(isTeacher, 403);
    };
    const requireStudent = () => {
      requireUser();
      check(!isTeacher, 403);
    };
    const requireCourseAccess = (course: CourseDto) => {
      requireUser();
      check(isTeacher || (course.isPublished && enrollment.get(course.id) === 'enrolled'), 403);
    };

    const sendFile = ({ metadata, bytes }: DemoFile, inline: boolean) => {
      const filename = encodeURIComponent(metadata.originalName).replace(
        /['()*]/g,
        (char) => '%' + char.charCodeAt(0).toString(16).toUpperCase(),
      );
      response.writeHead(200, {
        'Content-Type': metadata.mimeType,
        'Content-Length': bytes.length,
        'Content-Disposition':
          (inline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + filename,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      });
      response.end(bytes);
    };

    if (resource === 'demo-login' && method === 'POST') {
      check(id === 'student' || id === 'teacher', 400);
      response.writeHead(303, {
        Location: id === 'teacher' ? '/instructor' : '/dashboard',
        'Set-Cookie': 'gochoctap_demo=' + id + '; Path=/; HttpOnly; SameSite=Lax',
      });
      response.end();
      return;
    }
    if (resource === 'users' && id === 'me' && method === 'GET') {
      return reply(
        user
          ? { ...user, authenticated: true, roles: [role], permissions: isTeacher ? '18' : '36' }
          : { authenticated: false },
      );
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
      check((isTeacher ? student : teacher).username !== username, 409);
      user.displayName = displayName;
      user.username = username;
      return reply({
        ...user,
        authenticated: true,
        roles: [role],
        permissions: isTeacher ? '18' : '36',
      });
    }
    if (resource === 'admin') {
      requireUser();
      throw new DemoError(403);
    }
    if (resource === 'logout' && method === 'POST') {
      response.setHeader(
        'Set-Cookie',
        'gochoctap_demo=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax',
      );
      return reply(null);
    }

    if (resource === 'push' && id === 'settings' && method === 'GET') {
      requireUser();
      return reply({ publicKey: null, promptAfter: null });
    }
    if (resource === 'notifications') {
      requireUser();
      const items = isTeacher
        ? []
        : inbox.filter((item) =>
            courses.some(
              (course) =>
                course.id === item.courseId &&
                (item.kind === 'APPROVED' ||
                  item.kind === 'REJECTED' ||
                  (course.isPublished && enrollment.get(course.id) === 'enrolled')),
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
      requireUser();
      if (id === 'upload' && method === 'POST') {
        requireTeacher();
        const file = await readUpload(request, false);
        uploads.set(file.metadata.id, file);
        return reply(file.metadata, 201);
      }
      if (id === 'serve' && method === 'GET') {
        const file = uploads.get(action);
        check(file, 404);
        check(
          isTeacher ||
            [...attachments.values()].some(
              ({ course, ids }) =>
                ids.has(action) && course.isPublished && enrollment.get(course.id) === 'enrolled',
            ),
          403,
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
      if (!id && method === 'GET') {
        const own = url.searchParams.get('own') === 'true';
        const enrolled = url.searchParams.get('enrolled') === 'true';
        if (own) requireTeacher();
        if (enrolled) requireStudent();
        const search = url.searchParams.get('search')?.trim().toLocaleLowerCase('vi') || '';
        return reply(
          page(
            courses.filter(
              (course) =>
                (own || course.isPublished) &&
                (!enrolled || enrollment.get(course.id) === 'enrolled') &&
                (course.title + ' ' + course.description).toLocaleLowerCase('vi').includes(search),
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
          ...stamp(),
        };
        courses.unshift(course);
        return reply(course, 201);
      }
      const course = getCourse(id);
      if (action === 'thumbnail') {
        if (method === 'GET') {
          const file = thumbnails.get(id);
          check(file && (course.isPublished || isTeacher), 404);
          return sendFile(file, true);
        }
        requireTeacher();
        if (method === 'PUT') {
          const file = await readUpload(request, true);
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
        const { title, description, isPublished } = await readBody<Partial<CourseDto>>(request);
        course.title = title ?? course.title;
        course.description = description ?? course.description;
        course.isPublished = isPublished ?? course.isPublished;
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
            enrollment.get(id) === 'requested'
              ? [
                  {
                    userId: student.id,
                    userDisplayName: student.displayName,
                    courseId: id,
                    requestedAt: course.createdAt,
                  },
                ]
              : [],
          );
        }
        if (method === 'POST' && !key) {
          requireStudent();
          check(course.isPublished, 404);
          check(enrollment.get(id) !== 'enrolled', 409);
          enrollment.set(id, 'requested');
          return reply(null, 201);
        }
        if (
          key === student.id &&
          (method === 'DELETE' || (method === 'POST' && operation === 'approve'))
        ) {
          requireTeacher();
          check(enrollment.get(id) === 'requested', 404);
          enrollment.set(id, method === 'DELETE' ? 'rejected' : 'enrolled');
          notify(course, method === 'DELETE' ? 'REJECTED' : 'APPROVED', course.title);
          return reply(null);
        }
      }
      if (action === 'announcements') {
        const items = announcements.get(id) ?? [];
        if (method === 'GET') {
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
                  completed: !isTeacher && completed.has(id),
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
      if (!action && method === 'GET') {
        requireCourseAccess(getCourse(module.courseId));
        return reply({ ...lesson, completed: !isTeacher && completed.has(id) });
      }
      if (action === 'complete' && method === 'POST') {
        requireStudent();
        requireCourseAccess(getCourse(module.courseId));
        check(lesson.type !== 'test', 400);
        if (completed.has(id)) completed.delete(id);
        else completed.add(id);
        return reply({ completed: completed.has(id) });
      }
      requireTeacher();
      if (!action && method === 'PUT') {
        const { title } = await readBody<{ title: string }>(request);
        lesson.title = title;
        return reply(lesson);
      }
      if (!action && method === 'DELETE') {
        module.lessons.splice(module.lessons.indexOf(lesson), 1);
        module.lessons.forEach((item, index) => (item.order = index));
        questions.delete(id);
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
          if (!session) return reply([]);
          const { result } = session;
          return reply([
            {
              sessionId: id,
              userId: student.id,
              displayName: student.displayName,
              startedAt: session.startedAt,
              isDone: !!result,
              submittedAt: result?.submittedAt ?? null,
              score: result?.score ?? null,
              correctCount: result?.correctCount ?? null,
              totalQuestions: result?.totalQuestions ?? null,
            },
          ]);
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

  return {
    name: 'gochoctap-demo-api',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = new URL(request.url || '/', 'http://localhost');
        if (!url.pathname.startsWith('/api/')) return next();
        void handle(request, response, url).catch((error: unknown) => {
          const status = error instanceof DemoError ? error.status : 500;
          response.writeHead(status, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          });
          response.end(JSON.stringify({ status, message: 'Yêu cầu demo không thành công.' }));
        });
      });
    },
  };
}
