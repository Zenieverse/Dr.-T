import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, 'client');

export default defineConfig(({ command }) => {
  if (command === 'build') {
    process.env.NODE_ENV = 'production';
  }
  return {
    plugins: [react(), tailwindcss()],
    root: clientDir,
    base: './',
    publicDir: path.resolve(__dirname, 'assets'),
    build: {
      outDir: path.resolve(__dirname, 'dist/client'),
      emptyOutDir: true,
      rollupOptions: {
        input: path.resolve(clientDir, 'index.html'),
      },
    },
  server: {
    port: 3001,
    allowedHosts: ['.app.github.dev'],
    proxy: {
      '/api/zen-town': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: false,
        configure: (proxy) => {
          const hostnameOnly = (value: unknown): string | null => {
            const raw =
              typeof value === 'string'
                ? value.split(',')[0].trim()
                : Array.isArray(value) && typeof value[0] === 'string'
                  ? value[0].split(',')[0].trim()
                  : '';
            if (!raw || raw.toLowerCase() === 'null') return null;
            try {
              return new URL(raw.includes('://') ? raw : `http://${raw}`).hostname;
            } catch {
              return null;
            }
          };

          const isSessionRequest = (url?: string) =>
            url?.split('?')[0] === '/api/zen-town/auth/session';

          proxy.on('proxyReq', (proxyReq, req) => {
            const incomingHost = req.headers.host;
            if (incomingHost) {
              proxyReq.setHeader('x-forwarded-host', incomingHost);
            }
            if (!isSessionRequest(req.url)) return;
            console.info('[zen-town proxy diagnostic] request', {
              originHostname: hostnameOnly(req.headers.origin),
              incomingHostHostname: hostnameOnly(req.headers.host),
              outgoingXForwardedHostHostname: hostnameOnly(
                proxyReq.getHeader('x-forwarded-host')
              ),
            });
          });

          proxy.on('proxyRes', (proxyRes, req) => {
            if (!isSessionRequest(req.url)) return;
            const status = proxyRes.statusCode ?? 0;
            const errorCode =
              status === 403
                ? 'ORIGIN_MISMATCH'
                : status === 429
                  ? 'RATE_LIMITED'
                  : status >= 400
                    ? `HTTP_${status}`
                    : 'NONE';
            console.info('[zen-town proxy diagnostic] response', { status, errorCode });
          });
        },
      },
    },
  },
  };
});
