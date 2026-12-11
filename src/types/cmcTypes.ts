// ============================================================================
// DR. T — CMC MARKET INTELLIGENCE AGENT TYPES
// CoinMarketCap API Hackathon 2026 — Round 2 (#BuildwithCMC)
// Strict non-clinical financial market intelligence module (never investment advice)
// ============================================================================

export type CmcConvertCurrency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'BTC' | 'ETH';

export type CmcEndpointName =
  | '/v1/cryptocurrency/listings/latest'
  | '/v1/cryptocurrency/quotes/latest'
  | '/v1/cryptocurrency/info'
  | '/v1/global-metrics/quotes/latest';

export interface CmcFreshnessMetadata {
  source: 'CoinMarketCap Pro API v1';
  endpoint: CmcEndpointName | string;
  currency: CmcConvertCurrency;
  fetchedAt: string;
  upstreamLastUpdated?: string | null;
  cacheHit: boolean;
  cacheAgeSeconds: number;
  ttlSeconds: number;
}

export interface CmcQuoteSnapshot {
  price: number;
  volume24h: number;
  volumeChange24h: number | null;
  percentChange1h: number | null;
  percentChange24h: number | null;
  percentChange7d: number | null;
  percentChange30d: number | null;
  marketCap: number;
  marketCapDominance: number | null;
  fullyDilutedMarketCap: number | null;
  lastUpdated: string;
}

export interface CmcAssetSummary {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  cmcRank: number | null;
  numMarketPairs: number | null;
  circulatingSupply: number | null;
  totalSupply: number | null;
  maxSupply: number | null;
  infiniteSupply: boolean;
  dateAdded: string | null;
  tags: string[];
  quote: CmcQuoteSnapshot;
}

export interface CmcGlobalMetrics {
  activeCryptocurrencies: number;
  totalCryptocurrencies: number;
  activeExchanges: number;
  activeMarketPairs: number;
  btcDominance: number;
  ethDominance: number;
  btcDominance24hChange: number | null;
  ethDominance24hChange: number | null;
  totalMarketCap: number;
  totalMarketCapYesterdayPercentageChange: number | null;
  totalVolume24h: number;
  totalVolume24hYesterdayPercentageChange: number | null;
  defiVolume24h: number | null;
  defiMarketCap: number | null;
  stablecoinVolume24h: number | null;
  stablecoinMarketCap: number | null;
  derivativesVolume24h: number | null;
  lastUpdated: string;
  currency: CmcConvertCurrency;
}

export interface CmcAssetMetadata {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  category: string;
  description: string;
  logo: string | null;
  dateAdded: string | null;
  dateLaunched: string | null;
  tags: string[];
  urls: {
    website: string[];
    technicalDoc: string[];
    explorer: string[];
    sourceCode: string[];
    twitter: string[];
  };
  platform: {
    name: string;
    symbol: string;
    tokenAddress: string;
  } | null;
}

export interface CmcApiEvidenceEntry {
  requestId: string;
  timestamp: string;
  endpoint: CmcEndpointName | string;
  method: 'GET';
  querySummary: string;
  statusCode: number;
  latencyMs: number;
  cacheHit: boolean;
  creditCount: number | null;
  outcome: 'success' | 'cache_hit' | 'error';
  errorCode?: string;
  redactedHeaders: {
    Accept: 'application/json';
    'X-CMC_PRO_API_KEY': '[REDACTED]' | '[NOT_CONFIGURED]';
  };
  responseSummary: string;
}

export type CmcErrorCode =
  | 'CMC_API_KEY_NOT_CONFIGURED'
  | 'CMC_AUTH_INVALID'
  | 'CMC_PLAN_RESTRICTED'
  | 'CMC_RATE_LIMITED'
  | 'CMC_ASSET_NOT_FOUND'
  | 'CMC_INVALID_INPUT'
  | 'CMC_UPSTREAM_ERROR';

export interface CmcApiErrorPayload {
  error: string;
  code: CmcErrorCode;
  statusCode: number;
  retryAfterSeconds?: number;
  guidance?: string;
}

