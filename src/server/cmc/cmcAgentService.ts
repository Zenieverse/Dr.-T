// ============================================================================
// DR. T — CMC MARKET INTELLIGENCE AI AGENT SERVICE
// Workflow:
//   User Query -> Intent Recognition -> CMC API Tool -> Data Validation
//   -> Gemini Analysis -> Evidence-backed Response
//
// Strict Grounding & Safety Rules:
//   - Never invent prices, market caps, volumes, or external news events.
//   - Always separate observed CMC API facts from AI interpretation.
//   - Never provide personalized investment advice or certainty claims.
// ============================================================================

import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import {
  CmcAgentIntent,
  CmcAgentQueryResponse,
  CmcAiInterpretation,
  CmcAssetMetadata,
  CmcAssetSummary,
  CmcConvertCurrency,
  CmcGlobalMetrics,
  CmcObservedFact,
  CmcPipelineStepTrace,
} from '../../types/cmcTypes';
import {
  CmcClient,
  CmcClientError,
  normalizeCurrency,
  sanitizeCmcText,
  validateSymbolList,
} from './cmcClient';

export const CMC_GEMINI_MODEL = 'gemini-4-hydrogen';

export const CMC_MARKET_DISCLAIMER =
  'Informational market intelligence only — not financial, investment, tax, or legal advice. Digital asset prices are volatile; AI interpretations are probabilistic explanations of observed CoinMarketCap data and do not guarantee future performance.';

const NAME_TO_SYMBOL_MAP: Record<string, string> = {
  bitcoin: 'BTC',
  ethereum: 'ETH',
  ether: 'ETH',
  solana: 'SOL',
  ripple: 'XRP',
  cardano: 'ADA',
  dogecoin: 'DOGE',
  avalanche: 'AVAX',
  chainlink: 'LINK',
  polkadot: 'DOT',
  polygon: 'POL',
  tron: 'TRX',
  litecoin: 'LTC',
  uniswap: 'UNI',
  binance: 'BNB',
  tether: 'USDT',
  usdc: 'USDC',
  sui: 'SUI',
  toncoin: 'TON',
  algorand: 'ALGO',
  hedera: 'HBAR',
};

const STOPWORD_UPPER = new Set([
  'THE', 'AND', 'FOR', 'WITH', 'FROM', 'THAT', 'THIS', 'WHAT', 'WHEN', 'WHY',
  'HOW', 'ARE', 'WAS', 'USD', 'EUR', 'GBP', 'JPY', 'CMC', 'API', 'TOP', 'CAP',
  'VOL', 'ALL', 'NOW', 'DAY', 'WEEK', 'LAST', 'HIGH', 'LOW', 'VS', 'COMPARE',
  'MARKET', 'PRICE', 'COIN', 'CRYPTO', 'TELL', 'ABOUT', 'GIVE', 'SHOW', 'FIND',
]);

export function recognizeCmcIntent(
  query: string,
  explicitSymbols?: string[]
): { intent: CmcAgentIntent; symbols: string[]; limit: number } {
  const lower = query.toLowerCase();
  const detected = new Set<string>(validateSymbolList(explicitSymbols || []));

  for (const [name, sym] of Object.entries(NAME_TO_SYMBOL_MAP)) {
    if (new RegExp(`\\b${name}\\b`, 'i').test(lower)) {
      detected.add(sym);
    }
  }

  // Extract explicit $TICKER or uppercase 2-6 letter tickers in query
  const dollarMatches = query.match(/\$([A-Za-z]{2,8})\b/g) || [];
  for (const m of dollarMatches) {
    detected.add(m.slice(1).toUpperCase());
  }

  const upperTokens = query.match(/\b[A-Z]{2,6}\b/g) || [];
  for (const tok of upperTokens) {
    if (!STOPWORD_UPPER.has(tok)) {
      detected.add(tok);
    }
  }

  const symbols = Array.from(detected).slice(0, 6);

  let intent: CmcAgentIntent = 'general_market_qa';
  if (
    symbols.length >= 2 &&
    /\b(vs|versus|compare|comparison|between|against|outperform)\b/i.test(lower)
  ) {
    intent = 'compare_assets';
  } else if (
    /\b(movers?|gainer|loser|volatil|swing|mover|spike|dump|rally|top\s+\d+)\b/i.test(lower)
  ) {
    intent = 'volatility_movers';
  } else if (/\b(alert|threshold|trigger|watch|monitor)\b/i.test(lower)) {
    intent = 'alert_check';
  } else if (symbols.length >= 1) {
    intent = 'asset_deep_dive';
  } else if (
    /\b(overview|global|dominance|total market|macro|market cap|summary)\b/i.test(lower)
  ) {
    intent = 'market_overview';
  }

  const limitMatch = lower.match(/\btop\s+(\d{1,2})\b/);
  const limit = limitMatch ? Math.max(5, Math.min(Number(limitMatch[1]), 25)) : 12;

  return { intent, symbols, limit };
}

