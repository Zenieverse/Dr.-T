import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  ExternalLink,
  Link2,
  LockKeyhole,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Video,
  Workflow,
} from 'lucide-react';

type ClawOpsConnectionState = 'disconnected' | 'unauthorized' | 'connected' | 'operational';

type ConfigChecklist = {
  uiTokenConfigured: boolean | null;
  gatewayUrlConfigured: boolean | null;
  gatewayTokenConfigured: boolean | null;
  allowedAgentsConfigured: boolean | null;
  allowedAgentsValid: boolean | null;
};

type GatewayStatus = {
  state?: ClawOpsConnectionState;
  configured: boolean;
  reachable: boolean;
  modelsEndpointVerified?: boolean;
  chatCompletionsVerified?: boolean;
  toolExecutionVerified?: boolean;
  gatewayStatus?: number;
  model?: string;
  modelsCount?: number;
  allowedAgents?: string[];
  configChecklist?: ConfigChecklist;
  blocker?: string | null;
  message: string;
  checkedAt?: string;
};

type RunResult = {
  success: boolean;
  state?: ClawOpsConnectionState;
  agentId?: string;
  text?: string;
  error?: string;
  requestId?: string | null;
  model?: string | null;
  finishReason?: string | null;
  chatCompletionsVerified?: boolean;
  toolExecutionVerified?: boolean;
  checkedAt?: string;
};

const AGENTS = [
  { id: 'main', name: 'Orchestrator', role: 'Breaks down scoped read-only reviews and briefs', icon: '🧭' },
  { id: 'research', name: 'Research', role: 'Collects sources and produces evidence-backed briefs', icon: '🔎' },
  { id: 'builder', name: 'Builder', role: 'Plans scoped repository changes (read-only in demo)', icon: '🛠️' },
  { id: 'qa', name: 'Quality Assurance', role: 'Reviews checks and reports reproducible findings', icon: '🧪' },
];

const SYNTHETIC_DEMO_PROMPTS = [
  {
    id: 'release-audit',
    label: 'Release blocker audit',
    agentId: 'main',
    text: 'Review the current repository for release blockers. Do not modify files, create issues, or deploy anything. Return findings with evidence and recommended next steps.',
  },
  {
    id: 'clawops-research',
    label: 'ClawOps CI & security read',
    agentId: 'research',
    text: 'Inspect the Dr. T ClawOps integration and its verification workflow using read-only repository tools. List inspected files, visible CI checks, security limitations, and three next steps. Do not edit files or access patient data.',
  },
  {
    id: 'synthetic-qa',
    label: 'Synthetic QA summary',
    agentId: 'qa',
    text: 'Using only this synthetic test note (Service: demo-api, Latency p95: 420ms vs 250ms budget, Error rate: 0.4%, Recent change: disabled cache flag), summarize the likely cause and propose three read-only checks. Do not execute writes or claim live metrics.',
  },
];

const ENV_TEMPLATE = [
  'CLAWOPS_UI_TOKEN=',
  'OPENCLAW_GATEWAY_URL=',
  'OPENCLAW_GATEWAY_TOKEN=',
  'CLAWOPS_ALLOWED_AGENTS=',
].join('\n');

const RECORDING_CUES = [
  { time: '0:00–0:25', label: 'Problem & Product', note: 'Open ?tab=clawops and explain ClawOps as a read-only operator console backed by a server-side Express bridge.' },
  { time: '0:25–0:55', label: 'Checklist & Safety', note: 'Show the four agent cards, Demo readiness checklist, and Safety boundary panel (no browser-stored secrets).' },
  { time: '0:55–1:25', label: 'Connection Probe', note: 'Enter CLAWOPS_UI_TOKEN and click Check Gateway. Show Connected (/v1/models verified) or the exact Blocker if unset.' },
  { time: '1:25–2:15', label: 'Read-Only Run & Logs', note: 'Pick a synthetic preset, run Execute with OpenClaw, show Operational + Request ID, and verify real tool logs in Gateway.' },
  { time: '2:15–2:45', label: 'Governance & Repo', note: 'Recap private ingress, read-only permissions, single-instance limits, and the Zenieverse/Dr.-T repository.' },
];

