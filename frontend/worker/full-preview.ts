interface PreviewEnvironment {
  PREVIEW_ORIGIN: string;
}

export default {
  async fetch(request: Request, env: PreviewEnvironment): Promise<Response> {
    const publicUrl = new URL(request.url);
    const origin = new URL(env.PREVIEW_ORIGIN);
    const target = new URL(origin);
    target.pathname = publicUrl.pathname;
    target.search = publicUrl.search;

    // Quick Tunnels do not carry SSE. The classroom and teacher report retry via polling.
    if (/^\/api\/courses\/[^/]+\/progress-events$/.test(publicUrl.pathname)) {
      return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }

    const upstream = new Request(target, request);
    upstream.headers.delete('Host');
    upstream.headers.delete('Forwarded');
    upstream.headers.set('X-Forwarded-Host', publicUrl.host);
    upstream.headers.set('X-Forwarded-Proto', 'https');
    upstream.headers.set('X-Forwarded-Port', '443');
    upstream.headers.delete('X-Forwarded-Prefix');

    try {
      const result = await fetch(upstream, { redirect: 'manual' });
      const location = result.headers.get('Location');
      if (!location) return result;
      const redirect = new URL(location, target);
      if (redirect.origin !== origin.origin) return result;
      const publicRedirect = new URL(publicUrl.origin);
      publicRedirect.pathname = redirect.pathname;
      publicRedirect.search = redirect.search;
      publicRedirect.hash = redirect.hash;
      const response = new Response(result.body, result);
      response.headers.set('Location', publicRedirect.href);
      return response;
    } catch {
      return new Response('Bản thử Góc Học Tập hiện chưa kết nối được máy chủ.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  },
} satisfies ExportedHandler<PreviewEnvironment>;
