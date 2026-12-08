export interface Environment {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_ORIGIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

export const ADMIN = 1;
export const MANAGE_COURSES = 2;
export const ENROLL = 4;
export const MANAGE_TESTS = 16;
export const ACCESS_TESTS = 32;

export type Value = string | number | null | ArrayBuffer;

export function query(db: D1Database, sql: string, ...values: Value[]) {
  return db.prepare(sql).bind(...values);
}

export function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function requireCondition(value: unknown, status: number, message: string): asserts value {
  if (!value) throw new ApiError(status, message);
}

export async function readJson(
  request: Request,
  limit = 512 * 1024,
): Promise<Record<string, unknown>> {
  const reader = request.body?.getReader();
  requireCondition(reader, 400, 'Thiếu nội dung yêu cầu.');
  const decoder = new TextDecoder();
  let size = 0;
  let content = '';
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new ApiError(413, 'Dữ liệu vượt quá giới hạn.');
      }
      content += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(content + decoder.decode());
    requireCondition(
      body && typeof body === 'object' && !Array.isArray(body),
      400,
      'Nội dung không hợp lệ.',
    );
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, 'Nội dung JSON không hợp lệ.');
  } finally {
    reader.releaseLock();
  }
}

export function newId() {
  const [value] = crypto.getRandomValues(new BigUint64Array(1));
  return ((value & ((1n << 61n) - 1n)) | (1n << 61n)).toString();
}

export function timestamp() {
  return new Date().toISOString();
}