function formatFactNumber(val: number | null, currency?: string, decimals = 2): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  const abs = Math.abs(val);
  let formatted: string;
  if (abs >= 1_000_000_000_000) {
    formatted = `${(val / 1_000_000_000_000).toFixed(2)}T`;
  } else if (abs >= 1_000_000_000) {
    formatted = `${(val / 1_000_000_000).toFixed(2)}B`;
  } else if (abs >= 1_000_000) {
    formatted = `${(val / 1_000_000).toFixed(2)}M`;
  } else if (abs > 0 && abs < 1) {
    formatted = val.toFixed(6);
  } else {
    formatted = val.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return currency ? `${formatted} ${currency}` : formatted;
}

function formatPct(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  const sign = val >= 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

const AGENT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Concise neutral synthesis grounded strictly in the validated CoinMarketCap numbers.',
    },
    movementAndDrivers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Observed short-term price/volume/dominance relationships from the provided metrics. Never fabricate external news.',
    },
    volatilityAndRiskNotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Quantitative volatility, concentration, or liquidity observations and risks.',
    },
    limitationsAndGaps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'What CoinMarketCap snapshot metrics do NOT tell us (e.g. order-book depth, off-chain catalysts, future direction).',
    },
    suggestedFollowUps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 practical next queries the user could run inside Dr. T CMC Intelligence.',
    },
  },
  required: [
    'summary',
    'movementAndDrivers',
    'volatilityAndRiskNotes',
    'limitationsAndGaps',
    'suggestedFollowUps',
  ],
};

