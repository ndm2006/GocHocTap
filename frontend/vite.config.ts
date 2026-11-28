import { defineConfig, loadEnv, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig(async ({ command, mode }) => {
  const isDemo = command === 'serve' && mode === 'demo';
  const plugins: PluginOption[] = [react(), tailwindcss()];
  if (isDemo) {
    const { demoApi } = await import('./demo-api');
    plugins.push(demoApi());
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
