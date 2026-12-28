import React from 'react';
import type { CompatibilityResult, PerfusionResult, RheologyResult } from './types';

interface ShearCurveChartProps {
  points: RheologyResult['curvePoints'];
  activePressureKpa: number;
  activeViabilityPct: number;
}

export const ShearCurveChart: React.FC<ShearCurveChartProps> = ({
  points,
  activePressureKpa,
  activeViabilityPct,
}) => {
  const width = 460;
  const height = 210;
  const pad = { top: 20, right: 44, bottom: 32, left: 42 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const minP = Math.min(...points.map((p) => p.pressureKpa));
  const maxP = Math.max(...points.map((p) => p.pressureKpa));
  const maxShear = Math.max(...points.map((p) => p.shearPa), 800);

  const xScale = (p: number) => pad.left + ((p - minP) / Math.max(maxP - minP, 1)) * innerW;
  const yViab = (v: number) => pad.top + ((100 - v) / 80) * innerH; // 20% to 100%
  const yShear = (s: number) => pad.top + (1 - Math.min(s, maxShear) / maxShear) * innerH;

  const viabPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xScale(pt.pressureKpa).toFixed(1)} ${yViab(pt.viabilityPct).toFixed(1)}`)
    .join(' ');
  const shearPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xScale(pt.pressureKpa).toFixed(1)} ${yShear(pt.shearPa).toFixed(1)}`)
    .join(' ');

  const markerX = xScale(Math.min(maxP, Math.max(minP, activePressureKpa)));
  const markerY = yViab(Math.min(100, Math.max(20, activeViabilityPct)));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Shear stress versus predicted cell viability curve">
        {/* Horizontal grid */}
        {[20, 40, 60, 80, 100].map((v) => (
          <g key={v}>
            <line
              x1={pad.left}
              y1={yViab(v)}
              x2={width - pad.right}
              y2={yViab(v)}
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
              strokeDasharray={v === 80 ? '3 3' : undefined}
            />
            <text
              x={pad.left - 8}
              y={yViab(v) + 3}
              textAnchor="end"
              className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
            >
              {v}%
            </text>
          </g>
        ))}

        {/* Safe threshold label */}
        <text
          x={pad.left + 4}
          y={yViab(82) - 4}
          className="fill-cyan-700 dark:fill-cyan-400 font-mono text-[9px]"
        >
          80% viability floor
        </text>

        {/* X axis ticks */}
        {points.filter((_, idx) => idx % 2 === 0).map((pt) => (
          <text
            key={pt.pressureKpa}
            x={xScale(pt.pressureKpa)}
            y={height - 10}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
          >
            {pt.pressureKpa} kPa
          </text>
        ))}

        {/* Right axis max shear */}
        <text
          x={width - pad.right + 6}
          y={pad.top + 4}
          className="fill-amber-600 dark:fill-amber-400 font-mono text-[9px]"
        >
          {Math.round(maxShear)} Pa
        </text>
        <text
          x={width - pad.right + 6}
          y={height - pad.bottom}
          className="fill-amber-600 dark:fill-amber-400 font-mono text-[9px]"
        >
          0 Pa
        </text>

        {/* Curves */}
        <path d={shearPath} fill="none" stroke="#F59E0B" strokeWidth="1.75" strokeDasharray="4 3" />
        <path d={viabPath} fill="none" stroke="#06B6D4" strokeWidth="2.25" />

        {/* Active operating line & point */}
        <line
          x1={markerX}
          y1={pad.top}
          x2={markerX}
          y2={height - pad.bottom}
          className="stroke-slate-400 dark:stroke-slate-500"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <circle cx={markerX} cy={markerY} r="4.5" fill="#06B6D4" className="stroke-white dark:stroke-slate-950" strokeWidth="2" />
      </svg>
      <div className="flex items-center gap-4 mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 bg-cyan-500" />
          Viability (%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 border-t border-dashed border-amber-500" />
          Wall Shear (Pa)
        </span>
        <span className="ml-auto tabular-nums">
          Setpoint: {activePressureKpa} kPa / {activeViabilityPct}%
        </span>
      </div>
    </div>
  );
};

interface DiffusionHeatmapProps {
  result: PerfusionResult;
  channelSpacingUm: number;
}

