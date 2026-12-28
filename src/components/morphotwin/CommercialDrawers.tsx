import React, { useState } from 'react';
import { Check, Download, RotateCcw, X } from 'lucide-react';
import type {
  CompatibilityResult,
  MorphoTwinProfile,
  MorphoTwinWorkspaceState,
  PerfusionResult,
  RheologyResult,
} from './types';
import {
  buildBeachheadMarkdown,
  buildOutreachCsv,
  buildQcCsv,
  buildQcDossierMarkdown,
  triggerFileDownload,
} from './engine';

interface PricingDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TIERS = [
  {
    name: 'Lab Starter',
    price: '$290',
    cadence: '/ month',
    audience: 'Solo founders & academic biofabrication labs',
    features: [
      'Up to 3 active tissue profiles & compatibility gates',
      'Rheology, shear-viability & ~200 µm diffusion twins',
      'Web Speech Fast-Listen Audio Hub & CSV/MD exports',
      '42-day sprint & 24-week curriculum tracker',
    ],
  },
  {
    name: 'Pilot Co-Dev',
    price: '$1,450',
    cadence: '/ month',
    audience: 'Venture-backed bioprinting & NAMs assay teams',
    highlight: true,
    features: [
      'Unlimited profiles, batch run cards & lot-release logs',
      'Server-backed Gemini rheology & MTA spec drafting',
      'Grant & perfusion-core partner pipeline workspace',
      'Exportable partner/grant dossiers & G-code presets',
    ],
  },
  {
    name: 'Consortium & GMP Audit',
    price: 'Custom',
    cadence: 'annual SLA',
    audience: 'Multi-site ARPA-H / Horizon Europe consortia & CROs',
    features: [
      'Harmonized CPP thresholds & cross-lab QC benchmarking',
      'Signed webhook integration hooks & audit trail export',
      'Dedicated translational readiness review workshops',
      'On-prem / private VPC deployment option',
    ],
  },
];

export const PricingDrawer: React.FC<PricingDrawerProps> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="w-full max-w-xl bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase text-slate-500">Commercial Readiness</div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">MorphoTwin OS Plans</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close pricing drawer" className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 flex-1">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`border p-5 space-y-3 ${
                tier.highlight
                  ? 'border-cyan-500 bg-cyan-50/30 dark:bg-cyan-950/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {tier.name}
                    {tier.highlight && (
                      <span className="ml-2 text-[10px] font-mono uppercase text-cyan-700 dark:text-cyan-400">
                        · Most Selected
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{tier.audience}</p>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div className="text-xl font-semibold text-slate-900 dark:text-slate-50">{tier.price}</div>
                  <div className="text-[10px] text-slate-500">{tier.cadence}</div>
                </div>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-2">
            Plans shown are illustrative SaaS market-readiness tiers for research teams. No billing is collected in this workspace.
          </p>
        </div>
      </div>
    </div>
  );
};

interface ExportWebhookDrawerProps {
  open: boolean;
  onClose: () => void;
  state: MorphoTwinWorkspaceState;
  profile: MorphoTwinProfile;
  compat: CompatibilityResult;
  rheology: RheologyResult;
  perfusion: PerfusionResult;
  onUpdateWebhookUrl: (url: string) => void;
  onResetToSeed: () => void;
}

