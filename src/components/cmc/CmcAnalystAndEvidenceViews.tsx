import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Play,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  CmcAgentQueryResponse,
  CmcApiEvidenceEntry,
  CmcConvertCurrency,
  CmcMcpToolSchema,
  CmcStatusResponse,
} from '../../types/cmcTypes';
import { formatIsoShort } from './cmcFormatters';

const QUICK_ANALYST_PROMPTS = [
  'Give me a global crypto market overview with BTC and ETH dominance.',
  'Compare BTC vs ETH 24h momentum, volume, and market cap.',
  'Analyze SOL recent price movement and volatility risks.',
  'Which top ranked assets showed the strongest 24h percentage swings?',
];

/* ============================================================================
 * 5. AI MARKET ANALYST (6-Stage Pipeline + Observed Facts vs Interpretation)
 * ========================================================================== */
export const CmcAiAnalystSection: React.FC<{
  currency: CmcConvertCurrency;
  history: CmcAgentQueryResponse[];
  draftQuery: string;
  setDraftQuery: (q: string) => void;
  isQuerying: boolean;
  queryError: string | null;
  onRunQuery: (queryText: string) => Promise<void>;
}> = ({
  currency,
  history,
  draftQuery,
  setDraftQuery,
  isQuerying,
  queryError,
  onRunQuery,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftQuery.trim() || isQuerying) return;
    void onRunQuery(draftQuery);
  };

  return (
    <div className="space-y-4">
      {/* Query Box */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-800">
              AI Market Analyst · Grounded Agent Pipeline ({currency})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              User Query → Intent Recognition → CMC API Tool → Data Validation → Gemini Analysis → Evidence-backed Response
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            placeholder="Ask about market dominance, asset comparisons, 24h movement, or volatility..."
            className="flex-1 min-h-[44px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-500"
          />
          <button
            type="submit"
            disabled={isQuerying || !draftQuery.trim()}
            className="min-h-[44px] px-5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            {isQuerying ? 'Running Pipeline...' : 'Analyze Market'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {QUICK_ANALYST_PROMPTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setDraftQuery(preset);
                void onRunQuery(preset);
              }}
              disabled={isQuerying}
              className="text-left text-[11px] px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {queryError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-xs text-red-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>{queryError}</div>
        </div>
      )}

      {history.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <Bot className="w-6 h-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            Ask a Market Intelligence Question
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">
            Every answer strictly separates validated CoinMarketCap measurements from Gemini analytical commentary and logs the exact tool calls executed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <div
              key={item.queryId}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{item.query}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    Intent: {item.intent} · Model: {item.aiModel} ·{' '}
                    {formatIsoShort(item.generatedAt)}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                    item.aiStatus === 'grounded_gemini'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-amber-300 bg-amber-50 text-amber-800'
                  }`}
                >
                  {item.aiStatus === 'grounded_gemini'
                    ? 'GEMINI + CMC GROUNDED'
                    : 'FACTS ONLY (AI DEGRADED)'}
                </span>
              </div>

              {/* 6-Stage Trace */}
              <div className="px-4 py-3 border-b border-slate-200">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
                  6-Stage Execution Trace
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {item.pipelineSteps.map((step, idx) => (
                    <div
                      key={step.stage}
                      className="border border-slate-200 rounded p-2 text-[11px] bg-slate-50/60"
                    >
                      <div className="flex items-center justify-between font-mono font-semibold text-slate-800">
                        <span>
                          {idx + 1}. {step.stage}
                        </span>
                        <span
                          className={
                            step.status === 'completed'
                              ? 'text-emerald-700'
                              : step.status === 'degraded'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }
                        >
                          {step.durationMs}ms
                        </span>
                      </div>
                      <div className="text-slate-600 mt-0.5 leading-snug">{step.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Two-Column Separation: Observed CMC Facts vs AI Interpretation */}
              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-semibold text-slate-800">
                    <Database className="w-3.5 h-3.5 text-emerald-700" />
                    Observed CoinMarketCap Facts
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                    {item.observedFacts.map((fact, idx) => (
                      <div key={idx} className="p-2.5 text-xs">
                        <div className="font-semibold text-slate-900">{fact.label}</div>
                        <div className="font-mono tabular-nums text-slate-800 mt-0.5">
                          {fact.value}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {fact.sourceEndpoint} · {formatIsoShort(fact.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-semibold text-slate-800">
                    <Cpu className="w-3.5 h-3.5 text-slate-700" />
                    AI Analytical Interpretation
                  </div>
                  {item.aiStatusNote && (
                    <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2.5">
                      {item.aiStatusNote}
                    </div>
                  )}
                  {item.aiInterpretation ? (
                    <div className="space-y-3 text-xs text-slate-700">
                      <p className="leading-relaxed text-slate-900 font-medium">
                        {item.aiInterpretation.summary}
                      </p>

                      {item.aiInterpretation.movementAndDrivers.length > 0 && (
                        <div>
                          <div className="text-[11px] font-mono uppercase text-slate-500 mb-1">
                            Observed Price & Volume Dynamics
                          </div>
                          <ul className="list-disc pl-4 space-y-1">
                            {item.aiInterpretation.movementAndDrivers.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.aiInterpretation.volatilityAndRiskNotes.length > 0 && (
                        <div>
                          <div className="text-[11px] font-mono uppercase text-slate-500 mb-1">
                            Volatility & Risk Observations
                          </div>
                          <ul className="list-disc pl-4 space-y-1">
                            {item.aiInterpretation.volatilityAndRiskNotes.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.aiInterpretation.limitationsAndGaps.length > 0 && (
                        <div>
                          <div className="text-[11px] font-mono uppercase text-slate-500 mb-1">
                            Data Scope & Limitations
                          </div>
                          <ul className="list-disc pl-4 space-y-1 text-slate-600">
                            {item.aiInterpretation.limitationsAndGaps.map((pt, i) => (
                              <li key={i}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.aiInterpretation.suggestedFollowUps.length > 0 && (
                        <div className="pt-1 flex flex-wrap gap-1.5">
                          {item.aiInterpretation.suggestedFollowUps.map((f, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                setDraftQuery(f);
                                void onRunQuery(f);
                              }}
                              className="text-[11px] px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer text-left"
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      AI synthesis unavailable for this turn; rely solely on the verified CoinMarketCap measurements on the left.
                    </p>
                  )}
                </div>
              </div>

              {/* Footer Citation & Disclaimer */}
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  Citations:{' '}
                  {item.evidenceCitations
                    .map((c) => `${c.endpoint} (${c.cacheHit ? 'cache' : 'live'})`)
                    .join(' · ')}
                </span>
                <span>{item.disclaimer}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 6. API ACTIVITY & EVIDENCE + MCP TOOL INSPECTOR
 * ========================================================================== */
export const CmcEvidenceSection: React.FC<{
  status: CmcStatusResponse | null;
  entries: CmcApiEvidenceEntry[];
  mcpTools: CmcMcpToolSchema[];
  onRefreshEvidence: () => Promise<void>;
}> = ({ status, entries, mcpTools, onRefreshEvidence }) => {
  const [selectedTool, setSelectedTool] = useState<string>('cmc_get_quotes');
  const [mcpArgsText, setMcpArgsText] = useState<string>('{\n  "symbol": "BTC,ETH",\n  "convert": "USD"\n}');
  const [mcpOutput, setMcpOutput] = useState<string | null>(null);
  const [mcpRunning, setMcpRunning] = useState(false);

  const handleSelectTool = (toolName: string) => {
    setSelectedTool(toolName);
    if (toolName === 'cmc_get_global_metrics') {
      setMcpArgsText('{\n  "convert": "USD"\n}');
    } else if (toolName === 'cmc_get_listings') {
      setMcpArgsText('{\n  "limit": 10,\n  "convert": "USD"\n}');
    } else if (toolName === 'cmc_get_quotes') {
      setMcpArgsText('{\n  "symbol": "BTC,ETH",\n  "convert": "USD"\n}');
    } else if (toolName === 'cmc_get_asset_info') {
      setMcpArgsText('{\n  "symbol": "BTC"\n}');
    } else if (toolName === 'cmc_analyze_market_query') {
      setMcpArgsText('{\n  "query": "Compare BTC and ETH 24h momentum",\n  "convert": "USD"\n}');
    }
  };

  const handleRunMcpTool = async () => {
    setMcpRunning(true);
    setMcpOutput(null);
    try {
      const parsedArgs = JSON.parse(mcpArgsText || '{}');
      const res = await fetch('/api/cmc/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: `ui-${Date.now()}`,
          method: 'tools/call',
          params: {
            name: selectedTool,
            arguments: parsedArgs,
          },
        }),
      });
      const json = await res.json();
      setMcpOutput(JSON.stringify(json, null, 2));
      await onRefreshEvidence();
    } catch (err: any) {
      setMcpOutput(JSON.stringify({ error: err?.message || 'Invalid JSON arguments' }, null, 2));
    } finally {
      setMcpRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Server Telemetry Summary */}
      {status && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-500">Server CMC Key</div>
            <div className="mt-1 text-sm font-mono font-semibold text-slate-900">
              {status.hasCmcApiKey ? 'Configured (Server-Only)' : 'Not Configured'}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-500">Gemini Model</div>
            <div className="mt-1 text-sm font-mono font-semibold text-slate-900">
              {status.aiModel} ({status.hasGeminiApiKey ? 'Ready' : 'Key Missing'})
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-500">TTL Cache Entries</div>
            <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-900">
              {status.cacheEntries} active key(s)
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-500">Rate-Limit Guard</div>
            <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-slate-900">
              {status.rateLimit.recentRequestsLastMinute} / {status.rateLimit.maxRequestsPerMinute} req/min
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] font-mono uppercase text-slate-500">Alert Storage</div>
            <div className="mt-1 text-sm font-mono font-semibold text-slate-900">
              {status.alertPersistence
                ? `${status.alertPersistence.mode} (${status.alertPersistence.durableAcrossRestarts ? 'Durable' : 'Dev-Only'})`
                : 'Unverified'}
            </div>
          </div>
        </div>
      )}

      {/* Redacted API Activity Log */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-800">
            Redacted CoinMarketCap API Activity Log ({entries.length})
          </span>
          <button
            type="button"
            onClick={() => void onRefreshEvidence()}
            className="text-xs font-medium text-slate-700 hover:text-slate-950 cursor-pointer"
          >
            Reload Log
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No CoinMarketCap requests recorded in this server session yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-mono uppercase text-[11px] text-slate-500">
                  <th className="py-2 px-3">Timestamp</th>
                  <th className="py-2 px-3">Endpoint</th>
                  <th className="py-2 px-3">Params</th>
                  <th className="py-2 px-3 text-right">Status</th>
                  <th className="py-2 px-3 text-right">Latency</th>
                  <th className="py-2 px-3">Header Auth</th>
                  <th className="py-2 px-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {entries.map((entry) => (
                  <tr key={entry.requestId} className="hover:bg-slate-50">
                    <td className="py-2 px-3 whitespace-nowrap text-slate-500">
                      {formatIsoShort(entry.timestamp)}
                    </td>
                    <td className="py-2 px-3 text-slate-900">{entry.endpoint}</td>
                    <td className="py-2 px-3 text-slate-600 max-w-[180px] truncate">
                      {entry.querySummary}
                    </td>
                    <td
                      className={`py-2 px-3 text-right tabular-nums font-semibold ${
                        entry.statusCode >= 400
                          ? 'text-red-700'
                          : entry.cacheHit
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {entry.statusCode}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums text-slate-700">
                      {entry.latencyMs}ms
                    </td>
                    <td className="py-2 px-3 text-slate-600">
                      {entry.redactedHeaders['X-CMC_PRO_API_KEY']}
                    </td>
                    <td className="py-2 px-3 font-sans text-xs text-slate-700">
                      {entry.responseSummary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MCP Tool Definitions & JSON-RPC Tester */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-slate-700" />
            <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-800">
              MCP Tool Schemas & Live JSON-RPC 2.0 Runner (/api/cmc/mcp)
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            {mcpTools.map((tool) => (
              <button
                key={tool.name}
                type="button"
                onClick={() => handleSelectTool(tool.name)}
                className={`w-full text-left p-3 rounded border transition cursor-pointer ${
                  selectedTool === tool.name
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-mono font-bold text-slate-900">{tool.name}</div>
                <div className="text-xs text-slate-600 mt-0.5">{tool.description}</div>
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <label className="block text-[11px] font-mono uppercase text-slate-500">
              JSON-RPC Arguments for {selectedTool}
            </label>
            <textarea
              rows={5}
              value={mcpArgsText}
              onChange={(e) => setMcpArgsText(e.target.value)}
              className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-slate-500"
            />
            <button
              type="button"
              onClick={handleRunMcpTool}
              disabled={mcpRunning}
              className="min-h-[44px] px-4 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {mcpRunning ? 'Executing tools/call...' : 'Execute MCP tools/call'}
            </button>
            {mcpOutput && (
              <pre className="p-3 rounded bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-64">
                {mcpOutput}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. ABOUT THIS PROJECT (#BuildwithCMC Hackathon 2026)
 * ========================================================================== */
export const CmcAboutSection: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
          CoinMarketCap API Hackathon 2026 — Round 2 · Track: AI Agents and Automation · #BuildwithCMC
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Dr. T CMC Market Intelligence Agent
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
          An independent financial market intelligence module inside the Dr. T multi-agent platform. It pairs server-side CoinMarketCap Pro API v1 retrieval with a structured Gemini analysis pipeline and Model Context Protocol (MCP) tool interfaces—keeping raw market facts visibly separated from probabilistic AI interpretation.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="border border-slate-200 rounded p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <Database className="w-3.5 h-3.5 text-emerald-700" />
              CoinMarketCap Endpoints
            </div>
            <ul className="mt-1.5 text-xs font-mono text-slate-600 space-y-1">
              <li>/v1/global-metrics/quotes/latest</li>
              <li>/v1/cryptocurrency/listings/latest</li>
              <li>/v1/cryptocurrency/quotes/latest</li>
              <li>/v1/cryptocurrency/info</li>
            </ul>
          </div>

          <div className="border border-slate-200 rounded p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <CheckCircle2 className="w-3.5 h-3.5 text-slate-800" />
              Agent Traceability
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Every query executes a 6-step deterministic + Gemini workflow: Query → Intent Recognition → CMC Tool Call → Schema Validation → Gemini Analysis → Cited Response.
            </p>
          </div>

          <div className="border border-slate-200 rounded p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-800" />
              Security & Honesty Controls
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              API keys remain exclusively in server environment variables, request evidence logs redact secrets, TTL caching prevents quota exhaustion, and missing upstream keys never trigger synthetic prices.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-600 space-y-1.5">
        <div className="font-semibold text-slate-900">
          Market Data Attribution & Non-Advisory Notice
        </div>
        <p>
          Market data powered by CoinMarketCap Pro API v1. This module is strictly a non-clinical financial information tool and does not constitute investment advice, portfolio management, or price certainty.
        </p>
      </div>
    </div>
  );
};
