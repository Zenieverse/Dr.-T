// ============================================================================
// DR. T — CMC MARKET INTELLIGENCE AGENT VERIFICATION SUITE
// Run via: npm run test:cmc
// Covers:
//   - Dr. T navigation wiring & existing-module preservation
//   - Security checks (no VITE_CMC keys, no browser API key input UI)
//   - Honest 503 CMC_API_KEY_NOT_CONFIGURED behavior (zero fabricated prices)
//   - Input validation & error handling (400/401/403/404/429)
//   - Real HTTP roundtrips against local mock CoinMarketCap Pro API server
//   - TTL response caching & redacted API evidence logs
//   - 6-Stage AI Market Analyst (grounded Gemini + facts-only fallback)
//   - Smart Alerts CRUD & live quote evaluation
//   - MCP JSON-RPC 2.0 discovery & tools/call execution
//   - Optional live upstream check when CMC_API_KEY is explicitly configured
// ============================================================================

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

import {
  CmcClient,
  CmcClientError,
  validateCmcBaseUrl,
} from '../src/server/cmc/cmcClient';
import { CmcAlertStore } from '../src/server/cmc/cmcAlertStore';
import { runCmcMarketAgentQuery } from '../src/server/cmc/cmcAgentService';
import { registerCmcRoutes } from '../src/server/cmc/cmcRouter';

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

interface MockControlState {
  mode: 'ok' | 'auth_invalid' | 'rate_limit' | 'plan_restricted' | 'not_found';
  upstreamHits: number;
  lastReceivedApiKey: string | null;
}

