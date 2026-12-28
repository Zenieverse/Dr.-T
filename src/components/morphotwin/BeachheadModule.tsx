import React, { useState } from 'react';
import { Check, Copy, Download, ShieldAlert, TriangleAlert } from 'lucide-react';
import type {
  BeachheadInputs,
  CompatibilityResult,
  MorphoTwinProfile,
  PerfusionResult,
} from './types';
import { buildBeachheadMarkdown, triggerFileDownload } from './engine';
import { CompatibilityBars } from './Charts';

interface BeachheadModuleProps {
  profile: MorphoTwinProfile;
  compat: CompatibilityResult;
  perfusion: PerfusionResult;
  onUpdateBeachhead: (patch: Partial<BeachheadInputs>) => void;
}

export const BeachheadModule: React.FC<BeachheadModuleProps> = ({
  profile,
  compat,
  perfusion,
  onUpdateBeachhead,
}) => {
  const [copied, setCopied] = useState(false);
  const [showBriefPreview, setShowBriefPreview] = useState(false);
  const b = profile.beachhead;
  const briefMarkdown = buildBeachheadMarkdown(profile, compat, perfusion);

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefMarkdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setShowBriefPreview(true);
    }
  };

  const handleDownloadBrief = () => {
    triggerFileDownload(`${profile.id}-beachhead-brief.md`, briefMarkdown, 'text/markdown;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer: 'Non-clinical research decision support only. Not medical advice or regulatory approval.',
      profileId: profile.id,
      profileName: profile.name,
      beachhead: b,
      compatibility: compat,
      cogsPerConstructUsd: perfusion.cogsPerConstructUsd,
    };
    triggerFileDownload(`${profile.id}-beachhead.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  const statusTone = (status: 'Pass' | 'Caution' | 'Critical' | 'Nominal' | 'Blocked') => {
    if (status === 'Pass' || status === 'Nominal') return 'text-cyan-700 dark:text-cyan-400';
    if (status === 'Caution') return 'text-amber-700 dark:text-amber-400';
    return 'text-red-700 dark:text-red-400';
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Sprint Day 1 Engine · Non-Clinical Gate
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            Beachhead &amp; Compatibility Gate
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Score tissue biology, cell-matrix compatibility, ~200 µm O₂ diffusion reality, and runway risk before committing wet-lab capital.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-cyan-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Brief' : 'Copy 1-Page Brief'}
          </button>
          <button
            type="button"
            onClick={handleDownloadBrief}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export MD
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Overall Gate Score</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {compat.overallScore}
            </span>
            <span className="text-xs font-mono text-slate-500">/100</span>
          </div>
          <div className={`text-xs font-mono mt-1 ${statusTone(compat.riskBand)}`}>{compat.riskBand} band</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Diffusion Gate</div>
          <div className={`mt-1 text-2xl font-mono font-semibold ${statusTone(compat.diffusionGate)}`}>
            {compat.diffusionGate}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {b.targetThicknessUm} µm vs ~200 µm ref
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Runway Risk</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {compat.runwayRiskScore}%
            </span>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {b.runwayMonths} mo cash · ~{compat.estimatedTimeToRevenueMonths} mo path
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Est. Unit COGS</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            ${perfusion.cogsPerConstructUsd.toFixed(0)}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            per construct · batch {profile.perfusion.batchSizeConstructs}
          </div>
        </div>
      </div>

      {/* Main Split: Form + Score/Gates */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form */}
        <div className="xl:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Target Construct &amp; Venture Parameters
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">Target Tissue / Organ</span>
              <input
                type="text"
                value={b.targetTissue}
                onChange={(e) => onUpdateBeachhead({ targetTissue: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">Initial Commercial Wedge</span>
              <input
                type="text"
                value={b.applicationWedge}
                onChange={(e) => onUpdateBeachhead({ applicationWedge: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">Cell Source</span>
              <select
                value={b.cellSource}
                onChange={(e) => onUpdateBeachhead({ cellSource: e.target.value as BeachheadInputs['cellSource'] })}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="primary">Primary Human Cells</option>
                <option value="msc">Adult MSC / Stromal</option>
                <option value="organoid">Organoid / Spheroid Building Blocks</option>
                <option value="autologous_ipsc">Autologous iPSC-Derived</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">Matrix / dECM Chemistry</span>
              <select
                value={b.matrixChemistry}
                onChange={(e) => onUpdateBeachhead({ matrixChemistry: e.target.value as BeachheadInputs['matrixChemistry'] })}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="decm">Decellularized ECM (dECM)</option>
                <option value="gelma_alginate">GelMA / Alginate Blend</option>
                <option value="hybrid_hydrogel">Hybrid Hydrogel (HA / PEGDA / nHA)</option>
                <option value="synthetic_peg">Synthetic PEG / Peptide Matrix</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">4D Stimulus Mechanism</span>
              <select
                value={b.stimulus}
                onChange={(e) => onUpdateBeachhead({ stimulus: e.target.value as BeachheadInputs['stimulus'] })}
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="thermal">Thermal (32–38°C clearing/actuation)</option>
                <option value="swelling_mechanical">Swelling-Mechanical Anisotropy</option>
                <option value="light">Light / Photopatterned Gradient</option>
                <option value="ph">pH-Responsive Ionic Shift</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">Vascularization Architecture</span>
              <select
                value={b.vascularizationPlan}
                onChange={(e) =>
                  onUpdateBeachhead({
                    vascularizationPlan: e.target.value as BeachheadInputs['vascularizationPlan'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="none_diffusion">None (Passive Diffusion Only)</option>
                <option value="sacrificial_channels">Sacrificial / Fugitive Microchannels</option>
                <option value="coaxial_endothelial">Coaxial Endothelialized Network</option>
                <option value="bioreactor_anastomosed">Bioreactor Anastomosed Multi-Inlet</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600 dark:text-slate-400">Regulatory Pathway</span>
              <select
                value={b.regulatoryPath}
                onChange={(e) =>
                  onUpdateBeachhead({ regulatoryPath: e.target.value as BeachheadInputs['regulatoryPath'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="ruo_nams">RUO / Preclinical NAMs Assay</option>
                <option value="de_novo_510k">De Novo / 510(k) Acellular Scaffold</option>
                <option value="bla_combo">BLA / Combination Tissue Product</option>
                <option value="pma_implant">PMA / Permanent Implantable Device</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-400">Thickness (µm)</span>
                <input
                  type="number"
                  min={100}
                  max={8000}
                  step={50}
                  value={b.targetThicknessUm}
                  onChange={(e) => onUpdateBeachhead({ targetThicknessUm: Number(e.target.value) || 200 })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-400">Runway (mo)</span>
                <input
                  type="number"
                  min={3}
                  max={60}
                  step={1}
                  value={b.runwayMonths}
                  onChange={(e) => onUpdateBeachhead({ runwayMonths: Number(e.target.value) || 12 })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={b.teamWetLabReady}
                onChange={(e) => onUpdateBeachhead({ teamWetLabReady: e.target.checked })}
                className="accent-cyan-600"
              />
              In-house wet-lab ready
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={b.hasPerfusionPartner}
                onChange={(e) => onUpdateBeachhead({ hasPerfusionPartner: e.target.checked })}
                className="accent-cyan-600"
              />
              Perfusion core / CRO partner confirmed
            </label>
          </div>
        </div>

        {/* Score Breakdown & Gate Readouts */}
        <div className="xl:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Readiness Decomposition</h3>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">Deterministic model</span>
          </div>
          <CompatibilityBars compat={compat} />

          <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            {compat.keyGates.map((gate) => (
              <div key={gate.label} className="text-xs space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    {gate.status === 'Critical' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    ) : gate.status === 'Caution' ? (
                      <TriangleAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                    )}
                    {gate.label}
                  </span>
                  <span className={`font-mono uppercase text-[10px] ${statusTone(gate.status)}`}>{gate.status}</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 pl-5">{gate.detail}</p>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-mono uppercase text-[10px] text-slate-500 block mb-1">Strategic Recommendation</span>
            {compat.recommendedWedge}
          </div>
        </div>
      </div>

      {/* Wedge Comparison Table */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Staged Wedge Comparison</h3>
          <button
            type="button"
            onClick={() => setShowBriefPreview((v) => !v)}
            className="text-xs font-mono text-cyan-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
          >
            {showBriefPreview ? 'Hide Brief Preview' : 'Preview 1-Page Brief'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-mono uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Commercial Wedge</th>
                <th className="py-2.5 px-4 font-medium">Time to Data</th>
                <th className="py-2.5 px-4 font-medium">Regulatory Burden</th>
                <th className="py-2.5 px-4 font-medium">Diffusion Scope</th>
                <th className="py-2.5 px-5 font-medium text-right">Fit Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {compat.wedgeComparison.map((row) => (
                <tr key={row.name} className={row.recommended ? 'bg-cyan-50/50 dark:bg-cyan-950/20' : ''}>
                  <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100">
                    {row.name}
                    {row.recommended && (
                      <span className="ml-2 text-[10px] font-mono text-cyan-700 dark:text-cyan-400">· Active path</span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums">{row.timeToDataMonths} mo</td>
                  <td className="py-3 px-4">{row.regulatoryBurden}</td>
                  <td className="py-3 px-4 font-mono">{row.diffusionComplexity}</td>
                  <td className="py-3 px-5 font-mono tabular-nums text-right font-semibold">{row.score}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showBriefPreview && (
        <div className="border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 mb-2">1-Page Beachhead Brief (Markdown)</div>
          <pre className="text-xs font-mono whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed">
            {briefMarkdown}
          </pre>
        </div>
      )}
    </div>
  );
};
