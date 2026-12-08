import { courseOwner, getCourse, getLesson, permission, requireReader } from './courses';
import type { Actor, Course } from './courses';
import { MANAGE_COURSES, json, newId, query, readJson, requireCondition, timestamp } from './http';
import type { Environment } from './http';

const chunkSize = 1024 * 1024;
const maxUpload = 50 * chunkSize;
const empty = () => new Response(null, { status: 204 });
const mimeTypes = new Map([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'],
  ['gif', 'image/gif'],
  ['pdf', 'application/pdf'],
  ['txt', 'text/plain'],
  ['zip', 'application/zip'],
]);

interface StoredFile {
  id: string;
  author_id: string;
  provider: string;
  provider_value: string;
  mime_type: string;
  original_name: string;
  size_bytes: number;
}

function fileResponse(file: StoredFile) {
  return {
    id: file.id,
    filename: file.original_name,
    originalName: file.original_name,
    mimeType: file.mime_type,
    sizeBytes: file.size_bytes,
    url: '/api/files/serve/' + file.id,
  };
}

async function fileById(db: D1Database, id: string) {
  const file = await query(
    db,
    "SELECT * FROM files WHERE id=? AND provider IN ('d1','bundled')",
    id,
  ).first<StoredFile>();
  requireCondition(file, 404, 'Không tìm thấy tệp.');
  return file;
}

async function uploadContent(db: D1Database, request: Request, actor: Actor, thumbnail: boolean) {
  const limit = thumbnail ? 5 * chunkSize : maxUpload;
  const contentLength = Number(request.headers.get('Content-Length'));
  requireCondition(
    Number.isSafeInteger(contentLength) && contentLength > 0,
    411,
    'Yêu cầu cần có kích thước tệp.',
  );
  requireCondition(contentLength <= limit + 65536, 413, 'Tệp vượt quá dung lượng cho phép.');
  requireCondition(
    request.headers.get('Content-Type')?.startsWith('multipart/form-data;'),
    415,
    'Vui lòng tải tệp qua biểu mẫu.',
  );
  const file = (await request.formData()).get('file');
  requireCondition(file instanceof File && file.size > 0, 422, 'Tệp rỗng hoặc không hợp lệ.');
  requireCondition(file.size <= limit, 413, 'Tệp vượt quá dung lượng cho phép.');
  requireCondition(
    file.name.length <= 255 && !/[/\\\p{Cc}\uD800-\uDFFF]/u.test(file.name),
    422,
    'Tên tệp không hợp lệ.',
  );
  const extension = file.name.toLowerCase().split('.').pop() ?? '';
  const mime = mimeTypes.get(extension);
  requireCondition(
    mime && (!thumbnail || mime.startsWith('image/')),
    415,
    'Định dạng tệp không được hỗ trợ.',
  );
  const bytes = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  const header = new TextDecoder().decode(bytes.slice(0, 12));
  const isAllowed =
    mime === 'image/png'
      ? bytes[0] === 137 && header.slice(1, 4) === 'PNG'
      : mime === 'image/jpeg'
        ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : mime === 'image/webp'
          ? header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP'
          : mime === 'image/gif'
            ? header.startsWith('GIF87a') || header.startsWith('GIF89a')
            : mime === 'application/pdf'
              ? header.startsWith('%PDF-')
              : mime === 'application/zip'
                ? bytes[0] === 80 && bytes[1] === 75 && [3, 5, 7].includes(bytes[2])
                : !bytes.includes(0);
  requireCondition(isAllowed, 415, 'Nội dung tệp không khớp định dạng.');
  const id = newId();
  const fileData = {
    id,
    author_id: actor.id,
    provider: 'd1',
    provider_value: id,
    mime_type: mime,
    original_name: file.name,
    size_bytes: file.size,
  };
  const now = timestamp();
  await query(
    db,
    "INSERT INTO files (id,author_id,provider,provider_value,mime_type,original_name,size_bytes,created_at,updated_at) VALUES (?,?,'pending_d1',?,?,?,?,?,?)",
    id,
    actor.id,
    id,
    mime,
    file.name,
    file.size,
    now,
    now,
  ).run();
  try {
    for (let offset = 0; offset < file.size; offset += 4 * chunkSize) {
      const writes = [];
      for (
        let position = offset;
        position < Math.min(file.size, offset + 4 * chunkSize);
        position += chunkSize
      ) {
        const chunk = await file.slice(position, position + chunkSize).arrayBuffer();
        writes.push(
          query(db, 'INSERT INTO file_chunks VALUES (?,?,?)', id, position / chunkSize, chunk),
        );
      }
      await db.batch(writes);
    }
    return fileData;
  } catch (error) {
    await query(db, "DELETE FROM files WHERE id=? AND provider='pending_d1'", id).run();
    throw error;
  }
}