function startMockCmcServer(): Promise<{
  baseUrl: string;
  state: MockControlState;
  close: () => Promise<void>;
}> {
  const state: MockControlState = {
    mode: 'ok',
    upstreamHits: 0,
    lastReceivedApiKey: null,
  };

  const server = http.createServer((req, res) => {
    state.upstreamHits += 1;
    state.lastReceivedApiKey = String(req.headers['x-cmc_pro_api_key'] || '');
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const convert = (url.searchParams.get('convert') || 'USD').toUpperCase();
    const rateFactor = convert === 'EUR' ? 0.92 : 1;

    res.setHeader('Content-Type', 'application/json');

    if (state.mode === 'auth_invalid') {
      res.statusCode = 401;
      res.end(
        JSON.stringify({
          status: { error_code: 1001, error_message: 'This API Key is invalid.' },
        })
      );
      return;
    }

    if (state.mode === 'rate_limit') {
      res.statusCode = 429;
      res.setHeader('Retry-After', '2');
      res.end(
        JSON.stringify({
          status: { error_code: 1008, error_message: "You've exceeded your API Key's HTTP request rate limit." },
        })
      );
      return;
    }

    if (state.mode === 'plan_restricted') {
      res.statusCode = 403;
      res.end(
        JSON.stringify({
          status: { error_code: 1006, error_message: 'Your API Key subscription plan doesnt support this endpoint.' },
        })
      );
      return;
    }

    if (url.pathname === '/v1/global-metrics/quotes/latest') {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          status: { timestamp: '2026-12-08T08:00:00.000Z', error_code: 0, credit_count: 1 },
          data: {
            active_cryptocurrencies: 10420,
            total_cryptocurrencies: 29500,
            active_exchanges: 790,
            active_market_pairs: 92400,
            btc_dominance: 57.42,
            eth_dominance: 13.18,
            btc_dominance_24h_percentage_change: 0.34,
            eth_dominance_24h_percentage_change: -0.12,
            last_updated: '2026-12-08T07:59:00.000Z',
            quote: {
              [convert]: {
                total_market_cap: 3_120_000_000_000 * rateFactor,
                total_volume_24h: 118_500_000_000 * rateFactor,
                total_market_cap_yesterday_percentage_change: 2.15,
                total_volume_24h_yesterday_percentage_change: 8.4,
                last_updated: '2026-12-08T07:59:00.000Z',
              },
            },
          },
        })
      );
      return;
    }

    if (url.pathname === '/v1/cryptocurrency/listings/latest') {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          status: { timestamp: '2026-12-08T08:00:00.000Z', error_code: 0, credit_count: 1 },
          data: [
            {
              id: 1,
              name: 'Bitcoin',
              symbol: 'BTC',
              slug: 'bitcoin',
              cmc_rank: 1,
              num_market_pairs: 11800,
              circulating_supply: 19_790_000,
              total_supply: 19_790_000,
              max_supply: 21_000_000,
              infinite_supply: false,
              date_added: '2010-07-13T00:00:00.000Z',
              tags: ['mineable', 'pow', 'store-of-value'],
              quote: {
                [convert]: {
                  price: 98_450.25 * rateFactor,
                  volume_24h: 46_200_000_000 * rateFactor,
                  volume_change_24h: 11.2,
                  percent_change_1h: 0.42,
                  percent_change_24h: 3.15,
                  percent_change_7d: 7.8,
                  percent_change_30d: 18.4,
                  market_cap: 1_948_000_000_000 * rateFactor,
                  market_cap_dominance: 57.42,
                  fully_diluted_market_cap: 2_067_000_000_000 * rateFactor,
                  last_updated: '2026-12-08T07:59:00.000Z',
                },
              },
            },
            {
              id: 1027,
              name: 'Ethereum',
              symbol: 'ETH',
              slug: 'ethereum',
              cmc_rank: 2,
              num_market_pairs: 9400,
              circulating_supply: 120_400_000,
              total_supply: 120_400_000,
              max_supply: null,
              infinite_supply: true,
              date_added: '2015-08-07T00:00:00.000Z',
              tags: ['pos', 'smart-contracts', 'layer-1'],
              quote: {
                [convert]: {
                  price: 3_620.8 * rateFactor,
                  volume_24h: 24_100_000_000 * rateFactor,
                  volume_change_24h: 6.4,
                  percent_change_1h: -0.18,
                  percent_change_24h: 1.95,
                  percent_change_7d: 5.1,
                  percent_change_30d: 14.2,
                  market_cap: 435_900_000_000 * rateFactor,
                  market_cap_dominance: 13.18,
                  fully_diluted_market_cap: 435_900_000_000 * rateFactor,
                  last_updated: '2026-12-08T07:59:00.000Z',
                },
              },
            },
            {
              id: 5426,
              name: 'Solana',
              symbol: 'SOL',
              slug: 'solana',
              cmc_rank: 4,
              num_market_pairs: 820,
              circulating_supply: 475_000_000,
              total_supply: 589_000_000,
              max_supply: null,
              infinite_supply: true,
              date_added: '2020-04-10T00:00:00.000Z',
              tags: ['layer-1', 'pos'],
              quote: {
                [convert]: {
                  price: 224.5 * rateFactor,
                  volume_24h: 7_400_000_000 * rateFactor,
                  volume_change_24h: -3.5,
                  percent_change_1h: -0.65,
                  percent_change_24h: -2.4,
                  percent_change_7d: 4.9,
                  percent_change_30d: 21.0,
                  market_cap: 106_600_000_000 * rateFactor,
                  market_cap_dominance: 3.41,
                  fully_diluted_market_cap: 132_200_000_000 * rateFactor,
                  last_updated: '2026-12-08T07:59:00.000Z',
                },
              },
            },
          ],
        })
      );
      return;
    }

    if (url.pathname === '/v1/cryptocurrency/quotes/latest') {
      const symbolParam = (url.searchParams.get('symbol') || '').toUpperCase();
      const slugParam = (url.searchParams.get('slug') || '').toLowerCase();
      if (state.mode === 'not_found' || symbolParam.includes('ZZZZNOTREAL')) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            status: { error_code: 400, error_message: 'Invalid value for "symbol": "ZZZZNOTREAL"' },
          })
        );
        return;
      }

      const catalog: Record<string, any> = {
        BTC: {
          id: 1,
          name: 'Bitcoin',
          symbol: 'BTC',
          slug: 'bitcoin',
          cmc_rank: 1,
          circulating_supply: 19_790_000,
          max_supply: 21_000_000,
          infinite_supply: false,
          quote: {
            [convert]: {
              price: 98_450.25 * rateFactor,
              volume_24h: 46_200_000_000 * rateFactor,
              volume_change_24h: 11.2,
              percent_change_1h: 0.42,
              percent_change_24h: 3.15,
              percent_change_7d: 7.8,
              market_cap: 1_948_000_000_000 * rateFactor,
              market_cap_dominance: 57.42,
              last_updated: '2026-12-08T07:59:00.000Z',
            },
          },
        },
        ETH: [
          {
            id: 1027,
            name: 'Ethereum',
            symbol: 'ETH',
            slug: 'ethereum',
            cmc_rank: 2,
            circulating_supply: 120_400_000,
            max_supply: null,
            infinite_supply: true,
            quote: {
              [convert]: {
                price: 3_620.8 * rateFactor,
                volume_24h: 24_100_000_000 * rateFactor,
                volume_change_24h: 6.4,
                percent_change_1h: -0.18,
                percent_change_24h: 1.95,
                percent_change_7d: 5.1,
                market_cap: 435_900_000_000 * rateFactor,
                market_cap_dominance: 13.18,
                last_updated: '2026-12-08T07:59:00.000Z',
              },
            },
          },
        ],
        SOL: {
          id: 5426,
          name: 'Solana',
          symbol: 'SOL',
          slug: 'solana',
          cmc_rank: 4,
          circulating_supply: 475_000_000,
          max_supply: null,
          infinite_supply: true,
          quote: {
            [convert]: {
              price: 224.5 * rateFactor,
              volume_24h: 7_400_000_000 * rateFactor,
              volume_change_24h: -3.5,
              percent_change_1h: -0.65,
              percent_change_24h: -2.4,
              percent_change_7d: 4.9,
              market_cap: 106_600_000_000 * rateFactor,
              market_cap_dominance: 3.41,
              last_updated: '2026-12-08T07:59:00.000Z',
            },
          },
        },
      };

      const data: Record<string, any> = {};
      for (const s of symbolParam.split(',').filter(Boolean)) {
        if (catalog[s]) data[s] = catalog[s];
      }
      if (slugParam === 'bitcoin') data['1'] = catalog.BTC;

      res.statusCode = 200;
      res.end(
        JSON.stringify({
          status: { timestamp: '2026-12-08T08:00:00.000Z', error_code: 0, credit_count: 1 },
          data,
        })
      );
      return;
    }

    if (url.pathname === '/v1/cryptocurrency/info') {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          status: { timestamp: '2026-12-08T08:00:00.000Z', error_code: 0, credit_count: 1 },
          data: {
            BTC: {
              id: 1,
              name: 'Bitcoin',
              symbol: 'BTC',
              slug: 'bitcoin',
              category: 'coin',
              description: 'Bitcoin (BTC) is a decentralized peer-to-peer digital currency.',
              logo: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png',
              date_added: '2010-07-13T00:00:00.000Z',
              date_launched: '2009-01-03T00:00:00.000Z',
              tags: ['mineable', 'pow'],
              urls: {
                website: ['https://bitcoin.org/'],
                technical_doc: ['https://bitcoin.org/bitcoin.pdf'],
                explorer: ['https://blockchain.info/'],
                source_code: ['https://github.com/bitcoin/bitcoin'],
                twitter: [],
              },
              platform: null,
            },
          },
        })
      );
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ status: { error_code: 404, error_message: 'Unknown route' } }));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        state,
        close: () => new Promise<void>((resClose) => server.close(() => resClose())),
      });
    });
  });
}

