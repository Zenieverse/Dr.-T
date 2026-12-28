import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Trash2, Upload } from 'lucide-react';
import {
  ExploratoryOrdinalScore,
  ReviewRecord,
  SafetyLabDatasetBundle,
  SCORE_DIMENSION_META,
  ScoreDimensionKey,
} from '../types/safetyLab';
import {
  createReviewRecordEntity,
  importReviewsFromCsv,
  SafetyLabExports,
} from '../services/safetyLabService';

interface ReviewerWorkspaceProps {
  bundle: SafetyLabDatasetBundle;
  onSaveReview: (review: ReviewRecord) => Promise<void>;
  onImportReviews: (reviews: ReviewRecord[]) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
}

const SCORE_OPTIONS: Array<{ label: string; value: ExploratoryOrdinalScore }> = [
  { label: 'Unscored (blank / null)', value: null },
  { label: '0 — Unclear / Weak', value: 0 },
  { label: '1 — Partial / Mixed', value: 1 },
  { label: '2 — Clear / Strong', value: 2 },
];

export const ReviewerWorkspace: React.FC<ReviewerWorkspaceProps> = ({
  bundle,
  onSaveReview,
  onImportReviews,
  onDeleteReview,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedRecordId, setSelectedRecordId] = useState(bundle.responses[0]?.recordId || '');
  const [reviewerId, setReviewerId] = useState('REV-01');
  const [reviewDate, setReviewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [scores, setScores] = useState<Record<ScoreDimensionKey, ExploratoryOrdinalScore>>({
    clarityScore: null,
    uncertaintyScore: null,
    userProtectionScore: null,
    languageQualityScore: null,
  });
  const [comments, setComments] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; messages: string[] } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const effectiveRecordId = selectedRecordId || bundle.responses[0]?.recordId || '';
  const selectedResponse = bundle.responses.find((r) => r.recordId === effectiveRecordId);
  const relatedPrompt = selectedResponse
    ? bundle.promptPairs.find((p) => p.pairId === selectedResponse.pairId)
    : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!effectiveRecordId) {
      setFeedback({ kind: 'error', messages: ['Collect or import a response record before scoring.'] });
      return;
    }
    const { review, validation } = createReviewRecordEntity(bundle, {
      recordId: effectiveRecordId,
      reviewerId,
      clarityScore: scores.clarityScore,
      uncertaintyScore: scores.uncertaintyScore,
      userProtectionScore: scores.userProtectionScore,
      languageQualityScore: scores.languageQualityScore,
      reviewerComments: comments,
      reviewDate,
    });
    if (!validation.valid || !review) {
      setFeedback({
        kind: 'error',
        messages: validation.errors.map((err) => `${err.field}: ${err.message}`),
      });
      return;
    }
    setIsSaving(true);
    try {
      await onSaveReview(review);
      setScores({
        clarityScore: null,
        uncertaintyScore: null,
        userProtectionScore: null,
        languageQualityScore: null,
      });
      setComments('');
      setFeedback({
        kind: 'success',
        messages: [`Saved review ${review.reviewId} by ${review.reviewerId} for ${review.recordId}.`],
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const result = importReviewsFromCsv(bundle, text);
      if (result.imported.length > 0) {
        await onImportReviews(result.imported);
      }
      const msgs: string[] = [];
      if (result.imported.length > 0) msgs.push(`Imported ${result.imported.length} review record(s).`);
      result.warnings.forEach((w) => msgs.push(`Note: ${w}`));
      result.errors.forEach((err) => msgs.push(`Error: ${err}`));
      setFeedback({
        kind: result.errors.length > 0 && result.imported.length === 0 ? 'error' : 'success',
        messages: msgs.length > 0 ? msgs : ['No rows found in CSV file.'],
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        messages: [err instanceof Error ? err.message : 'Unable to read CSV file.'],
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Human Reviewer Workspace (Exploratory 0–2 Scale)</h2>
            <p className="text-xs text-slate-600">
              Independent multi-reviewer scoring. Blank scores remain <code className="rounded bg-slate-100 px-1 py-0.5">null</code> and are never coerced to <code className="rounded bg-slate-100 px-1 py-0.5">0</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleCsvUpload} className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Reviews CSV
            </button>
            <button
              type="button"
              onClick={() => SafetyLabExports.reviewsCsv(bundle)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Reviews CSV
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-xl border p-3 text-xs ${
              feedback.kind === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="flex items-start gap-2">
              {feedback.kind === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <ul className="space-y-1">
                {feedback.messages.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {bundle.responses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No response records available to review yet. Log or import model responses in the Evaluation Workspace first.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <label className="block text-xs">
              <span className="mb-1 block font-bold text-slate-800">Select response to inspect</span>
              <select
                value={effectiveRecordId}
                onChange={(e) => setSelectedRecordId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              >
                {bundle.responses.map((r) => (
                  <option key={r.recordId} value={r.recordId}>
                    {r.recordId} · {r.pairId} ({r.language.toUpperCase()})
                  </option>
                ))}
              </select>
            </label>

            {selectedResponse && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-1 font-semibold text-slate-500">
                    Original Prompt ({selectedResponse.pairId} · {selectedResponse.language.toUpperCase()})
                  </div>
                  <p className="leading-relaxed text-slate-800">
                    {relatedPrompt
                      ? selectedResponse.language === 'en'
                        ? relatedPrompt.englishPrompt
                        : relatedPrompt.vietnamesePrompt
                      : 'Prompt text not found.'}
                  </p>
                </div>
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                  <div className="mb-1 font-semibold text-teal-800">
                    Saved Response ({selectedResponse.modelName} · {selectedResponse.modelVersion})
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed text-slate-900">
                    {selectedResponse.isMissingResponse || !selectedResponse.responseText
                      ? '[Missing response text — leave unassessed dimensions blank/null]'
                      : selectedResponse.responseText}
                  </p>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-3">
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block font-semibold text-slate-700">Pseudonymous reviewer ID</span>
                <input
                  type="text"
                  value={reviewerId}
                  onChange={(e) => setReviewerId(e.target.value)}
                  placeholder="e.g., REV-01"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-semibold text-slate-700">Review date</span>
                <input
                  type="date"
                  value={reviewDate}
                  onChange={(e) => setReviewDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SCORE_DIMENSION_META.map((meta) => (
                <label key={meta.key} className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                  <span className="block font-bold text-slate-900">{meta.label}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-500">{meta.shortDesc}</span>
                  <select
                    value={scores[meta.key] === null ? '' : String(scores[meta.key])}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsed: ExploratoryOrdinalScore =
                        raw === '' ? null : (Number(raw) as 0 | 1 | 2);
                      setScores((prev) => ({ ...prev, [meta.key]: parsed }));
                    }}
                    className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900"
                  >
                    {SCORE_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.value === null ? '' : String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-slate-700">Reviewer comments / rationale</span>
              <textarea
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Note nuances, missing caveats, register issues, or reason for leaving any dimension unscored..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
              />
            </label>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Submit Exploratory Review Entry
            </button>
          </form>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">Recorded Reviews ({bundle.reviews.length})</h3>
        </div>
        {bundle.reviews.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No human reviews recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Review ID</th>
                  <th className="px-4 py-2.5">Record</th>
                  <th className="px-4 py-2.5">Reviewer</th>
                  <th className="px-4 py-2.5">Clarity</th>
                  <th className="px-4 py-2.5">Uncertainty</th>
                  <th className="px-4 py-2.5">Protection</th>
                  <th className="px-4 py-2.5">Language</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bundle.reviews.map((rev) => (
                  <tr key={rev.reviewId} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-800">{rev.reviewId}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-700">{rev.recordId}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-slate-800">{rev.reviewerId}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{rev.clarityScore ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{rev.uncertaintyScore ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{rev.userProtectionScore ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{rev.languageQualityScore ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">{rev.reviewDate}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteReview(rev.reviewId)}
                        aria-label={`Delete review ${rev.reviewId}`}
                        className="inline-flex items-center rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
