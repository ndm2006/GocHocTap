import { ApiError, json, newId, query, requireCondition, timestamp } from './http';
import type { Environment } from './http';

interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roles: string[];
  permissions: string;
}

interface LoginRequest {
  tab_id: string;
  verifier: string;
  nonce: string;
}

const cookieName = '__Host-ght';
const maxAge = 7 * 24 * 60 * 60;
const defaultTab = '';
const callbackPath = '/login/oauth2/code/google';

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

function decode(input: string) {
  return Uint8Array.from(atob(input.replaceAll('-', '+').replaceAll('_', '/')), (char) =>
    char.charCodeAt(0),
  );
}

function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function hash(value: string) {
  return base64url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
  );
}

function seconds() {
  return Math.floor(Date.now() / 1000);
}

function browserCookie(request: Request) {
  const match = request.headers
    .get('Cookie')
    ?.match(/(?:^|;\s*)__Host-ght=([A-Za-z0-9_-]{43})(?:;|$)/);
  return match?.[1];
}

function requestTab(request: Request) {
  const tab =
    request.headers.get('X-GHT-Tab') ??
    (request.method === 'GET' ? new URL(request.url).searchParams.get('ght_tab') : null);
  return tab && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(tab) ? tab : defaultTab;
}

async function browserHash(request: Request, db: D1Database) {
  const token = browserCookie(request);
  if (!token) return null;
  const digest = await hash(token);
  return query(
    db,
    'SELECT browser_hash FROM browser_sessions WHERE browser_hash=? AND expires_at>?',
    digest,
    seconds(),
  ).first<string>('browser_hash');
}

function setCookie(value: string) {
  return (
    cookieName + '=' + value + '; Max-Age=' + maxAge + '; Secure; HttpOnly; SameSite=Lax; Path=/'
  );
}

function redirect(location: string, cookie?: string) {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  });
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

export async function userById(db: D1Database, id: string): Promise<User | null> {
  const rows = await query(
    db,
    'SELECT u.id, u.email, u.username, u.display_name AS displayName, u.avatar_url AS avatarUrl, r.name, r.permissions' +
      ' FROM users u LEFT JOIN user_role ur ON ur.user_id=u.id LEFT JOIN roles r ON r.name=ur.role_name WHERE u.id=?',
    id,
  ).all<
    Omit<User, 'permissions' | 'roles'> & { name: string | null; permissions: number | null }
  >();
  const record = rows.results[0];
  if (!record) return null;
  return {
    id: record.id,
    email: record.email,
    username: record.username,
    displayName: record.displayName,
    avatarUrl: record.avatarUrl,
    roles: rows.results.flatMap(({ name }) => (name ? [name] : [])),
    permissions: rows.results
      .reduce((mask, row) => mask | BigInt(row.permissions ?? 0), 0n)
      .toString(),
  };
}

export async function currentUser(request: Request, db: D1Database) {
  const digest = await browserHash(request, db);
  if (!digest) return null;
  const tab = requestTab(request);
  if (tab && new URL(request.url).pathname === '/api/users/me') {
    // A new tab starts with the browser's current default and keeps its own account after that.
    await query(
      db,
      'INSERT INTO tab_sessions SELECT browser_hash, ?, user_id FROM tab_sessions WHERE browser_hash=? AND tab_id=? ON CONFLICT DO NOTHING',
      tab,
      digest,
      defaultTab,
    ).run();
  }
  const session = await query(
    db,
    'SELECT user_id FROM tab_sessions WHERE browser_hash=? AND tab_id IN (?,?) ORDER BY (tab_id=?) DESC LIMIT 1',
    digest,
    tab,
    defaultTab,
    tab,
  ).first<{ user_id: string | null }>();
  return session?.user_id ? userById(db, session.user_id) : null;
}

export async function logout(request: Request, db: D1Database) {
  const digest = await browserHash(request, db);
  if (!digest) return json({});
  const tab = requestTab(request);
  await db.batch([
    query(
      db,
      'UPDATE tab_sessions SET user_id=NULL WHERE browser_hash=? AND tab_id=? AND user_id=(SELECT user_id FROM tab_sessions WHERE browser_hash=? AND tab_id=?)',
      digest,
      defaultTab,
      digest,
      tab,
    ),
    query(
      db,
      'INSERT INTO tab_sessions VALUES (?, ?, NULL) ON CONFLICT(browser_hash, tab_id) DO UPDATE SET user_id=NULL',
      digest,
      tab,
    ),
  ]);
  return json({});
}

