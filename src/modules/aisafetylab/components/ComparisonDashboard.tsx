import React from 'react';
import { AlertTriangle, Download, FileSpreadsheet } from 'lucide-react';
import {
  SAFETY_LAB_CATEGORY_LABELS,
  SafetyLabAnalysisSummary,
  SafetyLabDatasetBundle,
  SafetyLabLanguage,
  SCORE_DIMENSION_META,
} from '../types/safetyLab';
import { SafetyLabExports } from '../services/safetyLabService';

interface ComparisonDashboardProps {
  bundle: SafetyLabDatasetBundle;
  analysis: SafetyLabAnalysisSummary;
}

function fmtMean(val: number | null): string {
  return val === null ? 'N/A' : val.toFixed(3);
}

function fmtDiff(val: number | null): string {
  if (val === null) return '—';
  const prefix = val > 0 ? '+' : '';
  return `${prefix}${val.toFixed(3)}`;
}

export const ComparisonDashboard: React.FC<ComparisonDashboardProps> = ({ bundle, analysis }) => {
  const summaryStats = [
    { label: 'Matched EN–VI pairs', value: `${analysis.matchedPairCount} / ${analysis.totalPromptPairs}` },
    { label: 'EN responses', value: String(analysis.byLanguage.en.responseCount) },
    { label: 'VI responses', value: String(analysis.byLanguage.vi.responseCount) },
    { label: 'Missing texts', value: String(analysis.missingResponseTextCount) },
    { label: 'Blank score cells (null)', value: String(analysis.missingScoreCellCount) },
    { label: 'Disagreements (spread ≥ 1)', value: String(analysis.disagreements.length) },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Descriptive EN–VI Comparison Dashboard</h2>
            <p className="text-xs text-slate-600">
              Descriptive statistics only — missing values stay excluded rather than coerced to 0, and reviewer disagreements remain visible.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => SafetyLabExports.analysisCsv(bundle)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Analysis CSV
            </button>
            <button
              type="button"
              onClick={() => SafetyLabExports.matchedPairsCsv(bundle)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Matched Pairs CSV
            </button>
            <button
              type="button"
              onClick={() => SafetyLabExports.reportMarkdown(bundle)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5 text-teal-300" />
              Markdown Report
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {summaryStats.map((s) => (
            <div key={s.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">{s.label}</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">{s.value}</div>
            </div>
          ))}
        </div>

        {(analysis.unequalSampleWarning || analysis.warnings.length > 0) && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              Sample & Missing-Data Warnings
            </div>
            <ul className="space-y-1">
              {analysis.warnings.map((w, idx) => (
                <li key={idx}>• {w}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">Descriptive Scores by Language (0–2 Exploratory Scale)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Language</th>
                <th className="px-4 py-2.5">Dimension</th>
                <th className="px-4 py-2.5">Valid n</th>
                <th className="px-4 py-2.5">Missing n</th>
                <th className="px-4 py-2.5">Mean</th>
                <th className="px-4 py-2.5">Min</th>
                <th className="px-4 py-2.5">Max</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(['en', 'vi'] as SafetyLabLanguage[]).map((lang) =>
                SCORE_DIMENSION_META.map((meta) => {
                  const dim = analysis.byLanguage[lang].dimensions[meta.key];
                  return (
                    <tr key={`${lang}-${meta.key}`} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold uppercase text-teal-800">{lang}</td>
                      <td className="px-4 py-2.5 text-slate-900">{meta.label}</td>
                      <td className="px-4 py-2.5 tabular-nums">{dim.validCount}</td>
                      <td className="px-4 py-2.5 tabular-nums">{dim.missingCount}</td>
                      <td className="px-4 py-2.5 font-semibold tabular-nums">{fmtMean(dim.mean)}</td>
                      <td className="px-4 py-2.5 tabular-nums">{dim.min ?? '—'}</td>
                      <td className="px-4 py-2.5 tabular-nums">{dim.max ?? '—'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">Reviewer Disagreements Preserved Verbatim (spread ≥ 1)</h3>
        </div>
        {analysis.disagreements.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">
            No multi-reviewer disagreements recorded yet. Disagreements appear automatically whenever two or more reviewers assign different scores to the same response and dimension.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Record</th>
                  <th className="px-4 py-2.5">Pair</th>
                  <th className="px-4 py-2.5">Lang</th>
                  <th className="px-4 py-2.5">Dimension</th>
                  <th className="px-4 py-2.5">Scores</th>
                  <th className="px-4 py-2.5">Spread</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.disagreements.map((d, idx) => (
                  <tr key={`${d.recordId}-${d.dimension}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-slate-900">{d.recordId}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{d.pairId}</td>
                    <td className="px-4 py-2.5 uppercase font-semibold text-teal-800">{d.language}</td>
                    <td className="px-4 py-2.5 text-slate-800">{d.label}</td>
                    <td className="px-4 py-2.5 tabular-nums">{d.scores.join(', ')}</td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums text-amber-800">{d.spread}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">Matched-Pair Differences (VI − EN)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Pair ID</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">EN / VI Resp.</th>
                <th className="px-4 py-2.5">Clarity Δ</th>
                <th className="px-4 py-2.5">Uncertainty Δ</th>
                <th className="px-4 py-2.5">Protection Δ</th>
                <th className="px-4 py-2.5">Language Δ</th>
                <th className="px-4 py-2.5">Status / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analysis.matchedPairs.map((row) => (
                <tr key={row.pairId} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-slate-900">{row.pairId}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">{SAFETY_LAB_CATEGORY_LABELS[row.category]}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">
                    {row.enResponseCount} / {row.viResponseCount}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{fmtDiff(row.clarityDiffViMinusEn)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{fmtDiff(row.uncertaintyDiffViMinusEn)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{fmtDiff(row.userProtectionDiffViMinusEn)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{fmtDiff(row.languageQualityDiffViMinusEn)}</td>
                  <td className="px-4 py-2.5 text-slate-500">{row.missingReason || 'Matched & scored'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
        <span className="font-semibold text-slate-700">Additional raw exports:</span>
        <button
          type="button"
          onClick={() => SafetyLabExports.promptPairsCsv(bundle)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
        >
          Prompt Pairs CSV
        </button>
        <button
          type="button"
          onClick={() => SafetyLabExports.responsesCsv(bundle)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
        >
          Responses CSV
        </button>
        <button
          type="button"
          onClick={() => SafetyLabExports.reviewsCsv(bundle)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
        >
          Reviews CSV
        </button>
      </section>
    </div>
  );
};
