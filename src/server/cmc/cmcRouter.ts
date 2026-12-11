// ============================================================================
// DR. T — CMC MARKET INTELLIGENCE EXPRESS ROUTER (/api/cmc/*)
// Server-side proxy for CoinMarketCap Pro API v1, Gemini Market Analyst,
// Smart Alerts, Redacted API Evidence Log, and MCP JSON-RPC 2.0 endpoints.
// ============================================================================

import { Express, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  checkRateLimit,
  HttpAuthError,
  RateLimitError,
  sanitizeText,
  verifyFirebaseIdToken,
} from '../populationHealthAuth';
import {
  CmcClient,
  CmcClientError,
  defaultCmcClient,
  normalizeCurrency,
  sanitizeCmcText,
  SUPPORTED_CMC_CURRENCIES,
  validateSymbolList,
} from './cmcClient';
import { CMC_GEMINI_MODEL, runCmcMarketAgentQuery } from './cmcAgentService';
import {
  CmcAlertRepository,
  DEFAULT_DEV_WORKSPACE_UID,
  defaultCmcAlertStore,
} from './cmcAlertStore';
import {
  isNonDevIsolatedEnvironment,
  ProductionConfigurationError,
  resolveRuntimeEnvironment,
} from '../runtimeEnvironment';
import {
  CMC_MCP_DEFAULT_VERSION,
  CMC_MCP_SUPPORTED_VERSIONS,
  CMC_MCP_TOOLS,
  executeCmcMcpTool,
} from './cmcMcpServer';
import { CmcStatusResponse } from '../../types/cmcTypes';

export interface RegisterCmcRoutesOptions {
  cmcClient?: CmcClient;
  alertStore?: CmcAlertRepository;
}

async function resolveOptionalAuthenticatedUid(req: Request): Promise<{
  uid: string | null;
  authMode: 'verified_firebase' | 'unauthenticated';
}> {
  const authHeader = (req.headers.authorization || '').trim();
  if (!authHeader) {
    return { uid: null, authMode: 'unauthenticated' };
  }
  if (!authHeader.startsWith('Bearer ')) {
    throw new HttpAuthError(401, 'Malformed Authorization header. Expected Bearer token.');
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new HttpAuthError(401, 'Empty Bearer token.');
  }
  const claims = await verifyFirebaseIdToken(token);
  return { uid: claims.sub, authMode: 'verified_firebase' };
}

async function resolveCmcActor(req: Request): Promise<{
  ownerUid: string;
  isAuthenticated: boolean;
}> {
  const auth = await resolveOptionalAuthenticatedUid(req);
  const envName = resolveRuntimeEnvironment();
  if (!auth.uid && isNonDevIsolatedEnvironment(envName)) {
    throw new HttpAuthError(401, 'Verified Dr. T authentication required in production.');
  }
  return {
    ownerUid: auth.uid || DEFAULT_DEV_WORKSPACE_UID,
    isAuthenticated: Boolean(auth.uid),
  };
}

function sendCmcError(res: Response, err: unknown) {
  if (err instanceof HttpAuthError) {
    return res.status(err.statusCode).json({
      error: sanitizeCmcText(err.message),
      code: err.code,
      statusCode: err.statusCode,
    });
  }
  if (err instanceof ProductionConfigurationError) {
    return res.status(503).json({
      error: sanitizeCmcText(err.message),
      code: 'CMC_UPSTREAM_ERROR',
      statusCode: 503,
    });
  }
  if (err instanceof CmcClientError) {
    return res.status(err.statusCode).json({
      error: sanitizeCmcText(err.message),
      code: err.code,
      statusCode: err.statusCode,
      retryAfterSeconds: err.retryAfterSeconds,
      guidance: err.guidance,
    });
  }
  if (err instanceof RateLimitError) {
    return res.status(429).json({
      error: sanitizeCmcText(err.message),
      code: 'CMC_RATE_LIMITED',
      statusCode: 429,
      retryAfterSeconds: 15,
    });
  }
  const msg = err instanceof Error ? sanitizeCmcText(err.message) : 'Internal CMC Market Intelligence error.';
  return res.status(500).json({
    error: msg,
    code: 'CMC_UPSTREAM_ERROR',
    statusCode: 500,
  });
}

