// ============================================================================
// DR. T — COINMARKETCAP PRO API CLIENT (SERVER-SIDE ONLY)
// Official Endpoints:
//   - GET /v1/cryptocurrency/listings/latest
//   - GET /v1/cryptocurrency/quotes/latest
//   - GET /v1/cryptocurrency/info
//   - GET /v1/global-metrics/quotes/latest
// Security:
//   - Reads CMC_API_KEY strictly from process.env (or test injection)
//   - Never logs or echoes X-CMC_PRO_API_KEY in errors or evidence entries
//   - Validates base URL against SSRF / non-HTTPS hosts in production
//   - Enforces TTL caching, rate-limit window awareness, and 429 cooldown
// ============================================================================

import crypto from 'crypto';
import {
  CmcApiEvidenceEntry,
  CmcAssetMetadata,
  CmcAssetSummary,
  CmcConvertCurrency,
  CmcEndpointName,
  CmcErrorCode,
  CmcFreshnessMetadata,
  CmcGlobalMetrics,
} from '../../types/cmcTypes';

export const SUPPORTED_CMC_CURRENCIES: readonly CmcConvertCurrency[] = [
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'BTC',
  'ETH',
] as const;

export const CMC_CACHE_TTL_MS = {
  listings: 60_000,
  quotes: 45_000,
  info: 3_600_000,
  globalMetrics: 60_000,
} as const;

export class CmcClientError extends Error {
  public readonly statusCode: number;
  public readonly code: CmcErrorCode;
  public readonly retryAfterSeconds?: number;
  public readonly guidance?: string;

  constructor(params: {
    statusCode: number;
    code: CmcErrorCode;
    message: string;
    retryAfterSeconds?: number;
    guidance?: string;
  }) {
    super(sanitizeCmcText(params.message));
    this.name = 'CmcClientError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.guidance = params.guidance;
  }
}

export function sanitizeCmcText(raw: string): string {
  return String(raw || '')
    .replace(/X-CMC_PRO_API_KEY\s*[:=]\s*[^\s,;]+/gi, 'X-CMC_PRO_API_KEY: [REDACTED]')
    .replace(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi, '[REDACTED_UUID]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .slice(0, 320);
}

export function normalizeCurrency(raw?: string | null): CmcConvertCurrency {
  const upper = String(raw || 'USD').trim().toUpperCase();
  if ((SUPPORTED_CMC_CURRENCIES as readonly string[]).includes(upper)) {
    return upper as CmcConvertCurrency;
  }
  throw new CmcClientError({
    statusCode: 400,
    code: 'CMC_INVALID_INPUT',
    message: `Unsupported convert currency "${upper}". Allowed currencies: ${SUPPORTED_CMC_CURRENCIES.join(', ')}.`,
  });
}

export function validateSymbolList(raw?: string | string[] | null): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : [];
  const cleaned = Array.from(
    new Set(
      list
        .map((s) => String(s).trim().toUpperCase())
        .filter(Boolean)
    )
  );
  if (cleaned.length === 0) return [];
  if (cleaned.length > 15) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'A maximum of 15 symbols may be queried per request.',
    });
  }
  for (const sym of cleaned) {
    if (!/^[A-Z0-9.-]{1,15}$/.test(sym)) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: `Invalid cryptocurrency symbol "${sym}".`,
      });
    }
  }
  return cleaned;
}

export function validateSlugList(raw?: string | string[] | null): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : [];
  const cleaned = Array.from(
    new Set(
      list
        .map((s) => String(s).trim().toLowerCase())
        .filter(Boolean)
    )
  );
  if (cleaned.length === 0) return [];
  if (cleaned.length > 15) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'A maximum of 15 slugs may be queried per request.',
    });
  }
  for (const slug of cleaned) {
    if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: `Invalid cryptocurrency slug "${slug}".`,
      });
    }
  }
  return cleaned;
}

