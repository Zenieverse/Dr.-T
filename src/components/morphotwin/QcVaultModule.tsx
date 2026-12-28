import React, { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import type {
  ChecklistStatus,
  LotReleaseItem,
  MorphoTwinProfile,
  PerfusionResult,
  QcBatchRecord,
  RheologyResult,
  SterilizationMethod,
} from './types';
import { buildQcCsv, buildQcDossierMarkdown, triggerFileDownload } from './engine';

interface QcVaultModuleProps {
  profile: MorphoTwinProfile;
  perfusion: PerfusionResult;
  rheology: RheologyResult;
  onUpdateQc: (patch: Partial<QcBatchRecord>) => void;
  onUpdateChecklistItem: (itemId: string, patch: Partial<LotReleaseItem>) => void;
  onAddChecklistItem: (item: LotReleaseItem) => void;
  onDeleteChecklistItem: (itemId: string) => void;
}

export const QcVaultModule: React.FC<QcVaultModuleProps> = ({
  profile,
  perfusion,
  rheology,
  onUpdateQc,
  onUpdateChecklistItem,
  onAddChecklistItem,
  onDeleteChecklistItem,
}) => {
  const qc = profile.qc;
  const [newCode, setNewCode] = useState('QC-CUSTOM-07');
  const [newCriterion, setNewCriterion] = useState('');
  const [newThreshold, setNewThreshold] = useState('');

  const passedCount = qc.checklist.filter((c) => c.status === 'pass').length;
  const blockedCount = qc.checklist.filter((c) => c.status === 'blocked').length;
  const pendingCount = qc.checklist.filter((c) => c.status === 'pending').length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCriterion.trim()) return;
    onAddChecklistItem({
      id: `qc-${Date.now()}`,
      code: newCode.trim() || 'QC-ITEM',
      criterion: newCriterion.trim(),
      threshold: newThreshold.trim() || 'Within SOP tolerance',
      status: 'pending',
      notes: '',
    });
    setNewCriterion('');
    setNewThreshold('');
  };

  const handleExportMd = () => {
    triggerFileDownload(
      `${qc.batchId}-partner-dossier.md`,
      buildQcDossierMarkdown(profile, perfusion, rheology),
      'text/markdown;charset=utf-8'
    );
  };

  const handleExportCsv = () => {
    triggerFileDownload(`${qc.batchId}-lot-release.csv`, buildQcCsv(profile), 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer: 'Non-clinical research batch run card. Not certified GMP release or regulatory filing.',
      profile: profile.name,
      qc,
      modelContext: {
        wallShearStressPa: rheology.wallShearStressPa,
        effectiveO2RadiusUm: perfusion.maxDiffusionRadiusUm,
      },
    };
    triggerFileDownload(`${qc.batchId}-run-card.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  const statusTone = (status: ChecklistStatus) => {
    if (status === 'pass') return 'text-cyan-700 dark:text-cyan-400';
    if (status === 'blocked') return 'text-red-700 dark:text-red-400';
    return 'text-amber-700 dark:text-amber-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Batch Run Cards · Endotoxin &amp; CPP Traceability
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            QC, Regulatory &amp; Lot-Release Vault
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Track Critical Process Parameters, Day 1/3/7 viability readouts, sterilization compatibility, and partner-ready dossier exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={handleExportMd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Partner Dossier (MD)
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">Active Lot</div>
          <div className="mt-1 text-lg font-mono font-semibold text-slate-900 dark:text-slate-50 truncate">{qc.batchId}</div>
          <div className="text-xs font-mono text-slate-500 mt-1">{qc.lotDate} · {qc.operator}</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">Endotoxin (LAL)</div>
          <div
            className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${
              qc.endotoxinEuMl < 0.25 ? 'text-cyan-700 dark:text-cyan-400' : 'text-red-700 dark:text-red-400'
            }`}
          >
            {qc.endotoxinEuMl} <span className="text-xs font-normal">EU/mL</span>
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1">Target &lt; 0.25 EU/mL</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">Lot-Release Gates</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {passedCount}/{qc.checklist.length}
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1">
            {pendingCount} pending · {blockedCount} blocked
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">Day 1 / 3 / 7 Viab.</div>
          <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {qc.day1ViabilityPct || '--'} / {qc.day3ViabilityPct || '--'} / {qc.day7ViabilityPct || '--'}%
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1">Dim. error: {qc.dimensionalErrorPct || '--'}%</div>
        </div>
      </div>

      {/* CPP Run Card Form */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Batch Run-Card &amp; Critical Process Parameters</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <label className="block space-y-1">
            <span className="text-slate-500">Batch ID</span>
            <input
              type="text"
              value={qc.batchId}
              onChange={(e) => onUpdateQc({ batchId: e.target.value })}
              className="w-full px-2.5 py-1.5 font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-slate-500">Operator</span>
            <input
              type="text"
              value={qc.operator}
              onChange={(e) => onUpdateQc({ operator: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-slate-500">Sterilization Method</span>
            <select
              value={qc.sterilization}
              onChange={(e) => onUpdateQc({ sterilization: e.target.value as SterilizationMethod })}
              className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="aseptic_filtration">Aseptic 0.22 µm Filtration</option>
              <option value="sc_co2">Supercritical CO₂</option>
              <option value="uv_c">UV-C Surface Treatment</option>
              <option value="gamma_low">Low-Dose Gamma</option>
              <option value="eto">EtO (Acellular only)</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-slate-500">Endotoxin (EU/mL)</span>
            <input
              type="number"
              min={0}
              max={5}
              step={0.01}
              value={qc.endotoxinEuMl}
              onChange={(e) => onUpdateQc({ endotoxinEuMl: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-slate-500">Pressure Target / Obs (kPa)</span>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                value={qc.targetPressureKpa}
                onChange={(e) => onUpdateQc({ targetPressureKpa: Number(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                step={0.1}
                value={qc.observedPressureKpa}
                onChange={(e) => onUpdateQc({ observedPressureKpa: Number(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </label>
          <label className="block space-y-1">
            <span className="text-slate-500">Day 1 / Day 3 Viability (%)</span>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                placeholder="D1 %"
                value={qc.day1ViabilityPct}
                onChange={(e) => onUpdateQc({ day1ViabilityPct: e.target.value })}
                className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="D3 %"
                value={qc.day3ViabilityPct}
                onChange={(e) => onUpdateQc({ day3ViabilityPct: e.target.value })}
                className="w-full px-2 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </label>
          <label className="block space-y-1">
            <span className="text-slate-500">Day 7 Viability (%)</span>
            <input
              type="text"
              placeholder="Pending harvest"
              value={qc.day7ViabilityPct}
              onChange={(e) => onUpdateQc({ day7ViabilityPct: e.target.value })}
              className="w-full px-2.5 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-slate-500">Dimensional Error (%)</span>
            <input
              type="text"
              value={qc.dimensionalErrorPct}
              onChange={(e) => onUpdateQc({ dimensionalErrorPct: e.target.value })}
              className="w-full px-2.5 py-1.5 font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>
        <label className="block space-y-1 text-xs">
          <span className="text-slate-500">Summary / Deviation Notes</span>
          <textarea
            rows={2}
            value={qc.summaryNotes}
            onChange={(e) => onUpdateQc({ summaryNotes: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      {/* Checklist Table */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Lot-Release Checklist</h3>
          <span className="text-[11px] font-mono text-slate-500">{qc.checklist.length} criteria</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 font-mono uppercase text-[10px] text-slate-500">
              <tr>
                <th className="py-2.5 px-4 font-medium">Code</th>
                <th className="py-2.5 px-4 font-medium">Criterion</th>
                <th className="py-2.5 px-4 font-medium">Threshold</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium">Evidence Notes</th>
                <th className="py-2.5 px-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {qc.checklist.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">{item.code}</td>
                  <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100 font-medium">{item.criterion}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">{item.threshold}</td>
                  <td className="py-2.5 px-4">
                    <select
                      value={item.status}
                      onChange={(e) => onUpdateChecklistItem(item.id, { status: e.target.value as ChecklistStatus })}
                      className={`px-2 py-1 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 ${statusTone(item.status)}`}
                    >
                      <option value="pass">Pass</option>
                      <option value="pending">Pending</option>
                      <option value="blocked">Blocked</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-4 min-w-[200px]">
                    <input
                      type="text"
                      value={item.notes}
                      onChange={(e) => onUpdateChecklistItem(item.id, { notes: e.target.value })}
                      className="w-full px-2 py-1 text-xs border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-cyan-500 bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none"
                      placeholder="Add readout..."
                    />
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteChecklistItem(item.id)}
                      aria-label={`Remove ${item.code}`}
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Custom Criterion */}
        <form
          onSubmit={handleAdd}
          className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Code"
            className="sm:w-32 px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            value={newCriterion}
            onChange={(e) => setNewCriterion(e.target.value)}
            placeholder="Add custom lot-release criterion..."
            className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            value={newThreshold}
            onChange={(e) => setNewThreshold(e.target.value)}
            placeholder="Threshold"
            className="sm:w-44 px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Gate
          </button>
        </form>
      </div>
    </div>
  );
};
