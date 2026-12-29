import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Globe, Loader2, Search, ShieldCheck } from 'lucide-react';
import { OPENCARE_PARTNER_STANDALONE_PATH, OPENCARE_PAGES_ORIGIN, OPENCARE_PAGES_PARTNER_URL, OPENCARE_PUBLIC_ORIGIN } from '../data/opencareData';
import { discoverOpenWebPartner } from '../services/opencareClient';
import { DiscoveredPartnerSummary } from '../types/opencare';

interface OpenWebDiscoveryProps {
  lastPartner: DiscoveredPartnerSummary | null;
  onPartnerValidated: (partner: DiscoveredPartnerSummary) => void;
  onRequestConsentForPartner: (origin: string, brand: string) => void;
}

export const OpenWebDiscovery: React.FC<OpenWebDiscoveryProps> = ({
  lastPartner,
  onPartnerValidated,
  onRequestConsentForPartner,
}) => {
  const defaultLocalPartner =
    typeof window !== 'undefined'
      ? `${window.location.origin}${OPENCARE_PARTNER_STANDALONE_PATH}`
      : `${OPENCARE_PUBLIC_ORIGIN}${OPENCARE_PARTNER_STANDALONE_PATH}`;

  const [urlInput, setUrlInput] = useState<string>(defaultLocalPartner);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiscoveredPartnerSummary | null>(lastPartner);

  const runDiscovery = async (target?: string) => {
    const url = (target ?? urlInput).trim();
    setLoading(true);
    setError(null);
    const res = await discoverOpenWebPartner(url);
    setLoading(false);
    if (!res.ok) {
      setError(res.reason);
      return;
    }
    setResult(res.partner);
    onPartnerValidated(res.partner);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Globe className="h-4 w-4 text-teal-700" />
            Open Web Agent Discovery (Live CORS Fetch)
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Enter any <code className="font-mono bg-slate-100 px-1 rounded">nsdeploy</code> agentic
            site URL to fetch and validate its <code className="font-mono bg-slate-100 px-1 rounded">agent-manifest.json</code>{' '}
            and network definition directly from your browser over CORS. Failures are reported honestly.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runDiscovery();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.org/agent-manifest.json"
            aria-label="Partner agentic site URL"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-hidden focus:ring-2 focus:ring-teal-700/20"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Validate Manifest
          </button>
        </form>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const localSelf =
                typeof window !== 'undefined'
                  ? `${window.location.origin}/opencare/`
                  : `${OPENCARE_PUBLIC_ORIGIN}/opencare/`;
              setUrlInput(localSelf);
              runDiscovery(localSelf);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            Probe /opencare/ (Self)
          </button>
          <button
            type="button"
            onClick={() => {
              setUrlInput(defaultLocalPartner);
              runDiscovery(defaultLocalPartner);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            Probe /opencare-partner/ (Demo Partner)
          </button>
          <button
            type="button"
            onClick={() => {
              setUrlInput(OPENCARE_PAGES_PARTNER_URL);
              runDiscovery(OPENCARE_PAGES_PARTNER_URL);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            Probe GitHub Pages Partner (Demo)
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5 text-xs text-rose-900">
            <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Discovery Validation Failed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}
      </section>

      {result && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-base font-bold text-slate-900">{result.brand}</h4>
                <p className="text-xs text-slate-500 font-mono break-all mt-0.5">{result.manifestUrl}</p>
                {result.description && (
                  <p className="text-xs text-slate-600 mt-1.5">{result.description}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRequestConsentForPartner(result.origin, result.brand)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 shrink-0"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Review Consent Gate
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-slate-500">Network Name</p>
              <p className="mt-1 font-mono font-bold text-slate-900">{result.networkName}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-slate-500">Agents Found</p>
              <p className="mt-1 font-bold text-slate-900">
                {result.networkReachable ? result.agentCount : 'Unreachable'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-slate-500">Declared Actions</p>
              <p className="mt-1 font-bold text-slate-900">{result.declaredActions.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-slate-500">Action Bridge</p>
              <p className="mt-1 font-bold text-slate-900">{result.hasBridge ? 'Present' : 'Not declared'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-bold text-slate-800 mb-2">Discovered Agent IDs</p>
              {result.agentNames.length > 0 ? (
                <ul className="space-y-1">
                  {result.agentNames.map((name) => (
                    <li key={name} className="font-mono bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800">
                      {name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">Network JSON could not be read over CORS.</p>
              )}
            </div>
            <div>
              <p className="font-bold text-slate-800 mb-2">Declared Actions</p>
              {result.declaredActions.length > 0 ? (
                <ul className="space-y-1">
                  {result.declaredActions.map((act) => (
                    <li key={act} className="font-mono bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800">
                      {act}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">No actions listed in manifest.actions.agentTools.</p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
