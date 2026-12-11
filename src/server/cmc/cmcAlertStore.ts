// ============================================================================
// DR. T — CMC SMART ALERTS DURABLE REPOSITORY & QUOTE EVALUATOR
// Production & multi-instance runtime: Cloud Firestore REST v1 (`cmc_market_alerts`)
// with ownerUid isolation, idempotent create-if-absent, and optimistic concurrency.
// Isolated dev/unit-test adapter: CmcAlertStore (explicitly blocked in non-dev envs).
// ============================================================================

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  CmcAlertCondition,
  CmcAlertEvaluationResult,
  CmcAlertPersistenceInfo,
  CmcAssetSummary,
  CmcConvertCurrency,
  CmcPriceAlertRule,
} from '../../types/cmcTypes';
import {
  CmcClient,
  CmcClientError,
  normalizeCurrency,
  sanitizeCmcText,
  validateSymbolList,
} from './cmcClient';
import { HttpAuthError } from '../populationHealthAuth';
import {
  decodeFirestoreDocument,
  encodeFirestoreFields,
  FirestoreAdapterOptions,
} from '../populationHealthFirestoreStore';
import {
  CmcAlertStoreMode,
  DrTRuntimeEnvironment,
  isNonDevIsolatedEnvironment,
  ProductionConfigurationError,
  resolveCmcAlertStoreMode,
  resolveRuntimeEnvironment,
  resolveServerFirebaseConfig,
} from '../runtimeEnvironment';

export type { CmcAlertStoreMode };
export { resolveCmcAlertStoreMode };

export const CMC_ALERTS_COLLECTION = 'cmc_market_alerts' as const;
export const DEFAULT_DEV_WORKSPACE_UID = 'dev-workspace';
export const MAX_ALERTS_PER_OWNER = 50;

const METADATA_TOKEN_URL =
  'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';

export const ALLOWED_ALERT_CONDITIONS: readonly CmcAlertCondition[] = [
  'price_above',
  'price_below',
  'pct_24h_above',
  'pct_24h_below',
  'volatility_24h_abs',
] as const;

export interface CmcAlertCreateInput {
  symbol: string;
  condition: CmcAlertCondition;
  threshold: number;
  currency?: string;
  note?: string;
  idempotencyKey?: string;
  explicitId?: string;
}

export interface CmcAlertCreateResult {
  rule: CmcPriceAlertRule;
  deduplicated: boolean;
}

export interface CmcAlertRepository {
  getBackendInfo(): CmcAlertPersistenceInfo;
  listAlerts(ownerUid?: string): Promise<CmcPriceAlertRule[]>;
  createAlert(input: CmcAlertCreateInput, ownerUid?: string): Promise<CmcPriceAlertRule>;
  createAlertIdempotent(
    input: CmcAlertCreateInput,
    ownerUid?: string
  ): Promise<CmcAlertCreateResult>;
  toggleAlert(id: string, enabled: boolean, ownerUid?: string): Promise<CmcPriceAlertRule>;
  deleteAlert(id: string, ownerUid?: string): Promise<boolean>;
  evaluateActiveAlerts(
    client: CmcClient,
    currency?: CmcConvertCurrency,
    ownerUid?: string
  ): Promise<CmcAlertEvaluationResult>;
}

export function normalizeOwnerUid(ownerUid?: string): string {
  const cleaned = typeof ownerUid === 'string' ? ownerUid.trim() : '';
  if (!cleaned) {
    return DEFAULT_DEV_WORKSPACE_UID;
  }
  if (cleaned.length > 128 || /[\s/\\]/.test(cleaned)) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Invalid owner identifier.',
    });
  }
  return cleaned;
}

export function normalizeAlertId(id: string): string {
  const cleaned = typeof id === 'string' ? id.trim() : '';
  if (!cleaned || cleaned.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(cleaned)) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Invalid alert rule identifier.',
    });
  }
  return cleaned;
}

export function normalizeIdempotencyKey(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim();
  if (!cleaned) return undefined;
  if (cleaned.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(cleaned)) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Invalid Idempotency-Key format.',
    });
  }
  return cleaned;
}

export function deterministicAlertIdFromKey(ownerUid: string, idempotencyKey: string): string {
  const digest = crypto
    .createHash('sha256')
    .update(`${ownerUid}:${idempotencyKey}`)
    .digest('hex')
    .slice(0, 24);
  return `cmc-alert-idem-${digest}`;
}

