// ============================================================================
// DR. T — CMC DURABLE FIRESTORE ALERT PERSISTENCE VERIFICATION SUITE
// Run via: npm run test:cmc-alerts
// Covers:
//   1. Validation & Production fail-closed rules (refuses file fallback in prod/staging/judging)
//   2. Full Firestore REST v1 wire-protocol roundtrips via isolated local HTTP server:
//      - CRUD, batch evaluation history, restart durability, multi-instance consistency
//      - Optimistic concurrency conflict (409/412) retry without clobbering concurrent toggle
//      - Idempotent POST retries (`Idempotency-Key` & `idempotencyKey`)
//      - Tenant isolation (`ownerUid` scoping, 403 cross-tenant block, 401 prod auth gate)
//      - Failure modes: missing ADC token, HTTP 403, HTTP 503, HTTP timeout (no secret leak)
//   3. Migration helper (`migrate-cmc-alerts.ts`) dry-run & idempotent write verification
//   4. LIVE Cloud Firestore roundtrip against dev database (when GCP sandbox ADC is reachable),
//      strictly using isolated `test-cmc-persist-*` owner IDs and cleaning up all test docs.
// ============================================================================

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

import { CmcClient, CmcClientError } from '../src/server/cmc/cmcClient';
import {
  CmcAlertStore,
  CmcFirestoreAlertRepository,
  CmcMemoryAlertRepository,
  createCmcAlertRepository,
  CMC_ALERTS_COLLECTION,
  initializeCmcAlertRepository,
  resetDefaultCmcAlertRepositoryForTest,
} from '../src/server/cmc/cmcAlertStore';
import { registerCmcRoutes } from '../src/server/cmc/cmcRouter';
import {
  fromFirestoreValue,
  probePopulationFirestorePersistence,
} from '../src/server/populationHealthFirestoreStore';
import {
  DEV_FIRESTORE_DATABASE_ID,
  DEV_FIRESTORE_PROJECT_ID,
  ProductionConfigurationError,
  resolveCmcAlertStoreMode,
  validateStartupConfiguration,
} from '../src/server/runtimeEnvironment';
import { runCmcAlertMigration } from './migrate-cmc-alerts';

let passed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    throw err;
  }
}

interface StoredFirestoreRecord {
  name: string;
  fields: Record<string, any>;
  createTime: string;
  updateTime: string;
  rev: number;
}

interface MockFirestoreState {
  docs: Map<string, StoredFirestoreRecord>;
  failMode: 'none' | 'unavailable_503' | 'forbidden_403' | 'timeout';
  injectOnceConflictOnDocId: string | null;
  revCounter: number;
}

