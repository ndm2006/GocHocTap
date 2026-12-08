interface CatalogEnvironment {
  DB: D1Database;
  ASSETS: Fetcher;
}

function fold(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replaceAll('đ', 'd');
}

function json(body: string) {
  return new Response(body, {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function error(message: string, status: number) {
  return Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function boundedInteger(value: string | null, fallback: number, min: number, max: number) {
  if (value === null) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

async function courses(db: D1Database, params: URLSearchParams) {
  const search = fold((params.get('search') ?? '').trim().slice(0, 200));
  const access = params.get('requiresApproval');
  const approval = access === 'true' ? 1 : access === 'false' ? 0 : -1;
  const size = boundedInteger(params.get('size'), 20, 1, 100);
  const number = boundedInteger(params.get('page'), 0, 0, 2_147_483_646);
  const where =
    'WHERE (?2 = -1 OR requires_approval = ?2) AND (instr(title_key, ?1) > 0 OR instr(instructor_key, ?1) > 0)';
  const [total, rows] = await db.batch([
    db.prepare(`SELECT count(*) AS count FROM public_courses ${where}`).bind(search, approval),
    db
      .prepare(`SELECT body FROM public_courses ${where} ORDER BY position LIMIT ?3 OFFSET ?4`)
      .bind(search, approval, size, number * size),
  ]);
  const totalElements = Number(total.results[0]?.count ?? 0);
  const totalPages = Math.ceil(totalElements / size);
  return Response.json({
    content: rows.results.map(({ body }) => JSON.parse(String(body))),
    totalElements,
    totalPages,
    number,
    size,
    first: number === 0,
    last: number + 1 >= totalPages,
    empty: rows.results.length === 0,
  });
}

async function scorePractice(db: D1Database, request: Request, testId: string) {
  if (request.headers.get('Origin') !== new URL(request.url).origin)
    return error('Yêu cầu khác nguồn.', 403);
  const reader = request.body?.getReader();
  if (!reader) return error('Thiếu câu trả lời.', 400);
  let size = 0;
  let text = '';
  const decoder = new TextDecoder();
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        return error('Yêu cầu quá lớn.', 413);
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  let answers: Record<string, unknown>;
  try {
    const body = JSON.parse(text);
    if (!body?.answers || typeof body.answers !== 'object' || Array.isArray(body.answers))
      return error('Câu trả lời không hợp lệ.', 400);
    answers = body.answers;
  } catch {
    return error('Câu trả lời không hợp lệ.', 400);
  }
  const { results } = await db
    .prepare(
      'SELECT question_id, answer_index, choice_count FROM public_practice_answers WHERE test_id = ?',
    )
    .bind(testId)
    .all<{ question_id: string; answer_index: number; choice_count: number }>();
  if (results.length === 0) return error('Không tìm thấy quiz công khai.', 404);
  if (
    Object.keys(answers).length !== results.length ||
    results.some(({ question_id, choice_count }) => {
      const choice = answers[question_id];
      return (
        typeof choice !== 'number' ||
        !Number.isInteger(choice) ||
        choice < 0 ||
        choice >= choice_count
      );
    })
  )
    return error('Hãy trả lời tất cả câu hỏi.', 400);
  const correctCount = results.filter(
    ({ question_id, answer_index }) => answers[question_id] === answer_index,
  ).length;
  return Response.json({
    testId,
    totalQuestions: results.length,
    correctCount,
    score: (correctCount * 100) / results.length,
  });
}

export default {
  async fetch(request: Request, env: CatalogEnvironment): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const quiz = pathname.match(/^\/api\/practice-quizzes\/(\d+)$/);
    try {
      if (request.method === 'POST' && quiz) return await scorePractice(env.DB, request, quiz[1]);
      if (request.method !== 'GET') return error('Phương thức chưa được hỗ trợ.', 405);
      if (pathname === '/api/users/me')
        return Response.json(
          { authenticated: false },
          {
            headers: { 'Cache-Control': 'no-store' },
          },
        );
      if (pathname === '/api/courses') return await courses(env.DB, url.searchParams);
      if (/^\/api\/files\/serve\/\d+$/.test(pathname)) {
        const file = await env.DB.prepare(
          'SELECT asset_path, filename, mime_type FROM public_bundled_files WHERE path = ?',
        )
          .bind(pathname)
          .first<{ asset_path: string; filename: string; mime_type: string }>();
        if (!file) return error('Không tìm thấy tài liệu công khai.', 404);
        const asset = await env.ASSETS.fetch(new Request(new URL(file.asset_path, url)));
        if (!asset.ok || !asset.headers.get('content-type')?.includes('csv'))
          return error('Không tìm thấy tệp tài liệu.', 404);
        return new Response(asset.body, {
          headers: {
            'Content-Type': file.mime_type,
            'Content-Disposition':
              "attachment; filename*=UTF-8''" + encodeURIComponent(file.filename),
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      if (
        /^\/api\/(?:courses\/\d+(?:\/(?:modules|resources))?|lessons\/\d+(?:\/resources)?|practice-quizzes\/\d+)$/.test(
          pathname,
        )
      ) {
        const entry = await env.DB.prepare('SELECT body FROM public_responses WHERE path = ?')
          .bind(pathname)
          .first<{ body: string }>();
        return entry ? json(entry.body) : error('Không tìm thấy nội dung công khai.', 404);
      }
      if (pathname.startsWith('/api/')) return error('Bản xem trước D1 hỗ trợ học khách.', 403);
      if (pathname.startsWith('/oauth2/') || pathname.startsWith('/login/oauth2/'))
        return error('Bản xem trước D1 chưa hỗ trợ đăng nhập Google.', 503);
      return env.ASSETS.fetch(request);
    } catch {
      return error('Không thể tải dữ liệu từ D1.', 503);
    }
  },
} satisfies ExportedHandler<CatalogEnvironment>;