export function validateAndBuildAlertRule(
  input: CmcAlertCreateInput,
  ownerUid: string
): {
  rule: CmcPriceAlertRule;
  idempotencyKey?: string;
} {
  const [symbol] = validateSymbolList(input.symbol);
  if (!symbol) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Alert symbol is required (e.g. BTC, ETH, SOL).',
    });
  }
  if (!ALLOWED_ALERT_CONDITIONS.includes(input.condition)) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: `Invalid alert condition "${input.condition}".`,
    });
  }
  const threshold = Number(input.threshold);
  if (!Number.isFinite(threshold)) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Alert threshold must be a finite numeric value.',
    });
  }
  if (
    (input.condition === 'price_above' || input.condition === 'price_below') &&
    threshold <= 0
  ) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Price alert threshold must be greater than zero.',
    });
  }
  if (input.condition === 'volatility_24h_abs' && threshold <= 0) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Absolute volatility percentage threshold must be greater than zero.',
    });
  }

  const currency: CmcConvertCurrency = normalizeCurrency(input.currency || 'USD');
  const idempotencyKey = normalizeIdempotencyKey(input.idempotencyKey);
  const noteCleaned =
    typeof input.note === 'string' && input.note.trim()
      ? sanitizeCmcText(input.note.trim().slice(0, 140))
      : undefined;

  const id = input.explicitId
    ? normalizeAlertId(input.explicitId)
    : idempotencyKey
      ? deterministicAlertIdFromKey(ownerUid, idempotencyKey)
      : `cmc-alert-${crypto.randomBytes(6).toString('hex')}`;

  const now = new Date().toISOString();
  const rule: CmcPriceAlertRule = {
    id,
    ownerUid,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    symbol,
    condition: input.condition,
    threshold,
    currency,
    ...(noteCleaned ? { note: noteCleaned } : {}),
    enabled: true,
    createdAt: now,
    updatedAt: now,
    evaluationCount: 0,
  };
  return { rule, idempotencyKey };
}

interface ComputedRuleUpdate {
  ruleId: string;
  evaluatedAt: string;
  measuredValue: number;
  hit: boolean;
  quotePrice: number;
  quotePct24h: number | null;
  quoteTimestamp: string;
  summary: string;
}

function evaluateSingleRuleAgainstQuote(
  rule: CmcPriceAlertRule,
  quoteAsset: CmcAssetSummary,
  curr: CmcConvertCurrency,
  evaluatedAt: string
): ComputedRuleUpdate {
  const price = quoteAsset.quote.price;
  const pct24h = quoteAsset.quote.percentChange24h;
  let hit = false;
  let measuredValue = price;
  let summary = '';

  switch (rule.condition) {
    case 'price_above':
      measuredValue = price;
      hit = price >= rule.threshold;
      summary = `${rule.symbol} spot price ${price.toLocaleString()} ${curr} >= ${rule.threshold.toLocaleString()} ${curr}`;
      break;
    case 'price_below':
      measuredValue = price;
      hit = price <= rule.threshold;
      summary = `${rule.symbol} spot price ${price.toLocaleString()} ${curr} <= ${rule.threshold.toLocaleString()} ${curr}`;
      break;
    case 'pct_24h_above':
      if (pct24h !== null) {
        measuredValue = pct24h;
        hit = pct24h >= rule.threshold;
        summary = `${rule.symbol} 24h change ${pct24h.toFixed(2)}% >= +${rule.threshold.toFixed(2)}%`;
      }
      break;
    case 'pct_24h_below':
      if (pct24h !== null) {
        measuredValue = pct24h;
        hit = pct24h <= rule.threshold;
        summary = `${rule.symbol} 24h change ${pct24h.toFixed(2)}% <= ${rule.threshold.toFixed(2)}%`;
      }
      break;
    case 'volatility_24h_abs':
      if (pct24h !== null) {
        measuredValue = Math.abs(pct24h);
        hit = Math.abs(pct24h) >= rule.threshold;
        summary = `${rule.symbol} 24h absolute move |${pct24h.toFixed(2)}%| >= ${rule.threshold.toFixed(2)}%`;
      }
      break;
  }

  return {
    ruleId: rule.id,
    evaluatedAt,
    measuredValue,
    hit,
    quotePrice: price,
    quotePct24h: pct24h,
    quoteTimestamp: quoteAsset.quote.lastUpdated,
    summary,
  };
}

// ============================================================================
// Development & Isolated Unit-Test In-Memory Adapter (FORBIDDEN in non-dev envs)
// ============================================================================
export class CmcMemoryAlertRepository implements CmcAlertRepository {
  protected readonly runtimeEnv: DrTRuntimeEnvironment;
  protected readonly configuredExplicitly: boolean;
  protected rules: CmcPriceAlertRule[] = [];

