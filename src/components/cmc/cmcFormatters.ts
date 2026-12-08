import { CmcConvertCurrency } from '../../types/cmcTypes';

const CURRENCY_SYMBOL: Record<CmcConvertCurrency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  BTC: '₿',
  ETH: 'Ξ',
};

export function formatCurrencyPrice(value: number | null | undefined, currency: CmcConvertCurrency): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sym = CURRENCY_SYMBOL[currency] || '';
  if (currency === 'BTC' || currency === 'ETH') {
    return `${sym}${value.toFixed(value < 0.01 ? 6 : 4)}`;
  }
  const abs = Math.abs(value);
  if (abs === 0) return `${sym}0.00`;
  if (abs < 0.01) return `${sym}${value.toFixed(6)}`;
  if (abs < 1) return `${sym}${value.toFixed(4)}`;
  if (currency === 'JPY') {
    return `${sym}${Math.round(value).toLocaleString('en-US')}`;
  }
  return `${sym}${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactCurrency(value: number | null | undefined, currency: CmcConvertCurrency): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sym = CURRENCY_SYMBOL[currency] || '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) return `${sym}${(value / 1_000_000_000_000).toFixed(2)}T`;
  if (abs >= 1_000_000_000) return `${sym}${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sym}${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sym}${(value / 1_000).toFixed(1)}K`;
  return formatCurrencyPrice(value, currency);
}

export function formatSupply(value: number | null | undefined, symbol?: string): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unlimited / N/A';
  const abs = Math.abs(value);
  let numStr: string;
  if (abs >= 1_000_000_000) numStr = `${(value / 1_000_000_000).toFixed(2)}B`;
  else if (abs >= 1_000_000) numStr = `${(value / 1_000_000).toFixed(2)}M`;
  else numStr = value.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return symbol ? `${numStr} ${symbol}` : numStr;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatIsoShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}