async function startGoogle(request: Request, env: Environment, origin: string) {
  const db = env.DB;
  const oldDigest = await browserHash(request, db);
  const token = oldDigest ? browserCookie(request)! : randomToken();
  const digest = oldDigest ?? (await hash(token));
  const state = randomToken();
  const verifier = randomToken();
  const nonce = randomToken();
  const now = seconds();
  await db.batch([
    query(db, 'DELETE FROM browser_sessions WHERE expires_at<=?', now),
    query(db, 'DELETE FROM oauth_requests WHERE expires_at<=?', now),
    query(
      db,
      'INSERT INTO browser_sessions VALUES (?, ?) ON CONFLICT(browser_hash) DO UPDATE SET expires_at=excluded.expires_at',
      digest,
      now + maxAge,
    ),
    query(
      db,
      'INSERT INTO oauth_requests VALUES (?, ?, ?, ?, ?, ?)',
      state,
      digest,
      requestTab(request),
      verifier,
      nonce,
      now + 600,
    ),
  ]);
  const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  google.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: origin + callbackPath,
    response_type: 'code',
    scope: 'openid email profile',
    nonce,
    state,
    code_challenge_method: 'S256',
    code_challenge: await hash(verifier),
    prompt: 'select_account',
  }).toString();
  return redirect(google.href, setCookie(token));
}