  constructor(env: NodeJS.ProcessEnv = process.env, configuredExplicitly = false) {
    const runtimeEnv = resolveRuntimeEnvironment(env);
    if (isNonDevIsolatedEnvironment(runtimeEnv)) {
      throw new ProductionConfigurationError(
        runtimeEnv,
        `[${runtimeEnv}] CmcMemoryAlertRepository is forbidden outside development/test. Configure CMC_ALERT_STORE_MODE=firestore.`
      );
    }
    this.runtimeEnv = runtimeEnv;
    this.configuredExplicitly = configuredExplicitly;
  }

  protected onMutate(): void {
    // Pure in-memory adapter: zero filesystem persistence
  }

  public getBackendInfo(): CmcAlertPersistenceInfo {
    return {
      mode: 'memory',
      backend: 'memory_dev_only',
      durableAcrossRestarts: false,
      multiInstanceSafe: false,
      collection: null,
      databaseConfigured: false,
      configuredExplicitly: this.configuredExplicitly,
      environment: this.runtimeEnv,
    };
  }

  public async listAlerts(ownerUid?: string): Promise<CmcPriceAlertRule[]> {
    const owner = normalizeOwnerUid(ownerUid);
    return this.rules
      .filter((r) => (r.ownerUid || DEFAULT_DEV_WORKSPACE_UID) === owner)
      .map((r) => ({ ...r }));
  }

  public async createAlertIdempotent(
    input: CmcAlertCreateInput,
    ownerUid?: string
  ): Promise<CmcAlertCreateResult> {
    const owner = normalizeOwnerUid(ownerUid);
    const { rule, idempotencyKey } = validateAndBuildAlertRule(input, owner);

    if (idempotencyKey) {
      const existing = this.rules.find(
        (r) =>
          (r.ownerUid || DEFAULT_DEV_WORKSPACE_UID) === owner &&
          (r.idempotencyKey === idempotencyKey || r.id === rule.id)
      );
      if (existing) {
        return { rule: { ...existing }, deduplicated: true };
      }
    }

    const ownerCount = this.rules.filter(
      (r) => (r.ownerUid || DEFAULT_DEV_WORKSPACE_UID) === owner
    ).length;
    if (ownerCount >= MAX_ALERTS_PER_OWNER) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: `Maximum of ${MAX_ALERTS_PER_OWNER} saved alerts reached for this account.`,
      });
    }

    this.rules.unshift(rule);
    this.onMutate();
    return { rule: { ...rule }, deduplicated: false };
  }

  public async createAlert(
    input: CmcAlertCreateInput,
    ownerUid?: string
  ): Promise<CmcPriceAlertRule> {
    const res = await this.createAlertIdempotent(input, ownerUid);
    return res.rule;
  }

  public async toggleAlert(
    id: string,
    enabled: boolean,
    ownerUid?: string
  ): Promise<CmcPriceAlertRule> {
    const alertId = normalizeAlertId(id);
    const owner = normalizeOwnerUid(ownerUid);
    const idx = this.rules.findIndex((r) => r.id === alertId);
    if (idx === -1) {
      throw new CmcClientError({
        statusCode: 404,
        code: 'CMC_ASSET_NOT_FOUND',
        message: `Alert rule "${alertId}" not found.`,
      });
    }
    const existingOwner = this.rules[idx].ownerUid || DEFAULT_DEV_WORKSPACE_UID;
    if (existingOwner !== owner) {
      throw new HttpAuthError(403, 'Forbidden: alert rule belongs to another user.');
    }
    const updated: CmcPriceAlertRule = {
      ...this.rules[idx],
      enabled: Boolean(enabled),
      updatedAt: new Date().toISOString(),
    };
    this.rules[idx] = updated;
    this.onMutate();
    return { ...updated };
  }

  public async deleteAlert(id: string, ownerUid?: string): Promise<boolean> {
    const alertId = normalizeAlertId(id);
    const owner = normalizeOwnerUid(ownerUid);
    const idx = this.rules.findIndex((r) => r.id === alertId);
    if (idx === -1) {
      return false;
    }
    const existingOwner = this.rules[idx].ownerUid || DEFAULT_DEV_WORKSPACE_UID;
    if (existingOwner !== owner) {
      throw new HttpAuthError(403, 'Forbidden: alert rule belongs to another user.');
    }
    this.rules.splice(idx, 1);
    this.onMutate();
    return true;
  }

  public async evaluateActiveAlerts(
    client: CmcClient,
    currency: CmcConvertCurrency = 'USD',
    ownerUid?: string
  ): Promise<CmcAlertEvaluationResult> {
    const owner = normalizeOwnerUid(ownerUid);
    const active = this.rules.filter(
      (r) => r.enabled && (r.ownerUid || DEFAULT_DEV_WORKSPACE_UID) === owner
    );
    const evaluatedAt = new Date().toISOString();

    if (active.length === 0) {
      return {
        evaluatedAt,
        currency,
        triggered: [],
        checkedCount: 0,
        missingSymbols: [],
      };
    }

    const byCurrency = new Map<CmcConvertCurrency, CmcPriceAlertRule[]>();
    for (const rule of active) {
      const targetCurrency = rule.currency || currency;
      const bucket = byCurrency.get(targetCurrency) || [];
      bucket.push(rule);
      byCurrency.set(targetCurrency, bucket);
    }

    const triggered: CmcAlertEvaluationResult['triggered'] = [];
    const missingSet = new Set<string>();

    for (const [curr, rulesForCurrency] of byCurrency.entries()) {
      const symbols = Array.from(new Set(rulesForCurrency.map((r) => r.symbol)));
      const { assets, missingIdentifiers } = await client.getQuotesLatest({
        symbol: symbols,
        convert: curr,
      });
      missingIdentifiers.forEach((m) => missingSet.add(m));

      const assetBySymbol = new Map<string, CmcAssetSummary>(
        assets.map((a) => [a.symbol, a])
      );

      for (const rule of rulesForCurrency) {
        const quoteAsset = assetBySymbol.get(rule.symbol);
        if (!quoteAsset) {
          missingSet.add(rule.symbol);
          continue;
        }
        const computed = evaluateSingleRuleAgainstQuote(rule, quoteAsset, curr, evaluatedAt);
        rule.lastEvaluatedAt = evaluatedAt;
        rule.lastMeasuredValue = computed.measuredValue;
        rule.evaluationCount = (rule.evaluationCount || 0) + 1;
        rule.updatedAt = evaluatedAt;
        if (computed.summary) {
          rule.lastEvaluationSummary = computed.summary.slice(0, 300);
        }
        if (computed.hit) {
          rule.lastTriggeredAt = evaluatedAt;
          triggered.push({
            rule: { ...rule },
            measuredValue: computed.measuredValue,
            quotePrice: computed.quotePrice,
            quotePct24h: computed.quotePct24h,
            quoteTimestamp: computed.quoteTimestamp,
            summary: computed.summary,
          });
        }
      }
    }

    this.onMutate();
    return {
      evaluatedAt,
      currency,
      triggered,
      checkedCount: active.length,
      missingSymbols: Array.from(missingSet),
    };
  }
}

