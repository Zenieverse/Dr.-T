import React, { useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  LockKeyhole,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';

type GatewayStatus = {
  configured: boolean;
  reachable: boolean;
  model?: string;
  allowedAgents?: string[];
  message: string;
  checkedAt?: string;
};

type RunResult = {
  success: boolean;
  agentId?: string;
  text?: string;
  error?: string;
  requestId?: string | null;
  model?: string | null;
  finishReason?: string | null;
  toolExecutionVerified?: boolean;
};

const AGENTS = [
  { id: 'main', name: 'Orchestrator', role: 'Breaks down scoped read-only reviews and briefs', icon: '🧭' },
  { id: 'research', name: 'Research', role: 'Collects sources and produces evidence-backed briefs', icon: '🔎' },
  { id: 'builder', name: 'Builder', role: 'Plans scoped repository changes (read-only in demo)', icon: '🛠️' },
  { id: 'qa', name: 'Quality Assurance', role: 'Reviews checks and reports reproducible findings', icon: '🧪' },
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

  const headers = () => ({ 'Content-Type': 'application/json', 'X-ClawOps-Key': accessKey.trim() });

  const allowedSet = status?.allowedAgents ? new Set(status.allowedAgents) : null;
  const selectedAgentAllowed = !allowedSet || allowedSet.has(agentId);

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
    try {
      const response = await fetch('/api/clawops/status', { headers: headers() });
      const data = await response.json();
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
        if (response.status === 503) {
          setStatus((current) => ({
            configured: false,
            reachable: false,
            allowedAgents: current?.allowedAgents,
            message: data.error || 'OpenClaw Gateway is not configured.',
            checkedAt: new Date().toISOString(),
          }));
        } else if (response.status === 502 || response.status === 504) {
          setStatus((current) =>
            current
              ? {
                  ...current,
                  reachable: false,
                  message: data.error || 'Gateway could not be reached.',
                  checkedAt: new Date().toISOString(),
                }
              : current
          );
        }
        throw new Error(data.error || `Agent run failed (${response.status})`);
      }
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OpenClaw run failed.');
    } finally {
      setBusy(false);
    }
  }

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
          <div className="inline-flex items-center gap-2 self-start lg:self-auto border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200 rounded-lg">
            <ShieldCheck className="w-4 h-4 shrink-0" /> Read-only demo · least privilege
          </div>
        </header>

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
          </section>

          <aside className="space-y-4 min-w-0">
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-300 shrink-0" />
                <h2 className="font-bold">Runtime connection</h2>
              </div>
              {!status ? (
                <p className="text-sm text-slate-400 mt-3">
                  Not checked. Enter the operator key and select Check Gateway to retrieve live status.
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-sm">
                  <p
                    className={
                      !status.configured
                        ? 'text-amber-300 font-semibold'
                        : status.reachable
                        ? 'text-emerald-300 font-semibold'
                        : 'text-rose-300 font-semibold'
                    }
                  >
                    {!status.configured
                      ? '● Gateway not configured'
                      : status.reachable
                      ? '● Gateway reachable'
                      : '● Gateway unreachable'}
                  </p>
                  <p className="text-slate-400 break-words">{status.message}</p>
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
                </div>
              )}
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
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-300 shrink-0" />
                <h2 className="font-bold">Setup documentation</h2>
              </div>
              <p className="text-sm text-slate-400 mt-2">
                Configure CLAWOPS_UI_TOKEN, OPENCLAW_GATEWAY_URL, OPENCLAW_GATEWAY_TOKEN, and optionally CLAWOPS_ALLOWED_AGENTS in server-side deployment secrets.
              </p>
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
