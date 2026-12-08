import { defineConfig, loadEnv, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { Readable } from 'node:stream';

// https://vite.dev/config/
export default defineConfig(async ({ command, mode }) => {
  const isDemo = command === 'serve' && mode === 'demo';
  const plugins: PluginOption[] = [react(), tailwindcss()];
  if (isDemo) {
    const { createDemoApi } = await import('./demo-api');
    const api = createDemoApi();
    plugins.push({
      name: 'gochoctap-demo-api',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = new URL(req.url ?? '/', 'http://localhost');
          if (!url.pathname.startsWith('/api/')) return next();
          const method = req.method ?? 'GET';
          const body = ['GET', 'HEAD'].includes(method)
            ? undefined
            : (Readable.toWeb(req) as unknown as ReadableStream);
          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (value !== undefined)
              headers.set(key, Array.isArray(value) ? value.join(', ') : value);
          }
          const request = new Request(url, {
            method,
            headers,
            body,
            duplex: 'half',
          } as RequestInit);
          void api
            .fetch(request)
            .then(async (result) => {
              const bytes = Buffer.from(await result.arrayBuffer());
              const headers = Object.fromEntries(result.headers);
              delete headers['set-cookie'];
              res.writeHead(result.status, {
                ...headers,
                'set-cookie': result.headers.getSetCookie(),
              });
              res.end(bytes);
            })
            .catch(next);
        });
      },
    });
  }
  const env = loadEnv(mode, process.cwd(), '');
  const rootEnv = loadEnv(mode, '../', '');

  const port = parseInt(env.FRONTEND_PORT || rootEnv.FRONTEND_PORT || '5173');
  const backendPort = env.APP_PORT || rootEnv.APP_PORT || '8080';

  const backend = `http://localhost:${backendPort}`;
  const oauthProxy = { target: backend, changeOrigin: false };

  return {
    plugins,
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: isDemo ? 'localhost' : undefined,
      port: isDemo ? 5174 : port,
      strictPort: true,
      proxy: isDemo
        ? undefined
        : {
            '/api': backend,
            '/login/oauth2': oauthProxy,
            '/oauth2': oauthProxy,
          },
    },
  };
});
