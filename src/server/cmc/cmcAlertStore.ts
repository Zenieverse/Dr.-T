// ============================================================================
// DR. T — CMC SMART ALERTS STORE & QUOTE EVALUATOR
// Persists user-configured price & 24h volatility alerts in .data/
// Evaluates rules strictly against live retrieved CoinMarketCap quotes.
// ============================================================================

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  CmcAlertCondition,
  CmcAlertEvaluationResult,
  CmcAssetSummary,
  CmcConvertCurrency,
  CmcPriceAlertRule,
} from '../../types/cmcTypes';
import { CmcClient, CmcClientError, normalizeCurrency, validateSymbolList } from './cmcClient';

export const ALLOWED_ALERT_CONDITIONS: readonly CmcAlertCondition[] = [
  'price_above',
  'price_below',
  'pct_24h_above',
  'pct_24h_below',
  'volatility_24h_abs',
] as const;

export class CmcAlertStore {
  private readonly filePath: string;
  private rules: CmcPriceAlertRule[] = [];

  constructor(storagePath?: string) {
    this.filePath =
      storagePath || path.join(process.cwd(), '.data', 'cmc-intelligence-alerts.json');
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(raw)) {
          this.rules = raw;
        }
      }
    } catch {
      this.rules = [];
    }
  }

  private persistToDisk(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.rules, null, 2));
    } catch {
      // Non-fatal in read-only runtimes; in-memory state remains authoritative
    }
  }

  public listAlerts(): CmcPriceAlertRule[] {
    return [...this.rules];
  }

  public createAlert(input: {
    symbol: string;
    condition: CmcAlertCondition;
    threshold: number;
    currency?: string;
    note?: string;
  }): CmcPriceAlertRule {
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
    if ((input.condition === 'price_above' || input.condition === 'price_below') && threshold <= 0) {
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
    const now = new Date().toISOString();
    const rule: CmcPriceAlertRule = {
      id: `cmc-alert-${crypto.randomBytes(4).toString('hex')}`,
      symbol,
      condition: input.condition,
      threshold,
      currency,
      note: typeof input.note === 'string' ? input.note.trim().slice(0, 140) : undefined,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    };
    this.rules.unshift(rule);
    if (this.rules.length > 50) {
      this.rules.length = 50;
    }
    this.persistToDisk();
    return rule;
  }

  public toggleAlert(id: string, enabled: boolean): CmcPriceAlertRule {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new CmcClientError({
        statusCode: 404,
        code: 'CMC_ASSET_NOT_FOUND',
        message: `Alert rule "${id}" not found.`,
      });
    }
    const updated: CmcPriceAlertRule = {
      ...this.rules[idx],
      enabled: Boolean(enabled),
      updatedAt: new Date().toISOString(),
    };
    this.rules[idx] = updated;
    this.persistToDisk();
    return updated;
  }

  public deleteAlert(id: string): boolean {
    const before = this.rules.length;
    this.rules = this.rules.filter((r) => r.id !== id);
    if (this.rules.length === before) {
      return false;
    }
    this.persistToDisk();
    return true;
  }

  public async evaluateActiveAlerts(
    client: CmcClient,
    currency: CmcConvertCurrency = 'USD'
  ): Promise<CmcAlertEvaluationResult> {
    const active = this.rules.filter((r) => r.enabled);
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

    // Group active alerts by currency so price alerts compare against matching quote currency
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

        rule.lastEvaluatedAt = evaluatedAt;
        rule.lastMeasuredValue = measuredValue;
        if (hit) {
          rule.lastTriggeredAt = evaluatedAt;
          triggered.push({
            rule: { ...rule },
            measuredValue,
            quotePrice: price,
            quotePct24h: pct24h,
            quoteTimestamp: quoteAsset.quote.lastUpdated,
            summary,
          });
        }
      }
    }

    this.persistToDisk();
    return {
      evaluatedAt,
      currency,
      triggered,
      checkedCount: active.length,
      missingSymbols: Array.from(missingSet),
    };
  }
}

export const defaultCmcAlertStore = new CmcAlertStore();