function startMockFirestoreRestServer(): Promise<{
  origin: string;
  state: MockFirestoreState;
  close: () => Promise<void>;
}> {
  const state: MockFirestoreState = {
    docs: new Map(),
    failMode: 'none',
    injectOnceConflictOnDocId: null,
    revCounter: 1,
  };

  const nextTimestamp = () => {
    state.revCounter += 1;
    return `2026-12-09T15:00:${String(state.revCounter % 60).padStart(2, '0')}.${String(
      state.revCounter
    ).padStart(6, '0')}Z`;
  };

  const server = http.createServer(async (req, res) => {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) {
      res.statusCode = 401;
      res.end(JSON.stringify({ error: { message: 'Missing bearer token' } }));
      return;
    }

    if (state.failMode === 'timeout') {
      // Intentionally wait longer than repository timeout
      await new Promise((r) => setTimeout(r, 900));
      if (res.writableEnded) return;
      res.statusCode = 504;
      res.end(JSON.stringify({ error: { message: 'Gateway Timeout' } }));
      return;
    }

    if (state.failMode === 'unavailable_503') {
      res.statusCode = 503;
      res.end(JSON.stringify({ error: { message: 'Service Unavailable' } }));
      return;
    }

    if (state.failMode === 'forbidden_403') {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: { message: 'Permission denied' } }));
      return;
    }

    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const bodyText = Buffer.concat(chunks).toString('utf8');
    const bodyJson = bodyText ? JSON.parse(bodyText) : {};

    res.setHeader('Content-Type', 'application/json');

    // Match .../documents:runQuery
    if (req.method === 'POST' && url.pathname.endsWith('/documents:runQuery')) {
      const sq = bodyJson?.structuredQuery || {};
      const colId = sq?.from?.[0]?.collectionId;
      const filterPath = sq?.where?.fieldFilter?.field?.fieldPath;
      const filterVal = fromFirestoreValue(sq?.where?.fieldFilter?.value);
      const limit = Number(sq?.limit) || 100;

      const results: Array<{ document: StoredFirestoreRecord }> = [];
      for (const [key, doc] of state.docs.entries()) {
        if (!key.startsWith(`${colId}/`)) continue;
        if (filterPath && fromFirestoreValue(doc.fields?.[filterPath]) !== filterVal) {
          continue;
        }
        results.push({ document: doc });
        if (results.length >= limit) break;
      }

      if (results.length === 0) {
        res.statusCode = 200;
        res.end(JSON.stringify([{ readTime: nextTimestamp() }]));
        return;
      }
      res.statusCode = 200;
      res.end(JSON.stringify(results));
      return;
    }

    const docsPrefix = '/documents/';
    const docsIdx = url.pathname.indexOf(docsPrefix);
    if (docsIdx === -1) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: { message: 'Unknown Firestore path' } }));
      return;
    }

    const relPath = url.pathname.slice(docsIdx + docsPrefix.length);
    const parts = relPath.split('/').filter(Boolean);

    // POST /documents/{collection}?documentId={id}
    if (req.method === 'POST' && parts.length === 1) {
      const col = parts[0];
      const docId = url.searchParams.get('documentId') || crypto.randomBytes(6).toString('hex');
      const key = `${col}/${docId}`;
      if (state.docs.has(key)) {
        res.statusCode = 409;
        res.end(JSON.stringify({ error: { status: 'ALREADY_EXISTS', message: 'Document already exists' } }));
        return;
      }
      const ts = nextTimestamp();
      const record: StoredFirestoreRecord = {
        name: `projects/test/databases/test/documents/${key}`,
        fields: bodyJson.fields || {},
        createTime: ts,
        updateTime: ts,
        rev: state.revCounter,
      };
      state.docs.set(key, record);
      res.statusCode = 200;
      res.end(JSON.stringify(record));
      return;
    }

    if (parts.length === 2) {
      const [col, docId] = parts;
      const key = `${col}/${decodeURIComponent(docId)}`;

      if (req.method === 'GET') {
        const doc = state.docs.get(key);
        if (!doc) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: { status: 'NOT_FOUND', message: 'Not found' } }));
          return;
        }
        res.statusCode = 200;
        res.end(JSON.stringify(doc));
        return;
      }

      if (req.method === 'PATCH') {
        const existing = state.docs.get(key);
        if (!existing) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: { status: 'NOT_FOUND', message: 'Not found' } }));
          return;
        }
        if (state.injectOnceConflictOnDocId === docId) {
          state.injectOnceConflictOnDocId = null;
          // Simulate concurrent modification changing `enabled` to false from another Cloud Run instance!
          existing.fields.enabled = { booleanValue: false };
          existing.updateTime = nextTimestamp();
          res.statusCode = 409;
          res.end(
            JSON.stringify({
              error: { status: 'FAILED_PRECONDITION', message: 'Simulated concurrent update conflict' },
            })
          );
          return;
        }

        const expectedUpdateTime = url.searchParams.get('currentDocument.updateTime');
        if (expectedUpdateTime && expectedUpdateTime !== existing.updateTime) {
          res.statusCode = 409;
          res.end(
            JSON.stringify({ error: { status: 'FAILED_PRECONDITION', message: 'updateTime mismatch' } })
          );
          return;
        }

        const masks = url.searchParams.getAll('updateMask.fieldPaths');
        const nextFields = { ...existing.fields };
        if (masks.length > 0) {
          for (const field of masks) {
            if (bodyJson.fields && field in bodyJson.fields) {
              nextFields[field] = bodyJson.fields[field];
            }
          }
        } else {
          Object.assign(nextFields, bodyJson.fields || {});
        }
        const ts = nextTimestamp();
        const updated: StoredFirestoreRecord = {
          ...existing,
          fields: nextFields,
          updateTime: ts,
          rev: state.revCounter,
        };
        state.docs.set(key, updated);
        res.statusCode = 200;
        res.end(JSON.stringify(updated));
        return;
      }

      if (req.method === 'DELETE') {
        const existing = state.docs.get(key);
        if (!existing) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: { status: 'NOT_FOUND', message: 'Not found' } }));
          return;
        }
        const expectedUpdateTime = url.searchParams.get('currentDocument.updateTime');
        if (expectedUpdateTime && expectedUpdateTime !== existing.updateTime) {
          res.statusCode = 409;
          res.end(JSON.stringify({ error: { status: 'FAILED_PRECONDITION', message: 'updateTime mismatch' } }));
          return;
        }
        state.docs.delete(key);
        res.statusCode = 200;
        res.end(JSON.stringify({}));
        return;
      }
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: { message: 'Unsupported Firestore mock route' } }));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      resolve({
        origin: `http://127.0.0.1:${addr.port}`,
        state,
        close: () => new Promise<void>((resClose) => server.close(() => resClose())),
      });
    });
  });
}