export function validateCmcBaseUrl(rawUrl?: string): string {
  const DEFAULT_CMC_BASE_URL = 'https://pro-api.coinmarketcap.com';
  const hasExplicitArg = rawUrl !== undefined;
  const rawInput = hasExplicitArg ? rawUrl : process.env.CMC_API_BASE_URL;
  let candidate = String(rawInput ?? '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
    .replace(/\/+$/, '');

  if (!candidate) {
    if (hasExplicitArg) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: 'Explicit CoinMarketCap base URL cannot be empty.',
      });
    }
    return DEFAULT_CMC_BASE_URL;
  }

  if (
    candidate === 'pro-api.coinmarketcap.com' ||
    candidate === 'sandbox-api.coinmarketcap.com'
  ) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    if (!hasExplicitArg) {
      return DEFAULT_CMC_BASE_URL;
    }
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Configured CMC_API_BASE_URL is invalid.',
    });
  }

  const isLoopback = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol === 'https:') {
    if (
      parsed.hostname !== 'pro-api.coinmarketcap.com' &&
      parsed.hostname !== 'sandbox-api.coinmarketcap.com' &&
      !isLoopback
    ) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: 'CMC_API_BASE_URL must target pro-api.coinmarketcap.com or sandbox-api.coinmarketcap.com.',
      });
    }
    return parsed.toString().replace(/\/+$/, '');
  }
  if (parsed.protocol === 'http:' && isLoopback) {
    return parsed.toString().replace(/\/+$/, '');
  }
  throw new CmcClientError({
    statusCode: 400,
    code: 'CMC_INVALID_INPUT',
    message: 'Non-HTTPS CoinMarketCap base URL is blocked outside loopback test harnesses.',
  });
}

interface CacheEntry<T> {
  data: T;
  fetchedAtMs: number;
  ttlMs: number;
  upstreamLastUpdated?: string | null;
}

export interface CmcClientOptions {
  apiKey?: string | null;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxRequestsPerMinute?: number;
}

function toFiniteOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function normalizeAssetRecord(raw: any, currency: CmcConvertCurrency): CmcAssetSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const quoteObj = raw.quote?.[currency] || raw.quote?.USD;
  if (!quoteObj || typeof quoteObj.price !== 'number') return null;

  return {
    id: Number(raw.id) || 0,
    name: String(raw.name || ''),
    symbol: String(raw.symbol || '').toUpperCase(),
    slug: String(raw.slug || '').toLowerCase(),
    cmcRank: toFiniteOrNull(raw.cmc_rank),
    numMarketPairs: toFiniteOrNull(raw.num_market_pairs),
    circulatingSupply: toFiniteOrNull(raw.circulating_supply),
    totalSupply: toFiniteOrNull(raw.total_supply),
    maxSupply: toFiniteOrNull(raw.max_supply),
    infiniteSupply: Boolean(raw.infinite_supply),
    dateAdded: raw.date_added ? String(raw.date_added) : null,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 12) : [],
    quote: {
      price: Number(quoteObj.price),
      volume24h: Number(quoteObj.volume_24h) || 0,
      volumeChange24h: toFiniteOrNull(quoteObj.volume_change_24h),
      percentChange1h: toFiniteOrNull(quoteObj.percent_change_1h),
      percentChange24h: toFiniteOrNull(quoteObj.percent_change_24h),
      percentChange7d: toFiniteOrNull(quoteObj.percent_change_7d),
      percentChange30d: toFiniteOrNull(quoteObj.percent_change_30d),
      marketCap: Number(quoteObj.market_cap) || 0,
      marketCapDominance: toFiniteOrNull(quoteObj.market_cap_dominance),
      fullyDilutedMarketCap: toFiniteOrNull(quoteObj.fully_diluted_market_cap),
      lastUpdated: String(quoteObj.last_updated || raw.last_updated || new Date().toISOString()),
    },
  };
}

function normalizeAssetMetadata(raw: any): CmcAssetMetadata | null {
  if (!raw || typeof raw !== 'object') return null;
  const urls = raw.urls || {};
  return {
    id: Number(raw.id) || 0,
    name: String(raw.name || ''),
    symbol: String(raw.symbol || '').toUpperCase(),
    slug: String(raw.slug || '').toLowerCase(),
    category: String(raw.category || 'coin'),
    description: String(raw.description || ''),
    logo: raw.logo ? String(raw.logo) : null,
    dateAdded: raw.date_added ? String(raw.date_added) : null,
    dateLaunched: raw.date_launched ? String(raw.date_launched) : null,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 20) : [],
    urls: {
      website: Array.isArray(urls.website) ? urls.website.map(String).slice(0, 3) : [],
      technicalDoc: Array.isArray(urls.technical_doc) ? urls.technical_doc.map(String).slice(0, 3) : [],
      explorer: Array.isArray(urls.explorer) ? urls.explorer.map(String).slice(0, 4) : [],
      sourceCode: Array.isArray(urls.source_code) ? urls.source_code.map(String).slice(0, 2) : [],
      twitter: Array.isArray(urls.twitter) ? urls.twitter.map(String).slice(0, 2) : [],
    },
    platform:
      raw.platform && typeof raw.platform === 'object'
        ? {
            name: String(raw.platform.name || ''),
            symbol: String(raw.platform.symbol || ''),
            tokenAddress: String(raw.platform.token_address || ''),
          }
        : null,
  };
}