export type CmcAgentIntent =
  | 'market_overview'
  | 'asset_deep_dive'
  | 'compare_assets'
  | 'volatility_movers'
  | 'alert_check'
  | 'general_market_qa';

export type CmcPipelineStageStatus = 'completed' | 'skipped' | 'degraded' | 'failed';

export interface CmcPipelineStepTrace {
  stage:
    | 'User Query'
    | 'Intent Recognition'
    | 'CMC API Tool'
    | 'Data Validation'
    | 'Gemini Analysis'
    | 'Evidence-backed Response';
  status: CmcPipelineStageStatus;
  durationMs: number;
  detail: string;
}

export interface CmcObservedFact {
  label: string;
  value: string;
  sourceEndpoint: string;
  timestamp: string;
}

export interface CmcAiInterpretation {
  summary: string;
  movementAndDrivers: string[];
  volatilityAndRiskNotes: string[];
  limitationsAndGaps: string[];
  suggestedFollowUps: string[];
}

export interface CmcAgentQueryResponse {
  queryId: string;
  query: string;
  intent: CmcAgentIntent;
  currency: CmcConvertCurrency;
  detectedSymbols: string[];
  generatedAt: string;
  aiModel: string;
  aiStatus: 'grounded_gemini' | 'gemini_unavailable_facts_only';
  aiStatusNote?: string;
  pipelineSteps: CmcPipelineStepTrace[];
  observedFacts: CmcObservedFact[];
  aiInterpretation: CmcAiInterpretation | null;
  assetSnapshots: CmcAssetSummary[];
  globalMetrics: CmcGlobalMetrics | null;
  evidenceCitations: Array<{
    endpoint: string;
    fetchedAt: string;
    cacheHit: boolean;
    currency: CmcConvertCurrency;
  }>;
  disclaimer: string;
}

export type CmcAlertCondition =
  | 'price_above'
  | 'price_below'
  | 'pct_24h_above'
  | 'pct_24h_below'
  | 'volatility_24h_abs';

export interface CmcPriceAlertRule {
  id: string;
  ownerUid?: string;
  idempotencyKey?: string;
  symbol: string;
  condition: CmcAlertCondition;
  threshold: number;
  currency: CmcConvertCurrency;
  note?: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  lastEvaluatedAt?: string;
  lastMeasuredValue?: number;
  lastTriggeredAt?: string;
  evaluationCount?: number;
  lastEvaluationSummary?: string;
}

export type CmcAlertStoreMode = 'firestore' | 'memory' | 'file';

export interface CmcAlertPersistenceInfo {
  mode: CmcAlertStoreMode;
  backend: 'firestore' | 'memory_dev_only' | 'file_dev_only';
  durableAcrossRestarts: boolean;
  multiInstanceSafe: boolean;
  collection: 'cmc_market_alerts' | null;
  databaseConfigured?: boolean;
  configuredExplicitly?: boolean;
  environment?: 'development' | 'staging' | 'production' | 'public_judging';
}

export interface CmcAlertEvaluationResult {
  evaluatedAt: string;
  currency: CmcConvertCurrency;
  triggered: Array<{
    rule: CmcPriceAlertRule;
    measuredValue: number;
    quotePrice: number;
    quotePct24h: number | null;
    quoteTimestamp: string;
    summary: string;
  }>;
  checkedCount: number;
  missingSymbols: string[];
}

export interface CmcMcpToolSchema {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export interface CmcStatusResponse {
  module: 'cmc-intelligence';
  track: 'AI Agents and Automation';
  hackathon: 'Build with CMC: API Hackathon, Round 2 (#BuildwithCMC)';
  hasCmcApiKey: boolean;
  hasGeminiApiKey: boolean;
  cmcBaseUrl: string;
  aiModel: string;
  supportedCurrencies: CmcConvertCurrency[];
  cacheEntries: number;
  rateLimit: {
    cooldownUntil: string | null;
    recentRequestsLastMinute: number;
    maxRequestsPerMinute: number;
  };
  alertPersistence?: CmcAlertPersistenceInfo;
  mcpEndpoint: string;
  mcpToolCount: number;
  checkedAt: string;
}