function startMockQuotesCmcServer(): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const convert = (url.searchParams.get('convert') || 'USD').toUpperCase();
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/v1/cryptocurrency/quotes/latest') {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          status: { timestamp: '2026-12-09T15:00:00.000Z', error_code: 0, credit_count: 1 },
          data: {
            BTC: {
              id: 1,
              name: 'Bitcoin',
              symbol: 'BTC',
              slug: 'bitcoin',
              cmc_rank: 1,
              quote: {
                [convert]: {
                  price: 99123.45,
                  volume_24h: 45_000_000_000,
                  percent_change_24h: 2.8,
                  market_cap: 1_960_000_000_000,
                  last_updated: '2026-12-09T14:59:00.000Z',
                },
              },
            },
            ETH: {
              id: 1027,
              name: 'Ethereum',
              symbol: 'ETH',
              slug: 'ethereum',
              cmc_rank: 2,
              quote: {
                [convert]: {
                  price: 3710.2,
                  volume_24h: 21_000_000_000,
                  percent_change_24h: -1.1,
                  market_cap: 446_000_000_000,
                  last_updated: '2026-12-09T14:59:00.000Z',
                },
              },
            },
          },
        })
      );
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ status: { error_code: 404, error_message: 'Not found' } }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise<void>((resClose) => server.close(() => resClose())),
      });
    });
  });
}