// ============================================================================
// Development-Only JSON File Adapter (FORBIDDEN in non-dev envs)
// ============================================================================
export class CmcAlertStore extends CmcMemoryAlertRepository {
  private readonly filePath: string;

  constructor(
    storagePath?: string,
    env: NodeJS.ProcessEnv = process.env,
    configuredExplicitly = false
  ) {
    super(env, configuredExplicitly);
    this.filePath =
      storagePath || path.join(process.cwd(), '.data', 'cmc-intelligence-alerts.json');
    this.loadFromDisk();
  }

  public override getBackendInfo(): CmcAlertPersistenceInfo {
    return {
      mode: 'file',
      backend: 'file_dev_only',
      durableAcrossRestarts: false,
      multiInstanceSafe: false,
      collection: null,
      databaseConfigured: false,
      configuredExplicitly: this.configuredExplicitly,
      environment: this.runtimeEnv,
    };
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(raw)) {
          this.rules = raw.map((r) => ({
            ...r,
            ownerUid: r.ownerUid || DEFAULT_DEV_WORKSPACE_UID,
          }));
        }
      }
    } catch {
      this.rules = [];
    }
  }

  protected override onMutate(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.rules, null, 2));
    } catch {
      // Non-fatal in read-only dev/test runtimes
    }
  }
}

// ============================================================================
// Durable Multi-Instance Firestore REST v1 Alert Repository
// ============================================================================
export interface CmcFirestoreAlertRepositoryOptions extends FirestoreAdapterOptions {
  collectionName?: string;
  requestTimeoutMs?: number;
  env?: NodeJS.ProcessEnv;
  configuredExplicitly?: boolean;
}

interface FirestoreRawDocument {
  name?: string;
  fields?: Record<string, any>;
  createTime?: string;
  updateTime?: string;
}

async function fetchMetadataAccessToken(): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1800);
    const res = await fetch(METADATA_TOKEN_URL, {
      headers: { 'Metadata-Flavor': 'Google' },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data?.access_token || null;
  } catch {
    return null;
  }
}