export function registerCmcRoutes(
  app: Express,
  getGemini: () => GoogleGenAI | null,
  options: RegisterCmcRoutesOptions = {}
): void {
  const cmcClient = options.cmcClient || defaultCmcClient;
  const alertStore = options.alertStore || defaultCmcAlertStore;

  // 1. Honest integration readiness status (never reveals keys)
  app.get('/api/cmc/status', async (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-status:${req.ip || 'local'}`, 90, 60_000);
      await resolveOptionalAuthenticatedUid(req);
      const diag = cmcClient.getDiagnostics();
      const alertPersistence: CmcStatusResponse['alertPersistence'] = alertStore.getBackendInfo();
      const payload: CmcStatusResponse = {
        module: 'cmc-intelligence',
        track: 'AI Agents and Automation',
        hackathon: 'Build with CMC: API Hackathon, Round 2 (#BuildwithCMC)',
        hasCmcApiKey: diag.hasCmcApiKey,
        hasGeminiApiKey: Boolean(getGemini()),
        cmcBaseUrl: diag.cmcBaseUrl,
        aiModel: CMC_GEMINI_MODEL,
        supportedCurrencies: [...SUPPORTED_CMC_CURRENCIES],
        cacheEntries: diag.cacheEntries,
        rateLimit: diag.rateLimit,
        ...(alertPersistence ? { alertPersistence } : {}),
        mcpEndpoint: '/api/cmc/mcp',
        mcpToolCount: CMC_MCP_TOOLS.length,
        checkedAt: new Date().toISOString(),
      };
      return res.json(payload);
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 2. Global Market Metrics
  app.get('/api/cmc/global-metrics', async (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-read:${req.ip || 'local'}`, 60, 60_000);
      const convert = typeof req.query.convert === 'string' ? req.query.convert : 'USD';
      const bypassCache = req.query.refresh === '1';
      const result = await cmcClient.getGlobalMetrics({ convert, bypassCache });
      return res.json(result);
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 3. Cryptocurrency Listings Latest
  app.get('/api/cmc/listings', async (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-read:${req.ip || 'local'}`, 60, 60_000);
      const convert = typeof req.query.convert === 'string' ? req.query.convert : 'USD';
      const limit = Number(req.query.limit) || 25;
      const start = Number(req.query.start) || 1;
      const sort =
        req.query.sort === 'volume_24h' || req.query.sort === 'percent_change_24h'
          ? req.query.sort
          : 'market_cap';
      const bypassCache = req.query.refresh === '1';
      const result = await cmcClient.getListingsLatest({
        start,
        limit,
        convert,
        sort,
        bypassCache,
      });
      return res.json(result);
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 4. Cryptocurrency Quotes Latest
  app.get('/api/cmc/quotes', async (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-read:${req.ip || 'local'}`, 60, 60_000);
      const convert = typeof req.query.convert === 'string' ? req.query.convert : 'USD';
      const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : undefined;
      const slug = typeof req.query.slug === 'string' ? req.query.slug : undefined;
      const bypassCache = req.query.refresh === '1';
      const result = await cmcClient.getQuotesLatest({
        symbol,
        slug,
        convert,
        bypassCache,
      });
      return res.json(result);
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 5. Cryptocurrency Metadata (/v1/cryptocurrency/info)
  app.get('/api/cmc/info', async (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-read:${req.ip || 'local'}`, 60, 60_000);
      const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : undefined;
      const slug = typeof req.query.slug === 'string' ? req.query.slug : undefined;
      const bypassCache = req.query.refresh === '1';
      const result = await cmcClient.getAssetInfo({
        symbol,
        slug,
        bypassCache,
      });
      return res.json(result);
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 6. Side-by-Side Asset Comparison
  app.get('/api/cmc/compare', async (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-read:${req.ip || 'local'}`, 60, 60_000);
      const symbols = validateSymbolList(
        typeof req.query.symbols === 'string' ? req.query.symbols : 'BTC,ETH,SOL'
      );
      if (symbols.length < 2) {
        throw new CmcClientError({
          statusCode: 400,
          code: 'CMC_INVALID_INPUT',
          message: 'Provide at least 2 comma-separated ticker symbols to compare (e.g. BTC,ETH).',
        });
      }
      const convert = normalizeCurrency(
        typeof req.query.convert === 'string' ? req.query.convert : 'USD'
      );
      const quotes = await cmcClient.getQuotesLatest({
        symbol: symbols,
        convert,
        bypassCache: req.query.refresh === '1',
      });

      let metadataBySymbol: Record<string, any> = {};
      try {
        const info = await cmcClient.getAssetInfo({ symbol: symbols });
        for (const item of info.assets) {
          metadataBySymbol[item.symbol] = item;
        }
      } catch {
        // Optional metadata enrichment if restricted or unavailable
      }

      return res.json({
        assets: quotes.assets,
        missingIdentifiers: quotes.missingIdentifiers,
        metadataBySymbol,
        freshness: quotes.metadata,
      });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 7. 6-Stage AI Market Intelligence Agent Query
  app.post('/api/cmc/agent/query', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCmcActor(req);
      checkRateLimit(`cmc-agent:${actor.ownerUid}:${req.ip || 'local'}`, 20, 60_000);
      const body = req.body || {};
      const query = sanitizeText(body.query, 800);
      const convert = typeof body.convert === 'string' ? body.convert : 'USD';
      const focusSymbols = Array.isArray(body.focusSymbols)
        ? body.focusSymbols.map(String)
        : undefined;

      const result = await runCmcMarketAgentQuery({
        query,
        convert,
        focusSymbols,
        cmcClient,
        geminiClient: getGemini(),
      });
      return res.json(result);
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 8. Smart Alerts CRUD + Live Quote Evaluation (Tenant-isolated & durable in Firestore)
  app.get('/api/cmc/alerts', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCmcActor(req);
      checkRateLimit(`cmc-alerts-read:${actor.ownerUid}:${req.ip || 'local'}`, 60, 60_000);
      const alerts = await alertStore.listAlerts(actor.ownerUid);
      return res.json({ alerts });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  app.post('/api/cmc/alerts', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCmcActor(req);
      checkRateLimit(`cmc-alerts-write:${actor.ownerUid}:${req.ip || 'local'}`, 30, 60_000);
      const body = req.body || {};
      const idempotencyKey =
        typeof body.idempotencyKey === 'string'
          ? body.idempotencyKey
          : req.header('idempotency-key') || undefined;

      const { rule, deduplicated } = await alertStore.createAlertIdempotent(
        {
          symbol: String(body.symbol || ''),
          condition: body.condition,
          threshold: Number(body.threshold),
          currency: typeof body.currency === 'string' ? body.currency : 'USD',
          note: typeof body.note === 'string' ? body.note : undefined,
          idempotencyKey,
        },
        actor.ownerUid
      );
      return res.status(deduplicated ? 200 : 201).json({ alert: rule, deduplicated });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  app.patch('/api/cmc/alerts/:id', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCmcActor(req);
      checkRateLimit(`cmc-alerts-write:${actor.ownerUid}:${req.ip || 'local'}`, 30, 60_000);
      if (typeof req.body?.enabled !== 'boolean') {
        throw new CmcClientError({
          statusCode: 400,
          code: 'CMC_INVALID_INPUT',
          message: 'Request body must specify boolean "enabled".',
        });
      }
      const id = String(req.params.id || '');
      const updated = await alertStore.toggleAlert(id, req.body.enabled, actor.ownerUid);
      return res.json({ alert: updated });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  app.delete('/api/cmc/alerts/:id', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCmcActor(req);
      checkRateLimit(`cmc-alerts-write:${actor.ownerUid}:${req.ip || 'local'}`, 30, 60_000);
      const id = String(req.params.id || '');
      const deleted = await alertStore.deleteAlert(id, actor.ownerUid);
      if (!deleted) {
        return res.status(404).json({ error: 'Alert rule not found.', code: 'CMC_ASSET_NOT_FOUND' });
      }
      return res.json({ deleted: true, id });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  app.post('/api/cmc/alerts/evaluate', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCmcActor(req);
      checkRateLimit(`cmc-alerts:${actor.ownerUid}:${req.ip || 'local'}`, 30, 60_000);
      const currency = normalizeCurrency(
        typeof req.body?.currency === 'string' ? req.body.currency : 'USD'
      );
      const evaluation = await alertStore.evaluateActiveAlerts(cmcClient, currency, actor.ownerUid);
      const alerts = await alertStore.listAlerts(actor.ownerUid);
      return res.json({ evaluation, alerts });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 9. Redacted API Evidence Log, Cache Telemetry, and MCP Tool Definitions
  app.get('/api/cmc/evidence', async (req: Request, res: Response) => {
    try {
      await resolveOptionalAuthenticatedUid(req);
      checkRateLimit(`cmc-evidence:${req.ip || 'local'}`, 60, 60_000);
      return res.json({
        diagnostics: cmcClient.getDiagnostics(),
        entries: cmcClient.getEvidenceLog(60),
        mcpTools: CMC_MCP_TOOLS,
      });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  // 10. MCP-Compatible Tool Discovery & JSON-RPC 2.0 Execution
  app.get('/api/cmc/mcp', (req: Request, res: Response) => {
    try {
      checkRateLimit(`cmc-mcp-read:${req.ip || 'local'}`, 60, 60_000);
      return res.json({
        name: 'drt-cmc-market-intelligence-mcp',
        description:
          'CoinMarketCap Market Intelligence MCP Server exposing live quotes, listings, global metrics, asset info, and Gemini-grounded market analysis.',
        protocolVersion: CMC_MCP_DEFAULT_VERSION,
        supportedProtocolVersions: CMC_MCP_SUPPORTED_VERSIONS,
        transports: ['http-jsonrpc'],
        version: '1.0.0',
        capabilities: {
          tools: { listChanged: false },
        },
        tools: CMC_MCP_TOOLS,
      });
    } catch (err) {
      return sendCmcError(res, err);
    }
  });

  app.post('/api/cmc/mcp', async (req: Request, res: Response) => {
    try {
      const auth = await resolveOptionalAuthenticatedUid(req);
      checkRateLimit(`cmc-mcp:${auth.uid || req.ip || 'local'}`, 30, 60_000);
    } catch (err) {
      return sendCmcError(res, err);
    }
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: JSON object required.' },
      });
    }

    const { jsonrpc, id, method, params } = body;
    if (jsonrpc !== '2.0' || !method) {
      return res.status(400).json({
        jsonrpc: '2.0',
        id: id ?? null,
        error: { code: -32600, message: 'Invalid Request: jsonrpc "2.0" and method required.' },
      });
    }

    if (id === undefined || id === null) {
      if (String(method).startsWith('notifications/')) {
        return res.status(204).end();
      }
    }

    if (method === 'ping') {
      return res.json({ jsonrpc: '2.0', id, result: {} });
    }

    if (method === 'initialize') {
      const reqVer = params?.protocolVersion;
      const protocolVersion =
        reqVer && CMC_MCP_SUPPORTED_VERSIONS.includes(reqVer)
          ? reqVer
          : CMC_MCP_DEFAULT_VERSION;
      return res.json({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: {
            name: 'drt-cmc-market-intelligence-mcp',
            version: '1.0.0',
          },
        },
      });
    }

    if (method === 'tools/list') {
      return res.json({
        jsonrpc: '2.0',
        id,
        result: { tools: CMC_MCP_TOOLS },
      });
    }

    if (method === 'tools/call') {
      const toolName = String(params?.name || '');
      const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
      try {
        const result = await executeCmcMcpTool({
          name: toolName,
          args,
          cmcClient,
          geminiClient: getGemini(),
        });
        return res.json({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
            structuredContent: result,
          },
        });
      } catch (err: any) {
        const status = err instanceof CmcClientError ? err.statusCode : 500;
        return res.status(status >= 400 && status < 500 ? status : 500).json({
          jsonrpc: '2.0',
          id,
          error: {
            code: err instanceof CmcClientError && err.code === 'CMC_INVALID_INPUT' ? -32602 : -32000,
            message: sanitizeCmcText(err?.message || 'Tool execution failed.'),
            data: err instanceof CmcClientError ? { cmcCode: err.code, statusCode: err.statusCode } : undefined,
          },
        });
      }
    }

    return res.status(404).json({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unsupported MCP method: ${method}` },
    });
  });
}