async function withEnv(vars: Record<string, string | undefined>, fn: () => Promise<void> | void) {
  const prev = new Map<string, string | undefined>();
  for (const [k, v] of Object.entries(vars)) {
    prev.set(k, process.env[k]);
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    await fn();
  } finally {
    for (const [k, v] of prev.entries()) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

async function main() {
  console.log('Running Dr. T CMC Durable Alert Persistence Verification Suite...');

  await test('CMC_ALERT_STORE_MODE rules: prod requires firestore, rejects memory/file/missing/invalid cleanly', async () => {
    const validProdBaseEnv = {
      DRT_RUNTIME_ENV: 'production',
      DRT_FIREBASE_PROJECT_ID: 'drt-prod-project',
      FIRESTORE_DATABASE_ID: 'drt-prod-db',
      POPULATION_GUEST_TOKEN_SECRET: 'SUPER_SECRET_PROD_KEY_32_CHARS_MINIMUM_VALUE',
    };

    // Production + firestore -> selects Firestore adapter & succeeds
    const prodRepo = createCmcAlertRepository({
      ...validProdBaseEnv,
      CMC_ALERT_STORE_MODE: 'firestore',
    });
    assert.ok(prodRepo instanceof CmcFirestoreAlertRepository);
    const prodInfo = prodRepo.getBackendInfo();
    assert.equal(prodInfo.mode, 'firestore');
    assert.equal(prodInfo.backend, 'firestore');
    assert.equal(prodInfo.durableAcrossRestarts, true);
    assert.equal(prodInfo.configuredExplicitly, true);
    assert.equal(prodInfo.databaseConfigured, true);
    // Never leaks project IDs, DB IDs, paths, or secrets
    const serializedProdInfo = JSON.stringify(prodInfo);
    assert.ok(!serializedProdInfo.includes('drt-prod-project'));
    assert.ok(!serializedProdInfo.includes('drt-prod-db'));
    assert.ok(!serializedProdInfo.includes('SUPER_SECRET_PROD_KEY'));

    // Production + memory / file / missing / invalid -> rejected across production, staging, public_judging
    for (const envName of ['production', 'staging', 'public_judging']) {
      for (const badMode of ['memory', 'file', undefined, '', 'redis', 'MEMORY_SECRET_TOKEN_XYZ']) {
        const testEnv: NodeJS.ProcessEnv = {
          DRT_RUNTIME_ENV: envName,
          DRT_FIREBASE_PROJECT_ID: 'drt-prod-project',
          FIRESTORE_DATABASE_ID: 'drt-prod-db',
          POPULATION_GUEST_TOKEN_SECRET: 'SUPER_SECRET_PROD_KEY_32_CHARS_MINIMUM_VALUE',
          DRT_SYNTHETIC_ONLY: envName === 'public_judging' ? 'true' : undefined,
        };
        if (badMode !== undefined) {
          testEnv.CMC_ALERT_STORE_MODE = badMode;
        }
        assert.throws(
          () => resolveCmcAlertStoreMode(testEnv),
          ProductionConfigurationError,
          `Expected ${envName} to reject CMC_ALERT_STORE_MODE=${String(badMode)}`
        );
        assert.throws(
          () => createCmcAlertRepository(testEnv),
          ProductionConfigurationError
        );
        assert.throws(
          () =>
            validateStartupConfiguration(testEnv, {
              verifiedInfrastructureMaxInstances: 1,
              verificationSource: 'cloud_run_admin_api',
            }),
          (err: any) =>
            err instanceof ProductionConfigurationError &&
            !err.message.includes('MEMORY_SECRET_TOKEN_XYZ') &&
            !err.message.includes('SUPER_SECRET_PROD_KEY')
        );
      }

      await withEnv(
        {
          DRT_RUNTIME_ENV: envName,
          DRT_FIREBASE_PROJECT_ID: 'drt-prod-project',
          FIRESTORE_DATABASE_ID: 'drt-prod-db',
          POPULATION_GUEST_TOKEN_SECRET: 'SUPER_SECRET_PROD_KEY_32_CHARS_MINIMUM_VALUE',
          DRT_SYNTHETIC_ONLY: envName === 'public_judging' ? 'true' : undefined,
        },
        () => {
          assert.throws(() => new CmcAlertStore(), ProductionConfigurationError);
          assert.throws(() => new CmcMemoryAlertRepository(), ProductionConfigurationError);
        }
      );
    }

    // Invalid mode is also rejected in development
    assert.throws(
      () =>
        createCmcAlertRepository({
          DRT_RUNTIME_ENV: 'development',
          CMC_ALERT_STORE_MODE: 'sqlite',
        }),
      ProductionConfigurationError
    );

    // Production + CMC_ALERT_STORE_MODE=firestore with dev DB still fails closed
    assert.throws(
      () =>
        createCmcAlertRepository({
          DRT_RUNTIME_ENV: 'production',
          DRT_FIREBASE_PROJECT_ID: DEV_FIRESTORE_PROJECT_ID,
          FIRESTORE_DATABASE_ID: DEV_FIRESTORE_DATABASE_ID,
          POPULATION_GUEST_TOKEN_SECRET: 'SUPER_SECRET_PROD_KEY_32_CHARS_MINIMUM_VALUE',
          CMC_ALERT_STORE_MODE: 'firestore',
        }),
      ProductionConfigurationError
    );
  });

  await test('Development explicitly selected memory and file adapters work and appear in /api/cmc/status without secrets', async () => {
    const devAlertsFile = path.join(process.cwd(), '.data', 'cmc-intelligence-alerts.json');
    const hadDevFile = fs.existsSync(devAlertsFile);
    const prevDevContent = hadDevFile ? fs.readFileSync(devAlertsFile, 'utf8') : null;

    try {
      const memRepo = createCmcAlertRepository({
        DRT_RUNTIME_ENV: 'development',
        CMC_ALERT_STORE_MODE: 'memory',
      });
      assert.ok(memRepo instanceof CmcMemoryAlertRepository);
      assert.ok(!(memRepo instanceof CmcAlertStore));
      const memInfo = memRepo.getBackendInfo();
      assert.equal(memInfo.mode, 'memory');
      assert.equal(memInfo.backend, 'memory_dev_only');
      assert.equal(memInfo.durableAcrossRestarts, false);
      assert.equal(memInfo.configuredExplicitly, true);

      const savedMem = await memRepo.createAlert(
        { symbol: 'SOL', condition: 'price_below', threshold: 300, currency: 'USD' },
        'dev-mem-user'
      );
      assert.equal((await memRepo.listAlerts('dev-mem-user')).length, 1);
      await memRepo.toggleAlert(savedMem.id, false, 'dev-mem-user');
      assert.equal((await memRepo.listAlerts('dev-mem-user'))[0].enabled, false);
      assert.equal(await memRepo.deleteAlert(savedMem.id, 'dev-mem-user'), true);

      // Expose memory mode cleanly in /api/cmc/status
      const memApp = express();
      memApp.use(express.json());
      registerCmcRoutes(memApp, () => null, { alertStore: memRepo });
      const memSrv = http.createServer(memApp);
      await new Promise<void>((res) => memSrv.listen(0, '127.0.0.1', res));
      try {
        const port = (memSrv.address() as any).port;
        const statusRes = await fetch(`http://127.0.0.1:${port}/api/cmc/status`);
        assert.equal(statusRes.status, 200);
        const statusJson = await statusRes.json();
        assert.equal(statusJson.alertPersistence.mode, 'memory');
        assert.equal(statusJson.alertPersistence.backend, 'memory_dev_only');
      } finally {
        await new Promise<void>((res) => memSrv.close(() => res()));
      }

      // Development + explicitly selected file adapter works cleanly
      const fileRepo = createCmcAlertRepository({
        DRT_RUNTIME_ENV: 'development',
        CMC_ALERT_STORE_MODE: 'file',
      });
      assert.ok(fileRepo instanceof CmcAlertStore);
      const fileInfo = fileRepo.getBackendInfo();
      assert.equal(fileInfo.mode, 'file');
      assert.equal(fileInfo.backend, 'file_dev_only');
      assert.equal(fileInfo.configuredExplicitly, true);
      assert.ok(!JSON.stringify(fileInfo).includes('.data'));

      const savedFile = await fileRepo.createAlert(
        { symbol: 'ETH', condition: 'price_above', threshold: 2500, currency: 'USD' },
        'dev-file-user'
      );
      assert.equal((await fileRepo.listAlerts('dev-file-user')).length, 1);
      await fileRepo.deleteAlert(savedFile.id, 'dev-file-user');

      const fileApp = express();
      fileApp.use(express.json());
      registerCmcRoutes(fileApp, () => null, { alertStore: fileRepo });
      const fileSrv = http.createServer(fileApp);
      await new Promise<void>((res) => fileSrv.listen(0, '127.0.0.1', res));
      try {
        const port = (fileSrv.address() as any).port;
        const statusRes = await fetch(`http://127.0.0.1:${port}/api/cmc/status`);
        assert.equal(statusRes.status, 200);
        const statusJson = await statusRes.json();
        assert.equal(statusJson.alertPersistence.mode, 'file');
        assert.equal(statusJson.alertPersistence.backend, 'file_dev_only');
      } finally {
        await new Promise<void>((res) => fileSrv.close(() => res()));
      }

      // Verify initializeCmcAlertRepository resets default cleanly
      initializeCmcAlertRepository({ DRT_RUNTIME_ENV: 'development', CMC_ALERT_STORE_MODE: 'memory' });
      resetDefaultCmcAlertRepositoryForTest();
    } finally {
      if (hadDevFile && prevDevContent !== null) {
        fs.writeFileSync(devAlertsFile, prevDevContent, 'utf8');
      } else if (!hadDevFile && fs.existsSync(devAlertsFile)) {
        fs.unlinkSync(devAlertsFile);
      }
    }
  });

  const mockFs = await startMockFirestoreRestServer();
  const mockCmc = await startMockQuotesCmcServer();
  const cmcClient = new CmcClient({ apiKey: 'mock-cmc-key-1234', baseUrl: mockCmc.baseUrl });

  try {
    const repoOptions = {
      projectId: 'drt-prod-project',
      databaseId: 'drt-prod-alerts-db',
      firestoreApiOrigin: mockFs.origin,
      accessTokenProvider: async () => 'mock-google-oauth-token-secret',
      requestTimeoutMs: 450,
    };

    const instanceA = new CmcFirestoreAlertRepository(repoOptions);
    const instanceB = new CmcFirestoreAlertRepository(repoOptions);

    await test('Firestore CRUD, evaluation telemetry, restart persistence, and multi-instance consistency (Mock REST server)', async () => {
      const info = instanceA.getBackendInfo();
      assert.equal(info.backend, 'firestore');
      assert.equal(info.durableAcrossRestarts, true);
      assert.equal(info.multiInstanceSafe, true);
      assert.equal(info.collection, CMC_ALERTS_COLLECTION);

      // Instance A creates rule for tenant u1
      const created = await instanceA.createAlert(
        {
          symbol: 'BTC',
          condition: 'price_above',
          threshold: 95000,
          currency: 'USD',
          note: 'Breakout watch',
        },
        'user-alpha'
      );
      assert.equal(created.ownerUid, 'user-alpha');
      assert.equal(created.enabled, true);

      // Simulate restart / separate Cloud Run instance B reading persisted alert
      const instanceBList = await instanceB.listAlerts('user-alpha');
      assert.equal(instanceBList.length, 1);
      assert.equal(instanceBList[0].id, created.id);
      assert.equal(instanceBList[0].note, 'Breakout watch');

      // Instance B evaluates live quotes and persists triggered telemetry
      const evalRes = await instanceB.evaluateActiveAlerts(cmcClient, 'USD', 'user-alpha');
      assert.equal(evalRes.checkedCount, 1);
      assert.equal(evalRes.triggered.length, 1);
      assert.equal(evalRes.triggered[0].rule.evaluationCount, 1);
      assert.ok(evalRes.triggered[0].rule.lastTriggeredAt);

      // Freshly constructed "post-restart" Instance C sees updated evaluation telemetry
      const afterRestart = new CmcFirestoreAlertRepository(repoOptions);
      const reloaded = await afterRestart.listAlerts('user-alpha');
      assert.equal(reloaded[0].evaluationCount, 1);
      assert.ok(reloaded[0].lastEvaluatedAt);
      assert.equal(reloaded[0].lastMeasuredValue, 99123.45);
    });

    await test('Idempotent creation deduplicates repeated submits without duplicate Firestore docs', async () => {
      const r1 = await instanceA.createAlertIdempotent(
        {
          symbol: 'ETH',
          condition: 'price_above',
          threshold: 3500,
          currency: 'USD',
          idempotencyKey: 'req-eth-2026-01',
        },
        'user-idem'
      );
      assert.equal(r1.deduplicated, false);

      const r2 = await instanceB.createAlertIdempotent(
        {
          symbol: 'ETH',
          condition: 'price_above',
          threshold: 3500,
          currency: 'USD',
          idempotencyKey: 'req-eth-2026-01',
        },
        'user-idem'
      );
      assert.equal(r2.deduplicated, true);
      assert.equal(r2.rule.id, r1.rule.id);

      const list = await instanceA.listAlerts('user-idem');
      assert.equal(list.length, 1);
    });

    await test('Optimistic concurrency conflict retry preserves concurrent toggle while committing evaluation telemetry', async () => {
      const r = await instanceA.createAlert(
        { symbol: 'BTC', condition: 'price_above', threshold: 90000, currency: 'USD' },
        'user-concurrency'
      );

      // Next PATCH on `r.id` simulates another instance setting `enabled = false` + returning 409 CONFLICT
      mockFs.state.injectOnceConflictOnDocId = r.id;

      const evalRes = await instanceB.evaluateActiveAlerts(cmcClient, 'USD', 'user-concurrency');
      assert.equal(evalRes.triggered.length, 1);
      // Because evaluate uses updateMask.fieldPaths ONLY for telemetry and retries on 409,
      // the concurrent `enabled = false` state from the other instance was NOT clobbered!
      assert.equal(evalRes.triggered[0].rule.enabled, false);
      assert.equal(evalRes.triggered[0].rule.evaluationCount, 1);
    });

    await test('Tenant isolation: cross-user list is empty, cross-user toggle/delete returns 403 Forbidden', async () => {
      const aliceAlerts = await instanceA.listAlerts('user-alpha');
      assert.ok(aliceAlerts.length >= 1);
      const aliceId = aliceAlerts[0].id;

      const bobAlerts = await instanceA.listAlerts('user-bob');
      assert.equal(bobAlerts.length, 0);

      await assert.rejects(
        () => instanceA.toggleAlert(aliceId, false, 'user-bob'),
        (err: any) => err?.statusCode === 403 && err?.code === 'FORBIDDEN'
      );
      await assert.rejects(
        () => instanceA.deleteAlert(aliceId, 'user-bob'),
        (err: any) => err?.statusCode === 403 && err?.code === 'FORBIDDEN'
      );

      // Owner Alice can delete her own alert cleanly
      const deleted = await instanceA.deleteAlert(aliceId, 'user-alpha');
      assert.equal(deleted, true);
      assert.equal((await instanceA.listAlerts('user-alpha')).length, 0);
    });

    await test('Failure handling: missing ADC token, 503, 403, and timeout surface explicit 503 without ephemeral fallback', async () => {
      const noTokenRepo = new CmcFirestoreAlertRepository({
        ...repoOptions,
        accessTokenProvider: async () => null,
      });
      await assert.rejects(
        () => noTokenRepo.listAlerts('u1'),
        (err: any) => err instanceof CmcClientError && err.statusCode === 503
      );

      // Router /api/cmc/alerts must return 503 and NEVER fall back to in-memory or file alerts
      const failApp = express();
      failApp.use(express.json());
      registerCmcRoutes(failApp, () => null, { cmcClient, alertStore: noTokenRepo });
      const failSrv = http.createServer(failApp);
      await new Promise<void>((res) => failSrv.listen(0, '127.0.0.1', res));
      try {
        const port = (failSrv.address() as any).port;
        const rList = await fetch(`http://127.0.0.1:${port}/api/cmc/alerts`);
        assert.equal(rList.status, 503);
        const rCreate = await fetch(`http://127.0.0.1:${port}/api/cmc/alerts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol: 'BTC', condition: 'price_above', threshold: 90000 }),
        });
        assert.equal(rCreate.status, 503);
      } finally {
        await new Promise<void>((res) => failSrv.close(() => res()));
      }

      mockFs.state.failMode = 'unavailable_503';
      await assert.rejects(
        () => instanceA.listAlerts('u1'),
        (err: any) =>
          err instanceof CmcClientError &&
          err.statusCode === 503 &&
          !err.message.includes('mock-google-oauth-token-secret')
      );
      await assert.rejects(
        () =>
          instanceA.createAlert(
            { symbol: 'BTC', condition: 'price_above', threshold: 90000, currency: 'USD' },
            'u1'
          ),
        (err: any) => err instanceof CmcClientError && err.statusCode === 503
      );

      mockFs.state.failMode = 'forbidden_403';
      await assert.rejects(
        () => instanceA.listAlerts('u1'),
        (err: any) => err instanceof CmcClientError && err.statusCode === 503 && err.message.includes('403')
      );

      mockFs.state.failMode = 'timeout';
      await assert.rejects(
        () => instanceA.listAlerts('u1'),
        (err: any) => err instanceof CmcClientError && err.statusCode === 503 && err.message.toLowerCase().includes('timed out')
      );

      mockFs.state.failMode = 'none';
    });

    await test('Express Router: unauthenticated alert endpoints rejected 401 in production; idempotency & malformed PATCH validated', async () => {
      const app = express();
      app.use(express.json());
      registerCmcRoutes(app, () => null, { cmcClient, alertStore: instanceA });
      const srv = http.createServer(app);
      await new Promise<void>((res) => srv.listen(0, '127.0.0.1', res));
      const port = (srv.address() as any).port;
      const base = `http://127.0.0.1:${port}`;

      try {
        // Production blocks all unauthenticated alert reads/writes/evaluations
        await withEnv({ DRT_RUNTIME_ENV: 'production' }, async () => {
          for (const [method, urlPath] of [
            ['GET', '/api/cmc/alerts'],
            ['POST', '/api/cmc/alerts'],
            ['PATCH', '/api/cmc/alerts/abc'],
            ['DELETE', '/api/cmc/alerts/abc'],
            ['POST', '/api/cmc/alerts/evaluate'],
          ]) {
            const r = await fetch(`${base}${urlPath}`, { method });
            assert.equal(r.status, 401, `Expected 401 for ${method} ${urlPath} in production`);
          }
        });

        // Development allows workspace alerts with Idempotency-Key header and rejects non-boolean PATCH
        const p1 = await fetch(`${base}/api/cmc/alerts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': 'router-idem-1',
          },
          body: JSON.stringify({
            symbol: 'BTC',
            condition: 'price_above',
            threshold: 50000,
            currency: 'USD',
          }),
        });
        assert.equal(p1.status, 201);
        const p1Json = await p1.json();

        const p2 = await fetch(`${base}/api/cmc/alerts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': 'router-idem-1',
          },
          body: JSON.stringify({
            symbol: 'BTC',
            condition: 'price_above',
            threshold: 50000,
            currency: 'USD',
          }),
        });
        assert.equal(p2.status, 200);
        const p2Json = await p2.json();
        assert.equal(p2Json.deduplicated, true);
        assert.equal(p2Json.alert.id, p1Json.alert.id);

        const badPatch = await fetch(`${base}/api/cmc/alerts/${p1Json.alert.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: 'yes' }),
        });
        assert.equal(badPatch.status, 400);

        const statusRes = await fetch(`${base}/api/cmc/status`);
        const statusJson = await statusRes.json();
        assert.equal(statusJson.alertPersistence.backend, 'firestore');
        assert.equal(statusJson.alertPersistence.multiInstanceSafe, true);
      } finally {
        await new Promise<void>((res) => srv.close(() => res()));
      }
    });

    await test('Migration script: dry-run, invalid entry skipping, idempotent live write, zero source file mutation', async () => {
      const legacyFile = path.join(os.tmpdir(), `legacy-cmc-alerts-${Date.now()}.json`);
      const legacyContent = JSON.stringify(
        [
          {
            id: 'legacy-btc-1',
            symbol: 'BTC',
            condition: 'price_above',
            threshold: 88000,
            currency: 'USD',
            note: 'Legacy rule 1',
            enabled: false,
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
          {
            id: 'legacy-invalid-2',
            symbol: '',
            condition: 'bad_op',
            threshold: 'NaN',
          },
        ],
        null,
        2
      );
      fs.writeFileSync(legacyFile, legacyContent, 'utf8');

      try {
        const dryReport = await runCmcAlertMigration({
          sourcePath: legacyFile,
          defaultOwnerUid: 'user-migrated',
          confirmMigrate: false,
          repository: instanceA,
        });
        assert.equal(dryReport.dryRun, true);
        assert.equal(dryReport.totalRead, 2);
        assert.equal(dryReport.valid, 1);
        assert.equal(dryReport.invalid, 1);
        assert.equal(dryReport.created, 0);

        const run1 = await runCmcAlertMigration({
          sourcePath: legacyFile,
          defaultOwnerUid: 'user-migrated',
          confirmMigrate: true,
          repository: instanceA,
        });
        assert.equal(run1.created, 1);
        assert.equal(run1.skippedAlreadyExists, 0);

        const migratedRules = await instanceA.listAlerts('user-migrated');
        assert.equal(migratedRules.length, 1);
        assert.equal(migratedRules[0].enabled, false);

        // Re-running migration must skip existing alerts cleanly (idempotent)
        const run2 = await runCmcAlertMigration({
          sourcePath: legacyFile,
          defaultOwnerUid: 'user-migrated',
          confirmMigrate: true,
          repository: instanceA,
        });
        assert.equal(run2.created, 0);
        assert.equal(run2.skippedAlreadyExists, 1);

        // Legacy source file remains strictly unmodified
        assert.equal(fs.readFileSync(legacyFile, 'utf8'), legacyContent);
      } finally {
        if (fs.existsSync(legacyFile)) fs.unlinkSync(legacyFile);
      }
    });
  } finally {
    await mockFs.close();
    await mockCmc.close();
  }

  // Optional LIVE Cloud Firestore roundtrip against configured dev database (when GCP ADC is active)
  const liveProbe = await probePopulationFirestorePersistence(true).catch(() => null);
  if (liveProbe?.mode === 'FIRESTORE_LIVE') {
    await test(`LIVE Cloud Firestore (DEV DB: ${DEV_FIRESTORE_PROJECT_ID}/${DEV_FIRESTORE_DATABASE_ID}) multi-instance roundtrip + cleanup`, async () => {
      const liveCmc = await startMockQuotesCmcServer();
      const liveCmcClient = new CmcClient({ apiKey: 'mock-cmc-key-1234', baseUrl: liveCmc.baseUrl });
      const testOwner = `test-cmc-persist-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const repoA = new CmcFirestoreAlertRepository();
      const repoB = new CmcFirestoreAlertRepository();
      const createdIds: string[] = [];

      try {
        const created = await repoA.createAlertIdempotent(
          {
            symbol: 'BTC',
            condition: 'price_above',
            threshold: 50000,
            currency: 'USD',
            note: 'Live dev Firestore test',
            idempotencyKey: `live-idem-${testOwner}`,
          },
          testOwner
        );
        assert.equal(created.deduplicated, false);
        createdIds.push(created.rule.id);

        // Retry with same idempotencyKey returns existing document
        const retry = await repoB.createAlertIdempotent(
          {
            symbol: 'BTC',
            condition: 'price_above',
            threshold: 50000,
            currency: 'USD',
            idempotencyKey: `live-idem-${testOwner}`,
          },
          testOwner
        );
        assert.equal(retry.deduplicated, true);
        assert.equal(retry.rule.id, created.rule.id);

        // Evaluate via Instance B against mock quote feed, read back via fresh Instance C
        const evalRes = await repoB.evaluateActiveAlerts(liveCmcClient, 'USD', testOwner);
        assert.equal(evalRes.triggered.length, 1);

        const toggled = await repoA.toggleAlert(created.rule.id, false, testOwner);
        assert.equal(toggled.enabled, false);

        const repoC = new CmcFirestoreAlertRepository();
        const reloaded = await repoC.listAlerts(testOwner);
        assert.equal(reloaded.length, 1);
        assert.equal(reloaded[0].enabled, false);
        assert.equal(reloaded[0].evaluationCount, 1);
      } finally {
        for (const id of createdIds) {
          await repoA.deleteAlert(id, testOwner).catch(() => false);
        }
        await liveCmc.close();
      }
    });
  } else {
    console.log(
      `  INFO: Live GCP Firestore ADC unavailable (${liveProbe?.mode || 'offline'}); live dev Firestore check skipped.`
    );
  }

  console.log(`\nCMC Alert Persistence Verification Complete: ${passed}/${passed} checks passed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