export class CmcFirestoreAlertRepository implements CmcAlertRepository {
  private readonly runtimeEnv: DrTRuntimeEnvironment;
  private readonly configuredExplicitly: boolean;
  private readonly projectId: string;
  private readonly databaseId: string;
  private readonly apiOrigin: string;
  private readonly collectionName: string;
  private readonly requestTimeoutMs: number;
  private readonly tokenProvider: () => Promise<string | null>;

  constructor(options?: CmcFirestoreAlertRepositoryOptions) {
    const resolved = resolveServerFirebaseConfig(options?.env || process.env, {
      projectId: options?.projectId,
      databaseId: options?.databaseId,
      skipStrictEnvValidation: Boolean(options?.firestoreApiOrigin),
    });
    this.runtimeEnv = resolved.environment;
    this.configuredExplicitly = Boolean(options?.configuredExplicitly);
    this.projectId = options?.projectId || resolved.projectId;
    this.databaseId = options?.databaseId || resolved.databaseId;
    this.apiOrigin = (options?.firestoreApiOrigin || 'https://firestore.googleapis.com').replace(
      /\/+$/,
      ''
    );
    this.collectionName = options?.collectionName || CMC_ALERTS_COLLECTION;
    this.requestTimeoutMs = Math.max(250, Math.min(20_000, options?.requestTimeoutMs || 5000));
    this.tokenProvider = options?.accessTokenProvider || fetchMetadataAccessToken;
  }

  public getBackendInfo(): CmcAlertPersistenceInfo {
    return {
      mode: 'firestore',
      backend: 'firestore',
      durableAcrossRestarts: true,
      multiInstanceSafe: true,
      collection: CMC_ALERTS_COLLECTION,
      databaseConfigured: Boolean(this.projectId && this.databaseId),
      configuredExplicitly: this.configuredExplicitly,
      environment: this.runtimeEnv,
    };
  }

  private get documentsRoot(): string {
    return `${this.apiOrigin}/v1/projects/${encodeURIComponent(
      this.projectId
    )}/databases/${encodeURIComponent(this.databaseId)}/documents`;
  }