function removeUnused(db: D1Database, id: string, author: string) {
  return query(
    db,
    'DELETE FROM files WHERE id=?1 AND author_id=?2 AND NOT EXISTS (SELECT 1 FROM course_resources WHERE file_id=?1)' +
      ' AND NOT EXISTS (SELECT 1 FROM lesson_resources WHERE file_id=?1) AND NOT EXISTS (SELECT 1 FROM courses WHERE thumbnail_file_id=?1)',
    id,
    author,
  );
}

export async function uploadFile(db: D1Database, request: Request, actor: Actor | null) {
  permission(actor, MANAGE_COURSES);
  const file = await uploadContent(db, request, actor, false);
  await query(
    db,
    "UPDATE files SET provider='d1' WHERE id=? AND provider='pending_d1'",
    file.id,
  ).run();
  return json(fileResponse(file), 201);
}

export async function deleteFile(db: D1Database, actor: Actor | null, id: string) {
  permission(actor, MANAGE_COURSES);
  requireCondition((await fileById(db, id)).author_id === actor.id, 403, 'Bạn không sở hữu tệp.');
  const result = await removeUnused(db, id, actor.id).run();
  requireCondition(result.meta.changes, 409, 'Tệp vẫn được sử dụng.');
  return empty();
}

export async function resources(
  db: D1Database,
  request: Request,
  actor: Actor | null,
  id: string,
  scope: string,
  target?: string,
) {
  const isLesson = scope === 'lessons';
  const course = isLesson
    ? (await getLesson(db, id, actor)).course
    : await getCourse(db, id, actor);
  const table = isLesson ? 'lesson_resources' : 'course_resources';
  const group = isLesson ? 'lesson_id' : 'course_id';
  if (request.method === 'GET') {
    await requireReader(db, course, actor);
    const { results } = await query(
      db,
      'SELECT f.* FROM ' +
        table +
        ' r JOIN files f ON f.id=r.file_id WHERE r.' +
        group +
        "=? AND f.provider IN ('d1','bundled') ORDER BY julianday(r.created_at)",
      id,
    ).all<StoredFile>();
    return json(results.map(fileResponse));
  }
  const owner = courseOwner(course, actor);
  const fileId = target ?? String((await readJson(request, 4096)).fileId ?? '');
  requireCondition(/^\d{1,19}$/.test(fileId), 422, 'Mã tệp không hợp lệ.');
  requireCondition(
    (await fileById(db, fileId)).author_id === owner.id,
    403,
    'Bạn không sở hữu tệp.',
  );
  if (target) {
    const [removed] = await db.batch([
      query(db, 'DELETE FROM ' + table + ' WHERE ' + group + '=? AND file_id=?', id, fileId),
      removeUnused(db, fileId, owner.id),
    ]);
    requireCondition(removed.meta.changes, 404, 'Không tìm thấy tệp đính kèm.');
  } else {
    requireCondition(
      !(await query(db, 'SELECT 1 FROM courses WHERE thumbnail_file_id=?', fileId).first()),
      409,
      'Ảnh bìa đang được sử dụng.',
    );
    const now = timestamp();
    await query(
      db,
      'INSERT INTO ' +
        table +
        ' (' +
        group +
        ',file_id,created_at,updated_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING',
      id,
      fileId,
      now,
      now,
    ).run();
  }
  return empty();
}