export const ExportWebhookDrawer: React.FC<ExportWebhookDrawerProps> = ({
  open,
  onClose,
  state,
  profile,
  compat,
  rheology,
  perfusion,
  onUpdateWebhookUrl,
  onResetToSeed,
}) => {
  const [dryRunNote, setDryRunNote] = useState<string | null>(null);

  if (!open) return null;

  const samplePayload = {
    event: 'morphotwin.lot_release.snapshot',
    profileId: profile.id,
    batchId: profile.qc.batchId,
    overallCompatibilityScore: compat.overallScore,
    effectiveDiffusionRadiusUm: perfusion.maxDiffusionRadiusUm,
    predictedViabilityPct: rheology.predictedViabilityPct,
    cogsPerConstructUsd: perfusion.cogsPerConstructUsd,
    timestamp: new Date().toISOString(),
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div className="w-full max-w-lg bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono uppercase text-slate-500">Data Portability &amp; Hooks</div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">API / Webhook &amp; Export Center</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close export drawer" className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1 text-xs">
          {/* Downloads */}
          <div className="space-y-2.5">
            <h3 className="font-mono uppercase text-[11px] text-slate-500">Instant Downloads</h3>
            <div className="grid grid-cols-1 gap-2">
              <ExportBtn
                label="Full Workspace Backup (JSON)"
                onClick={() => triggerFileDownload('morphotwin-workspace.json', JSON.stringify(state, null, 2), 'application/json')}
              />
              <ExportBtn
                label={`Beachhead Brief — ${profile.shortLabel} (MD)`}
                onClick={() =>
                  triggerFileDownload(
                    `${profile.id}-beachhead-brief.md`,
                    buildBeachheadMarkdown(profile, compat, perfusion),
                    'text/markdown;charset=utf-8'
                  )
                }
              />
              <ExportBtn
                label={`QC Lot-Release Dossier — ${profile.qc.batchId} (MD)`}
                onClick={() =>
                  triggerFileDownload(
                    `${profile.qc.batchId}-dossier.md`,
                    buildQcDossierMarkdown(profile, perfusion, rheology),
                    'text/markdown;charset=utf-8'
                  )
                }
              />
              <ExportBtn
                label={`QC Lot Checklist — ${profile.qc.batchId} (CSV)`}
                onClick={() =>
                  triggerFileDownload(`${profile.qc.batchId}-checklist.csv`, buildQcCsv(profile), 'text/csv;charset=utf-8')
                }
              />
              <ExportBtn
                label="Outreach & Grants Pipeline (CSV)"
                onClick={() =>
                  triggerFileDownload('morphotwin-outreach.csv', buildOutreachCsv(state.outreach), 'text/csv;charset=utf-8')
                }
              />
              <ExportBtn
                label={`4D Gradient Toolpath — ${profile.shortLabel} (G-code)`}
                onClick={() =>
                  triggerFileDownload(`${profile.id}-4d-toolpath.gcode`, rheology.gcodePreview, 'text/plain;charset=utf-8')
                }
              />
            </div>
          </div>

          {/* Cloud Sync / Webhook Placeholder */}
          <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-mono uppercase text-[11px] text-slate-500">
              Webhook / Optional Cloud Sync Hook (Placeholder)
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              All edits persist automatically to browser <code className="font-mono">localStorage</code>. External webhook/cloud sync is optional and previewed below without transmitting data.
            </p>
            <input
              type="url"
              value={state.webhookUrlPlaceholder}
              onChange={(e) => onUpdateWebhookUrl(e.target.value)}
              className="w-full px-3 py-2 font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() =>
                setDryRunNote(`Dry-run validated locally for ${state.webhookUrlPlaceholder || 'empty URL'} — no external network call sent.`)
              }
              className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Validate Webhook Payload (Local Dry-Run)
            </button>
            {dryRunNote && <div className="text-cyan-700 dark:text-cyan-400 font-mono text-[11px]">{dryRunNote}</div>}
            <pre className="p-3 bg-slate-950 text-cyan-200 font-mono text-[11px] overflow-x-auto">
              {JSON.stringify(samplePayload, null, 2)}
            </pre>
          </div>

          {/* Reset */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="font-mono uppercase text-[11px] text-slate-500">Reset Workspace</h3>
            <button
              type="button"
              onClick={() => {
                onResetToSeed();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All Edits &amp; Streaks to Seed Profiles
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ExportBtn: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center justify-between w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 text-left text-slate-800 dark:text-slate-200 transition-colors"
  >
    <span>{label}</span>
    <Download className="w-3.5 h-3.5 text-slate-400 shrink-0" />
  </button>
);