async function main() {
  console.log('Running Dr. T CMC Market Intelligence Verification Suite...');

  await test('Dr. T integration & non-exposure hygiene (no VITE_CMC key, no browser key input)', () => {
    const typesSrc = fs.readFileSync(path.resolve('src/types.ts'), 'utf8');
    const navbarSrc = fs.readFileSync(path.resolve('src/components/layout/Navbar.tsx'), 'utf8');
    const cmdSrc = fs.readFileSync(path.resolve('src/components/layout/CommandPalette.tsx'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    const serverSrc = fs.readFileSync(path.resolve('server.impl.ts'), 'utf8');
    const envExample = fs.readFileSync(path.resolve('.env.example'), 'utf8');
    const uiSrc = fs.readFileSync(path.resolve('src/components/cmc/CmcIntelligenceWorkspace.tsx'), 'utf8');

    assert.match(typesSrc, /\| 'cmc-intelligence'/);
    assert.match(navbarSrc, /id: 'cmc-intelligence'/);
    assert.match(cmdSrc, /setActiveTab\('cmc-intelligence'\)/);
    assert.match(appSrc, /CmcIntelligenceWorkspace/);
    assert.match(appSrc, /activeTab === 'cmc-intelligence'/);
    assert.match(serverSrc, /registerCmcRoutes\(app, getGemini\)/);
    assert.match(envExample, /CMC_API_KEY=/);

    // Ensure existing modules remain untouched
    assert.match(typesSrc, /\| 'zen-town'/);
    assert.match(typesSrc, /\| 'hatbridge'/);
    assert.match(typesSrc, /\| 'healthalert'/);

    // Zero browser key exposure
    assert.ok(!envExample.includes('VITE_CMC_API_KEY'));
    assert.ok(!uiSrc.includes('X-CMC_PRO_API_KEY'));
    assert.ok(!uiSrc.toLowerCase().includes('enter your cmc api key'));
  });

  await test('Responsive layout regression guard (390x844 Smart Alerts wrap & shared header containment)', () => {
    const navbarSrc = fs.readFileSync(path.resolve('src/components/layout/Navbar.tsx'), 'utf8');
    const marketViewsSrc = fs.readFileSync(path.resolve('src/components/cmc/CmcMarketViews.tsx'), 'utf8');
    const uiSrc = fs.readFileSync(path.resolve('src/components/cmc/CmcIntelligenceWorkspace.tsx'), 'utf8');

    // Shared header & nav containment (prevents tablet 768x1024 and mobile 390x844 overflow)
    assert.match(navbarSrc, /<header className="sticky top-0 z-40 w-full max-w-full/);
    assert.match(navbarSrc, /id="drt-header-actions-menu"/);
    assert.match(navbarSrc, /aria-controls="drt-header-actions-menu"/);
    assert.match(uiSrc, /min-w-0/);

    // Smart Alerts header & evaluation summary must wrap on 390px viewports
    const alertsIdx = marketViewsSrc.indexOf('export const CmcAlertsSection');
    assert.ok(alertsIdx > -1, 'CmcAlertsSection must exist in CmcMarketViews.tsx');
    const alertsSection = marketViewsSrc.slice(alertsIdx);
    assert.match(
      alertsSection,
      /flex flex-wrap items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-2\.5/,
      'Smart Alerts header row must use flex-wrap to prevent 390x844 horizontal overflow'
    );
    assert.match(
      alertsSection,
      /className="min-w-0 flex-1"/,
      'Smart Alerts header title block must permit shrinking (min-w-0 flex-1)'
    );
    assert.match(
      alertsSection,
      /flex flex-wrap items-center justify-between gap-2 text-xs/,
      'Latest Quote Evaluation header row must wrap on narrow mobile screens'
    );
  });

  await test('Missing CMC_API_KEY fails honestly with 503 CMC_API_KEY_NOT_CONFIGURED and records redacted evidence', async () => {
    const keylessClient = new CmcClient({ apiKey: '', baseUrl: 'https://pro-api.coinmarketcap.com' });
    await assert.rejects(
      () => keylessClient.getListingsLatest(),
      (err: any) => err instanceof CmcClientError && err.code === 'CMC_API_KEY_NOT_CONFIGURED' && err.statusCode === 503
    );
    const logs = keylessClient.getEvidenceLog(5);
    assert.equal(logs.length, 1);
    assert.equal(logs[0].redactedHeaders['X-CMC_PRO_API_KEY'], '[NOT_CONFIGURED]');
  });

  await test('Input validation blocks invalid currency, oversized symbol lists, malformed explicit URLs, and normalizes CMC_API_BASE_URL env', async () => {
    const client = new CmcClient({ apiKey: 'test-key-1234', baseUrl: 'https://pro-api.coinmarketcap.com' });
    await assert.rejects(
      () => client.getListingsLatest({ convert: 'FAKECOIN' }),
      (err: any) => err instanceof CmcClientError && err.code === 'CMC_INVALID_INPUT' && err.statusCode === 400
    );
    await assert.rejects(
      () => client.getQuotesLatest({ symbol: 'INVALID SYMBOL!' }),
      (err: any) => err instanceof CmcClientError && err.code === 'CMC_INVALID_INPUT'
    );
    assert.throws(
      () => new CmcClient({ apiKey: 'x', baseUrl: 'http://evil.example.com' }).getBaseUrl(),
      CmcClientError
    );
    assert.throws(() => validateCmcBaseUrl(''), CmcClientError);

    const prevBaseUrl = process.env.CMC_API_BASE_URL;
    try {
      process.env.CMC_API_BASE_URL = '  "pro-api.coinmarketcap.com/"  ';
      assert.equal(validateCmcBaseUrl(), 'https://pro-api.coinmarketcap.com');

      process.env.CMC_API_BASE_URL = '   ';
      assert.equal(validateCmcBaseUrl(), 'https://pro-api.coinmarketcap.com');

      process.env.CMC_API_BASE_URL = 'not-a-valid-url-value';
      assert.equal(validateCmcBaseUrl(), 'https://pro-api.coinmarketcap.com');
    } finally {
      if (prevBaseUrl === undefined) {
        delete process.env.CMC_API_BASE_URL;
      } else {
        process.env.CMC_API_BASE_URL = prevBaseUrl;
      }
    }
  });

  const mockCmc = await startMockCmcServer();
  const tempAlertsPath = path.join(os.tmpdir(), `cmc-alerts-test-${Date.now()}.json`);

  try {
    const fakeSecretKey = 'cmc-secret-9999-test-uuid-12345678-1234-1234-1234-1234567890ab';
    const client = new CmcClient({ apiKey: fakeSecretKey, baseUrl: mockCmc.baseUrl });
    const alertStore = new CmcAlertStore(tempAlertsPath);

    await test('All 4 CMC endpoints normalize data, attach freshness metadata, and hit TTL cache cleanly', async () => {
      const beforeHits = mockCmc.state.upstreamHits;

      const gm1 = await client.getGlobalMetrics({ convert: 'USD' });
      assert.equal(gm1.metrics.btcDominance, 57.42);
      assert.equal(gm1.metadata.cacheHit, false);

      const gm2 = await client.getGlobalMetrics({ convert: 'USD' });
      assert.equal(gm2.metadata.cacheHit, true);
      assert.equal(mockCmc.state.upstreamHits, beforeHits + 1);

      const listRes = await client.getListingsLatest({ convert: 'EUR', limit: 10 });
      assert.equal(listRes.assets.length, 3);
      assert.equal(listRes.metadata.currency, 'EUR');

      const quotesRes = await client.getQuotesLatest({ symbol: 'BTC,ETH', convert: 'USD' });
      assert.equal(quotesRes.assets.length, 2);
      assert.equal(quotesRes.assets.find((a) => a.symbol === 'ETH')?.cmcRank, 2);

      const infoRes = await client.getAssetInfo({ symbol: 'BTC' });
      assert.equal(infoRes.assets[0].name, 'Bitcoin');
      assert.equal(infoRes.assets[0].urls.website[0], 'https://bitcoin.org/');

      // Verify secret key never appears anywhere in redacted evidence logs
      const evidenceJson = JSON.stringify(client.getEvidenceLog(20));
      assert.ok(!evidenceJson.includes(fakeSecretKey), 'API key must NEVER appear in evidence logs');
      assert.match(evidenceJson, /\[REDACTED\]/);
    });

    await test('Upstream 400/404 missing asset, 401 auth invalid, 403 plan restricted, and 429 cooldown handling', async () => {
      const isolatedClient = new CmcClient({ apiKey: fakeSecretKey, baseUrl: mockCmc.baseUrl });

      await assert.rejects(
        () => isolatedClient.getQuotesLatest({ symbol: 'ZZZZNOTREAL' }),
        (err: any) => err instanceof CmcClientError && err.code === 'CMC_ASSET_NOT_FOUND'
      );

      mockCmc.state.mode = 'auth_invalid';
      await assert.rejects(
        () => isolatedClient.getListingsLatest({ bypassCache: true }),
        (err: any) => err instanceof CmcClientError && err.code === 'CMC_AUTH_INVALID' && err.statusCode === 401
      );

      mockCmc.state.mode = 'plan_restricted';
      await assert.rejects(
        () => isolatedClient.getGlobalMetrics({ bypassCache: true }),
        (err: any) => err instanceof CmcClientError && err.code === 'CMC_PLAN_RESTRICTED' && err.statusCode === 403
      );

      mockCmc.state.mode = 'rate_limit';
      await assert.rejects(
        () => isolatedClient.getListingsLatest({ bypassCache: true }),
        (err: any) => err instanceof CmcClientError && err.code === 'CMC_RATE_LIMITED' && err.statusCode === 429
      );
      // Immediate retry hits local cooldown without calling upstream again
      const hitsDuringCooldown = mockCmc.state.upstreamHits;
      await assert.rejects(
        () => isolatedClient.getListingsLatest({ bypassCache: true }),
        (err: any) => err instanceof CmcClientError && err.code === 'CMC_RATE_LIMITED'
      );
      assert.equal(mockCmc.state.upstreamHits, hitsDuringCooldown);

      mockCmc.state.mode = 'ok';
    });

    await test('6-Stage AI Market Analyst executes pipeline, separates observedFacts vs AI, and degrades honestly without Gemini', async () => {
      const fakeGemini = {
        models: {
          generateContent: async () => ({
            text: JSON.stringify({
              summary: 'BTC trades at $98,450.25 USD (+3.15% 24h) while ETH trades at $3,620.80 USD (+1.95% 24h).',
              movementAndDrivers: ['Bitcoin 24h volume rose +11.2% alongside +3.15% price appreciation.'],
              volatilityAndRiskNotes: ['24h snapshot data does not capture order-book liquidity depth.'],
              limitationsAndGaps: ['On-chain exchange netflows are outside CoinMarketCap quotes scope.'],
              suggestedFollowUps: ['Compare BTC vs SOL 7d volatility'],
            }),
          }),
        },
      } as any;

      const grounded = await runCmcMarketAgentQuery({
        query: 'Compare BTC vs ETH 24h performance',
        convert: 'USD',
        cmcClient: client,
        geminiClient: fakeGemini,
      });
      assert.equal(grounded.intent, 'compare_assets');
      assert.equal(grounded.aiStatus, 'grounded_gemini');
      assert.equal(grounded.pipelineSteps.length, 6);
      assert.ok(grounded.observedFacts.some((f) => f.label.includes('Bitcoin')));
      assert.ok(grounded.aiInterpretation?.summary.includes('BTC'));

      // Degraded facts-only mode when Gemini client is null
      const factsOnly = await runCmcMarketAgentQuery({
        query: 'Give me a global market overview',
        convert: 'USD',
        cmcClient: client,
        geminiClient: null,
      });
      assert.equal(factsOnly.aiStatus, 'gemini_unavailable_facts_only');
      assert.equal(factsOnly.aiInterpretation, null);
      assert.ok(factsOnly.observedFacts.length >= 3);
    });

    await test('Express router (/api/cmc/*), Smart Alerts evaluation, and MCP JSON-RPC 2.0 roundtrips', async () => {
      const app = express();
      app.use(express.json());
      registerCmcRoutes(app, () => null, { cmcClient: client, alertStore });

      const srv = http.createServer(app);
      await new Promise<void>((res) => srv.listen(0, '127.0.0.1', res));
      const port = (srv.address() as any).port;
      const base = `http://127.0.0.1:${port}`;

      try {
        const statusRes = await fetch(`${base}/api/cmc/status`);
        assert.equal(statusRes.status, 200);
        const statusJson = await statusRes.json();
        assert.equal(statusJson.module, 'cmc-intelligence');
        assert.equal(statusJson.hasCmcApiKey, true);
        assert.equal(statusJson.mcpToolCount, 5);

        const badStatusAuth = await fetch(`${base}/api/cmc/status`, {
          headers: { Authorization: 'Bearer badtoken' },
        });
        assert.equal(badStatusAuth.status, 401);
        const badStatusJson = await badStatusAuth.json();
        assert.equal(badStatusJson.code, 'UNAUTHORIZED');

        const badAlertsAuth = await fetch(`${base}/api/cmc/alerts`, {
          headers: { Authorization: 'Bearer badtoken' },
        });
        assert.equal(badAlertsAuth.status, 401);
        const badAlertsJson = await badAlertsAuth.json();
        assert.equal(badAlertsJson.code, 'UNAUTHORIZED');

        const cmpRes = await fetch(`${base}/api/cmc/compare?symbols=BTC,ETH,SOL&convert=USD`);
        assert.equal(cmpRes.status, 200);
        const cmpJson = await cmpRes.json();
        assert.equal(cmpJson.assets.length, 3);

        // Create alert that should trigger (BTC >= 90000) and one that should not (ETH >= 10000)
        const a1 = await fetch(`${base}/api/cmc/alerts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol: 'BTC', condition: 'price_above', threshold: 90000, currency: 'USD' }),
        });
        assert.equal(a1.status, 201);

        const a2 = await fetch(`${base}/api/cmc/alerts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol: 'ETH', condition: 'price_above', threshold: 10000, currency: 'USD' }),
        });
        assert.equal(a2.status, 201);

        const evalRes = await fetch(`${base}/api/cmc/alerts/evaluate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currency: 'USD' }),
        });
        assert.equal(evalRes.status, 200);
        const evalJson = await evalRes.json();
        assert.equal(evalJson.evaluation.checkedCount, 2);
        assert.equal(evalJson.evaluation.triggered.length, 1);
        assert.equal(evalJson.evaluation.triggered[0].rule.symbol, 'BTC');

        // MCP Discovery + JSON-RPC tools/list + tools/call
        const mcpManifest = await (await fetch(`${base}/api/cmc/mcp`)).json();
        assert.equal(mcpManifest.tools.length, 5);

        const initRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 'm0', method: 'initialize' }),
        });
        assert.equal(initRes.status, 200);
        const initJson = await initRes.json();
        assert.ok(initJson.result.protocolVersion);

        const listToolsRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 'm1', method: 'tools/list' }),
        });
        assert.equal(listToolsRes.status, 200);
        const listToolsJson = await listToolsRes.json();
        assert.equal(listToolsJson.result.tools.length, 5);

        const callGlobalRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'm2-global',
            method: 'tools/call',
            params: { name: 'cmc_get_global_metrics', arguments: { convert: 'USD' } },
          }),
        });
        assert.equal(callGlobalRes.status, 200);
        const callGlobalJson = await callGlobalRes.json();
        assert.equal(callGlobalJson.result.structuredContent.metrics.btcDominance, 57.42);

        const callListingsRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'm2-listings',
            method: 'tools/call',
            params: { name: 'cmc_get_listings', arguments: { limit: 3, convert: 'USD', sort: 'market_cap' } },
          }),
        });
        assert.equal(callListingsRes.status, 200);
        const callListingsJson = await callListingsRes.json();
        assert.equal(callListingsJson.result.structuredContent.assets.length, 3);

        const callRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'm2-quotes',
            method: 'tools/call',
            params: { name: 'cmc_get_quotes', arguments: { symbol: 'BTC', convert: 'USD' } },
          }),
        });
        assert.equal(callRes.status, 200);
        const callJson = await callRes.json();
        assert.equal(callJson.result.structuredContent.assets[0].symbol, 'BTC');

        const callInfoRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'm2-info',
            method: 'tools/call',
            params: { name: 'cmc_get_asset_info', arguments: { symbol: 'BTC' } },
          }),
        });
        assert.equal(callInfoRes.status, 200);
        const callInfoJson = await callInfoRes.json();
        assert.equal(callInfoJson.result.structuredContent.assets[0].name, 'Bitcoin');

        const callAgentRes = await fetch(`${base}/api/cmc/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'm2-agent',
            method: 'tools/call',
            params: { name: 'cmc_analyze_market_query', arguments: { query: 'Summarize BTC and ETH', convert: 'USD' } },
          }),
        });
        assert.equal(callAgentRes.status, 200);
        const callAgentJson = await callAgentRes.json();
        assert.equal(callAgentJson.result.structuredContent.pipelineSteps.length, 6);
        assert.ok(callAgentJson.result.structuredContent.observedFacts.length >= 2);
      } finally {
        await new Promise<void>((res) => srv.close(() => res()));
      }
    });
  } finally {
    await mockCmc.close();
    try {
      if (fs.existsSync(tempAlertsPath)) fs.unlinkSync(tempAlertsPath);
    } catch {
      // ignore
    }
  }

  // Optional live CoinMarketCap API verification if key is provided in env
  if (process.env.CMC_API_KEY && process.env.CMC_API_KEY.trim()) {
    await test('LIVE CoinMarketCap Pro API smoke check (CMC_API_KEY detected in env)', async () => {
      const liveClient = new CmcClient();
      const liveQuotes = await liveClient.getQuotesLatest({ symbol: 'BTC,ETH', convert: 'USD' });
      assert.equal(liveQuotes.assets.length, 2);
      assert.ok(liveQuotes.assets[0].quote.price > 0);
    });
  } else {
    console.log('  INFO: Live CMC_API_KEY is not set in environment; live upstream probe skipped cleanly.');
  }

  console.log(`\nCMC Market Intelligence Verification Complete: ${passed}/${passed} checks passed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