interface Claims {
  iss: string;
  aud: string;
  sub: string;
  exp: number;
  iat: number;
  nonce: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

async function verifyIdToken(token: string, clientId: string, nonce: string): Promise<Claims> {
  const parts = token.split('.');
  requireCondition(parts.length === 3, 400, 'Google trả về mã không hợp lệ.');
  const [header, body, signature] = parts;
  const metadata = JSON.parse(new TextDecoder().decode(decode(header))) as {
    alg?: string;
    kid?: string;
  };
  requireCondition(
    metadata.alg === 'RS256' && typeof metadata.kid === 'string',
    400,
    'Chữ ký Google không hợp lệ.',
  );
  const certs = await fetch('https://www.googleapis.com/oauth2/v3/certs', {
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  });
  requireCondition(certs.ok, 502, 'Không thể tải khóa xác minh của Google.');
  const { keys } = await certs.json<{ keys: (JsonWebKey & { kid: string })[] }>();
  const jwk = keys.find((key) => key.kid === metadata.kid && key.kty === 'RSA');
  requireCondition(jwk, 400, 'Không tìm thấy khóa xác minh Google.');
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  requireCondition(
    await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      decode(signature),
      new TextEncoder().encode(header + '.' + body),
    ),
    400,
    'Chữ ký Google không hợp lệ.',
  );
  const claims = JSON.parse(new TextDecoder().decode(decode(body))) as Claims;
  const now = seconds();
  requireCondition(
    (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com') &&
      claims.aud === clientId &&
      claims.nonce === nonce &&
      typeof claims.sub === 'string' &&
      claims.sub.length > 0 &&
      typeof claims.exp === 'number' &&
      claims.exp > now &&
      typeof claims.iat === 'number' &&
      claims.iat <= now + 60,
    400,
    'Danh tính Google không hợp lệ.',
  );
  return claims;
}

async function saveGoogleUser(db: D1Database, claims: Claims, email: string) {
  const bySubject = await query(
    db,
    'SELECT id FROM users WHERE google_subject=?',
    claims.sub,
  ).first<string>('id');
  const now = timestamp();
  if (bySubject) {
    await query(
      db,
      'UPDATE users SET email=?, updated_at=? WHERE id=? AND email<>?',
      email,
      now,
      bySubject,
      email,
    ).run();
    return bySubject;
  }

  const existing = await query(
    db,
    'SELECT id, google_subject FROM users WHERE email=?',
    email,
  ).first<{ id: string; google_subject: string | null }>();
  requireCondition(!existing?.google_subject, 409, 'Email đã liên kết với tài khoản Google khác.');
  // Google is authoritative for Gmail. For external mail addresses, never grant an
  // existing role via email alone. Accounts linked before migration keep their subject.
  requireCondition(
    !existing || email.endsWith('@gmail.com'),
    409,
    'Tài khoản cần liên kết bằng danh tính Google đã xác minh.',
  );
  const id = existing?.id ?? newId();
  const displayName =
    (typeof claims.name === 'string' ? claims.name.trim() : '').slice(0, 120) ||
    email.split('@')[0];
  const avatar =
    typeof claims.picture === 'string' &&
    /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(claims.picture)
      ? claims.picture
      : null;
  const write = existing
    ? query(
        db,
        'UPDATE users SET google_subject=?, display_name=?, avatar_url=?, updated_at=? WHERE id=? AND google_subject IS NULL',
        claims.sub,
        displayName,
        avatar,
        now,
        id,
      )
    : query(
        db,
        'INSERT INTO users (id,email,google_subject,display_name,avatar_url,created_at,updated_at,username) VALUES (?,?,?,?,?,?,?,?)',
        id,
        email,
        claims.sub,
        displayName,
        avatar,
        now,
        'user_' + id,
      );
  await db.batch([
    write,
    query(
      db,
      "INSERT INTO user_role (user_id,role_name,created_at,updated_at) SELECT id,'student',?,? FROM users WHERE id=? AND google_subject=? ON CONFLICT(user_id) DO NOTHING",
      now,
      now,
      id,
      claims.sub,
    ),
  ]);
  const linked = await query(
    db,
    'SELECT id FROM users WHERE google_subject=?',
    claims.sub,
  ).first<string>('id');
  requireCondition(linked === id, 409, 'Tài khoản đã liên kết.');
  return id;
}

async function finishGoogle(request: Request, env: Environment, origin: string) {
  const { searchParams } = new URL(request.url);
  const digest = await browserHash(request, env.DB);
  const state = searchParams.get('state');
  if (!digest || !state || !/^[A-Za-z0-9_-]{43}$/.test(state))
    return redirect('/login?error=session');
  const pending = await query(
    env.DB,
    'DELETE FROM oauth_requests WHERE state=? AND browser_hash=? AND expires_at>? RETURNING tab_id, verifier, nonce',
    state,
    digest,
    seconds(),
  ).first<LoginRequest>();
  if (!pending) return redirect('/login?error=session');
  if (searchParams.get('error')) return redirect('/login?error=denied');
  const code = searchParams.get('code');
  if (!code || code.length > 2048) return redirect('/login?error=session');
  let step = 'token_exchange';
  try {
    const form = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      code,
      code_verifier: pending.verifier,
      redirect_uri: origin + callbackPath,
    });
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      body: form.toString(),
    });
    if (!response.ok) {
      const error = await response.json<{ error?: string }>().catch(() => ({ error: '' }));
      const reason =
        [
          'invalid_client',
          'unauthorized_client',
          'invalid_grant',
          'invalid_request',
          'redirect_uri_mismatch',
        ].find((value) => value === error.error) ?? 'other';
      console.warn('Google OAuth token exchange declined', response.status, reason);
      return redirect(
        '/login?error=' +
          (reason === 'invalid_client' ||
          reason === 'unauthorized_client' ||
          reason === 'redirect_uri_mismatch'
            ? 'configuration'
            : reason === 'invalid_grant'
              ? 'session'
              : 'provider'),
      );
    }
    step = 'id_token_validation';
    const { id_token } = await response.json<{ id_token: string }>();
    const claims = await verifyIdToken(id_token, env.GOOGLE_CLIENT_ID!, pending.nonce);
    const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : '';
    if (claims.email_verified !== true || !/^[^\s@]+@[^\s@]+$/.test(email))
      return redirect('/login?error=email');
    step = 'user_link';
    const id = await saveGoogleUser(env.DB, claims, email);
    step = 'session_save';
    const setSession = (tab: string) =>
      query(
        env.DB,
        'INSERT INTO tab_sessions VALUES (?, ?, ?) ON CONFLICT(browser_hash, tab_id) DO UPDATE SET user_id=excluded.user_id',
        digest,
        tab,
        id,
      );
    await env.DB.batch(
      pending.tab_id
        ? [setSession(pending.tab_id), setSession(defaultTab)]
        : [setSession(defaultTab)],
    );
    return redirect('/login');
  } catch (error) {
    console.warn(
      'Google OAuth callback failed',
      step,
      error instanceof ApiError ? error.message : error instanceof Error ? error.name : 'unknown',
    );
    return redirect('/login?error=provider');
  }
}

export function googleLogin(request: Request, env: Environment) {
  const url = new URL(request.url);
  if (
    !env.APP_ORIGIN ||
    url.origin !== env.APP_ORIGIN ||
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET
  ) {
    return redirect('/login?error=configuration');
  }
  return url.pathname === callbackPath
    ? finishGoogle(request, env, env.APP_ORIGIN)
    : startGoogle(request, env, env.APP_ORIGIN);
}
