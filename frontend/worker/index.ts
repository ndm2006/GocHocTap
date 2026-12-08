import { Buffer } from 'node:buffer';
import { DurableObject } from 'cloudflare:workers';
import { createDemoApi } from '../demo-api';

interface Env {
  DEMO_SESSIONS: DurableObjectNamespace<DemoSession>;
}

const sessionLifetime = 7 * 24 * 60 * 60;
const cookieName = 'gochoctap_workspace';
const publicCatalog = createDemoApi({ hosted: true });
const loginPath = /^\/api\/demo-login\/(student|teacher|admin)$/;
const storageKey = 'workspace-v1';

function encodeState(state: ReturnType<typeof publicCatalog.snapshot>) {
  return JSON.stringify(state, (_key, value) => {
    if (value instanceof Map) return { $map: [...value] };
    if (value instanceof Set) return { $set: [...value] };
    if (value instanceof Uint8Array) return { $bytes: Buffer.from(value).toString('base64') };
    return value;
  });
}

function decodeState(value: string): ReturnType<typeof publicCatalog.snapshot> {
  return JSON.parse(value, (_key, item) => {
    if (!item || typeof item !== 'object') return item;
    if (Array.isArray(item.$map)) return new Map(item.$map);
    if (Array.isArray(item.$set)) return new Set(item.$set);
    if (typeof item.$bytes === 'string') return Buffer.from(item.$bytes, 'base64');
    return item;
  });
}

function retainBytes(bytes: Uint8Array) {
  return new Uint8Array(bytes);
}

export class DemoSession extends DurableObject<Env> {
  async fetch(request: Request) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const current = await this.ctx.storage.get<string>(storageKey);
      const api = createDemoApi({ hosted: true });
      if (current) api.restore(decodeState(current));
      const result = await api.fetch(request);

      if (result.status < 400 && request.method !== 'GET' && request.method !== 'HEAD') {
        const state = api.snapshot();
        for (const file of [...state.uploads.values(), ...state.thumbnails.values()]) {
          file.bytes = retainBytes(file.bytes);
        }
        const updated = encodeState(state);
        if (Buffer.byteLength(updated) > 850_000) {
          return Response.json(
            { message: 'Phiên thử đã hết dung lượng. Hãy gỡ bớt tệp.' },
            { status: 413 },
          );
        }
        if (!current) await this.ctx.storage.setAlarm(Date.now() + sessionLifetime * 1000);
        await this.ctx.storage.put(storageKey, updated);
      }
      return result;
    });
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const read = request.method === 'GET' || request.method === 'HEAD';
    if (read && url.pathname === '/he-thong') {
      return Response.redirect('https://gochoctap-he-thong.field-halibut.workers.dev/login', 302);
    }
    const origin = request.headers.get('Origin');
    if (!read && origin && origin !== url.origin) {
      return Response.json({ message: 'Yêu cầu khác nguồn.' }, { status: 403 });
    }

    const cookies = request.headers.get('Cookie') ?? '';
    const existing = cookies.match(
      /(?:^|;\s*)gochoctap_workspace=([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(?:;|$)/,
    )?.[1];
    if (existing) return env.DEMO_SESSIONS.getByName(existing).fetch(request);

    if (request.method === 'POST' && loginPath.test(url.pathname)) {
      const id = crypto.randomUUID();
      const result = await env.DEMO_SESSIONS.getByName(id).fetch(request);
      const response = new Response(result.body, result);
      if (result.status === 303) {
        response.headers.append(
          'Set-Cookie',
          `${cookieName}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionLifetime}` +
            (url.protocol === 'https:' ? '; Secure' : ''),
        );
      }
      return response;
    }

    const headers = new Headers(request.headers);
    headers.delete('Cookie');
    return publicCatalog.fetch(new Request(request, { headers }));
  },
} satisfies ExportedHandler<Env>;