  private async requestFirestore(
    url: string,
    init: RequestInit,
    retryOnTransient5xx = true
  ): Promise<Response> {
    const token = await this.tokenProvider();
    if (!token) {
      throw new CmcClientError({
        statusCode: 503,
        code: 'CMC_UPSTREAM_ERROR',
        message: 'Alert persistence unavailable: Firestore access token unavailable.',
        guidance:
          'Verify Cloud Run ADC / service account IAM role roles/datastore.user on the configured Firestore database.',
      });
    }

    const attempts = retryOnTransient5xx ? 2 : 1;
    let lastError: unknown;

    for (let attempt = 0; attempt < attempts; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.requestTimeoutMs);
      try {
        const res = await fetch(url, {
          ...init,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...(init.headers || {}),
          },
          signal: ctrl.signal,
        });
        clearTimeout(timer);

        if ((res.status === 503 || res.status === 429) && attempt + 1 < attempts) {
          await new Promise((r) => setTimeout(r, 120 * (attempt + 1)));
          continue;
        }
        return res;
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
        if (attempt + 1 < attempts) {
          await new Promise((r) => setTimeout(r, 100));
          continue;
        }
      }
    }

    const detail =
      lastError instanceof Error && lastError.name === 'AbortError'
        ? 'Firestore alert persistence request timed out.'
        : sanitizeCmcText(
            lastError instanceof Error ? lastError.message : 'Firestore alert persistence request failed.'
          );
    throw new CmcClientError({
      statusCode: 503,
      code: 'CMC_UPSTREAM_ERROR',
      message: detail,
    });
  }

  private async assertOkOrMapFailure(res: Response, operation: string): Promise<void> {
    if (res.ok) return;
    const rawText = await res.text().catch(() => '');
    const cleanText = sanitizeCmcText(rawText).slice(0, 200);
    if (res.status === 403) {
      throw new CmcClientError({
        statusCode: 503,
        code: 'CMC_UPSTREAM_ERROR',
        message: `Firestore ${operation} denied by IAM or security rules (HTTP 403).`,
      });
    }
    throw new CmcClientError({
      statusCode: 503,
      code: 'CMC_UPSTREAM_ERROR',
      message: `Firestore ${operation} failed (HTTP ${res.status})${cleanText ? `: ${cleanText}` : ''}.`,
    });
  }

  private async getRawDocument(alertId: string): Promise<{
    rule: CmcPriceAlertRule;
    updateTime?: string;
  } | null> {
    const res = await this.requestFirestore(
      `${this.documentsRoot}/${this.collectionName}/${encodeURIComponent(alertId)}`,
      { method: 'GET' }
    );
    if (res.status === 404) {
      return null;
    }
    await this.assertOkOrMapFailure(res, `get ${alertId}`);
    const doc = (await res.json()) as FirestoreRawDocument;
    return {
      rule: decodeFirestoreDocument<CmcPriceAlertRule>(doc),
      updateTime: doc.updateTime,
    };
  }

  public async listAlerts(ownerUid?: string): Promise<CmcPriceAlertRule[]> {
    const owner = normalizeOwnerUid(ownerUid);
    const res = await this.requestFirestore(`${this.documentsRoot}:runQuery`, {
      method: 'POST',
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: this.collectionName }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'ownerUid' },
              op: 'EQUAL',
              value: { stringValue: owner },
            },
          },
          limit: 100,
        },
      }),
    });

    await this.assertOkOrMapFailure(res, 'listAlerts');
    const rows = (await res.json()) as Array<{ document?: FirestoreRawDocument }>;
    const rules = (Array.isArray(rows) ? rows : [])
      .filter((row) => Boolean(row?.document?.fields))
      .map((row) => decodeFirestoreDocument<CmcPriceAlertRule>(row.document!));

    rules.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return rules;
  }

  public async createAlertIdempotent(
    input: CmcAlertCreateInput,
    ownerUid?: string
  ): Promise<CmcAlertCreateResult> {
    const owner = normalizeOwnerUid(ownerUid);
    const { rule, idempotencyKey } = validateAndBuildAlertRule(input, owner);

    // Check idempotency key BEFORE enforcing per-owner cap so safe client retries still return the saved alert
    if (idempotencyKey || input.explicitId) {
      const existing = await this.getRawDocument(rule.id);
      if (existing) {
        if ((existing.rule.ownerUid || '') !== owner) {
          throw new HttpAuthError(403, 'Forbidden: alert rule belongs to another user.');
        }
        return { rule: existing.rule, deduplicated: true };
      }
    }

    const currentOwnerRules = await this.listAlerts(owner);
    if (currentOwnerRules.length >= MAX_ALERTS_PER_OWNER) {
      throw new CmcClientError({
        statusCode: 400,
        code: 'CMC_INVALID_INPUT',
        message: `Maximum of ${MAX_ALERTS_PER_OWNER} saved alerts reached for this account.`,
      });
    }

    const qs = new URLSearchParams({ documentId: rule.id });
    const res = await this.requestFirestore(
      `${this.documentsRoot}/${this.collectionName}?${qs.toString()}`,
      {
        method: 'POST',
        body: JSON.stringify({
          fields: encodeFirestoreFields(rule as unknown as Record<string, unknown>),
        }),
      }
    );

    if (res.status === 409) {
      const existing = await this.getRawDocument(rule.id);
      if (!existing) {
        throw new CmcClientError({
          statusCode: 503,
          code: 'CMC_UPSTREAM_ERROR',
          message: 'Firestore reported duplicate document ID during alert create, but read returned empty.',
        });
      }
      if ((existing.rule.ownerUid || '') !== owner) {
        throw new HttpAuthError(403, 'Forbidden: alert rule belongs to another user.');
      }
      return { rule: existing.rule, deduplicated: true };
    }

    await this.assertOkOrMapFailure(res, `create ${rule.id}`);
    const createdDoc = (await res.json()) as FirestoreRawDocument;
    return {
      rule: decodeFirestoreDocument<CmcPriceAlertRule>(createdDoc),
      deduplicated: false,
    };
  }

  public async createAlert(
    input: CmcAlertCreateInput,
    ownerUid?: string
  ): Promise<CmcPriceAlertRule> {
    const res = await this.createAlertIdempotent(input, ownerUid);
    return res.rule;
  }

  public async toggleAlert(
    id: string,
    enabled: boolean,
    ownerUid?: string
  ): Promise<CmcPriceAlertRule> {
    const alertId = normalizeAlertId(id);
    const owner = normalizeOwnerUid(ownerUid);
    const nextEnabled = Boolean(enabled);

    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await this.getRawDocument(alertId);
      if (!current) {
        throw new CmcClientError({
          statusCode: 404,
          code: 'CMC_ASSET_NOT_FOUND',
          message: `Alert rule "${alertId}" not found.`,
        });
      }
      if ((current.rule.ownerUid || '') !== owner) {
        throw new HttpAuthError(403, 'Forbidden: alert rule belongs to another user.');
      }

      const now = new Date().toISOString();
      const qs = new URLSearchParams();
      qs.append('updateMask.fieldPaths', 'enabled');
      qs.append('updateMask.fieldPaths', 'updatedAt');
      if (current.updateTime) {
        qs.set('currentDocument.updateTime', current.updateTime);
      }

      const res = await this.requestFirestore(
        `${this.documentsRoot}/${this.collectionName}/${encodeURIComponent(alertId)}?${qs.toString()}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            fields: encodeFirestoreFields({
              enabled: nextEnabled,
              updatedAt: now,
            }),
          }),
        }
      );

      if (res.status === 409 || res.status === 412) {
        await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
        continue;
      }
      if (res.status === 404) {
        throw new CmcClientError({
          statusCode: 404,
          code: 'CMC_ASSET_NOT_FOUND',
          message: `Alert rule "${alertId}" not found.`,
        });
      }

      await this.assertOkOrMapFailure(res, `toggle ${alertId}`);
      const updatedDoc = (await res.json()) as FirestoreRawDocument;
      return decodeFirestoreDocument<CmcPriceAlertRule>(updatedDoc);
    }

    throw new CmcClientError({
      statusCode: 409,
      code: 'CMC_UPSTREAM_ERROR',
      message: `Concurrent modification conflict updating alert "${alertId}". Retry request.`,
    });
  }

  public async deleteAlert(id: string, ownerUid?: string): Promise<boolean> {
    const alertId = normalizeAlertId(id);
    const owner = normalizeOwnerUid(ownerUid);

    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await this.getRawDocument(alertId);
      if (!current) {
        return false;
      }
      if ((current.rule.ownerUid || '') !== owner) {
        throw new HttpAuthError(403, 'Forbidden: alert rule belongs to another user.');
      }

      const qs = new URLSearchParams();
      if (current.updateTime) {
        qs.set('currentDocument.updateTime', current.updateTime);
      }
      const querySuffix = qs.toString() ? `?${qs.toString()}` : '';
      const res = await this.requestFirestore(
        `${this.documentsRoot}/${this.collectionName}/${encodeURIComponent(alertId)}${querySuffix}`,
        { method: 'DELETE' }
      );

      if (res.status === 404) {
        return false;
      }
      if (res.status === 409 || res.status === 412) {
        await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
        continue;
      }

      await this.assertOkOrMapFailure(res, `delete ${alertId}`);
      return true;
    }

    throw new CmcClientError({
      statusCode: 409,
      code: 'CMC_UPSTREAM_ERROR',
      message: `Concurrent modification conflict deleting alert "${alertId}". Retry request.`,
    });
  }

  private async persistEvaluationResult(
    computed: ComputedRuleUpdate,
    ownerUid: string
  ): Promise<CmcPriceAlertRule | null> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const latest = await this.getRawDocument(computed.ruleId);
      if (!latest) {
        // Rule was deleted concurrently while quote request was in flight
        return null;
      }
      if ((latest.rule.ownerUid || '') !== ownerUid) {
        throw new HttpAuthError(403, 'Forbidden: alert rule ownership mismatch.');
      }

      const nextCount = (latest.rule.evaluationCount || 0) + 1;
      const patchFields: Record<string, unknown> = {
        lastEvaluatedAt: computed.evaluatedAt,
        lastMeasuredValue: computed.measuredValue,
        evaluationCount: nextCount,
        updatedAt: computed.evaluatedAt,
      };
      if (computed.summary) {
        patchFields.lastEvaluationSummary = computed.summary.slice(0, 300);
      }
      if (computed.hit) {
        patchFields.lastTriggeredAt = computed.evaluatedAt;
      }

      const qs = new URLSearchParams();
      for (const fieldPath of Object.keys(patchFields)) {
        qs.append('updateMask.fieldPaths', fieldPath);
      }
      if (latest.updateTime) {
        qs.set('currentDocument.updateTime', latest.updateTime);
      }

      const res = await this.requestFirestore(
        `${this.documentsRoot}/${this.collectionName}/${encodeURIComponent(computed.ruleId)}?${qs.toString()}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            fields: encodeFirestoreFields(patchFields),
          }),
        }
      );

      if (res.status === 409 || res.status === 412) {
        await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
        continue;
      }
      if (res.status === 404) {
        return null;
      }

      await this.assertOkOrMapFailure(res, `evaluate update ${computed.ruleId}`);
      const updatedDoc = (await res.json()) as FirestoreRawDocument;
      return decodeFirestoreDocument<CmcPriceAlertRule>(updatedDoc);
    }

    throw new CmcClientError({
      statusCode: 503,
      code: 'CMC_UPSTREAM_ERROR',
      message: `Unable to persist evaluation state for alert "${computed.ruleId}" after concurrent write retries.`,
    });
  }

  public async evaluateActiveAlerts(
    client: CmcClient,
    currency: CmcConvertCurrency = 'USD',
    ownerUid?: string
  ): Promise<CmcAlertEvaluationResult> {
    const owner = normalizeOwnerUid(ownerUid);
    const allOwnerRules = await this.listAlerts(owner);
    const active = allOwnerRules.filter((r) => r.enabled);
    const evaluatedAt = new Date().toISOString();

    if (active.length === 0) {
      return {
        evaluatedAt,
        currency,
        triggered: [],
        checkedCount: 0,
        missingSymbols: [],
      };
    }

    const byCurrency = new Map<CmcConvertCurrency, CmcPriceAlertRule[]>();
    for (const rule of active) {
      const targetCurrency = rule.currency || currency;
      const bucket = byCurrency.get(targetCurrency) || [];
      bucket.push(rule);
      byCurrency.set(targetCurrency, bucket);
    }

    const triggered: CmcAlertEvaluationResult['triggered'] = [];
    const missingSet = new Set<string>();

    for (const [curr, rulesForCurrency] of byCurrency.entries()) {
      const symbols = Array.from(new Set(rulesForCurrency.map((r) => r.symbol)));
      const { assets, missingIdentifiers } = await client.getQuotesLatest({
        symbol: symbols,
        convert: curr,
      });
      missingIdentifiers.forEach((m) => missingSet.add(m));

      const assetBySymbol = new Map<string, CmcAssetSummary>(
        assets.map((a) => [a.symbol, a])
      );

      for (const rule of rulesForCurrency) {
        const quoteAsset = assetBySymbol.get(rule.symbol);
        if (!quoteAsset) {
          missingSet.add(rule.symbol);
          continue;
        }
        const computed = evaluateSingleRuleAgainstQuote(rule, quoteAsset, curr, evaluatedAt);
        const persistedRule = await this.persistEvaluationResult(computed, owner);
        if (computed.hit && persistedRule) {
          triggered.push({
            rule: persistedRule,
            measuredValue: computed.measuredValue,
            quotePrice: computed.quotePrice,
            quotePct24h: computed.quotePct24h,
            quoteTimestamp: computed.quoteTimestamp,
            summary: computed.summary,
          });
        }
      }
    }

    return {
      evaluatedAt,
      currency,
      triggered,
      checkedCount: active.length,
      missingSymbols: Array.from(missingSet),
    };
  }
}