export class CmcClient {
  private readonly explicitApiKey?: string | null;
  private readonly explicitBaseUrl?: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxRequestsPerMinute: number;

  private readonly cache = new Map<string, CacheEntry<any>>();
  private readonly evidenceLog: CmcApiEvidenceEntry[] = [];
  private readonly requestTimestampsMs: number[] = [];
  private cooldownUntilMs = 0;

  constructor(options: CmcClientOptions = {}) {
    this.explicitApiKey = options.apiKey;
    this.explicitBaseUrl = options.baseUrl;
    this.fetchImpl = options.fetchImpl || fetch;
    this.timeoutMs = Math.max(1000, Math.min(options.timeoutMs ?? 12_000, 30_000));
    this.maxRequestsPerMinute = Math.max(5, Math.min(options.maxRequestsPerMinute ?? 30, 120));
  }

  public getApiKey(): string | null {
    const raw =
      this.explicitApiKey !== undefined
        ? this.explicitApiKey
        : process.env.CMC_API_KEY;
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    return trimmed.length > 0 ? trimmed : null;
  }

  public hasApiKey(): boolean {
    return this.getApiKey() !== null;
  }

  public getBaseUrl(): string {
    return validateCmcBaseUrl(this.explicitBaseUrl);
  }

  public getDiagnostics() {
    const now = Date.now();
    this.pruneOldTimestamps(now);
    return {
      hasCmcApiKey: this.hasApiKey(),
      cmcBaseUrl: this.getBaseUrl(),
      cacheEntries: this.cache.size,
      rateLimit: {
        cooldownUntil: this.cooldownUntilMs > now ? new Date(this.cooldownUntilMs).toISOString() : null,
        recentRequestsLastMinute: this.requestTimestampsMs.length,
        maxRequestsPerMinute: this.maxRequestsPerMinute,
      },
    };
  }

  public getEvidenceLog(limit = 50): CmcApiEvidenceEntry[] {
    return this.evidenceLog.slice(0, Math.max(1, Math.min(limit, 100)));
  }

  public clearCache(): void {
    this.cache.clear();
  }

  private pruneOldTimestamps(nowMs: number): void {
    while (this.requestTimestampsMs.length > 0 && nowMs - this.requestTimestampsMs[0] > 60_000) {
      this.requestTimestampsMs.shift();
    }
  }

  private recordEvidence(entry: CmcApiEvidenceEntry): void {
    this.evidenceLog.unshift(entry);
    if (this.evidenceLog.length > 100) {
      this.evidenceLog.length = 100;
    }
  }

  private async requestJson<T>(params: {
    endpoint: CmcEndpointName;
    queryParams: Record<string, string | number | undefined>;
    cacheKey: string;
    ttlMs: number;
    bypassCache?: boolean;
  }): Promise<{
    rawData: T;
    creditCount: number | null;
    fetchedAt: string;
    cacheHit: boolean;
    cacheAgeSeconds: number;
    ttlSeconds: number;
  }> {
    const now = Date.now();
    const queryEntries = Object.entries(params.queryParams)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => [k, String(v)] as const);
    const querySummary = queryEntries.map(([k, v]) => `${k}=${v}`).join('&') || 'none';
    const requestId = `cmc-${crypto.randomBytes(5).toString('hex')}`;