export async function runCmcMarketAgentQuery(params: {
  query: string;
  convert?: string;
  focusSymbols?: string[];
  cmcClient: CmcClient;
  geminiClient: GoogleGenAI | null;
  timeoutMs?: number;
}): Promise<CmcAgentQueryResponse> {
  const cleanQuery = sanitizeCmcText(params.query).trim();
  if (!cleanQuery) {
    throw new CmcClientError({
      statusCode: 400,
      code: 'CMC_INVALID_INPUT',
      message: 'Market intelligence query cannot be empty.',
    });
  }

  const currency: CmcConvertCurrency = normalizeCurrency(params.convert || 'USD');
  const pipelineSteps: CmcPipelineStepTrace[] = [];

  // Stage 1: User Query
  const t1 = Date.now();
  pipelineSteps.push({
    stage: 'User Query',
    status: 'completed',
    durationMs: 0,
    detail: `Accepted query (${cleanQuery.length} chars) in ${currency}.`,
  });

  // Stage 2: Intent Recognition
  const t2 = Date.now();
  const { intent, symbols, limit } = recognizeCmcIntent(cleanQuery, params.focusSymbols);
  pipelineSteps.push({
    stage: 'Intent Recognition',
    status: 'completed',
    durationMs: Math.max(1, Date.now() - t2),
    detail: `Intent="${intent}" · Symbols=${symbols.length > 0 ? symbols.join(', ') : 'market-wide'}`,
  });

  // Stage 3: CMC API Tool Execution
  const t3 = Date.now();
  let globalMetrics: CmcGlobalMetrics | null = null;
  let assetSnapshots: CmcAssetSummary[] = [];
  let assetMetadata: CmcAssetMetadata[] = [];
  const citations: CmcAgentQueryResponse['evidenceCitations'] = [];
  const toolNotes: string[] = [];

  try {
    // Attempt global metrics (non-fatal if plan restricts it while listings/quotes succeed)
    try {
      const gm = await params.cmcClient.getGlobalMetrics({ convert: currency });
      globalMetrics = gm.metrics;
      citations.push({
        endpoint: gm.metadata.endpoint,
        fetchedAt: gm.metadata.fetchedAt,
        cacheHit: gm.metadata.cacheHit,
        currency,
      });
    } catch (gmErr: any) {
      if (gmErr instanceof CmcClientError && gmErr.code === 'CMC_PLAN_RESTRICTED') {
        toolNotes.push('Global metrics endpoint restricted on current CMC plan; continuing with cryptocurrency listings/quotes.');
      } else {
        throw gmErr;
      }
    }

    if (symbols.length > 0) {
      const qRes = await params.cmcClient.getQuotesLatest({
        symbol: symbols,
        convert: currency,
      });
      assetSnapshots = qRes.assets;
      citations.push({
        endpoint: qRes.metadata.endpoint,
        fetchedAt: qRes.metadata.fetchedAt,
        cacheHit: qRes.metadata.cacheHit,
        currency,
      });
      if (qRes.missingIdentifiers.length > 0) {
        toolNotes.push(`Missing/unmatched symbols: ${qRes.missingIdentifiers.join(', ')}`);
      }

      if (intent === 'asset_deep_dive' || intent === 'compare_assets') {
        try {
          const infoRes = await params.cmcClient.getAssetInfo({ symbol: symbols.slice(0, 4) });
          assetMetadata = infoRes.assets;
          citations.push({
            endpoint: infoRes.metadata.endpoint,
            fetchedAt: infoRes.metadata.fetchedAt,
            cacheHit: infoRes.metadata.cacheHit,
            currency: 'USD',
          });
        } catch (infoErr: any) {
          if (infoErr instanceof CmcClientError && infoErr.code === 'CMC_PLAN_RESTRICTED') {
            toolNotes.push('Asset metadata (/v1/cryptocurrency/info) restricted on current CMC plan.');
          }
          // Non-fatal if quotes already succeeded
        }
      }
    } else {
      const listRes = await params.cmcClient.getListingsLatest({
        limit,
        convert: currency,
        sort: intent === 'volatility_movers' ? 'percent_change_24h' : 'market_cap',
      });
      assetSnapshots = listRes.assets;
      citations.push({
        endpoint: listRes.metadata.endpoint,
        fetchedAt: listRes.metadata.fetchedAt,
        cacheHit: listRes.metadata.cacheHit,
        currency,
      });
    }

    pipelineSteps.push({
      stage: 'CMC API Tool',
      status: 'completed',
      durationMs: Math.max(1, Date.now() - t3),
      detail: `Retrieved ${assetSnapshots.length} asset quote(s)${globalMetrics ? ' + global metrics' : ''} from CoinMarketCap.`,
    });
  } catch (err: any) {
    pipelineSteps.push({
      stage: 'CMC API Tool',
      status: 'failed',
      durationMs: Math.max(1, Date.now() - t3),
      detail: err?.message || 'CoinMarketCap API execution failed.',
    });
    throw err;
  }

  // Stage 4: Data Validation
  const t4 = Date.now();
  const validAssets = assetSnapshots.filter(
    (a) => a.symbol && Number.isFinite(a.quote.price) && a.quote.price >= 0
  );
  if (validAssets.length === 0 && !globalMetrics) {
    pipelineSteps.push({
      stage: 'Data Validation',
      status: 'failed',
      durationMs: Math.max(1, Date.now() - t4),
      detail: 'No valid numeric CoinMarketCap records survived validation.',
    });
    throw new CmcClientError({
      statusCode: 502,
      code: 'CMC_UPSTREAM_ERROR',
      message: 'CoinMarketCap response failed schema validation.',
    });
  }

  const observedFacts: CmcObservedFact[] = [];
  if (globalMetrics) {
    observedFacts.push({
      label: 'Global Crypto Market Cap',
      value: `${formatFactNumber(globalMetrics.totalMarketCap, currency)} (${formatPct(globalMetrics.totalMarketCapYesterdayPercentageChange)} vs yesterday)`,
      sourceEndpoint: '/v1/global-metrics/quotes/latest',
      timestamp: globalMetrics.lastUpdated,
    });
    observedFacts.push({
      label: 'Global 24h Trading Volume',
      value: `${formatFactNumber(globalMetrics.totalVolume24h, currency)} (${formatPct(globalMetrics.totalVolume24hYesterdayPercentageChange)} vs yesterday)`,
      sourceEndpoint: '/v1/global-metrics/quotes/latest',
      timestamp: globalMetrics.lastUpdated,
    });
    observedFacts.push({
      label: 'BTC / ETH Market Dominance',
      value: `BTC ${globalMetrics.btcDominance.toFixed(2)}% · ETH ${globalMetrics.ethDominance.toFixed(2)}%`,
      sourceEndpoint: '/v1/global-metrics/quotes/latest',
      timestamp: globalMetrics.lastUpdated,
    });
  }

  for (const asset of validAssets.slice(0, 8)) {
    observedFacts.push({
      label: `${asset.name} (${asset.symbol}) #${asset.cmcRank ?? '—'}`,
      value: `Price ${formatFactNumber(asset.quote.price, currency)} · 24h ${formatPct(asset.quote.percentChange24h)} · 7d ${formatPct(asset.quote.percentChange7d)} · MCap ${formatFactNumber(asset.quote.marketCap, currency)} · Vol24h ${formatFactNumber(asset.quote.volume24h, currency)}`,
      sourceEndpoint: symbols.length > 0 ? '/v1/cryptocurrency/quotes/latest' : '/v1/cryptocurrency/listings/latest',
      timestamp: asset.quote.lastUpdated,
    });
  }

  pipelineSteps.push({
    stage: 'Data Validation',
    status: 'completed',
    durationMs: Math.max(1, Date.now() - t4),
    detail: `Validated ${observedFacts.length} factual metric row(s) with timestamps and currency (${currency}).`,
  });

  // Stage 5: Gemini Analysis
  const t5 = Date.now();
  let aiStatus: CmcAgentQueryResponse['aiStatus'] = 'gemini_unavailable_facts_only';
  let aiStatusNote: string | undefined;
  let aiInterpretation: CmcAiInterpretation | null = null;

  if (!params.geminiClient) {
    aiStatusNote = 'GEMINI_API_KEY is not configured on the server; returning validated CoinMarketCap facts without AI narrative.';
    pipelineSteps.push({
      stage: 'Gemini Analysis',
      status: 'degraded',
      durationMs: Math.max(1, Date.now() - t5),
      detail: aiStatusNote,
    });
  } else {
    const timeoutMs = Math.max(1000, Math.min(params.timeoutMs ?? 20_000, 45_000));
    const systemInstruction = `You are the Dr. T CMC Market Intelligence Analyst (#BuildwithCMC).
CRITICAL GROUNDING RULES:
1. Analyze ONLY the validated CoinMarketCap API data provided in the JSON context below.
2. NEVER invent prices, percentage changes, dates, news headlines, regulatory announcements, or on-chain transactions that are not present in the JSON context.
3. Explicitly frame observations as factual CoinMarketCap snapshots and analytical possibilities—NEVER present predictions as certainty and NEVER give personalized investment advice ("buy", "sell", "invest").
4. Clearly note missing context (e.g. if order-book liquidity, news catalysts, or historical OHLCV candles are absent from the snapshot) in "limitationsAndGaps".`;

    const groundedPayload = {
      intent,
      currency,
      toolNotes,
      globalMetrics,
      assets: validAssets.slice(0, 12).map((a) => ({
        rank: a.cmcRank,
        name: a.name,
        symbol: a.symbol,
        price: a.quote.price,
        marketCap: a.quote.marketCap,
        volume24h: a.quote.volume24h,
        volumeChange24h: a.quote.volumeChange24h,
        percentChange1h: a.quote.percentChange1h,
        percentChange24h: a.quote.percentChange24h,
        percentChange7d: a.quote.percentChange7d,
        circulatingSupply: a.circulatingSupply,
        maxSupply: a.maxSupply,
        lastUpdated: a.quote.lastUpdated,
      })),
      metadata: assetMetadata.map((m) => ({
        symbol: m.symbol,
        category: m.category,
        tags: m.tags.slice(0, 6),
        description: m.description.slice(0, 360),
      })),
    };

    let usedModel = CMC_GEMINI_MODEL;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const invokeModel = (modelName: string) =>
        params.geminiClient!.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `User Query: ${cleanQuery}\n\nValidated CoinMarketCap Snapshot JSON:\n${JSON.stringify(groundedPayload)}`,
                },
              ],
            },
          ],
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: AGENT_RESPONSE_SCHEMA,
            temperature: 0.2,
          },
        });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini market analysis timed out.')), timeoutMs);
      });

      let response: any;
      try {
        response = await Promise.race([invokeModel(CMC_GEMINI_MODEL), timeoutPromise]);
      } catch (primaryErr: any) {
        const msg = String(primaryErr?.message || '');
        if (/503|UNAVAILABLE|high demand|429/i.test(msg)) {
          usedModel = 'gemini-3.1-flash-lite';
          response = await Promise.race([invokeModel(usedModel), timeoutPromise]);
        } else {
          throw primaryErr;
        }
      }

      const parsed = JSON.parse(response.text || '{}') as Partial<CmcAiInterpretation>;
      aiInterpretation = {
        summary: String(parsed.summary || '').trim(),
        movementAndDrivers: Array.isArray(parsed.movementAndDrivers)
          ? parsed.movementAndDrivers.map(String)
          : [],
        volatilityAndRiskNotes: Array.isArray(parsed.volatilityAndRiskNotes)
          ? parsed.volatilityAndRiskNotes.map(String)
          : [],
        limitationsAndGaps: [
          ...(Array.isArray(parsed.limitationsAndGaps)
            ? parsed.limitationsAndGaps.map(String)
            : []),
          ...toolNotes,
        ],
        suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
          ? parsed.suggestedFollowUps.map(String).slice(0, 4)
          : [],
      };
      aiStatus = 'grounded_gemini';
      pipelineSteps.push({
        stage: 'Gemini Analysis',
        status: 'completed',
        durationMs: Math.max(1, Date.now() - t5),
        detail: `Synthesized grounded interpretation via ${usedModel}.`,
      });
    } catch (aiErr: any) {
      aiStatusNote = sanitizeCmcText(
        `Gemini analysis unavailable (${aiErr?.message || 'upstream error'}). Returning validated CoinMarketCap facts only.`
      );
      pipelineSteps.push({
        stage: 'Gemini Analysis',
        status: 'degraded',
        durationMs: Math.max(1, Date.now() - t5),
        detail: aiStatusNote,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // Stage 6: Evidence-backed Response
  const t6 = Date.now();
  pipelineSteps.push({
    stage: 'Evidence-backed Response',
    status: 'completed',
    durationMs: Math.max(1, Date.now() - t6),
    detail: `Assembled response with ${observedFacts.length} observed fact(s) and ${citations.length} CMC endpoint citation(s).`,
  });

  const completedGeminiStep = pipelineSteps.find((s) => s.stage === 'Gemini Analysis' && s.status === 'completed');
  const resolvedModel = completedGeminiStep?.detail.includes('gemini-3.1-flash-lite')
    ? 'gemini-3.1-flash-lite'
    : CMC_GEMINI_MODEL;

  return {
    queryId: `cmc-q-${crypto.randomBytes(4).toString('hex')}`,
    query: cleanQuery,
    intent,
    currency,
    detectedSymbols: symbols,
    generatedAt: new Date().toISOString(),
    aiModel: resolvedModel,
    aiStatus,
    aiStatusNote,
    pipelineSteps,
    observedFacts,
    aiInterpretation,
    assetSnapshots: validAssets,
    globalMetrics,
    evidenceCitations: citations,
    disclaimer: CMC_MARKET_DISCLAIMER,
  };
}
