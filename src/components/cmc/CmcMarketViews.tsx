import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ExternalLink,
  GitCompare,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CmcAlertCondition,
  CmcAlertEvaluationResult,
  CmcAssetMetadata,
  CmcAssetSummary,
  CmcConvertCurrency,
  CmcFreshnessMetadata,
  CmcGlobalMetrics,
  CmcPriceAlertRule,
} from '../../types/cmcTypes';
import {
  formatCompactCurrency,
  formatCurrencyPrice,
  formatIsoShort,
  formatPercent,
  formatSupply,
} from './cmcFormatters';

function PctDelta({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return <span className="font-mono tabular-nums text-slate-400">—</span>;
  }
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${
        positive ? 'text-emerald-700' : 'text-red-700'
      }`}
    >
      {positive ? (
        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
      )}
      {formatPercent(value)}
    </span>
  );
}

/* ============================================================================
 * 1. MARKET OVERVIEW
 * ========================================================================== */
export const CmcMarketOverviewSection: React.FC<{
  globalMetrics: CmcGlobalMetrics | null;
  globalFreshness: CmcFreshnessMetadata | null;
  listings: CmcAssetSummary[];
  currency: CmcConvertCurrency;
  isLoading: boolean;
  onSelectAsset: (symbol: string) => void;
  onAskAnalyst: (prompt: string) => void;
  onRefresh: () => void;
}> = ({
  globalMetrics,
  globalFreshness,
  listings,
  currency,
  isLoading,
  onSelectAsset,
  onAskAnalyst,
  onRefresh,
}) => {
  const { gainers, losers } = useMemo(() => {
    const withPct = listings.filter((a) => typeof a.quote.percentChange24h === 'number');
    const sortedDesc = [...withPct].sort(
      (a, b) => (b.quote.percentChange24h ?? 0) - (a.quote.percentChange24h ?? 0)
    );
    const sortedAsc = [...withPct].sort(
      (a, b) => (a.quote.percentChange24h ?? 0) - (b.quote.percentChange24h ?? 0)
    );
    return {
      gainers: sortedDesc.slice(0, 4),
      losers: sortedAsc.slice(0, 4),
    };
  }, [listings]);

  if (isLoading && !globalMetrics && listings.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-lg p-4 animate-pulse h-28" />
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 animate-pulse h-64" />
      </div>
    );
  }

  if (!globalMetrics && listings.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm font-semibold text-slate-900">
          Live Market Overview Awaits CoinMarketCap Response
        </p>
        <p className="text-xs text-slate-600 mt-1 max-w-lg mx-auto">
          No synthetic prices are displayed. When the server connects to CoinMarketCap Pro API v1, global market cap, dominance, and ranked movers appear here with timestamps.
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="mt-4 inline-flex items-center gap-2 px-4 min-h-[44px] rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Market Fetch
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Macro Metric Grid */}
      {globalMetrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              Global Market Cap
            </div>
            <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900">
              {formatCompactCurrency(globalMetrics.totalMarketCap, currency)}
            </div>
            <div className="mt-1 text-xs flex items-center gap-1.5">
              <PctDelta value={globalMetrics.totalMarketCapYesterdayPercentageChange} />
              <span className="text-slate-500">vs 24h prior</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              24h Trading Volume
            </div>
            <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900">
              {formatCompactCurrency(globalMetrics.totalVolume24h, currency)}
            </div>
            <div className="mt-1 text-xs flex items-center gap-1.5">
              <PctDelta value={globalMetrics.totalVolume24hYesterdayPercentageChange} />
              <span className="text-slate-500">vs 24h prior</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              BTC / ETH Dominance
            </div>
            <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900">
              {globalMetrics.btcDominance.toFixed(2)}% / {globalMetrics.ethDominance.toFixed(2)}%
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              BTC Δ {formatPercent(globalMetrics.btcDominance24hChange)} · ETH Δ{' '}
              {formatPercent(globalMetrics.ethDominance24hChange)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
              Tracked Coverage
            </div>
            <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900">
              {globalMetrics.activeCryptocurrencies.toLocaleString('en-US')} Assets
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {globalMetrics.activeExchanges.toLocaleString('en-US')} exchanges ·{' '}
              {globalMetrics.activeMarketPairs.toLocaleString('en-US')} pairs
            </div>
          </div>
        </div>
      )}

      {/* Movers & Quick AI Brief */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-700">
              Top 24h Gainers (from Ranked Listings)
            </h3>
            <button
              type="button"
              onClick={() => onAskAnalyst('Summarize today’s top crypto gainers and overall market breadth.')}
              className="text-xs font-medium text-slate-700 hover:text-slate-950 inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Analyze Movers
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {gainers.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectAsset(asset.symbol)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer min-h-[44px]"
              >
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-slate-900">{asset.symbol}</span>
                  <span className="text-xs text-slate-500 ml-2 truncate">{asset.name}</span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs font-mono tabular-nums text-slate-800">
                    {formatCurrencyPrice(asset.quote.price, currency)}
                  </span>
                  <PctDelta value={asset.quote.percentChange24h} />
                </div>
              </button>
            ))}
            {gainers.length === 0 && (
              <div className="px-4 py-6 text-xs text-slate-500 text-center">No listing rows loaded yet.</div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-700">
              Notable 24h Pullbacks (from Ranked Listings)
            </h3>
            <button
              type="button"
              onClick={() => onAskAnalyst('Analyze today’s weakest performers and short-term volatility risk.')}
              className="text-xs font-medium text-slate-700 hover:text-slate-950 inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Risk Check
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {losers.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectAsset(asset.symbol)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer min-h-[44px]"
              >
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-slate-900">{asset.symbol}</span>
                  <span className="text-xs text-slate-500 ml-2 truncate">{asset.name}</span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs font-mono tabular-nums text-slate-800">
                    {formatCurrencyPrice(asset.quote.price, currency)}
                  </span>
                  <PctDelta value={asset.quote.percentChange24h} />
                </div>
              </button>
            ))}
            {losers.length === 0 && (
              <div className="px-4 py-6 text-xs text-slate-500 text-center">No listing rows loaded yet.</div>
            )}
          </div>
        </div>
      </div>

      {globalFreshness && (
        <div className="text-[11px] font-mono text-slate-500 flex flex-wrap items-center justify-between gap-2 px-1">
          <span>
            Source: {globalFreshness.source} · {globalFreshness.endpoint}
          </span>
          <span>
            Retrieved: {formatIsoShort(globalFreshness.fetchedAt)} ·{' '}
            {globalFreshness.cacheHit
              ? `Cached (${globalFreshness.cacheAgeSeconds}s / ${globalFreshness.ttlSeconds}s TTL)`
              : 'Live Upstream Response'}
          </span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. CRYPTOCURRENCY EXPLORER + ASSET METADATA INSPECTOR
 * ========================================================================== */
export const CmcExplorerSection: React.FC<{
  listings: CmcAssetSummary[];
  listingsFreshness: CmcFreshnessMetadata | null;
  currency: CmcConvertCurrency;
  isLoading: boolean;
  selectedSymbol: string | null;
  selectedAssetQuote: CmcAssetSummary | null;
  selectedAssetInfo: CmcAssetMetadata | null;
  isLoadingInfo: boolean;
  infoError: string | null;
  onSelectSymbol: (symbol: string) => void;
  onLookupExactSymbol: (symbol: string) => Promise<void>;
  onAskAnalystForAsset: (symbol: string) => void;
  onCreateAlertForAsset: (symbol: string, currentPrice: number) => void;
}> = ({
  listings,
  listingsFreshness,
  currency,
  isLoading,
  selectedSymbol,
  selectedAssetQuote,
  selectedAssetInfo,
  isLoadingInfo,
  infoError,
  onSelectSymbol,
  onLookupExactSymbol,
  onAskAnalystForAsset,
  onCreateAlertForAsset,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'rank' | 'price' | 'pct24h' | 'volume'>('rank');
  const [lookupPending, setLookupPending] = useState(false);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const base = q
      ? listings.filter(
          (a) =>
            a.symbol.toLowerCase().includes(q) ||
            a.name.toLowerCase().includes(q) ||
            a.slug.toLowerCase().includes(q)
        )
      : listings;
    return [...base].sort((a, b) => {
      if (sortBy === 'price') return b.quote.price - a.quote.price;
      if (sortBy === 'pct24h') return (b.quote.percentChange24h ?? -999) - (a.quote.percentChange24h ?? -999);
      if (sortBy === 'volume') return b.quote.volume24h - a.quote.volume24h;
      return (a.cmcRank ?? 9999) - (b.cmcRank ?? 9999);
    });
  }, [listings, searchTerm, sortBy]);

  const handleDirectLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchTerm.trim().toUpperCase();
    if (!clean) return;
    setLookupPending(true);
    try {
      await onLookupExactSymbol(clean);
    } finally {
      setLookupPending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search + Sort Bar */}
      <form
        onSubmit={handleDirectLookup}
        className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter listings or type exact symbol (e.g. LINK, HBAR, SUI) and press Lookup..."
            className="w-full min-h-[44px] pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-500"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Sort cryptocurrency table"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="min-h-[44px] px-3 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-slate-500"
          >
            <option value="rank">Sort: CMC Rank</option>
            <option value="pct24h">Sort: 24h % Change</option>
            <option value="volume">Sort: 24h Volume</option>
            <option value="price">Sort: Spot Price</option>
          </select>
          <button
            type="submit"
            disabled={lookupPending || !searchTerm.trim()}
            className="min-h-[44px] px-4 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
          >
            {lookupPending ? 'Querying...' : 'Lookup Quote'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        {/* Main Listings Table */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-800">
              Cryptocurrency Explorer ({filtered.length} shown)
            </span>
            {listingsFreshness && (
              <span className="font-mono text-[11px] text-slate-500">
                {listingsFreshness.cacheHit ? 'Cached' : 'Live'} · {formatIsoShort(listingsFreshness.fetchedAt)}
              </span>
            )}
          </div>

          {isLoading && listings.length === 0 ? (
            <div className="p-4 space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">No matching listings in current snapshot</p>
              <p className="text-xs text-slate-500 mt-1">
                {searchTerm.trim()
                  ? `Click "Lookup Quote" to query CoinMarketCap /v1/cryptocurrency/quotes/latest directly for "${searchTerm.trim().toUpperCase()}".`
                  : 'Refresh market data when CMC_API_KEY is configured.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Asset</th>
                    <th className="py-2.5 px-3 text-right">Price ({currency})</th>
                    <th className="py-2.5 px-3 text-right">1h %</th>
                    <th className="py-2.5 px-3 text-right">24h %</th>
                    <th className="py-2.5 px-3 text-right hidden sm:table-cell">7d %</th>
                    <th className="py-2.5 px-3 text-right hidden md:table-cell">Market Cap</th>
                    <th className="py-2.5 px-3 text-right hidden lg:table-cell">24h Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((asset) => {
                    const isSelected = selectedSymbol === asset.symbol;
                    return (
                      <tr
                        key={asset.id || asset.symbol}
                        onClick={() => onSelectSymbol(asset.symbol)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                          {asset.cmcRank ?? '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{asset.symbol}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[130px]">{asset.name}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                          {formatCurrencyPrice(asset.quote.price, currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <PctDelta value={asset.quote.percentChange1h} />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <PctDelta value={asset.quote.percentChange24h} />
                        </td>
                        <td className="py-2.5 px-3 text-right hidden sm:table-cell">
                          <PctDelta value={asset.quote.percentChange7d} />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 hidden md:table-cell">
                          {formatCompactCurrency(asset.quote.marketCap, currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 hidden lg:table-cell">
                          {formatCompactCurrency(asset.quote.volume24h, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Asset Metadata & Inspector Panel */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="border-b border-slate-200 pb-2.5 flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-700">
              Asset Inspector (/info + /quotes)
            </span>
            {selectedSymbol && (
              <span className="text-xs font-mono font-bold text-slate-900">{selectedSymbol}</span>
            )}
          </div>

          {!selectedSymbol ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Select any cryptocurrency row or use Lookup Quote to inspect CoinMarketCap metadata, supply metrics, and AI analysis triggers.
            </p>
          ) : (
            <div className="space-y-3">
              {selectedAssetQuote && (
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-base font-bold text-slate-900">
                        {selectedAssetQuote.name} ({selectedAssetQuote.symbol})
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Rank #{selectedAssetQuote.cmcRank ?? '—'} · Slug: {selectedAssetQuote.slug}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                        {formatCurrencyPrice(selectedAssetQuote.quote.price, currency)}
                      </div>
                      <div className="text-xs">
                        <PctDelta value={selectedAssetQuote.quote.percentChange24h} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">Circulating Supply</div>
                      <div className="font-mono tabular-nums text-slate-800 mt-0.5">
                        {formatSupply(selectedAssetQuote.circulatingSupply, selectedAssetQuote.symbol)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">Max Supply</div>
                      <div className="font-mono tabular-nums text-slate-800 mt-0.5">
                        {formatSupply(selectedAssetQuote.maxSupply, selectedAssetQuote.symbol)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">24h Vol Change</div>
                      <div className="mt-0.5">
                        <PctDelta value={selectedAssetQuote.quote.volumeChange24h} />
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">Dominance</div>
                      <div className="font-mono tabular-nums text-slate-800 mt-0.5">
                        {selectedAssetQuote.quote.marketCapDominance !== null
                          ? `${selectedAssetQuote.quote.marketCapDominance.toFixed(2)}%`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => onAskAnalystForAsset(selectedAssetQuote.symbol)}
                      className="flex-1 min-h-[44px] px-3 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Analysis
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCreateAlertForAsset(selectedAssetQuote.symbol, selectedAssetQuote.quote.price)
                      }
                      className="min-h-[44px] px-3 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Set Alert
                    </button>
                  </div>
                </div>
              )}

              {isLoadingInfo && (
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                  Loading /v1/cryptocurrency/info metadata...
                </div>
              )}

              {infoError && (
                <div className="pt-2 border-t border-slate-100 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2.5">
                  {infoError}
                </div>
              )}

              {selectedAssetInfo && (
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="text-[11px] font-mono uppercase text-slate-500">
                    Official Project Metadata ({selectedAssetInfo.category})
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {selectedAssetInfo.description || 'No description provided by CoinMarketCap.'}
                  </p>
                  {selectedAssetInfo.urls.website.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedAssetInfo.urls.website.slice(0, 2).map((u) => (
                        <a
                          key={u}
                          href={u}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-700 hover:text-slate-950 border border-slate-200 rounded px-2 py-1"
                        >
                          Website <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                      {selectedAssetInfo.urls.technicalDoc.slice(0, 1).map((u) => (
                        <a
                          key={u}
                          href={u}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-700 hover:text-slate-950 border border-slate-200 rounded px-2 py-1"
                        >
                          Whitepaper <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. COMPARE ASSETS
 * ========================================================================== */
export const CmcCompareAssetsSection: React.FC<{
  currency: CmcConvertCurrency;
  compareInput: string;
  setCompareInput: (val: string) => void;
  compareAssets: CmcAssetSummary[];
  compareFreshness: CmcFreshnessMetadata | null;
  isComparing: boolean;
  compareError: string | null;
  onRunCompare: (symbolsCsv: string) => Promise<void>;
  onAskAnalystCompare: (symbols: string[]) => void;
}> = ({
  currency,
  compareInput,
  setCompareInput,
  compareAssets,
  compareFreshness,
  isComparing,
  compareError,
  onRunCompare,
  onAskAnalystCompare,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onRunCompare(compareInput);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <div className="flex-1">
          <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
            Assets to Compare (2–6 comma-separated ticker symbols)
          </label>
          <input
            type="text"
            value={compareInput}
            onChange={(e) => setCompareInput(e.target.value)}
            placeholder="BTC, ETH, SOL, LINK"
            className="w-full min-h-[44px] px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-slate-500"
          />
        </div>
        <div className="flex gap-2 sm:self-end">
          <button
            type="submit"
            disabled={isComparing}
            className="min-h-[44px] px-4 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <GitCompare className="w-3.5 h-3.5" />
            {isComparing ? 'Fetching...' : 'Compare Live Quotes'}
          </button>
          {compareAssets.length >= 2 && (
            <button
              type="button"
              onClick={() => onAskAnalystCompare(compareAssets.map((a) => a.symbol))}
              className="min-h-[44px] px-4 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Compare
            </button>
          )}
        </div>
      </form>

      {compareError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800">
          {compareError}
        </div>
      )}

      {compareAssets.length > 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">Side-by-Side Comparison Matrix</span>
            {compareFreshness && (
              <span className="font-mono text-[11px] text-slate-500">
                {compareFreshness.source} · {formatIsoShort(compareFreshness.fetchedAt)}
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-mono uppercase text-[11px] text-slate-500">
                  <th className="py-2.5 px-4">Metric</th>
                  {compareAssets.map((a) => (
                    <th key={a.symbol} className="py-2.5 px-4 text-right">
                      {a.symbol} (#{a.cmcRank ?? '—'})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">Spot Price ({currency})</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyPrice(a.quote.price, currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">Market Cap</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatCompactCurrency(a.quote.marketCap, currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">24h Volume</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatCompactCurrency(a.quote.volume24h, currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">1h % Change</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right">
                      <PctDelta value={a.quote.percentChange1h} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">24h % Change</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right">
                      <PctDelta value={a.quote.percentChange24h} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">7d % Change</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right">
                      <PctDelta value={a.quote.percentChange7d} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">Circulating Supply</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatSupply(a.circulatingSupply, a.symbol)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-600">Max Supply</td>
                  {compareAssets.map((a) => (
                    <td key={a.symbol} className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatSupply(a.maxSupply, a.symbol)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
          Enter two or more ticker symbols above (e.g. BTC, ETH, SOL) and click Compare Live Quotes.
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. SMART ALERTS
 * ========================================================================== */
export const CmcAlertsSection: React.FC<{
  alerts: CmcPriceAlertRule[];
  currency: CmcConvertCurrency;
  lastEvaluation: CmcAlertEvaluationResult | null;
  alertError: string | null;
  isEvaluating: boolean;
  prefillSymbol?: string;
  prefillThreshold?: number;
  onCreateAlert: (payload: {
    symbol: string;
    condition: CmcAlertCondition;
    threshold: number;
    currency: CmcConvertCurrency;
    note?: string;
  }) => Promise<void>;
  onToggleAlert: (id: string, enabled: boolean) => Promise<void>;
  onDeleteAlert: (id: string) => Promise<void>;
  onEvaluateAlerts: () => Promise<void>;
}> = ({
  alerts,
  currency,
  lastEvaluation,
  alertError,
  isEvaluating,
  prefillSymbol,
  prefillThreshold,
  onCreateAlert,
  onToggleAlert,
  onDeleteAlert,
  onEvaluateAlerts,
}) => {
  const [symbol, setSymbol] = useState(prefillSymbol || 'BTC');
  const [condition, setCondition] = useState<CmcAlertCondition>('price_above');
  const [threshold, setThreshold] = useState(prefillThreshold ? String(prefillThreshold) : '100000');
  const [note, setNote] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (prefillSymbol) setSymbol(prefillSymbol);
    if (prefillThreshold !== undefined && Number.isFinite(prefillThreshold)) {
      setThreshold(String(prefillThreshold));
    }
  }, [prefillSymbol, prefillThreshold]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(threshold);
    if (!Number.isFinite(numeric)) return;
    setCreating(true);
    try {
      await onCreateAlert({
        symbol: symbol.trim().toUpperCase(),
        condition,
        threshold: numeric,
        currency,
        note: note.trim() || undefined,
      });
      setNote('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
          <div className="min-w-0 flex-1">
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-800">
              Configure Price & Volatility Alert Rule
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 break-words">
              Evaluated server-side against live CoinMarketCap /v1/cryptocurrency/quotes/latest snapshots.
            </p>
          </div>
          <button
            type="button"
            onClick={onEvaluateAlerts}
            disabled={isEvaluating || alerts.length === 0}
            className="min-h-[44px] px-4 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 transition inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
            {isEvaluating ? 'Checking...' : 'Evaluate Active Alerts'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Symbol</label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="BTC"
              required
              className="w-full min-h-[44px] px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as CmcAlertCondition)}
              className="w-full min-h-[44px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900"
            >
              <option value="price_above">Price &gt;= ({currency})</option>
              <option value="price_below">Price &lt;= ({currency})</option>
              <option value="pct_24h_above">24h Gain &gt;= (%)</option>
              <option value="pct_24h_below">24h Drop &lt;= (%)</option>
              <option value="volatility_24h_abs">|24h Volatility| &gt;= (%)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Threshold</label>
            <input
              type="number"
              step="any"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              required
              className="w-full min-h-[44px] px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">Optional Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Watch liquidity shift"
              className="w-full min-h-[44px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={creating}
              className="w-full min-h-[44px] px-4 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Alert
            </button>
          </div>
        </div>
      </form>

      {alertError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800">
          {alertError}
        </div>
      )}

      {lastEvaluation && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">
              Latest Quote Evaluation ({lastEvaluation.checkedCount} rule(s) checked ·{' '}
              {lastEvaluation.triggered.length} triggered)
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {formatIsoShort(lastEvaluation.evaluatedAt)}
            </span>
          </div>
          {lastEvaluation.triggered.length > 0 ? (
            <div className="divide-y divide-slate-100 border border-emerald-200 bg-emerald-50/40 rounded">
              {lastEvaluation.triggered.map((t) => (
                <div key={t.rule.id} className="px-3 py-2 text-xs flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-emerald-900">{t.summary}</span>
                  <span className="font-mono text-[11px] text-emerald-800">
                    Quote time: {formatIsoShort(t.quoteTimestamp)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              No active alert thresholds were crossed in the latest live CoinMarketCap snapshot.
            </p>
          )}
        </div>
      )}

      {/* Rules List */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-semibold text-slate-800">
          Saved Smart Alert Rules ({alerts.length})
        </div>
        {alerts.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No smart alerts configured yet. Add a price or 24h volatility rule above.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {alerts.map((rule) => (
              <div
                key={rule.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 font-mono">
                    {rule.symbol} · {rule.condition} ·{' '}
                    {rule.condition.startsWith('price')
                      ? formatCurrencyPrice(rule.threshold, rule.currency)
                      : `${rule.threshold}%`}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {rule.note ? `${rule.note} · ` : ''}
                    {rule.lastEvaluatedAt
                      ? `Last checked ${formatIsoShort(rule.lastEvaluatedAt)} (measured ${
                          rule.lastMeasuredValue?.toLocaleString('en-US') ?? '—'
                        })`
                      : 'Not yet evaluated against live quotes'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAlert(rule.id, !rule.enabled)}
                    className={`min-h-[44px] px-3 rounded border text-xs font-mono font-semibold cursor-pointer ${
                      rule.enabled
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {rule.enabled ? 'ACTIVE' : 'PAUSED'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete alert ${rule.symbol}`}
                    onClick={() => onDeleteAlert(rule.id)}
                    className="min-h-[44px] px-3 rounded border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