export function createCmcAlertRepository(
  env: NodeJS.ProcessEnv = process.env,
  options?: CmcFirestoreAlertRepositoryOptions
): CmcAlertRepository {
  const resolved = resolveCmcAlertStoreMode(env);

  if (resolved.mode === 'memory') {
    return new CmcMemoryAlertRepository(env, resolved.explicit);
  }
  if (resolved.mode === 'file') {
    return new CmcAlertStore(undefined, env, resolved.explicit);
  }

  return new CmcFirestoreAlertRepository({
    ...options,
    env,
    configuredExplicitly: resolved.explicit,
  });
}

let cachedDefaultRepository: CmcAlertRepository | null = null;
export function getDefaultCmcAlertRepository(): CmcAlertRepository {
  if (!cachedDefaultRepository) {
    cachedDefaultRepository = createCmcAlertRepository(process.env);
  }
  return cachedDefaultRepository;
}

export function initializeCmcAlertRepository(
  env: NodeJS.ProcessEnv = process.env,
  options?: CmcFirestoreAlertRepositoryOptions
): CmcAlertRepository {
  cachedDefaultRepository = createCmcAlertRepository(env, options);
  return cachedDefaultRepository;
}

export function resetDefaultCmcAlertRepositoryForTest(): void {
  cachedDefaultRepository = null;
}

export const defaultCmcAlertStore: CmcAlertRepository = {
  getBackendInfo: () => getDefaultCmcAlertRepository().getBackendInfo(),
  listAlerts: (ownerUid) => getDefaultCmcAlertRepository().listAlerts(ownerUid),
  createAlert: (input, ownerUid) => getDefaultCmcAlertRepository().createAlert(input, ownerUid),
  createAlertIdempotent: (input, ownerUid) =>
    getDefaultCmcAlertRepository().createAlertIdempotent(input, ownerUid),
  toggleAlert: (id, enabled, ownerUid) =>
    getDefaultCmcAlertRepository().toggleAlert(id, enabled, ownerUid),
  deleteAlert: (id, ownerUid) => getDefaultCmcAlertRepository().deleteAlert(id, ownerUid),
  evaluateActiveAlerts: (client, currency, ownerUid) =>
    getDefaultCmcAlertRepository().evaluateActiveAlerts(client, currency, ownerUid),
};
