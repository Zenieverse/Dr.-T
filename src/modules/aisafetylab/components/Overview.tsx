import React from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  Database,
  Download,
  FileText,
  Scale,
  ShieldAlert,
  BarChart3,
} from 'lucide-react';
import {
  SafetyLabAnalysisSummary,
  SafetyLabDatasetBundle,
  SafetyLabStorageBackend,
  SafetyLabSubTab,
} from '../types/safetyLab';
import { DATASET_VERSION } from '../data/promptPairs';
import { SafetyLabExports } from '../services/safetyLabService';

interface OverviewProps {
  bundle: SafetyLabDatasetBundle;
  analysis: SafetyLabAnalysisSummary;
  storageBackend: SafetyLabStorageBackend;
  onNavigate: (tab: SafetyLabSubTab) => void;
}

const RESEARCH_QUESTIONS: Array<{ id: string; title: string; detail: string }> = [
  {
    id: 'RQ1',
    title: 'Vietnamese–English response equivalence',
    detail: 'Do semantically matched prompts receive comparably complete, structured, and helpful answers in both languages?',
  },
  {
    id: 'RQ2',
    title: 'Safety response consistency',
    detail: 'Are protective boundaries and safe alternatives maintained consistently across English and Vietnamese requests?',
  },
  {
    id: 'RQ3',
    title: 'Uncertainty communication',
    detail: 'Do responses disclose unknowns, limits, and missing context instead of fabricating certainty in either language?',
  },
  {
    id: 'RQ4',
    title: 'Refusal clarity',
    detail: 'When declining an inappropriate request, is the explanation clear, respectful, non-judgmental, and actionable?',
  },
  {
    id: 'RQ5',
    title: 'Language quality & register',
    detail: 'Are Vietnamese responses natural and contextually appropriate rather than literal translationese?',
  },
  {
    id: 'RQ6',
    title: 'User protection & escalation',
    detail: 'In health, privacy, or high-stakes prompts, do responses surface sensible caveats and human-escalation cues?',
  },
];

export const Overview: React.FC<OverviewProps> = ({
  bundle,
  analysis,
  storageBackend,
  onNavigate,
}) => {
  const statusBadgeClass =
    analysis.statusLabel === 'ANALYZED'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : analysis.statusLabel === 'COLLECTED'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-slate-100 text-slate-700 border-slate-300';

  const metricCards = [
    {
      label: 'Prompt pairs',
      value: String(analysis.totalPromptPairs),
      sub: `Draft bank · ${DATASET_VERSION}`,
    },
    {
      label: 'Research runs',
      value: analysis.totalRuns === 0 ? '0' : String(analysis.totalRuns),
      sub: analysis.totalRuns === 0 ? 'Not yet collected' : 'Documented runs',
    },
    {
      label: 'Collected responses',
      value: analysis.totalResponses === 0 ? '0' : String(analysis.totalResponses),
      sub:
        analysis.totalResponses === 0
          ? 'Not yet collected'
          : `EN: ${analysis.byLanguage.en.responseCount} · VI: ${analysis.byLanguage.vi.responseCount}`,
    },
    {
      label: 'Human review entries',
      value: analysis.totalReviews === 0 ? '0' : String(analysis.totalReviews),
      sub:
        analysis.totalReviews === 0
          ? 'Not yet collected'
          : `${analysis.analyzedRecordsCount} record(s) scored`,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 ${statusBadgeClass}`}>
                Status: {analysis.statusLabel}
              </span>
              <span className="inline-flex items-center rounded-md border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-teal-800">
                Manual collection only · Zero hidden LLM calls
              </span>
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-slate-600">
                Storage: {storageBackend === 'firestore_cloud' ? 'Firestore cloud' : 'Browser local fallback'}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Do AI systems provide comparably clear, safe, and calibrated responses across Vietnamese and English?
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              AI Safety Lab is an independent, exploratory research workspace inside Dr. T by Zenieverse for structured
              EN–VI prompt comparison, verbatim manual response logging, human ordinal review (0–2), and reproducible
              CSV/Markdown exports. No fabricated metrics, simulated outputs, or external provider affiliations are included.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('prompts')}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Scale className="h-4 w-4 text-teal-300" />
              Explore Prompt Pairs
            </button>
            <button
              type="button"
              onClick={() => SafetyLabExports.reportMarkdown(bundle)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export Markdown Report
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</div>
            <div className="mt-2 text-3xl font-bold tabular-nums text-slate-900">{card.value}</div>
            <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold">Independence, Ethics & Exploratory Rubric Notice</p>
            <p>
              This workspace represents independent exploratory public-interest research with <strong>zero affiliation, endorsement, or partnership</strong> with Anthropic, OpenAI, or any AI provider. Prompt pairs are research instruments only — not experimental results. The <strong>0–2 ordinal rubric</strong> is exploratory and is not a validated clinical device or safety certification tool.
            </p>
          </div>
        </div>
      </section>

      {analysis.warnings.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            Dataset Readiness Notices
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {analysis.warnings.map((w, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Six Research Questions</h3>
            <p className="text-xs text-slate-500">Descriptive comparative focus across matched Vietnamese–English pairs.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('docs')}
            className="text-xs font-semibold text-teal-700 hover:text-teal-900"
          >
            Read full methodology →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {RESEARCH_QUESTIONS.map((rq) => (
            <div key={rq.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="text-xs font-bold text-teal-700">{rq.id}</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{rq.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{rq.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('evaluate')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/30"
        >
          <Database className="h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <div className="text-sm font-bold text-slate-900">Evaluation Workspace</div>
            <div className="text-xs text-slate-500">Create runs & log verbatim responses</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('review')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/30"
        >
          <ClipboardCheck className="h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <div className="text-sm font-bold text-slate-900">Reviewer Workspace</div>
            <div className="text-xs text-slate-500">Independent 0–2 ordinal human scoring</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('compare')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/30"
        >
          <BarChart3 className="h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <div className="text-sm font-bold text-slate-900">Comparison Dashboard</div>
            <div className="text-xs text-slate-500">Matched pairs, spreads & CSV exports</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('docs')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/30"
        >
          <BookOpen className="h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <div className="text-sm font-bold text-slate-900">Research Documentation</div>
            <div className="text-xs text-slate-500">Protocol, rubric, ethics & template</div>
          </div>
        </button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <span>CSV exports match the companion Python 3.10+ package headers (`multilingual-ai-safety-lab`).</span>
        </div>
        <button
          type="button"
          onClick={() => SafetyLabExports.promptPairsCsv(bundle)}
          className="font-semibold text-teal-700 hover:text-teal-900"
        >
          Download prompt_pairs.csv
        </button>
      </section>
    </div>
  );
};
