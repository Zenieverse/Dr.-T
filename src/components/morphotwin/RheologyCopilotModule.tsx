import React, { useState } from 'react';
import { Download, Loader2, Sparkles, TriangleAlert } from 'lucide-react';
import type {
  CompatibilityResult,
  CopilotResponse,
  MorphoTwinProfile,
  PerfusionResult,
  PrintModality,
  RheologyInputs,
  RheologyResult,
} from './types';
import { buildLocalCopilotFallback, triggerFileDownload } from './engine';
import { ShearCurveChart } from './Charts';

interface RheologyCopilotModuleProps {
  profile: MorphoTwinProfile;
  rheology: RheologyResult;
  perfusion: PerfusionResult;
  compat: CompatibilityResult;
  geminiConfigured: boolean | null;
  onUpdateRheology: (patch: Partial<RheologyInputs>) => void;
  onUpdateCustomPrompt: (value: string) => void;
}

export const RheologyCopilotModule: React.FC<RheologyCopilotModuleProps> = ({
  profile,
  rheology,
  perfusion,
  compat,
  geminiConfigured,
  onUpdateRheology,
  onUpdateCustomPrompt,
}) => {
  const [subTab, setSubTab] = useState<'simulator' | 'gcode' | 'copilot'>('simulator');
  const [copilotTask, setCopilotTask] = useState<'rheology_critique' | 'mta_spec'>('rheology_critique');
  const [loading, setLoading] = useState(false);
  const [copilotResult, setCopilotResult] = useState<CopilotResponse | null>(null);

  const r = profile.rheology;

  const bandTone =
    rheology.viabilityRiskBand === 'Nominal'
      ? 'text-cyan-700 dark:text-cyan-400'
      : rheology.viabilityRiskBand === 'Caution'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400';

  const handleDownloadGcode = () => {
    triggerFileDownload(`${profile.id}-4d-toolpath.gcode`, rheology.gcodePreview, 'text/plain;charset=utf-8');
  };

  const handleDownloadRecipeJson = () => {
    const recipe = {
      exportedAt: new Date().toISOString(),
      profile: profile.name,
      disclaimer: 'Non-clinical research recipe card only.',
      rheologyInputs: r,
      computedMetrics: {
        wallShearRateS1: rheology.wallShearRateS1,
        wallShearStressPa: rheology.wallShearStressPa,
        predictedViabilityPct: rheology.predictedViabilityPct,
        viabilityRiskBand: rheology.viabilityRiskBand,
        shapeFidelityScore: rheology.shapeFidelityScore,
        crosslinkWindowStatus: rheology.crosslinkWindowStatus,
        morphingDeflectionDeg: rheology.morphingDeflectionDeg,
      },
    };
    triggerFileDownload(`${profile.id}-recipe-card.json`, JSON.stringify(recipe, null, 2), 'application/json');
  };

  const runCopilot = async (taskOverride?: 'rheology_critique' | 'mta_spec') => {
    const task = taskOverride || copilotTask;
    setCopilotTask(task);
    setSubTab('copilot');
    setLoading(true);

    const metricsSummary = [
      `Modality: ${r.modality}, Viscosity: ${r.viscosityMpaS} mPa·s, n=${r.shearThinningN}, Yield: ${r.yieldStressPa} Pa`,
      `Nozzle: ${r.nozzleDiameterUm} µm, Pressure: ${r.pressureKpa} kPa, Speed: ${r.printSpeedMmS} mm/s`,
      `Wall shear: ${rheology.wallShearStressPa} Pa (${rheology.wallShearRateS1} s^-1), Viability: ${rheology.predictedViabilityPct}% (${rheology.viabilityRiskBand})`,
      `Crosslink: ${r.crosslinkDoseMjCm2} mJ/cm² (${rheology.crosslinkWindowStatus}), Swelling: ${r.swellingRatio}x, Bend: ${rheology.morphingDeflectionDeg}°`,
      `O2 diffusion radius: ${perfusion.maxDiffusionRadiusUm} µm vs ${profile.perfusion.channelSpacingUm} µm spacing (${perfusion.hypoxicFractionPct}% hypoxic)`,
    ].join('\n');

    try {
      const resp = await fetch('/api/morphotwin/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task,
          profileName: profile.name,
          prompt: profile.customCopilotPrompt,
          metricsSummary,
          contextSummary: `${profile.tagline}. Wedge: ${profile.beachhead.applicationWedge}. Cell source: ${profile.beachhead.cellSource}. Matrix: ${profile.beachhead.matrixChemistry}.`,
        }),
      });
      const data = await resp.json();

      if (resp.ok && data?.ok && data?.text) {
        setCopilotResult({
          ok: true,
          mode: 'gemini',
          model: data.model || 'gemini-helium',
          text: data.text,
          generatedAt: data.generatedAt || new Date().toISOString(),
        });
      } else {
        const fallback = buildLocalCopilotFallback(task, profile, rheology, perfusion, compat);
        setCopilotResult({
          ok: true,
          mode: 'local_fallback',
          model: null,
          text: fallback,
          bannerMessage:
            data?.error || 'Server Gemini key is not configured. Showing deterministic local biofabrication analysis.',
          generatedAt: new Date().toISOString(),
        });
      }
    } catch {
      const fallback = buildLocalCopilotFallback(task, profile, rheology, perfusion, compat);
      setCopilotResult({
        ok: true,
        mode: 'local_fallback',
        model: null,
        text: fallback,
        bannerMessage: 'Copilot endpoint unavailable. Showing deterministic local biofabrication analysis.',
        generatedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Power-Law Fluid &amp; 4D Gradient Engine
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            AI Rheology &amp; 4D Morphing Copilot
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Estimate wall shear stress, acute viability risk, and swelling-driven actuation before loading cells into cartridges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadGcode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            G-code
          </button>
          <button
            type="button"
            onClick={handleDownloadRecipeJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Recipe JSON
          </button>
          <button
            type="button"
            onClick={() => runCopilot('rheology_critique')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Run Critique
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        {(
          [
            ['simulator', 'Rheology Simulator'],
            ['gcode', 'G-code & 4D Toolpath'],
            ['copilot', 'AI Copilot & MTA Spec'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              subTab === id
                ? 'border-cyan-500 text-slate-900 dark:text-slate-50'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Wall Shear Stress</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {rheology.wallShearStressPa} <span className="text-xs font-normal text-slate-500">Pa</span>
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1 tabular-nums">{rheology.wallShearRateS1} s⁻¹ rate</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Viability Estimate</div>
          <div className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${bandTone}`}>
            {rheology.predictedViabilityPct}%
          </div>
          <div className={`text-xs font-mono mt-1 ${bandTone}`}>{rheology.viabilityRiskBand} risk band</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Shape Fidelity</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {rheology.shapeFidelityScore} <span className="text-xs font-normal text-slate-500">/100</span>
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1">Cure: {rheology.crosslinkWindowStatus}</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">4D Deflection</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {rheology.morphingDeflectionDeg}°
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1 truncate">{r.actuationWindowLabel}</div>
        </div>
      </div>

      {subTab === 'simulator' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Bioink &amp; Printer Parameters</h3>
              <div className="flex border border-slate-200 dark:border-slate-700 text-[11px] font-mono">
                {(
                  [
                    ['extrusion', 'Extrusion'],
                    ['support_bath', 'Support Bath'],
                    ['dlp', 'DLP'],
                  ] as [PrintModality, string][]
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateRheology({ modality: m })}
                    className={`px-2.5 py-1 whitespace-nowrap ${
                      r.modality === m
                        ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <SliderField
                label="Viscosity (1 s⁻¹)"
                value={r.viscosityMpaS}
                min={100}
                max={6000}
                step={50}
                unit="mPa·s"
                onChange={(v) => onUpdateRheology({ viscosityMpaS: v })}
              />
              <SliderField
                label="Shear-Thinning (n)"
                value={r.shearThinningN}
                min={0.15}
                max={0.95}
                step={0.01}
                unit=""
                onChange={(v) => onUpdateRheology({ shearThinningN: v })}
              />
              <SliderField
                label="Yield Stress"
                value={r.yieldStressPa}
                min={5}
                max={180}
                step={1}
                unit="Pa"
                onChange={(v) => onUpdateRheology({ yieldStressPa: v })}
              />
              <SliderField
                label="Nozzle Diameter"
                value={r.nozzleDiameterUm}
                min={100}
                max={840}
                step={10}
                unit="µm"
                onChange={(v) => onUpdateRheology({ nozzleDiameterUm: v })}
              />
              <SliderField
                label="Dispensing Pressure"
                value={r.pressureKpa}
                min={15}
                max={280}
                step={5}
                unit="kPa"
                onChange={(v) => onUpdateRheology({ pressureKpa: v })}
              />
              <SliderField
                label="Crosslink Dose"
                value={r.crosslinkDoseMjCm2}
                min={20}
                max={420}
                step={5}
                unit="mJ/cm²"
                onChange={(v) => onUpdateRheology({ crosslinkDoseMjCm2: v })}
              />
              <SliderField
                label="Swelling Ratio"
                value={r.swellingRatio}
                min={1.0}
                max={2.1}
                step={0.02}
                unit="x"
                onChange={(v) => onUpdateRheology({ swellingRatio: v })}
              />
              <label className="block space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Actuation Window</span>
                <input
                  type="text"
                  value={r.actuationWindowLabel}
                  onChange={(e) => onUpdateRheology({ actuationWindowLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </label>
            </div>
          </div>

          <div className="xl:col-span-6 space-y-4">
            <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Shear vs. Predicted Viability</h3>
                <span className="text-[11px] font-mono text-slate-500">Pressure sweep 30–270 kPa</span>
              </div>
              <ShearCurveChart
                points={rheology.curvePoints}
                activePressureKpa={r.pressureKpa}
                activeViabilityPct={rheology.predictedViabilityPct}
              />
            </div>

            <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-2">
              <h3 className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400">Print-Fidelity &amp; Risk Warnings</h3>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {rheology.warnings.map((w, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <TriangleAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {subTab === 'gcode' && (
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">4D Gradient Toolpath Preview</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Layer-by-layer extrusion multiplier scaled by swelling ratio ({r.swellingRatio}x) across {r.numLayers} layers.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                Layers
                <input
                  type="number"
                  min={2}
                  max={40}
                  value={r.numLayers}
                  onChange={(e) => onUpdateRheology({ numLayers: Math.max(2, Number(e.target.value) || 2) })}
                  className="w-16 px-2 py-1 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </label>
              <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                Speed (mm/s)
                <input
                  type="number"
                  min={1}
                  max={30}
                  step={0.5}
                  value={r.printSpeedMmS}
                  onChange={(e) => onUpdateRheology({ printSpeedMmS: Math.max(1, Number(e.target.value) || 5) })}
                  className="w-16 px-2 py-1 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </label>
            </div>
          </div>
          <pre className="p-4 bg-slate-950 text-cyan-200 font-mono text-xs overflow-x-auto leading-relaxed max-h-[380px]">
            {rheology.gcodePreview}
          </pre>
        </div>
      )}

      {subTab === 'copilot' && (
        <div className="space-y-4">
          {geminiConfigured === false && (
            <div className="border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Live Gemini API key is not configured on this server. Copilot actions automatically return a labeled deterministic local analysis fallback.
              </span>
            </div>
          )}

          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Formulation &amp; MTA Spec Copilot</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => runCopilot('rheology_critique')}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 disabled:opacity-60 whitespace-nowrap"
                >
                  Critique Formulation
                </button>
                <button
                  type="button"
                  onClick={() => runCopilot('mta_spec')}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                >
                  Draft MTA / Benchmark Spec
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={profile.customCopilotPrompt}
              onChange={(e) => onUpdateCustomPrompt(e.target.value)}
              placeholder="Ask about shear-thinning balance, photoinitiator toxicity, or perfusion benchmark milestones..."
              className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            />

            {loading && (
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 py-4">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-600" />
                Evaluating {copilotTask.replace('_', ' ')} for {profile.shortLabel}...
              </div>
            )}

            {copilotResult && !loading && (
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                {copilotResult.bannerMessage && (
                  <div className="border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                    {copilotResult.bannerMessage}
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span>
                    Source: {copilotResult.mode === 'gemini' ? `Live Gemini (${copilotResult.model})` : 'Deterministic local fallback'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      triggerFileDownload(
                        `${profile.id}-${copilotTask}.md`,
                        copilotResult.text,
                        'text/markdown;charset=utf-8'
                      )
                    }
                    className="text-cyan-700 dark:text-cyan-400 hover:underline"
                  >
                    Download Markdown
                  </button>
                </div>
                <pre className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed">
                  {copilotResult.text}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({ label, value, min, max, step, unit, onChange }) => (
  <label className="block space-y-1.5">
    <div className="flex items-center justify-between">
      <span className="text-slate-600 dark:text-slate-400">{label}</span>
      <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-medium">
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