function oxygenColor(o2: number): string {
  // Clinical cyan (normoxic) -> slate/amber -> coral/critical (hypoxic)
  if (o2 >= 0.72) return '#0891B2'; // cyan-600
  if (o2 >= 0.52) return '#22D3EE'; // cyan-400
  if (o2 >= 0.36) return '#F59E0B'; // amber-500
  return '#DC2626'; // red-600 hypoxic
}

export const DiffusionHeatmap: React.FC<DiffusionHeatmapProps> = ({ result, channelSpacingUm }) => {
  const rows = result.profileGrid.length;
  const cols = result.profileGrid[0]?.length || 1;
  const cellW = 24;
  const cellH = 14;
  const padL = 36;
  const padB = 26;
  const width = cols * cellW + padL + 8;
  const height = rows * cellH + padB + 8;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Cross-sectional oxygen diffusion map showing normoxic and hypoxic zones">
        {result.profileGrid.map((row, r) =>
          row.map((val, c) => (
            <rect
              key={`${r}-${c}`}
              x={padL + c * cellW}
              y={4 + r * cellH}
              width={cellW - 1}
              height={cellH - 1}
              fill={oxygenColor(val)}
              fillOpacity={0.28 + val * 0.65}
              rx="1.5"
            />
          ))
        )}

        {/* Channel centers */}
        <circle cx={padL + 4.5 * cellW + cellW / 2} cy={4 + 5.5 * cellH + cellH / 2} r="8" fill="#FFFFFF" stroke="#0E7490" strokeWidth="2" />
        <circle cx={padL + 10.5 * cellW + cellW / 2} cy={4 + 5.5 * cellH + cellH / 2} r="8" fill="#FFFFFF" stroke="#0E7490" strokeWidth="2" />
        <line
          x1={padL + 4.5 * cellW + cellW / 2}
          y1={4 + 5.5 * cellH + cellH / 2}
          x2={padL + 10.5 * cellW + cellW / 2}
          y2={4 + 5.5 * cellH + cellH / 2}
          stroke="#0F172A"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
        <text
          x={padL + 7.5 * cellW + cellW / 2}
          y={4 + 5.5 * cellH - 8}
          textAnchor="middle"
          className="fill-slate-900 dark:fill-slate-100 font-mono text-[9px] font-semibold"
        >
          {channelSpacingUm} µm spacing
        </text>

        {/* Scale labels */}
        <text x={padL} y={height - 8} className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]">
          O2 Ref: {result.maxDiffusionRadiusUm} µm radius
        </text>
        <text x={width - 8} y={height - 8} textAnchor="end" className="fill-slate-500 dark:fill-slate-400 font-mono text-[9px]">
          Hypoxic area: {result.hypoxicFractionPct}%
        </text>
      </svg>
      <div className="flex flex-wrap items-center gap-4 mt-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-cyan-600 inline-block rounded-[2px]" />Normoxic</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-amber-500 inline-block rounded-[2px]" />Borderline</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-red-600 inline-block rounded-[2px]" />Hypoxic (&lt;32% O₂)</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 border-2 border-cyan-700 bg-white inline-block rounded-full" />Perfusion Channel</span>
      </div>
    </div>
  );
};

interface CompatibilityBarsProps {
  compat: CompatibilityResult;
}

export const CompatibilityBars: React.FC<CompatibilityBarsProps> = ({ compat }) => {
  const rows = [
    { label: 'Bio-Compatibility', value: compat.compatibilityScore, color: 'bg-cyan-500' },
    { label: 'Runway Safety (inv. risk)', value: Math.max(0, 100 - compat.runwayRiskScore), color: 'bg-blue-600' },
    {
      label: 'Diffusion Gate Margin',
      value: compat.diffusionGate === 'Pass' ? 92 : compat.diffusionGate === 'Caution' ? 58 : 24,
      color: compat.diffusionGate === 'Pass' ? 'bg-cyan-500' : compat.diffusionGate === 'Caution' ? 'bg-amber-500' : 'bg-red-600',
    },
    { label: 'Overall Readiness', value: compat.overallScore, color: 'bg-slate-900 dark:bg-slate-200' },
  ];

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{row.value}/100</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full transition-all duration-300 ${row.color}`} style={{ width: `${row.value}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
};
