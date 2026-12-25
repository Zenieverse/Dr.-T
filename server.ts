import * as Sentry from '@sentry/node';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const bundlePath = path.join(process.cwd(), 'dist', 'server.cjs');

// Safely load local .env into process.env if present
try {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const idx = trimmed.indexOf('=');
        if (idx > 0) {
          const k = trimmed.slice(0, idx).trim();
          const v = trimmed.slice(idx + 1).trim();
          if (!process.env[k]) {
            process.env[k] = v;
          }
        }
      }
    }
  }
} catch {
  // ignore
}

// Initialize before loading server.impl.ts or the bundled Google GenAI client.
// AI input/output and inferred user information are intentionally excluded.
const sentryDsn = (process.env.SENTRY_DSN || '').trim();
if (sentryDsn) {
  const configuredRate = Number(process.env.SENTRY_TRACES_SAMPLE_RATE);
  const tracesSampleRate = Number.isFinite(configuredRate)
    ? Math.max(0, Math.min(1, configuredRate))
    : (process.env.NODE_ENV === 'production' ? 0.1 : 1.0);

  Sentry.init({
    dsn: sentryDsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
    tracesSampleRate,
    sendDefaultPii: false,
    maxBreadcrumbs: 0,
    dataCollection: {
      userInfo: false,
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
    },
    // Defense in depth: keep request/user/payload content out of error events too.
    beforeSend(event) {
      delete event.user;
      delete event.request;
      delete event.extra;
      delete event.breadcrumbs;
      if (event.message) event.message = 'Redacted exception message';
      for (const exception of event.exception?.values || []) {
        exception.value = 'Redacted exception message';
      }
      return event;
    },
  });
}

if (fs.existsSync(bundlePath) && process.env.npm_lifecycle_event !== 'dev') {
  require(bundlePath);
} else {
  await import('./server.impl.ts');
}