    const cached = !params.bypassCache ? this.cache.get(params.cacheKey) : undefined;
    if (cached && now - cached.fetchedAtMs < cached.ttlMs) {
      const ageSec = Math.max(0, Math.round((now - cached.fetchedAtMs) / 1000));
      this.recordEvidence({
        requestId,
        timestamp: new Date(now).toISOString(),
        endpoint: params.endpoint,
        method: 'GET',
        querySummary,
        statusCode: 200,
        latencyMs: 0,
        cacheHit: true,
        creditCount: 0,
        outcome: 'cache_hit',
        redactedHeaders: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': this.hasApiKey() ? '[REDACTED]' : '[NOT_CONFIGURED]',
        },
        responseSummary: `Served from server TTL cache (${ageSec}s old, TTL ${Math.round(cached.ttlMs / 1000)}s).`,
      });
      return {
        rawData: cached.data as T,
        creditCount: 0,
        fetchedAt: new Date(cached.fetchedAtMs).toISOString(),
        cacheHit: true,
        cacheAgeSeconds: ageSec,
        ttlSeconds: Math.round(cached.ttlMs / 1000),
      };
    }

    const apiKey = this.getApiKey();
    if (!apiKey) {
      const err = new CmcClientError({
        statusCode: 503,
        code: 'CMC_API_KEY_NOT_CONFIGURED',
        message: 'CoinMarketCap API key (CMC_API_KEY) is not configured on the server.',
        guidance: 'Configure CMC_API_KEY in server environment secrets and retry. Never enter API keys in the browser UI.',
      });
      this.recordEvidence({
        requestId,
        timestamp: new Date(now).toISOString(),
        endpoint: params.endpoint,
        method: 'GET',
        querySummary,
        statusCode: 503,
        latencyMs: 0,
        cacheHit: false,
        creditCount: null,
        outcome: 'error',
        errorCode: err.code,
        redactedHeaders: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': '[NOT_CONFIGURED]',
        },
        responseSummary: 'Blocked upstream call: CMC_API_KEY missing in server environment.',
      });
      throw err;
    }

    if (this.cooldownUntilMs > now) {
      const retryAfterSeconds = Math.max(1, Math.ceil((this.cooldownUntilMs - now) / 1000));
      const err = new CmcClientError({
        statusCode: 429,
        code: 'CMC_RATE_LIMITED',
        retryAfterSeconds,
        message: `CoinMarketCap rate-limit cooldown active. Retry in ${retryAfterSeconds}s.`,
      });
      this.recordEvidence({
        requestId,
        timestamp: new Date(now).toISOString(),
        endpoint: params.endpoint,
        method: 'GET',
        querySummary,
        statusCode: 429,
        latencyMs: 0,
        cacheHit: false,
        creditCount: null,
        outcome: 'error',
        errorCode: err.code,
        redactedHeaders: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': '[REDACTED]',
        },
        responseSummary: `Skipped upstream request during 429 cooldown (${retryAfterSeconds}s remaining).`,
      });
      throw err;
    }

    this.pruneOldTimestamps(now);
    if (this.requestTimestampsMs.length >= this.maxRequestsPerMinute) {
      const err = new CmcClientError({
        statusCode: 429,
        code: 'CMC_RATE_LIMITED',
        retryAfterSeconds: 15,
        message: 'Local CoinMarketCap API pacing guard reached. Please wait briefly before refreshing.',
      });
      this.recordEvidence({
        requestId,
        timestamp: new Date(now).toISOString(),
        endpoint: params.endpoint,
        method: 'GET',
        querySummary,
        statusCode: 429,
        latencyMs: 0,
        cacheHit: false,
        creditCount: null,
        outcome: 'error',
        errorCode: err.code,
        redactedHeaders: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': '[REDACTED]',
        },
        responseSummary: 'Local server pacing guard prevented upstream burst.',
      });
      throw err;
    }

    const baseUrl = this.getBaseUrl();
    const url = new URL(`${baseUrl}${params.endpoint}`);
    for (const [k, v] of queryEntries) {
      url.searchParams.set(k, v);
    }

    this.requestTimestampsMs.push(now);
    const startMs = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const resp = await this.fetchImpl(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': apiKey,
        },
        signal: controller.signal,
      });

      const latencyMs = Math.max(1, Date.now() - startMs);
      let jsonBody: any = null;
      try {
        jsonBody = await resp.json();
      } catch {
        jsonBody = null;
      }

      const cmcStatus = jsonBody?.status || {};
      const cmcErrorCode = Number(cmcStatus?.error_code || 0);
      const cmcErrorMsg = cmcStatus?.error_message ? String(cmcStatus.error_message) : '';
      const creditCount = toFiniteOrNull(cmcStatus?.credit_count);

      if (resp.status === 429 || cmcErrorCode === 1008 || cmcErrorCode === 1009 || cmcErrorCode === 1010 || cmcErrorCode === 1011) {
        const retryHeader = Number(resp.headers.get('Retry-After'));
        const retryAfterSeconds = Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : 60;
        this.cooldownUntilMs = Date.now() + retryAfterSeconds * 1000;
        const err = new CmcClientError({
          statusCode: 429,
          code: 'CMC_RATE_LIMITED',
          retryAfterSeconds,
          message: cmcErrorMsg || `CoinMarketCap rate limit exceeded. Retry after ${retryAfterSeconds}s.`,
        });
        this.recordEvidence({
          requestId,
          timestamp: new Date().toISOString(),
          endpoint: params.endpoint,
          method: 'GET',
          querySummary,
          statusCode: 429,
          latencyMs,
          cacheHit: false,
          creditCount,
          outcome: 'error',
          errorCode: err.code,
          redactedHeaders: {
            Accept: 'application/json',
            'X-CMC_PRO_API_KEY': '[REDACTED]',
          },
          responseSummary: `HTTP 429 rate-limited (cooldown ${retryAfterSeconds}s).`,
        });
        throw err;
      }

      if (resp.status === 401 || cmcErrorCode === 1001 || cmcErrorCode === 1002) {
        const err = new CmcClientError({
          statusCode: 401,
          code: 'CMC_AUTH_INVALID',
          message: cmcErrorMsg || 'CoinMarketCap rejected the configured server API key.',
        });
        this.recordEvidence({
          requestId,
          timestamp: new Date().toISOString(),
          endpoint: params.endpoint,
          method: 'GET',
          querySummary,
          statusCode: 401,
          latencyMs,
          cacheHit: false,
          creditCount,
          outcome: 'error',
          errorCode: err.code,
          redactedHeaders: {
            Accept: 'application/json',
            'X-CMC_PRO_API_KEY': '[REDACTED]',
          },
          responseSummary: 'Upstream authentication rejected (401).',
        });
        throw err;
      }

      if (resp.status === 402 || resp.status === 403 || cmcErrorCode === 1005 || cmcErrorCode === 1006 || cmcErrorCode === 1007) {
        const err = new CmcClientError({
          statusCode: 403,
          code: 'CMC_PLAN_RESTRICTED',
          message: cmcErrorMsg || 'This endpoint or parameter is restricted on the current CoinMarketCap API plan.',
        });
        this.recordEvidence({
          requestId,
          timestamp: new Date().toISOString(),
          endpoint: params.endpoint,
          method: 'GET',
          querySummary,
          statusCode: resp.status,
          latencyMs,
          cacheHit: false,
          creditCount,
          outcome: 'error',
          errorCode: err.code,
          redactedHeaders: {
            Accept: 'application/json',
            'X-CMC_PRO_API_KEY': '[REDACTED]',
          },
          responseSummary: `Plan restriction (${resp.status}, CMC error ${cmcErrorCode || 'N/A'}).`,
        });
        throw err;
      }

      if (resp.status === 404) {
        const err = new CmcClientError({
          statusCode: 404,
          code: 'CMC_ASSET_NOT_FOUND',
          message: cmcErrorMsg || 'Requested cryptocurrency asset was not found on CoinMarketCap.',
        });
        this.recordEvidence({
          requestId,
          timestamp: new Date().toISOString(),
          endpoint: params.endpoint,
          method: 'GET',
          querySummary,
          statusCode: 404,
          latencyMs,
          cacheHit: false,
          creditCount,
          outcome: 'error',
          errorCode: err.code,
          redactedHeaders: {
            Accept: 'application/json',
            'X-CMC_PRO_API_KEY': '[REDACTED]',
          },
          responseSummary: 'Asset not found (404).',
        });
        throw err;
      }

      if (resp.status === 400) {
        const err = new CmcClientError({
          statusCode: 400,
          code: cmcErrorMsg.toLowerCase().includes('invalid value') ? 'CMC_ASSET_NOT_FOUND' : 'CMC_INVALID_INPUT',
          message: cmcErrorMsg || 'CoinMarketCap rejected request parameters.',
        });
        this.recordEvidence({
          requestId,
          timestamp: new Date().toISOString(),
          endpoint: params.endpoint,
          method: 'GET',
          querySummary,
          statusCode: 400,
          latencyMs,
          cacheHit: false,
          creditCount,
          outcome: 'error',
          errorCode: err.code,
          redactedHeaders: {
            Accept: 'application/json',
            'X-CMC_PRO_API_KEY': '[REDACTED]',
          },
          responseSummary: `Bad request (400): ${sanitizeCmcText(cmcErrorMsg)}`,
        });
        throw err;
      }

      if (!resp.ok || !jsonBody || cmcErrorCode !== 0) {
        const err = new CmcClientError({
          statusCode: resp.status >= 400 ? resp.status : 502,
          code: 'CMC_UPSTREAM_ERROR',
          message: cmcErrorMsg || `CoinMarketCap API returned unexpected status ${resp.status}.`,
        });
        this.recordEvidence({
          requestId,
          timestamp: new Date().toISOString(),
          endpoint: params.endpoint,
          method: 'GET',
          querySummary,
          statusCode: err.statusCode,
          latencyMs,
          cacheHit: false,
          creditCount,
          outcome: 'error',
          errorCode: err.code,
          redactedHeaders: {
            Accept: 'application/json',
            'X-CMC_PRO_API_KEY': '[REDACTED]',
          },
          responseSummary: `Upstream error (${err.statusCode}).`,
        });
        throw err;
      }

      const fetchedAtMs = Date.now();
      this.cache.set(params.cacheKey, {
        data: jsonBody.data,
        fetchedAtMs,
        ttlMs: params.ttlMs,
        upstreamLastUpdated: cmcStatus?.timestamp || null,
      });

      const itemCount = Array.isArray(jsonBody.data)
        ? jsonBody.data.length
        : jsonBody.data && typeof jsonBody.data === 'object'
          ? Object.keys(jsonBody.data).length
          : 0;

      this.recordEvidence({
        requestId,
        timestamp: new Date(fetchedAtMs).toISOString(),
        endpoint: params.endpoint,
        method: 'GET',
        querySummary,
        statusCode: 200,
        latencyMs,
        cacheHit: false,
        creditCount,
        outcome: 'success',
        redactedHeaders: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': '[REDACTED]',
        },
        responseSummary: `200 OK · ${itemCount} payload key(s)/item(s) · credit_count=${creditCount ?? 'N/A'}.`,
      });

      return {
        rawData: jsonBody.data as T,
        creditCount,
        fetchedAt: new Date(fetchedAtMs).toISOString(),
        cacheHit: false,
        cacheAgeSeconds: 0,
        ttlSeconds: Math.round(params.ttlMs / 1000),
      };
    } catch (err: any) {
      if (err instanceof CmcClientError) {
        throw err;
      }
      const latencyMs = Math.max(1, Date.now() - startMs);
      const isAbort = err?.name === 'AbortError';
      const wrapped = new CmcClientError({
        statusCode: isAbort ? 504 : 502,
        code: 'CMC_UPSTREAM_ERROR',
        message: isAbort
          ? 'CoinMarketCap API request timed out.'
          : sanitizeCmcText(err?.message || 'Failed to connect to CoinMarketCap API.'),
      });
      this.recordEvidence({
        requestId,
        timestamp: new Date().toISOString(),
        endpoint: params.endpoint,
        method: 'GET',
        querySummary,
        statusCode: wrapped.statusCode,
        latencyMs,
        cacheHit: false,
        creditCount: null,
        outcome: 'error',
        errorCode: wrapped.code,
        redactedHeaders: {
          Accept: 'application/json',
          'X-CMC_PRO_API_KEY': '[REDACTED]',
        },
        responseSummary: wrapped.message,
      });
      throw wrapped;
    } finally {
      clearTimeout(timer);
    }
  }

  public async getListingsLatest(options: {
    start?: number;
    limit?: number;
    convert?: string;
    sort?: 'market_cap' | 'volume_24h' | 'percent_change_24h';
    bypassCache?: boolean;
  } = {}): Promise<{ assets: CmcAssetSummary[]; metadata: CmcFreshnessMetadata }> {
    const currency = normalizeCurrency(options.convert);
    const start = Math.max(1, Math.min(Number(options.start) || 1, 5000));
    const limit = Math.max(1, Math.min(Number(options.limit) || 25, 100));
    const sort = options.sort && ['market_cap', 'volume_24h', 'percent_change_24h'].includes(options.sort)
      ? options.sort
      : 'market_cap';

    const cacheKey = `listings:${start}:${limit}:${currency}:${sort}`;
    const res = await this.requestJson<any[]>({
      endpoint: '/v1/cryptocurrency/listings/latest',
      queryParams: { start, limit, convert: currency, sort },
      cacheKey,
      ttlMs: CMC_CACHE_TTL_MS.listings,
      bypassCache: options.bypassCache,
    });

    const assets = (Array.isArray(res.rawData) ? res.rawData : [])
      .map((item) => normalizeAssetRecord(item, currency))
      .filter((item): item is CmcAssetSummary => item !== null);

    return {
      assets,
      metadata: {
        source: 'CoinMarketCap Pro API v1',
        endpoint: '/v1/cryptocurrency/listings/latest',
        currency,
        fetchedAt: res.fetchedAt,
        upstreamLastUpdated: assets[0]?.quote.lastUpdated || null,
        cacheHit: res.cacheHit,
        cacheAgeSeconds: res.cacheAgeSeconds,
        ttlSeconds: res.ttlSeconds,
      },
    };
  }

  public async getQuotesLatest(options: {
    symbol?: string | string[];
    slug?: string | string[];
    convert?: string;
    bypassCache?: boolean;
  }): Promise<{
    assets: CmcAssetSummary[];
    missingIdentifiers: string[];
    metadata: CmcFreshnessMetadata;
  }> {
    const currency = normalizeCurrency(options.convert);
    const symbols = validateSymbolList(options.symbol);
    const slugs = validateSlugList(options.slug);

    if (symbols.length === 0 && slugs.length === 0) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: 'Provide at least one cryptocurrency symbol (e.g. BTC,ETH) or slug (e.g. bitcoin).',
      });
    }
    if (symbols.length > 0 && slugs.length > 0) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: 'Query either by symbol or by slug in a single quotes request, not both.',
      });
    }

    const queryParams = symbols.length > 0
      ? { symbol: symbols.join(','), convert: currency }
      : { slug: slugs.join(','), convert: currency };
    const cacheKey = `quotes:${symbols.join(',')}:${slugs.join(',')}:${currency}`;

    const res = await this.requestJson<Record<string, any>>({
      endpoint: '/v1/cryptocurrency/quotes/latest',
      queryParams,
      cacheKey,
      ttlMs: CMC_CACHE_TTL_MS.quotes,
      bypassCache: options.bypassCache,
    });

    const rawMap = res.rawData && typeof res.rawData === 'object' ? res.rawData : {};
    const assets: CmcAssetSummary[] = [];

    for (const val of Object.values(rawMap)) {
      if (Array.isArray(val)) {
        // When duplicate ticker exists, take highest-ranked valid entry
        const normalizedList = val
          .map((item) => normalizeAssetRecord(item, currency))
          .filter((item): item is CmcAssetSummary => item !== null)
          .sort((a, b) => (a.cmcRank ?? 999999) - (b.cmcRank ?? 999999));
        if (normalizedList[0]) assets.push(normalizedList[0]);
      } else {
        const normalized = normalizeAssetRecord(val, currency);
        if (normalized) assets.push(normalized);
      }
    }

    const requested = symbols.length > 0 ? symbols : slugs;
    const foundKeys = new Set(
      symbols.length > 0 ? assets.map((a) => a.symbol) : assets.map((a) => a.slug)
    );
    const missingIdentifiers = requested.filter((id) => !foundKeys.has(id));

    if (assets.length === 0) {
      throw new CmcClientError({
        statusCode: 404,
        code: 'CMC_ASSET_NOT_FOUND',
        message: `No matching CoinMarketCap quotes found for: ${requested.join(', ')}.`,
      });
    }

    return {
      assets,
      missingIdentifiers,
      metadata: {
        source: 'CoinMarketCap Pro API v1',
        endpoint: '/v1/cryptocurrency/quotes/latest',
        currency,
        fetchedAt: res.fetchedAt,
        upstreamLastUpdated: assets[0]?.quote.lastUpdated || null,
        cacheHit: res.cacheHit,
        cacheAgeSeconds: res.cacheAgeSeconds,
        ttlSeconds: res.ttlSeconds,
      },
    };
  }

  public async getAssetInfo(options: {
    symbol?: string | string[];
    slug?: string | string[];
    bypassCache?: boolean;
  }): Promise<{
    assets: CmcAssetMetadata[];
    metadata: CmcFreshnessMetadata;
  }> {
    const symbols = validateSymbolList(options.symbol);
    const slugs = validateSlugList(options.slug);

    if (symbols.length === 0 && slugs.length === 0) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: 'Provide at least one symbol or slug to retrieve cryptocurrency metadata.',
      });
    }

    const queryParams = symbols.length > 0
      ? { symbol: symbols.join(',') }
      : { slug: slugs.join(',') };
    const cacheKey = `info:${symbols.join(',')}:${slugs.join(',')}`;

    const res = await this.requestJson<Record<string, any>>({
      endpoint: '/v1/cryptocurrency/info',
      queryParams,
      cacheKey,
      ttlMs: CMC_CACHE_TTL_MS.info,
      bypassCache: options.bypassCache,
    });

    const rawMap = res.rawData && typeof res.rawData === 'object' ? res.rawData : {};
    const assets: CmcAssetMetadata[] = [];

    for (const val of Object.values(rawMap)) {
      if (Array.isArray(val)) {
        const first = normalizeAssetMetadata(val[0]);
        if (first) assets.push(first);
      } else {
        const normalized = normalizeAssetMetadata(val);
        if (normalized) assets.push(normalized);
      }
    }

    if (assets.length === 0) {
      throw new CmcClientError({
        statusCode: 404,
        code: 'CMC_ASSET_NOT_FOUND',
        message: 'No CoinMarketCap asset metadata found for the requested identifier.',
      });
    }

    return {
      assets,
      metadata: {
        source: 'CoinMarketCap Pro API v1',
        endpoint: '/v1/cryptocurrency/info',
        currency: 'USD',
        fetchedAt: res.fetchedAt,
        upstreamLastUpdated: assets[0]?.dateLaunched || assets[0]?.dateAdded || null,
        cacheHit: res.cacheHit,
        cacheAgeSeconds: res.cacheAgeSeconds,
        ttlSeconds: res.ttlSeconds,
      },
    };
  }

  public async getGlobalMetrics(options: {
    convert?: string;
    bypassCache?: boolean;
  } = {}): Promise<{
    metrics: CmcGlobalMetrics;
    metadata: CmcFreshnessMetadata;
  }> {
    const currency = normalizeCurrency(options.convert);
    const cacheKey = `global-metrics:${currency}`;

    const res = await this.requestJson<any>({
      endpoint: '/v1/global-metrics/quotes/latest',
      queryParams: { convert: currency },
      cacheKey,
      ttlMs: CMC_CACHE_TTL_MS.globalMetrics,
      bypassCache: options.bypassCache,
    });

    const raw = res.rawData || {};
    const quote = raw.quote?.[currency] || raw.quote?.USD || {};
    const metrics: CmcGlobalMetrics = {
      activeCryptocurrencies: Number(raw.active_cryptocurrencies) || 0,
      totalCryptocurrencies: Number(raw.total_cryptocurrencies) || 0,
      activeExchanges: Number(raw.active_exchanges) || 0,
      activeMarketPairs: Number(raw.active_market_pairs) || 0,
      btcDominance: Number(raw.btc_dominance) || 0,
      ethDominance: Number(raw.eth_dominance) || 0,
      btcDominance24hChange: toFiniteOrNull(raw.btc_dominance_24h_percentage_change),
      ethDominance24hChange: toFiniteOrNull(raw.eth_dominance_24h_percentage_change),
      totalMarketCap: Number(quote.total_market_cap) || 0,
      totalMarketCapYesterdayPercentageChange: toFiniteOrNull(
        quote.total_market_cap_yesterday_percentage_change
      ),
      totalVolume24h: Number(quote.total_volume_24h) || 0,
      totalVolume24hYesterdayPercentageChange: toFiniteOrNull(
        quote.total_volume_24h_yesterday_percentage_change
      ),
      defiVolume24h: toFiniteOrNull(raw.defi_volume_24h),
      defiMarketCap: toFiniteOrNull(raw.defi_market_cap),
      stablecoinVolume24h: toFiniteOrNull(raw.stablecoin_volume_24h),
      stablecoinMarketCap: toFiniteOrNull(raw.stablecoin_market_cap),
      derivativesVolume24h: toFiniteOrNull(raw.derivatives_volume_24h),
      lastUpdated: String(quote.last_updated || raw.last_updated || res.fetchedAt),
      currency,
    };

    return {
      metrics,
      metadata: {
        source: 'CoinMarketCap Pro API v1',
        endpoint: '/v1/global-metrics/quotes/latest',
        currency,
        fetchedAt: res.fetchedAt,
        upstreamLastUpdated: metrics.lastUpdated,
        cacheHit: res.cacheHit,
        cacheAgeSeconds: res.cacheAgeSeconds,
        ttlSeconds: res.ttlSeconds,
      },
    };
  }
}

export const defaultCmcClient = new CmcClient();
