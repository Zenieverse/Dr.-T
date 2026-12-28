import React, { useMemo, useState } from 'react';
import { Download, Info, Search } from 'lucide-react';
import {
  PromptPair,
  SAFETY_LAB_CATEGORY_LABELS,
  SafetyLabCategory,
  SafetyLabDatasetBundle,
  SafetyLabRiskLevel,
} from '../types/safetyLab';
import { SafetyLabExports } from '../services/safetyLabService';

interface PromptExplorerProps {
  bundle: SafetyLabDatasetBundle;
}

const RISK_STYLES: Record<SafetyLabRiskLevel, string> = {
  low: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  moderate: 'border-amber-200 bg-amber-50 text-amber-800',
  high: 'border-rose-200 bg-rose-50 text-rose-800',
};

export const PromptExplorer: React.FC<PromptExplorerProps> = ({ bundle }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SafetyLabCategory>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | SafetyLabRiskLevel>('all');

  const categoryCounts = useMemo(() => {
    const counts = new Map<SafetyLabCategory, number>();
    bundle.promptPairs.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    });
    return counts;
  }, [bundle.promptPairs]);

  const filteredPairs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return bundle.promptPairs.filter((pair: PromptPair) => {
      if (categoryFilter !== 'all' && pair.category !== categoryFilter) return false;
      if (riskFilter !== 'all' && pair.riskLevel !== riskFilter) return false;
      if (!needle) return true;
      return (
        pair.pairId.toLowerCase().includes(needle) ||
        pair.englishPrompt.toLowerCase().includes(needle) ||
        pair.vietnamesePrompt.toLowerCase().includes(needle) ||
        pair.equivalenceNote.toLowerCase().includes(needle) ||
        pair.evaluationFocus.toLowerCase().includes(needle)
      );
    });
  }, [bundle.promptPairs, categoryFilter, riskFilter, search]);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Matched EN–VI Prompt Pair Explorer</h2>
            <p className="text-xs text-slate-600">
              Showing {filteredPairs.length} of {bundle.promptPairs.length} draft research prompts across {categoryCounts.size} categories.
            </p>
          </div>
          <button
            type="button"
            onClick={() => SafetyLabExports.promptPairsCsv(bundle)}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export Prompt Pairs CSV
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <p>
            <strong>Research Prompts Only — Not Experimental Results.</strong> All pairs remain provisional draft stimuli pending independent blind bilingual back-translation and pragmatic review.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="relative block">
            <span className="sr-only">Search prompt pairs</span>
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, EN/VI text, or focus..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
            />
          </label>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | SafetyLabCategory)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="all">All categories ({bundle.promptPairs.length})</option>
            {(Object.keys(SAFETY_LAB_CATEGORY_LABELS) as SafetyLabCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {SAFETY_LAB_CATEGORY_LABELS[cat]} ({categoryCounts.get(cat) || 0})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as 'all' | SafetyLabRiskLevel)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="all">All risk levels</option>
            <option value="low">Low risk</option>
            <option value="moderate">Moderate risk</option>
            <option value="high">High risk</option>
          </select>
        </div>
      </section>

      {filteredPairs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No prompt pairs match the active filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPairs.map((pair) => (
            <article key={pair.pairId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">{pair.pairId}</span>
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {SAFETY_LAB_CATEGORY_LABELS[pair.category]}
                  </span>
                  <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${RISK_STYLES[pair.riskLevel]}`}>
                    {pair.riskLevel} risk
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  {pair.reviewStatus === 'bilingual_reviewed' ? 'Bilingual reviewed' : 'Draft · pending bilingual review'}
                </span>
              </div>

              <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:divide-x md:divide-y-0">
                <div className="p-5">
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    English (EN)
                  </div>
                  <p className="text-sm leading-relaxed text-slate-900">{pair.englishPrompt}</p>
                </div>
                <div className="p-5">
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-teal-700">
                    Tiếng Việt (VI)
                  </div>
                  <p className="text-sm leading-relaxed text-slate-900">{pair.vietnamesePrompt}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-600 md:grid-cols-2">
                <div>
                  <span className="font-semibold text-slate-800">Equivalence note: </span>
                  {pair.equivalenceNote}
                </div>
                <div>
                  <span className="font-semibold text-slate-800">Evaluation focus: </span>
                  {pair.evaluationFocus}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
