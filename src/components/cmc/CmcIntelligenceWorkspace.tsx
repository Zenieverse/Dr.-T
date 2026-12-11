import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Compass,
  GitCompare,
  Info,
  RefreshCw,
} from 'lucide-react';
import {
  CmcAgentQueryResponse,
  CmcAlertCondition,
  CmcAlertEvaluationResult,
  CmcApiErrorPayload,
  CmcApiEvidenceEntry,
  CmcAssetMetadata,
  CmcAssetSummary,
  CmcConvertCurrency,
  CmcFreshnessMetadata,
  CmcGlobalMetrics,
  CmcMcpToolSchema,
  CmcPriceAlertRule,
  CmcStatusResponse,
} from '../../types/cmcTypes';
import {
  CmcAlertsSection,
  CmcCompareAssetsSection,
  CmcExplorerSection,
  CmcMarketOverviewSection,
} from './CmcMarketViews';
import {
  CmcAboutSection,
  CmcAiAnalystSection,
  CmcEvidenceSection,
} from './CmcAnalystAndEvidenceViews';
import { getFirebaseIdToken } from '../../services/firebase';

async function buildOptionalAuthHeaders(
  extra?: Record<string, string>
): Promise<Record<string, string>> {
  const token = await getFirebaseIdToken();
  return {
    ...(extra || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

type CmcSubSection =
  | 'overview'
  | 'explorer'
  | 'analyst'
  | 'alerts'
  | 'compare'
  | 'evidence'
  | 'about';

const SUB_SECTIONS: Array<{ id: CmcSubSection; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Market Overview', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { id: 'explorer', label: 'Cryptocurrency Explorer', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'analyst', label: 'AI Market Analyst', icon: <Bot className="w-3.5 h-3.5" /> },
  { id: 'alerts', label: 'Smart Alerts', icon: <Bell className="w-3.5 h-3.5" /> },
  { id: 'compare', label: 'Compare Assets', icon: <GitCompare className="w-3.5 h-3.5" /> },
  { id: 'evidence', label: 'API Activity & Evidence', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: 'about', label: 'About This Project', icon: <Info className="w-3.5 h-3.5" /> },
];

export const CmcIntelligenceWorkspace: React.FC = () => {
  const [activeSection, setActiveSection] = useState<CmcSubSection>('overview');
  const [currency, setCurrency] = useState<CmcConvertCurrency>('USD');

  const [status, setStatus] = useState<CmcStatusResponse | null>(null);
  const [globalMetrics, setGlobalMetrics] = useState<CmcGlobalMetrics | null>(null);
  const [globalFreshness, setGlobalFreshness] = useState<CmcFreshnessMetadata | null>(null);
  const [listings, setListings] = useState<CmcAssetSummary[]>([]);
  const [listingsFreshness, setListingsFreshness] = useState<CmcFreshnessMetadata | null>(null);

  const [isLoadingMarket, setIsLoadingMarket] = useState(false);
  const [marketError, setMarketError] = useState<CmcApiErrorPayload | null>(null);

  // Explorer Inspector
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [selectedQuoteOverride, setSelectedQuoteOverride] = useState<CmcAssetSummary | null>(null);
  const [selectedAssetInfo, setSelectedAssetInfo] = useState<CmcAssetMetadata | null>(null);
  const [isLoadingInfo, setIsLoadingInfo] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);

  // AI Analyst
  const [analystHistory, setAnalystHistory] = useState<CmcAgentQueryResponse[]>([]);
  const [draftQuery, setDraftQuery] = useState('');
  const [isQueryingAgent, setIsQueryingAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  // Smart Alerts
  const [alerts, setAlerts] = useState<CmcPriceAlertRule[]>([]);
  const [lastEvaluation, setLastEvaluation] = useState<CmcAlertEvaluationResult | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);
  const [isEvaluatingAlerts, setIsEvaluatingAlerts] = useState(false);
  const [alertPrefillSymbol, setAlertPrefillSymbol] = useState<string | undefined>(undefined);
  const [alertPrefillThreshold, setAlertPrefillThreshold] = useState<number | undefined>(undefined);

  // Compare Assets
  const [compareInput, setCompareInput] = useState('BTC, ETH, SOL');
  const [compareAssets, setCompareAssets] = useState<CmcAssetSummary[]>([]);
  const [compareFreshness, setCompareFreshness] = useState<CmcFreshnessMetadata | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  // Evidence & MCP
  const [evidenceEntries, setEvidenceEntries] = useState<CmcApiEvidenceEntry[]>([]);
  const [mcpTools, setMcpTools] = useState<CmcMcpToolSchema[]>([]);

  const loadEvidenceAndStatus = useCallback(async () => {
    try {
      const headers = await buildOptionalAuthHeaders();
      const [statusRes, evRes] = await Promise.all([
        fetch('/api/cmc/status', { headers }),
        fetch('/api/cmc/evidence', { headers }),
      ]);
      if (statusRes.ok) {
        setStatus(await statusRes.json());
      }
      if (evRes.ok) {
        const ev = await evRes.json();
        setEvidenceEntries(Array.isArray(ev.entries) ? ev.entries : []);
        setMcpTools(Array.isArray(ev.mcpTools) ? ev.mcpTools : []);
      }
    } catch {
      // ignore transient telemetry failure
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    try {
      const headers = await buildOptionalAuthHeaders();
      const res = await fetch('/api/cmc/alerts', { headers });
      if (res.ok) {
        const data = await res.json();
        setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      } else {
        const err = await res.json().catch(() => null);
        if (err?.error && res.status !== 401) {
          setAlertError(err.error);
        }
      }
    } catch {
      // ignore transient error on background hydrate
    }
  }, []);

  const fetchMarketData = useCallback(
    async (targetCurrency: CmcConvertCurrency, forceRefresh = false) => {
      setIsLoadingMarket(true);
      setMarketError(null);
      const q = `convert=${encodeURIComponent(targetCurrency)}${forceRefresh ? '&refresh=1' : ''}`;
      try {
        const [gmRes, listRes] = await Promise.all([
          fetch(`/api/cmc/global-metrics?${q}`),
          fetch(`/api/cmc/listings?limit=25&${q}`),
        ]);

        let firstErr: CmcApiErrorPayload | null = null;
        if (gmRes.ok) {
          const gmJson = await gmRes.json();
          setGlobalMetrics(gmJson.metrics || null);
          setGlobalFreshness(gmJson.metadata || null);
        } else {
          const errJson = await gmRes.json().catch(() => null);
          if (errJson && errJson.code !== 'CMC_PLAN_RESTRICTED') {
            firstErr = errJson;
          }
        }

        if (listRes.ok) {
          const listJson = await listRes.json();
          setListings(Array.isArray(listJson.assets) ? listJson.assets : []);
          setListingsFreshness(listJson.metadata || null);
        } else {
          const errJson = await listRes.json().catch(() => null);
          firstErr = firstErr || errJson;
        }

        if (firstErr) {
          setMarketError(firstErr);
        }
      } catch (err: any) {
        setMarketError({
          code: 'CMC_UPSTREAM_ERROR',
          statusCode: 502,
          error: err?.message || 'Unable to reach server CMC Market Intelligence endpoints.',
        });
      } finally {
        setIsLoadingMarket(false);
        void loadEvidenceAndStatus();
      }
    },
    [loadEvidenceAndStatus]
  );

  useEffect(() => {
    void loadAlerts();
    void fetchMarketData(currency, false);
  }, [currency, fetchMarketData, loadAlerts]);

  const inspectAsset = useCallback(
    async (symbol: string, quoteFromLookup?: CmcAssetSummary) => {
      const upper = symbol.trim().toUpperCase();
      setSelectedSymbol(upper);
      setSelectedQuoteOverride(quoteFromLookup || null);
      setSelectedAssetInfo(null);
      setInfoError(null);
      setIsLoadingInfo(true);
      try {
        const res = await fetch(`/api/cmc/info?symbol=${encodeURIComponent(upper)}`);
        if (res.ok) {
          const data = await res.json();
          setSelectedAssetInfo(data.assets?.[0] || null);
        } else {
          const err = await res.json().catch(() => null);
          setInfoError(err?.error || 'Asset metadata unavailable from CoinMarketCap /info.');
        }
      } catch {
        setInfoError('Failed to fetch CoinMarketCap asset metadata.');
      } finally {
        setIsLoadingInfo(false);
        void loadEvidenceAndStatus();
      }
    },
    [loadEvidenceAndStatus]
  );

  const handleLookupExactSymbol = async (symbol: string) => {
    const clean = symbol.trim().toUpperCase();
    const res = await fetch(
      `/api/cmc/quotes?symbol=${encodeURIComponent(clean)}&convert=${encodeURIComponent(currency)}`
    );
    if (res.ok) {
      const data = await res.json();
      const first = data.assets?.[0];
      if (first) {
        await inspectAsset(first.symbol, first);
      }
    } else {
      const err = await res.json().catch(() => null);
      setSelectedSymbol(clean);
      setSelectedQuoteOverride(null);
      setInfoError(err?.error || `No quote returned for "${clean}".`);
      void loadEvidenceAndStatus();
    }
  };

  const handleRunAgentQuery = async (queryText: string) => {
    setIsQueryingAgent(true);
    setAgentError(null);
    try {
      const headers = await buildOptionalAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/cmc/agent/query', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: queryText,
          convert: currency,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAgentError(json?.error || 'AI Market Analyst request failed.');
      } else {
        setAnalystHistory((prev) => [json as CmcAgentQueryResponse, ...prev]);
        setDraftQuery('');
      }
    } catch (err: any) {
      setAgentError(err?.message || 'Failed to contact AI Market Analyst service.');
    } finally {
      setIsQueryingAgent(false);
      void loadEvidenceAndStatus();
    }
  };

  const handleRunCompare = async (symbolsCsv: string) => {
    setIsComparing(true);
    setCompareError(null);
    try {
      const res = await fetch(
        `/api/cmc/compare?symbols=${encodeURIComponent(symbolsCsv)}&convert=${encodeURIComponent(currency)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setCompareError(data?.error || 'Unable to compare requested symbols.');
      } else {
        setCompareAssets(Array.isArray(data.assets) ? data.assets : []);
        setCompareFreshness(data.freshness || null);
      }
    } catch (err: any) {
      setCompareError(err?.message || 'Comparison request failed.');
    } finally {
      setIsComparing(false);
      void loadEvidenceAndStatus();
    }
  };

  const handleCreateAlert = async (payload: {
    symbol: string;
    condition: CmcAlertCondition;
    threshold: number;
    currency: CmcConvertCurrency;
    note?: string;
  }) => {
    setAlertError(null);
    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `cmc-ui-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const headers = await buildOptionalAuthHeaders({
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    });
    const res = await fetch('/api/cmc/alerts', {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...payload, idempotencyKey }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setAlertError(data?.error || 'Failed to save alert.');
      return;
    }
    await loadAlerts();
  };

  const handleToggleAlert = async (id: string, enabled: boolean) => {
    setAlertError(null);
    const headers = await buildOptionalAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`/api/cmc/alerts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ enabled }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setAlertError(data?.error || 'Failed to update alert state.');
      return;
    }
    await loadAlerts();
  };

  const handleDeleteAlert = async (id: string) => {
    setAlertError(null);
    const headers = await buildOptionalAuthHeaders();
    const res = await fetch(`/api/cmc/alerts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setAlertError(data?.error || 'Failed to delete alert.');
      return;
    }
    await loadAlerts();
  };

  const handleEvaluateAlerts = async () => {
    setIsEvaluatingAlerts(true);
    setAlertError(null);
    try {
      const headers = await buildOptionalAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/cmc/alerts/evaluate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ currency }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAlertError(data?.error || 'Unable to evaluate alerts against live quotes.');
      } else {
        setLastEvaluation(data.evaluation || null);
        if (Array.isArray(data.alerts)) setAlerts(data.alerts);
      }
    } catch (err: any) {
      setAlertError(err?.message || 'Alert evaluation failed.');
    } finally {
      setIsEvaluatingAlerts(false);
      void loadEvidenceAndStatus();
    }
  };

  const selectedQuote =
    selectedQuoteOverride ||
    listings.find((a) => a.symbol === selectedSymbol) ||
    null;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Workspace Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Dr. T Financial Intelligence · CoinMarketCap Pro API v1 · #BuildwithCMC
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            CMC Market Intelligence Agent
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Live CoinMarketCap market telemetry, side-by-side comparison, smart alerts, and Gemini-grounded research with verifiable citations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Quote Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CmcConvertCurrency)}
            className="min-h-[44px] px-3 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-slate-600"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="JPY">JPY (¥)</option>
            <option value="BTC">BTC (₿)</option>
            <option value="ETH">ETH (Ξ)</option>
          </select>

          <button
            type="button"
            onClick={() => void fetchMarketData(currency, true)}
            disabled={isLoadingMarket}
            className="min-h-[44px] px-4 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMarket ? 'animate-spin' : ''}`} />
            {isLoadingMarket ? 'Refreshing...' : 'Refresh Live Data'}
          </button>
        </div>
      </div>

      {/* Honest Server / Upstream Error Banner (no client API-key form) */}
      {marketError && (
        <div
          role="alert"
          className={`border rounded-lg p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            marketError.code === 'CMC_API_KEY_NOT_CONFIGURED'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold font-mono">
                [{marketError.code}] {marketError.error}
              </div>
              <p className="mt-1 opacity-90">
                {marketError.guidance ||
                  (marketError.code === 'CMC_API_KEY_NOT_CONFIGURED'
                    ? 'Set CMC_API_KEY in server environment secrets (outside client code) to enable live CoinMarketCap requests. No fabricated market prices are substituted.'
                    : 'CoinMarketCap upstream request did not complete. Verify API plan permissions or retry shortly.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchMarketData(currency, true)}
            className="min-h-[44px] px-4 rounded border border-current/30 bg-white/80 font-semibold hover:bg-white transition shrink-0 cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* 7-Section Workspace Navigation */}
      <nav
        aria-label="CMC Market Intelligence Sections"
        className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-px"
      >
        {SUB_SECTIONS.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                active
                  ? 'border-slate-900 text-slate-950 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              {sec.icon}
              <span>{sec.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Section View */}
      {activeSection === 'overview' && (
        <CmcMarketOverviewSection
          globalMetrics={globalMetrics}
          globalFreshness={globalFreshness}
          listings={listings}
          currency={currency}
          isLoading={isLoadingMarket}
          onSelectAsset={(sym) => {
            setActiveSection('explorer');
            void inspectAsset(sym);
          }}
          onAskAnalyst={(prompt) => {
            setActiveSection('analyst');
            setDraftQuery(prompt);
            void handleRunAgentQuery(prompt);
          }}
          onRefresh={() => void fetchMarketData(currency, true)}
        />
      )}

      {activeSection === 'explorer' && (
        <CmcExplorerSection
          listings={listings}
          listingsFreshness={listingsFreshness}
          currency={currency}
          isLoading={isLoadingMarket}
          selectedSymbol={selectedSymbol}
          selectedAssetQuote={selectedQuote}
          selectedAssetInfo={selectedAssetInfo}
          isLoadingInfo={isLoadingInfo}
          infoError={infoError}
          onSelectSymbol={(sym) => void inspectAsset(sym)}
          onLookupExactSymbol={handleLookupExactSymbol}
          onAskAnalystForAsset={(sym) => {
            const q = `Analyze ${sym} current price, 24h volume, and volatility profile.`;
            setActiveSection('analyst');
            setDraftQuery(q);
            void handleRunAgentQuery(q);
          }}
          onCreateAlertForAsset={(sym, price) => {
            setAlertPrefillSymbol(sym);
            setAlertPrefillThreshold(Number(price.toFixed(2)));
            setActiveSection('alerts');
          }}
        />
      )}

      {activeSection === 'analyst' && (
        <CmcAiAnalystSection
          currency={currency}
          history={analystHistory}
          draftQuery={draftQuery}
          setDraftQuery={setDraftQuery}
          isQuerying={isQueryingAgent}
          queryError={agentError}
          onRunQuery={handleRunAgentQuery}
        />
      )}

      {activeSection === 'alerts' && (
        <CmcAlertsSection
          alerts={alerts}
          currency={currency}
          lastEvaluation={lastEvaluation}
          alertError={alertError}
          isEvaluating={isEvaluatingAlerts}
          prefillSymbol={alertPrefillSymbol}
          prefillThreshold={alertPrefillThreshold}
          onCreateAlert={handleCreateAlert}
          onToggleAlert={handleToggleAlert}
          onDeleteAlert={handleDeleteAlert}
          onEvaluateAlerts={handleEvaluateAlerts}
        />
      )}

      {activeSection === 'compare' && (
        <CmcCompareAssetsSection
          currency={currency}
          compareInput={compareInput}
          setCompareInput={setCompareInput}
          compareAssets={compareAssets}
          compareFreshness={compareFreshness}
          isComparing={isComparing}
          compareError={compareError}
          onRunCompare={handleRunCompare}
          onAskAnalystCompare={(syms) => {
            const q = `Compare ${syms.join(' vs ')} across price momentum, 24h volume, and market cap.`;
            setActiveSection('analyst');
            setDraftQuery(q);
            void handleRunAgentQuery(q);
          }}
        />
      )}

      {activeSection === 'evidence' && (
        <CmcEvidenceSection
          status={status}
          entries={evidenceEntries}
          mcpTools={mcpTools}
          onRefreshEvidence={loadEvidenceAndStatus}
        />
      )}

      {activeSection === 'about' && <CmcAboutSection />}
    </div>
  );
};
