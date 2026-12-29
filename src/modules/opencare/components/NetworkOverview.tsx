import React from 'react';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Lock,
  Network,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  OPENCARE_AGENTS_DATA,
  OPENCARE_DECLARED_ACTIONS,
  OPENCARE_PARTNER_STANDALONE_PATH,
  OPENCARE_STANDALONE_PATH,
} from '../data/opencareData';
import { OpenCareRuntimeState, OpenCareSubTab } from '../types/opencare';

interface NetworkOverviewProps {
  runtimeState: OpenCareRuntimeState;
  onNavigate: (tab: OpenCareSubTab) => void;
}

export const NetworkOverview: React.FC<NetworkOverviewProps> = ({ runtimeState, onNavigate }) => {
  const approvedCount = runtimeState.consentDecisions.filter((d) => d.decision === 'approved').length;

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Cognizant Open Agentic Web · nsdeploy Protocol
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              One open web. Many trusted agents. Better coordinated care.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Dr. T OpenCare Network exposes 7 specialized care-navigation agents and 9 typed website
              actions through standard <code className="text-xs font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">agent-manifest.json</code>{' '}
              discovery, deterministic non-LLM safety screening, and consent-gated cross-site partner linking.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('coordination')}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
              >
                Start Care Coordination <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href={OPENCARE_STANDALONE_PATH}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
              >
                Open Standalone Agentic Site <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={OPENCARE_PARTNER_STANDALONE_PATH}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Partner Directory (Demo) <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-80 shrink-0">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Specialized Agents</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{OPENCARE_AGENTS_DATA.length}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">1 orchestrator · 6 specialists</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Site Actions</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{OPENCARE_DECLARED_ACTIONS.length}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">2 public bridge reads</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Local Plans Saved</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{runtimeState.plans.length}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Browser-local only</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Partner Approvals</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{approvedCount}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Zero PII transmitted</p>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Flow */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
            <Globe className="h-4 w-4 text-teal-700" />
            Public CORS Discovery
          </div>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Both <code className="font-mono bg-slate-100 px-1 rounded">/opencare/</code> and{' '}
            <code className="font-mono bg-slate-100 px-1 rounded">/opencare-partner/</code> publish
            manifest, network JSON, links, and <code className="font-mono bg-slate-100 px-1 rounded">.well-known/nsdeploy*.json</code>{' '}
            files validated by the official <code className="font-mono bg-slate-100 px-1 rounded">build_network.mjs</code> compiler.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
          >
            Inspect live discovery <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Deterministic Safety Boundaries
          </div>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Emergency and urgent symptom screening runs in pure deterministic code outside autonomous
            LLM authority. Non-diagnostic notices remain explicit on every plan and directory check.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('agents')}
            className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
          >
            Explore 7 agents <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
            <Lock className="h-4 w-4 text-indigo-700" />
            Explicit Consent & Local BYOK
          </div>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Personal identifiers are rejected before storage or partner calls. Visitors review exact
            fields before approving external directories, and any API key stays strictly inside the browser.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('consent')}
            className="mt-3 text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
          >
            Open Trust & Consent <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </section>

      {/* Honest Boundaries Notice */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-amber-950 space-y-1">
          <p className="font-bold">Transparency & Clinical Boundary Notice</p>
          <p>
            Dr. T OpenCare Network is a non-diagnostic care-navigation coordination system built for
            the Cognizant Open Agentic Web Challenge 2027. The linked{' '}
            <strong>OpenCare Partner Directory (Demo)</strong> contains synthetic fixtures only and is
            not a real healthcare provider. For emergencies, contact local emergency services immediately
            (e.g., 911 US/Canada, 115 Vietnam, 112 EU/UK).
          </p>
        </div>
      </section>

      {/* Action Manifest Summary */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-teal-700" />
            <h3 className="text-sm font-bold text-slate-900">Declared Website Actions (manifest.actions.agentTools)</h3>
          </div>
          <span className="text-xs text-slate-500">Closed peer policy · Allow-listed origin only</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">Action Name</th>
                <th className="py-2 pr-4 font-semibold">Effect</th>
                <th className="py-2 pr-4 font-semibold">Bridge Exposed</th>
                <th className="py-2 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OPENCARE_DECLARED_ACTIONS.map((action) => (
                <tr key={action.name}>
                  <td className="py-2.5 pr-4 font-mono text-slate-900">{action.name}</td>
                  <td className="py-2.5 pr-4 text-slate-700 capitalize">{action.effect}</td>
                  <td className="py-2.5 pr-4 text-slate-700">{action.bridgeShared ? 'Yes (public non-PII)' : 'No'}</td>
                  <td className="py-2.5 text-slate-600">{action.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
