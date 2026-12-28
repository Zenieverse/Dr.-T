import React from 'react';
import { Download } from 'lucide-react';
import type { MorphoTwinProfile, PerfusionInputs, PerfusionResult } from './types';
import { triggerFileDownload } from './engine';
import { DiffusionHeatmap } from './Charts';

interface PerfusionTwinModuleProps {
  profile: MorphoTwinProfile;
  perfusion: PerfusionResult;
  onUpdatePerfusion: (patch: Partial<PerfusionInputs>) => void;
}

export const PerfusionTwinModule: React.FC<PerfusionTwinModuleProps> = ({
  profile,
  perfusion,
  onUpdatePerfusion,
}) => {
  const p = profile.perfusion;

  const zoneTone =
    perfusion.zoneStatus === 'Nominal'
      ? 'text-cyan-700 dark:text-cyan-400'
      : perfusion.zoneStatus === 'Caution'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400';

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer: 'Non-clinical research diffusion & unit-economics estimate only.',
      profile: profile.name,
      perfusionInputs: p,
      computed: {
        maxDiffusionRadiusUm: perfusion.maxDiffusionRadiusUm,
        halfSpacingUm: perfusion.halfSpacingUm,
        diffusionMarginUm: perfusion.diffusionMarginUm,
        hypoxicFractionPct: perfusion.hypoxicFractionPct,
        zoneStatus: perfusion.zoneStatus,
        requiredTier: perfusion.requiredTier,
        estimatedShearDynCm2: perfusion.estimatedShearDynCm2,
        cogsPerConstructUsd: perfusion.cogsPerConstructUsd,
        cogsBreakdown: perfusion.cogsBreakdown,
      },
    };
    triggerFileDownload(`${profile.id}-perfusion-twin.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            ~200 µm O₂ Diffusion &amp; Unit Economics
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            Perfusion &amp; Bioreactor Twin
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Evaluate construct thickness vs. embedded channel spacing to identify hypoxic zones, conditioning shear, and per-construct COGS drivers.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Export Twin JSON
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Eff. O₂ Radius</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {perfusion.maxDiffusionRadiusUm} <span className="text-xs font-normal text-slate-500">µm</span>
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1">from ~200 µm baseline</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Diffusion Margin</div>
          <div className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${zoneTone}`}>
            {perfusion.diffusionMarginUm > 0 ? `+${perfusion.diffusionMarginUm}` : perfusion.diffusionMarginUm}{' '}
            <span className="text-xs font-normal">µm</span>
          </div>
          <div className={`text-xs font-mono mt-1 ${zoneTone}`}>
            {perfusion.zoneStatus} · {perfusion.hypoxicFractionPct}% hypoxic
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Lumen Shear</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {perfusion.estimatedShearDynCm2} <span className="text-xs font-normal text-slate-500">dyn/cm²</span>
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1 tabular-nums">{p.targetFlowMlMin} mL/min flow</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Unit COGS</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            ${perfusion.cogsPerConstructUsd.toFixed(2)}
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1 tabular-nums">batch of {p.batchSizeConstructs}</div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Geometry &amp; Bioreactor Inputs</h3>
          <div className="space-y-3.5 text-xs">
            <PerfSlider label="Construct Thickness" value={p.constructThicknessUm} min={200} max={5000} step={50} unit="µm" onChange={(v) => onUpdatePerfusion({ constructThicknessUm: v })} />
            <PerfSlider label="Channel Spacing (Pitch)" value={p.channelSpacingUm} min={200} max={900} step={20} unit="µm" onChange={(v) => onUpdatePerfusion({ channelSpacingUm: v })} />
            <PerfSlider label="Channel Diameter" value={p.channelDiameterUm} min={80} max={450} step={10} unit="µm" onChange={(v) => onUpdatePerfusion({ channelDiameterUm: v })} />
            <PerfSlider label="Metabolic O₂ Factor" value={p.oxygenConsumptionFactor} min={0.5} max={2.2} step={0.05} unit="x" onChange={(v) => onUpdatePerfusion({ oxygenConsumptionFactor: v })} />
            <PerfSlider label="Target Flow Rate" value={p.targetFlowMlMin} min={0.02} max={1.2} step={0.02} unit="mL/min" onChange={(v) => onUpdatePerfusion({ targetFlowMlMin: v })} />
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block space-y-1">
                <span className="text-slate-500">Media (mL)</span>
                <input
                  type="number"
                  min={2}
                  max={200}
                  value={p.mediaVolumeMl}
                  onChange={(e) => onUpdatePerfusion({ mediaVolumeMl: Math.max(2, Number(e.target.value) || 2) })}
                  className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-500">Days</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={p.cultureDays}
                  onChange={(e) => onUpdatePerfusion({ cultureDays: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-500">Batch Size</span>
                <input
                  type="number"
                  min={1}
                  max={192}
                  value={p.batchSizeConstructs}
                  onChange={(e) => onUpdatePerfusion({ batchSizeConstructs: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 space-y-6">
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Cross-Section Oxygen Profile</h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Half-span: {perfusion.halfSpacingUm} µm
              </span>
            </div>
            <DiffusionHeatmap result={perfusion} channelSpacingUm={p.channelSpacingUm} />
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="font-mono uppercase text-[10px] text-slate-500 block">Required Vascularization Tier</span>
                <span className="text-slate-900 dark:text-slate-100 font-medium">{perfusion.requiredTier}</span>
              </div>
              <div>
                <span className="font-mono uppercase text-[10px] text-slate-500 block">Flow &amp; Conditioning Note</span>
                <span className="text-slate-700 dark:text-slate-300">{perfusion.flowRegimeNote}</span>
              </div>
            </div>
          </div>

          {/* COGS Breakdown */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Unit COGS Drivers</h3>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                Total: ${perfusion.cogsPerConstructUsd.toFixed(2)} / construct
              </span>
            </div>
            <div className="space-y-2.5">
              {perfusion.cogsBreakdown.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      ${item.costUsd.toFixed(2)} · {item.sharePct}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800">
                    <div className="h-full bg-cyan-600 dark:bg-cyan-500" style={{ width: `${item.sharePct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PerfSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}

const PerfSlider: React.FC<PerfSliderProps> = ({ label, value, min, max, step, unit, onChange }) => (
  <label className="block space-y-1">
    <div className="flex items-center justify-between">
      <span className="text-slate-600 dark:text-slate-400">{label}</span>
      <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
        {value} {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-cyan-600 cursor-pointer"
    />
  </label>
);