async function serve(request: Request, env: Environment, file: StoredFile, inline: boolean) {
  const headers = {
    'Content-Type': file.mime_type,
    'Content-Disposition':
      (inline ? 'inline' : 'attachment') +
      "; filename*=UTF-8''" +
      encodeURIComponent(file.original_name).replaceAll("'", '%27'),
    'Content-Length': String(file.size_bytes),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  if (file.provider === 'bundled' && file.provider_value === 'bang-chi-tieu-mau.csv') {
    const asset = await env.ASSETS.fetch(
      new Request(new URL('/materials/bang-chi-tieu-mau.csv', request.url)),
    );
    requireCondition(
      asset.ok && asset.headers.get('content-type')?.includes('csv'),
      404,
      'Tài liệu không có trên máy chủ.',
    );
    return new Response(asset.body, { headers });
  }
  requireCondition(file.provider === 'd1', 404, 'Tài liệu không có trên máy chủ.');
  let next = 0;
  const count = Math.ceil(file.size_bytes / chunkSize);
  return new Response(
    new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (next >= count) {
          controller.close();
          return;
        }
        const { results } = await query(
          env.DB,
          'SELECT content FROM file_chunks WHERE file_id=? AND position>=? ORDER BY position LIMIT 4',
          file.id,
          next,
        ).all<{ content: number[] }>();
        if (!results.length) {
          controller.error('Missing file data');
          return;
        }
        for (const row of results) controller.enqueue(new Uint8Array(row.content));
        next += results.length;
      },
    }),
    { headers },
  );
}

export async function download(
  request: Request,
  env: Environment,
  actor: Actor | null,
  id: string,
) {
  const file = await fileById(env.DB, id);
  if (actor?.id !== file.author_id) {
    const accessible = await query(
      env.DB,
      'WITH sources AS (SELECT course_id FROM course_resources WHERE file_id=?1 UNION' +
        ' SELECT m.course_id FROM lesson_resources r JOIN lessons l ON l.id=r.lesson_id JOIN modules m ON m.id=l.module_id WHERE r.file_id=?1)' +
        ' SELECT 1 FROM sources s JOIN courses c ON c.id=s.course_id WHERE c.author_id=?2 OR (c.is_published=1 AND' +
        ' (c.requires_approval=0 OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id=c.id AND e.user_id=?2))) LIMIT 1',
      file.id,
      actor?.id ?? null,
    ).first();
    requireCondition(accessible, actor ? 403 : 401, 'Bạn không được cấp quyền tải tệp.');
  }
  return serve(request, env, file, false);
}

export async function thumbnail(
  request: Request,
  env: Environment,
  course: Course,
  actor: Actor | null,
) {
  const db = env.DB;
  if (request.method === 'GET' || request.method === 'HEAD') {
    requireCondition(course.thumbnail_file_id, 404, 'Khóa học chưa có ảnh bìa.');
    return serve(request, env, await fileById(db, course.thumbnail_file_id), true);
  }
  const owner = courseOwner(course, actor);
  const file = request.method === 'PUT' ? await uploadContent(db, request, owner, true) : null;
  try {
    const commands = [
      ...(file
        ? [
            query(
              db,
              "UPDATE files SET provider='d1' WHERE id=? AND provider='pending_d1'",
              file.id,
            ),
          ]
        : []),
      query(
        db,
        'UPDATE courses SET thumbnail_file_id=? WHERE id=? AND thumbnail_file_id IS ?',
        file?.id ?? null,
        course.id,
        course.thumbnail_file_id,
      ),
      ...(course.thumbnail_file_id ? [removeUnused(db, course.thumbnail_file_id, owner.id)] : []),
    ];
    const results = await db.batch(commands);
    requireCondition(
      results[file ? 1 : 0].meta.changes,
      409,
      'Ảnh bìa đã thay đổi. Vui lòng thử lại.',
    );
  } catch (error) {
    if (file) await removeUnused(db, file.id, owner.id).run();
    throw error;
  }
  return file ? json({ thumbnailUrl: '/api/courses/' + course.id + '/thumbnail' }) : empty();
}
