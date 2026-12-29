import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, ShieldAlert, Trash2, XCircle } from 'lucide-react';
import { BYOK_PROVIDER_PRESETS } from '../data/opencareData';
import {
  clearOpenCareByokConfig,
  loadOpenCareByokConfig,
  saveOpenCareByokConfig,
  testByokConnection,
} from '../services/opencareClient';
import { OpenCareByokConfig, OpenCareByokProviderPreset } from '../types/opencare';

export const ModelSettings: React.FC = () => {
  const [config, setConfig] = useState<OpenCareByokConfig>(() => loadOpenCareByokConfig());
  const [testing, setTesting] = useState<boolean>(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const activePreset =
    BYOK_PROVIDER_PRESETS.find((p) => p.id === config.providerId) || BYOK_PROVIDER_PRESETS[0];

  const handleSelectPreset = (id: OpenCareByokProviderPreset['id']) => {
    const preset = BYOK_PROVIDER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setConfig((prev) => ({
      ...prev,
      providerId: id,
      baseUrl: id === 'custom' ? prev.baseUrl : preset.baseUrl,
      model: id === 'custom' ? prev.model : preset.defaultModel,
    }));
    setStatus(null);
  };

  const handleSave = () => {
    saveOpenCareByokConfig(config);
    setConfig(loadOpenCareByokConfig());
    setStatus({ ok: true, text: 'Saved locally in this browser (localStorage). Never sent to Dr. T servers.' });
  };

  const handleTest = async () => {
    setTesting(true);
    setStatus(null);
    const res = await testByokConnection(config);
    setTesting(false);
    setStatus({ ok: res.ok, text: res.message });
  };

  const handleClear = () => {
    clearOpenCareByokConfig();
    setConfig(loadOpenCareByokConfig());
    setStatus({ ok: true, text: 'Stored browser credentials deleted.' });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-teal-700" />
            Visitor Bring-Your-Own-Key (BYOK) Settings
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Configure an OpenAI-compatible router (default: Otari US matching{' '}
            <code className="font-mono bg-slate-100 px-1 rounded">agent-manifest.json</code>) for the
            standalone agentic runtime. Keys are stored exclusively in this browser and are never
            transmitted to Dr. T servers or embedded in published assets.
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>Optional for exploration:</strong> Deterministic Safety Sentinel checks, local
            care-navigation plans, consent gating, and live CORS manifest discovery work with zero API key.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="byok-provider" className="block text-xs font-semibold text-slate-700 mb-1">
              Provider Preset
            </label>
            <select
              id="byok-provider"
              value={config.providerId}
              onChange={(e) => handleSelectPreset(e.target.value as OpenCareByokProviderPreset['id'])}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
            >
              {BYOK_PROVIDER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-slate-500">{activePreset.corsNote}</p>
          </div>

          <div>
            <label htmlFor="byok-model" className="block text-xs font-semibold text-slate-700 mb-1">
              Model ID
            </label>
            <input
              id="byok-model"
              type="text"
              value={config.model}
              onChange={(e) => setConfig((prev) => ({ ...prev, model: e.target.value }))}
              placeholder="alibaba/qwen3.8-flash"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="byok-base-url" className="block text-xs font-semibold text-slate-700 mb-1">
              Router Base URL
            </label>
            <input
              id="byok-base-url"
              type="url"
              value={config.baseUrl}
              onChange={(e) => setConfig((prev) => ({ ...prev, baseUrl: e.target.value }))}
              placeholder="https://api.otari.ai/api/v1"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="byok-key" className="block text-xs font-semibold text-slate-700 mb-1">
              API Key (stored strictly in localStorage)
            </label>
            <input
              id="byok-key"
              type="password"
              autoComplete="off"
              value={config.apiKey}
              onChange={(e) => setConfig((prev) => ({ ...prev, apiKey: e.target.value }))}
              placeholder={activePreset.keyHint}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Save Locally
          </button>
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Test Connection
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete Saved Key
          </button>
        </div>

        {status && (
          <div
            className={`rounded-xl border p-3.5 text-xs flex items-start gap-2 ${
              status.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {status.ok ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
            )}
            <span>{status.text}</span>
          </div>
        )}
      </section>
    </div>
  );
};
