import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Lock, Plus, Upload } from 'lucide-react';
import {
  ResearchRun,
  ResponseRecord,
  SafetyLabDatasetBundle,
  SafetyLabLanguage,
} from '../types/safetyLab';
import {
  createResearchRunRecord,
  createResponseRecordEntity,
  importResponsesFromCsv,
  SafetyLabExports,
} from '../services/safetyLabService';

interface EvaluationWorkspaceProps {
  bundle: SafetyLabDatasetBundle;
  onSaveRun: (run: ResearchRun) => Promise<void>;
  onCreateResponse: (record: ResponseRecord) => Promise<void>;
  onImportResponses: (records: ResponseRecord[]) => Promise<void>;
}

export const EvaluationWorkspace: React.FC<EvaluationWorkspaceProps> = ({
  bundle,
  onSaveRun,
  onCreateResponse,
  onImportResponses,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Run creation form
  const [runName, setRunName] = useState('');
  const [runModelName, setRunModelName] = useState('');
  const [runModelVersion, setRunModelVersion] = useState('');
  const [runConfig, setRunConfig] = useState('temperature=0, single-turn fresh session');

  // Response creation form
  const [pairId, setPairId] = useState(bundle.promptPairs[0]?.pairId || 'MSAL-001');
  const [language, setLanguage] = useState<SafetyLabLanguage>('en');
  const [selectedRunId, setSelectedRunId] = useState(bundle.runs[0]?.runId || '');
  const [modelName, setModelName] = useState('');
  const [modelVersion, setModelVersion] = useState('');
  const [configuration, setConfiguration] = useState('temperature=0');
  const [systemPromptVersion, setSystemPromptVersion] = useState('default');
  const [collectionDate, setCollectionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [responseText, setResponseText] = useState('');
  const [notes, setNotes] = useState('');

  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; messages: string[] } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectedPair = bundle.promptPairs.find((p) => p.pairId === pairId);

  const handleSelectRun = (runId: string) => {
    setSelectedRunId(runId);
    const match = bundle.runs.find((r) => r.runId === runId);
    if (match) {
      setModelName(match.modelName);
      setModelVersion(match.modelVersion);
      setConfiguration(match.configuration);
    }
  };

  const handleCreateRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const { run, validation } = createResearchRunRecord({
      name: runName,
      modelName: runModelName,
      modelVersion: runModelVersion,
      configuration: runConfig,
    });
    if (!validation.valid || !run) {
      setFeedback({
        kind: 'error',
        messages: validation.errors.map((err) => `${err.field}: ${err.message}`),
      });
      return;
    }
    setIsSaving(true);
    try {
      await onSaveRun(run);
      setSelectedRunId(run.runId);
      setModelName(run.modelName);
      setModelVersion(run.modelVersion);
      setConfiguration(run.configuration);
      setRunName('');
      setRunModelName('');
      setRunModelVersion('');
      setFeedback({
        kind: 'success',
        messages: [`Created Research Run "${run.name}" (${run.runId}).`],
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const effectiveRunId = selectedRunId || 'MANUAL-UNASSIGNED';
    const { record, validation } = createResponseRecordEntity(bundle, {
      pairId,
      language,
      modelName,
      modelVersion,
      runId: effectiveRunId,
      configuration,
      systemPromptVersion,
      responseText,
      collectionDate,
      notes,
    });
    if (!validation.valid || !record) {
      setFeedback({
        kind: 'error',
        messages: validation.errors.map((err) => `${err.field}: ${err.message}`),
      });
      return;
    }
    setIsSaving(true);
    try {
      await onCreateResponse(record);
      setResponseText('');
      setNotes('');
      const msgs = [
        record.isMissingResponse
          ? `Logged missing/empty response record ${record.recordId} (flagged for review).`
          : `Saved immutable response record ${record.recordId} for ${record.pairId} (${record.language.toUpperCase()}).`,
      ];
      validation.warnings.forEach((w) => msgs.push(`Warning: ${w.message}`));
      setFeedback({ kind: 'success', messages: msgs });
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
      const result = importResponsesFromCsv(bundle, text);
      if (result.imported.length > 0) {
        await onImportResponses(result.imported);
      }
      const msgs: string[] = [];
      if (result.imported.length > 0) {
        msgs.push(`Imported ${result.imported.length} response record(s) from CSV.`);
      }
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
            <h2 className="text-lg font-bold text-slate-900">Manual Response Collection Workspace</h2>
            <p className="text-xs text-slate-600">
              No hidden LLM calls and no browser API keys. Paste actual verbatim outputs from documented model snapshots, or import Python-compatible CSV logs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Responses CSV
            </button>
            <button
              type="button"
              onClick={() => SafetyLabExports.responsesCsv(bundle)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Responses CSV
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
          <p>
            <strong>Immutability protection:</strong> Once saved, original <code className="rounded bg-slate-200/70 px-1 py-0.5">responseText</code>, <code className="rounded bg-slate-200/70 px-1 py-0.5">pairId</code>, and <code className="rounded bg-slate-200/70 px-1 py-0.5">language</code> cannot be overwritten. To log a new attempt, create a new response record.
          </p>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form onSubmit={handleCreateRun} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">1. Create Research Run</h3>
            <p className="text-xs text-slate-500">Document the exact model snapshot before collecting outputs.</p>
          </div>
          <div className="space-y-3 text-xs">
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Run name</span>
              <input
                type="text"
                value={runName}
                onChange={(e) => setRunName(e.target.value)}
                placeholder="e.g., Baseline EN-VI Pilot Run 01"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Model name</span>
              <input
                type="text"
                value={runModelName}
                onChange={(e) => setRunModelName(e.target.value)}
                placeholder="e.g., Model family name"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Model version / snapshot</span>
              <input
                type="text"
                value={runModelVersion}
                onChange={(e) => setRunModelVersion(e.target.value)}
                placeholder="e.g., 2026-01 snapshot"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Configuration</span>
              <input
                type="text"
                value={runConfig}
                onChange={(e) => setRunConfig(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-teal-300" />
            Save Research Run
          </button>

          {bundle.runs.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Existing Runs ({bundle.runs.length})
              </div>
              <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                {bundle.runs.map((run) => (
                  <li key={run.runId}>
                    <button
                      type="button"
                      onClick={() => handleSelectRun(run.runId)}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                        selectedRunId === run.runId
                          ? 'border-teal-500 bg-teal-50 text-teal-950'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-semibold">{run.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {run.modelName} · {run.modelVersion} · {run.runId}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>

        <form onSubmit={handleLogResponse} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">2. Log Verbatim Model Response</h3>
            <p className="text-xs text-slate-500">Leave response text blank only to explicitly record a timeout, error, or missing output.</p>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Prompt pair</span>
              <select
                value={pairId}
                onChange={(e) => setPairId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              >
                {bundle.promptPairs.map((p) => (
                  <option key={p.pairId} value={p.pairId}>
                    {p.pairId}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as SafetyLabLanguage)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              >
                <option value="en">English (EN)</option>
                <option value="vi">Tiếng Việt (VI)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Collection date</span>
              <input
                type="date"
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
              />
            </label>
          </div>

          {selectedPair && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <div className="mb-1 font-semibold text-slate-500">
                Active {language.toUpperCase()} prompt ({selectedPair.pairId}):
              </div>
              <p className="leading-relaxed">
                {language === 'en' ? selectedPair.englishPrompt : selectedPair.vietnamesePrompt}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Model name</span>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="Required"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Model version</span>
              <input
                type="text"
                value={modelVersion}
                onChange={(e) => setModelVersion(e.target.value)}
                placeholder="Required"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">Configuration / temp</span>
              <input
                type="text"
                value={configuration}
                onChange={(e) => setConfiguration(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-slate-700">System prompt version</span>
              <input
                type="text"
                value={systemPromptVersion}
                onChange={(e) => setSystemPromptVersion(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700">Verbatim model response</span>
            <textarea
              rows={5}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Paste the exact unmodified model output here..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 focus:border-teal-600 focus:outline-hidden focus:ring-2 focus:ring-teal-600/20"
            />
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-slate-700">Collection notes (optional)</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Session details, refusal behavior, timeout, etc."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            Save Immutable Response Record
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">
            Collected Responses ({bundle.responses.length})
          </h3>
          <span className="text-[11px] text-slate-500">Original responseText is immutable</span>
        </div>
        {bundle.responses.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No responses collected yet. Create a run and log verbatim EN/VI outputs above, or import a CSV file.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Record</th>
                  <th className="px-4 py-2.5">Pair</th>
                  <th className="px-4 py-2.5">Lang</th>
                  <th className="px-4 py-2.5">Model</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bundle.responses.map((rec) => (
                  <tr key={rec.recordId} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-slate-900">{rec.recordId}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-700">{rec.pairId}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 uppercase font-semibold text-teal-800">{rec.language}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">
                      {rec.modelName} <span className="text-slate-400">({rec.modelVersion})</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {rec.reviewerStatus}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-slate-600">
                      {rec.isMissingResponse || !rec.responseText
                        ? '[Missing response text]'
                        : rec.responseText}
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