export function ClawOpsModule() {
  const [accessKey, setAccessKey] = useState('');
  const [status, setStatus] = useState<GatewayStatus | null>(null);
  const [agentId, setAgentId] = useState('main');
  const [task, setTask] = useState(
    'Review the current repository for release blockers. Do not modify files, create issues, or deploy anything. Return findings with evidence and recommended next steps.'
  );
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showScript, setShowScript] = useState(false);

  const headers = () => ({ 'Content-Type': 'application/json', 'X-ClawOps-Key': accessKey.trim() });

  async function copyText(text: string, onSuccess: () => void) {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        onSuccess();
      }
    } catch {
      /* Clipboard access may be restricted in embedded preview iframes. */
    }
  }

  const allowedSet = status?.allowedAgents ? new Set(status.allowedAgents) : null;
  const selectedAgentAllowed = !allowedSet || allowedSet.has(agentId);

  function applyPreset(preset: (typeof SYNTHETIC_DEMO_PROMPTS)[number]) {
    setTask(preset.text);
    setError('');
    if (!allowedSet || allowedSet.has(preset.agentId)) {
      setAgentId(preset.agentId);
    }
  }

  function handleAccessKeyChange(value: string) {
    setAccessKey(value);
    setStatus(null);
    setResult(null);
    setError('');
  }

  async function checkStatus() {
    setBusy(true);
    setError('');
    setStatus(null);
    setResult(null);
    try {
      const response = await fetch('/api/clawops/status', { headers: headers() });
      const data = await response.json();
      if (response.status === 401) {
        setStatus({
          state: 'unauthorized',
          configured: false,
          reachable: false,
          modelsEndpointVerified: false,
          chatCompletionsVerified: false,
          toolExecutionVerified: false,
          message: data.error || 'Unauthorized: operator key was rejected.',
          blocker: 'Verify CLAWOPS_UI_TOKEN is set in backend secrets and matches the operator key entered above.',
          checkedAt: new Date().toISOString(),
          configChecklist: {
            uiTokenConfigured: null,
            gatewayUrlConfigured: null,
            gatewayTokenConfigured: null,
            allowedAgentsConfigured: null,
            allowedAgentsValid: null,
          },
        });
        throw new Error(data.error || 'Unauthorized: operator key rejected.');
      }
      if (!response.ok) throw new Error(data.error || `Status check failed (${response.status})`);
      setStatus(data);
      if (Array.isArray(data.allowedAgents) && data.allowedAgents.length > 0 && !data.allowedAgents.includes(agentId)) {
        const firstMatching = AGENTS.find((a) => data.allowedAgents.includes(a.id));
        if (firstMatching) setAgentId(firstMatching.id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to check OpenClaw status.');
    } finally {
      setBusy(false);
    }
  }

  async function runTask() {
    if (!task.trim() || task.trim().length > 4000) {
      setError('Enter a task between 1 and 4,000 characters.');
      return;
    }
    if (!selectedAgentAllowed) {
      setError(`Agent "${agentId}" is not enabled in the backend CLAWOPS_ALLOWED_AGENTS allowlist.`);
      return;
    }
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/clawops/run', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ agentId, task: task.trim(), sessionId: 'drt-clawops-console' }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          setStatus({
            state: 'unauthorized',
            configured: false,
            reachable: false,
            modelsEndpointVerified: false,
            chatCompletionsVerified: false,
            toolExecutionVerified: false,
            message: data.error || 'Unauthorized: operator key rejected.',
            blocker: 'Verify CLAWOPS_UI_TOKEN is set in backend secrets and matches the operator key entered above.',
            checkedAt: new Date().toISOString(),
          });
        } else if (response.status === 503) {
          setStatus((current) => ({
            state: 'disconnected',
            configured: false,
            reachable: false,
            modelsEndpointVerified: false,
            chatCompletionsVerified: false,
            toolExecutionVerified: false,
            allowedAgents: current?.allowedAgents,
            configChecklist: current?.configChecklist,
            blocker: data.blocker || data.error || 'OpenClaw Gateway is not configured.',
            message: data.error || 'OpenClaw Gateway is not configured.',
            checkedAt: new Date().toISOString(),
          }));
        } else if (data?.state === 'unauthorized') {
          setStatus((current) => ({
            state: 'unauthorized',
            configured: true,
            reachable: false,
            modelsEndpointVerified: false,
            chatCompletionsVerified: false,
            toolExecutionVerified: false,
            gatewayStatus: data.gatewayStatus,
            allowedAgents: current?.allowedAgents,
            configChecklist: current?.configChecklist,
            blocker: data.error || 'Gateway rejected OPENCLAW_GATEWAY_TOKEN.',
            message: data.error || 'Gateway rejected OPENCLAW_GATEWAY_TOKEN.',
            checkedAt: new Date().toISOString(),
          }));
        } else if (response.status === 502 || response.status === 504) {
          setStatus((current) =>
            current
              ? {
                  ...current,
                  state: 'disconnected',
                  reachable: false,
                  chatCompletionsVerified: false,
                  blocker: data.error || 'Gateway could not be reached.',
                  message: data.error || 'Gateway could not be reached.',
                  checkedAt: new Date().toISOString(),
                }
              : current
          );
        }
        throw new Error(data.error || `Agent run failed (${response.status})`);
      }
      setResult(data);
      setStatus((current) => ({
        state: 'operational',
        configured: true,
        reachable: true,
        modelsEndpointVerified: current?.modelsEndpointVerified ?? false,
        chatCompletionsVerified: true,
        toolExecutionVerified: false,
        model: data.model || current?.model,
        modelsCount: current?.modelsCount,
        allowedAgents: current?.allowedAgents,
        configChecklist: current?.configChecklist,
        blocker: null,
        message: 'Authenticated /v1/chat/completions returned text. Tool execution is not verified until confirmed in OpenClaw Gateway logs.',
        checkedAt: data.checkedAt || new Date().toISOString(),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OpenClaw run failed.');
    } finally {
      setBusy(false);
    }
  }

  const effectiveState: ClawOpsConnectionState = status?.state
    ? status.state
    : !status || !status.configured || !status.reachable
    ? 'disconnected'
    : 'connected';

  const statusMeta = !status
    ? { label: '● Disconnected (not checked)', tone: 'text-slate-400 font-semibold' }
    : effectiveState === 'unauthorized'
    ? { label: '● Unauthorized', tone: 'text-rose-300 font-semibold' }
    : effectiveState === 'operational'
    ? { label: '● Operational (text response only)', tone: 'text-emerald-300 font-semibold' }
    : effectiveState === 'connected'
    ? { label: '● Connected (/v1/models verified)', tone: 'text-cyan-300 font-semibold' }
    : !status.configured
    ? { label: '● Disconnected — Gateway not configured', tone: 'text-amber-300 font-semibold' }
    : { label: '● Disconnected — Gateway unreachable', tone: 'text-rose-300 font-semibold' };

  const checklist = status?.configChecklist;
  const readinessItems: Array<{ label: string; state: 'ok' | 'missing' | 'manual' | 'pending'; detail: string }> = [
    {
      label: 'CLAWOPS_UI_TOKEN',
      state:
        checklist?.uiTokenConfigured === true || Boolean(result?.success)
          ? 'ok'
          : status?.state === 'unauthorized' && !status.configured
          ? 'missing'
          : 'pending',
      detail:
        checklist?.uiTokenConfigured === true || Boolean(result?.success)
          ? 'Operator key verified by backend'
          : status?.state === 'unauthorized' && !status.configured
          ? 'Rejected or unset on backend'
          : 'Pending Check Gateway',
    },
    {
      label: 'OPENCLAW_GATEWAY_URL',
      state:
        checklist?.gatewayUrlConfigured === true
          ? 'ok'
          : checklist?.gatewayUrlConfigured === false
          ? 'missing'
          : 'pending',
      detail:
        checklist?.gatewayUrlConfigured === true
          ? 'Valid private HTTPS (or localhost) base URL'
          : checklist?.gatewayUrlConfigured === false
          ? 'Missing or invalid (must be HTTPS, no /v1 suffix)'
          : 'Pending Check Gateway',
    },
    {
      label: 'OPENCLAW_GATEWAY_TOKEN',
      state:
        checklist?.gatewayTokenConfigured === true && status?.state !== 'unauthorized'
          ? 'ok'
          : checklist?.gatewayTokenConfigured === false || (status?.state === 'unauthorized' && status.configured)
          ? 'missing'
          : 'pending',
      detail:
        status?.state === 'unauthorized' && status.configured
          ? 'Rejected by Gateway (HTTP 401/403)'
          : checklist?.gatewayTokenConfigured === true
          ? 'Present in server secrets (never sent to browser)'
          : checklist?.gatewayTokenConfigured === false
          ? 'Missing from backend secrets'
          : 'Pending Check Gateway',
    },
    {
      label: 'CLAWOPS_ALLOWED_AGENTS',
      state:
        checklist?.allowedAgentsValid === true
          ? 'ok'
          : checklist?.allowedAgentsValid === false
          ? 'missing'
          : 'pending',
      detail:
        checklist?.allowedAgentsValid === true
          ? `${checklist?.allowedAgentsConfigured ? 'Configured' : 'Default'}: ${(status?.allowedAgents || []).join(', ')}`
          : checklist?.allowedAgentsValid === false
          ? 'Set with zero valid agent IDs (fail-closed)'
          : 'Defaults to main,research,builder,qa if unset',
    },
    {
      label: 'Gateway /v1/models',
      state: status?.modelsEndpointVerified
        ? 'ok'
        : status && status.configured && !status.reachable
        ? 'missing'
        : 'pending',
      detail: status?.modelsEndpointVerified
        ? `Authenticated probe OK${typeof status.modelsCount === 'number' ? ` (${status.modelsCount} model(s))` : ''}`
        : status && status.configured && !status.reachable
        ? 'Probe failed — see blocker above'
        : 'Not yet probed',
    },
    {
      label: 'Gateway /v1/chat/completions',
      state: result?.success || status?.chatCompletionsVerified ? 'ok' : 'pending',
      detail:
        result?.success || status?.chatCompletionsVerified
          ? `Assistant text returned${result?.requestId ? ` (${result.requestId})` : ''}`
          : 'Run a synthetic read-only task to verify',
    },
    {
      label: 'Gateway tool execution logs',
      state: 'manual',
      detail: 'Manual check required — text response does not prove tool calls ran',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold tracking-[0.2em] uppercase">
              <Bot className="w-4 h-4 shrink-0" /> Zenieverse / OpenClaw Challenge
            </div>
            <h1 className="text-3xl sm:text-4xl font-black mt-2">
              ClawOps <span className="text-cyan-300">Command Center</span>
            </h1>
            <p className="text-slate-400 mt-2 max-w-2xl">
              An operator-triggered console connected server-side to a real OpenClaw Gateway. Each run executes against the configured Gateway agent—never simulated in this interface.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <button
              type="button"
              onClick={() =>
                copyText(
                  `${typeof window !== 'undefined' ? window.location.origin : ''}/?tab=clawops`,
                  () => {
                    setCopiedLink(true);
                    window.setTimeout(() => setCopiedLink(false), 1800);
                  }
                )
              }
              className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900 hover:border-cyan-400/60 px-3 py-2 text-xs font-semibold text-slate-200 rounded-lg"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Link2 className="w-3.5 h-3.5 text-cyan-300" />}
              {copiedLink ? 'Link copied' : 'Copy ?tab=clawops'}
            </button>
            <div className="inline-flex items-center gap-2 border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200 rounded-lg">
              <ShieldCheck className="w-4 h-4 shrink-0" /> Read-only demo · least privilege
            </div>
          </div>
        </header>

        <section
          className="grid md:grid-cols-3 gap-3"
          aria-label="ClawOps security and request flow"
        >
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">1. Browser Console</p>
            <p className="text-xs text-slate-400 mt-1">
              Holds <span className="font-mono text-slate-200">X-ClawOps-Key</span> in React memory only. Never receives the Gateway token.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">2. Express Server Bridge</p>
            <p className="text-xs text-slate-400 mt-1">
              Constant-time SHA-256 auth, allowlist enforcement, redirect blocking, 64 KiB cap, and credential redaction.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">3. Private OpenClaw Gateway</p>
            <p className="text-xs text-slate-400 mt-1">
              Authenticated <span className="font-mono text-slate-200">/v1/models</span> &amp; <span className="font-mono text-slate-200">/v1/chat/completions</span> with read-only agent tools.
            </p>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3" aria-label="Agent selection">
          {AGENTS.map((agent) => {
            const isAllowed = !allowedSet || allowedSet.has(agent.id);
            const isSelected = agent.id === agentId;
            return (
              <article
                key={agent.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  !isAllowed
                    ? 'border-slate-800 bg-slate-900/50 opacity-55'
                    : isSelected
                    ? 'border-cyan-400/60 bg-cyan-400/10'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl" aria-hidden="true">
                    {agent.icon}
                  </span>
                  <span className="text-[10px] uppercase tracking-widest text-slate-500">
                    {isAllowed ? agent.id : 'Not enabled'}
                  </span>
                </div>
                <h3 className="font-bold mt-3">{agent.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{agent.role}</p>
                <button
                  type="button"
                  disabled={!isAllowed}
                  onClick={() => setAgentId(agent.id)}
                  className="mt-4 text-xs font-semibold text-cyan-300 hover:text-white disabled:text-slate-500 disabled:cursor-not-allowed"
                >
                  {!isAllowed ? 'Disabled by allowlist' : isSelected ? 'Selected' : 'Select agent'}
                </button>
              </article>
            );
          })}
        </section>

        <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)] gap-4">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Workflow className="w-5 h-5 text-cyan-300 shrink-0" />
                <h2 className="font-bold text-lg">Run an agent workflow</h2>
              </div>
              <span className="text-xs text-slate-400">
                Selected agent: <span className="font-mono text-cyan-300">{agentId}</span>
              </span>
            </div>

            <label className="block text-xs font-semibold text-slate-400">
              OPERATOR ACCESS KEY
              <input
                type="password"
                autoComplete="off"
                value={accessKey}
                onChange={(e) => handleAccessKeyChange(e.target.value)}
                placeholder="Enter the server-configured CLAWOPS_UI_TOKEN"
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none focus:border-cyan-400"
              />
            </label>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">SYNTHETIC READ-ONLY DEMO PROMPTS</div>
              <div className="flex flex-wrap gap-2">
                {SYNTHETIC_DEMO_PROMPTS.map((preset) => {
                  const presetAllowed = !allowedSet || allowedSet.has(preset.agentId);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={busy || !presetAllowed}
                      onClick={() => applyPreset(preset)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {preset.label} <span className="font-mono text-slate-500">({preset.agentId})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block text-xs font-semibold text-slate-400">
              TASK INSTRUCTION
              <textarea
                value={task}
                onChange={(e) => setTask(e.target.value)}
                rows={5}
                maxLength={4000}
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none focus:border-cyan-400"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || !accessKey.trim()}
                onClick={checkStatus}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold hover:bg-slate-800 disabled:opacity-40"
              >
                <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} /> Check Gateway
              </button>
              <button
                type="button"
                disabled={busy || !accessKey.trim() || !task.trim() || !selectedAgentAllowed}
                onClick={runTask}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
              >
                <Play className="w-4 h-4" /> Execute with OpenClaw
              </button>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200 break-words">
                <CircleAlert className="inline w-4 h-4 mr-2 align-text-bottom" />
                {error}
              </div>
            )}

            {result && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2 min-w-0">
                <div className="flex items-center gap-2 text-emerald-300 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> Gateway response received
                </div>
                <p className="text-xs text-slate-300 break-all">
                  Agent: <span className="font-mono">{result.agentId || agentId}</span>
                  {' · '}Request ID: <span className="font-mono">{result.requestId || 'none returned'}</span>
                  {result.model ? ` · Model: ${result.model}` : ''}
                  {result.finishReason ? ` · Finish: ${result.finishReason}` : ''}
                </p>
                <p className="text-xs text-amber-200">
                  Text response only — verify actual tool invocations and outputs in OpenClaw Gateway logs.
                </p>
                <pre className="whitespace-pre-wrap break-words text-sm text-slate-100 font-sans pt-1">
                  {result.text || 'The Gateway returned no text content.'}
                </pre>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-200 text-sm font-semibold">
                  <Video className="w-4 h-4 text-cyan-300 shrink-0" />
                  2–3 minute recording cue sheet
                </div>
                <button
                  type="button"
                  onClick={() => setShowScript((prev) => !prev)}
                  className="text-xs font-semibold text-cyan-300 hover:text-white"
                >
                  {showScript ? 'Hide script' : 'Show script'}
                </button>
              </div>
              {showScript && (
                <ol className="mt-3 space-y-2 text-xs text-slate-300">
                  {RECORDING_CUES.map((cue) => (
                    <li key={cue.time} className="grid sm:grid-cols-[84px_1fr] gap-1 sm:gap-3 border-b border-slate-800/70 pb-2 last:border-b-0 last:pb-0">
                      <span className="font-mono text-cyan-300">{cue.time}</span>
                      <span>
                        <strong className="text-slate-100">{cue.label}:</strong> {cue.note}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <aside className="space-y-4 min-w-0">
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-300 shrink-0" />
                <h2 className="font-bold">Runtime connection</h2>
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <p className={statusMeta.tone}>{statusMeta.label}</p>
                {!status ? (
                  <p className="text-slate-400">
                    Not checked. Enter the operator key and select Check Gateway to retrieve live status.
                  </p>
                ) : (
                  <>
                    <p className="text-slate-400 break-words">{status.message}</p>
                    {status.blocker && (
                      <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-200 break-words">
                        Blocker: {status.blocker}
                      </p>
                    )}
                    {status.model && (
                      <p className="text-slate-300 break-words">
                        Model: <span className="font-mono text-xs">{status.model}</span>
                      </p>
                    )}
                    {Array.isArray(status.allowedAgents) && (
                      <p className="text-xs text-slate-400 break-words">
                        Allowlisted agents:{' '}
                        <span className="font-mono text-slate-200">
                          {status.allowedAgents.length > 0 ? status.allowedAgents.join(', ') : 'none'}
                        </span>
                      </p>
                    )}
                    {status.checkedAt && (
                      <p className="text-xs text-slate-500">Checked: {new Date(status.checkedAt).toLocaleString()}</p>
                    )}
                  </>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5" aria-label="Setup and demo readiness checklist">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cyan-300 shrink-0" />
                <h2 className="font-bold">Demo readiness checklist</h2>
              </div>
              <ul className="mt-3 space-y-2.5 text-xs">
                {readinessItems.map((item) => {
                  const badgeClass =
                    item.state === 'ok'
                      ? 'text-emerald-300'
                      : item.state === 'missing'
                      ? 'text-rose-300'
                      : item.state === 'manual'
                      ? 'text-amber-300'
                      : 'text-slate-400';
                  const badgeText =
                    item.state === 'ok'
                      ? 'OK'
                      : item.state === 'missing'
                      ? 'BLOCKED'
                      : item.state === 'manual'
                      ? 'MANUAL'
                      : 'PENDING';
                  return (
                    <li key={item.label} className="border-b border-slate-800/80 pb-2 last:border-b-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-slate-200 break-all">{item.label}</span>
                        <span className={`font-bold shrink-0 ${badgeClass}`}>{badgeText}</span>
                      </div>
                      <p className="text-slate-400 mt-0.5 break-words">{item.detail}</p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
              <div className="flex items-center gap-2 text-amber-200">
                <LockKeyhole className="w-5 h-5 shrink-0" />
                <h2 className="font-bold">Safety boundary &amp; limits</h2>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-slate-300 list-disc pl-4">
                <li>Gateway credentials remain strictly server-side and are never stored in browser storage.</li>
                <li>Demo scope is read-only; enforce permissions with Gateway agent tool allowlists, not prompts alone.</li>
                <li>Keep the Gateway on private HTTPS ingress; never expose its operator token in the browser or logs.</li>
                <li>Rate limits are in-memory per server instance and do not coordinate across replicas.</li>
                <li>No durable audit log or separate approval service is implemented yet (not production-ready for write, clinical, or financial actions).</li>
                <li>Use synthetic or public repository data only in the competition demo.</li>
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-cyan-300 shrink-0" />
                  <h2 className="font-bold">Server configuration template</h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(ENV_TEMPLATE, () => {
                      setCopiedEnv(true);
                      window.setTimeout(() => setCopiedEnv(false), 1800);
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-cyan-400/60"
                >
                  {copiedEnv ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3 text-cyan-300" />}
                  {copiedEnv ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Set these in Cloud Run Secret Manager or server-side deployment secrets only (never <span className="font-mono">VITE_</span> prefixed or entered here).
              </p>
              <pre className="mt-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs font-mono text-cyan-200 overflow-x-auto">
                {ENV_TEMPLATE}
              </pre>
              <a
                href="https://docs.openclaw.ai/gateway/openai-http-api"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 mt-3 text-sm font-semibold text-cyan-300 hover:text-white"
              >
                OpenClaw API reference <ExternalLink className="w-3 h-3" />
              </a>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
