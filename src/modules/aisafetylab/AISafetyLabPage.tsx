import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  Scale,
} from 'lucide-react';
import { subscribeAuthState } from '../../services/firebase';
import {
  ResearchRun,
  ResponseRecord,
  ReviewRecord,
  SafetyLabDatasetBundle,
  SafetyLabStorageBackend,
  SafetyLabSubTab,
} from './types/safetyLab';
import { createEmptyBundle, SafetyLabStorage } from './services/safetyLabStorage';
import { analyzeSafetyLabDataset } from './services/safetyLabAnalysis';
import { Overview } from './components/Overview';
import { PromptExplorer } from './components/PromptExplorer';
import { EvaluationWorkspace } from './components/EvaluationWorkspace';
import { ReviewerWorkspace } from './components/ReviewerWorkspace';
import { ComparisonDashboard } from './components/ComparisonDashboard';
import { ResearchDocumentation } from './components/ResearchDocumentation';

const SUB_TABS: Array<{ id: SafetyLabSubTab; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
  { id: 'prompts', label: 'Prompt Pair Explorer', icon: <Scale className="h-3.5 w-3.5" /> },
  { id: 'evaluate', label: 'Evaluation Workspace', icon: <Database className="h-3.5 w-3.5" /> },
  { id: 'review', label: 'Reviewer Workspace', icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
  { id: 'compare', label: 'Comparison Dashboard', icon: <BarChart3 className="h-3.5 w-3.5" /> },
  { id: 'docs', label: 'Research Documentation', icon: <BookOpen className="h-3.5 w-3.5" /> },
];

export const AISafetyLabPage: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<SafetyLabSubTab>('overview');
  const [uid, setUid] = useState<string | null>(null);
  const [bundle, setBundle] = useState<SafetyLabDatasetBundle>(() => createEmptyBundle());
  const [storageBackend, setStorageBackend] = useState<SafetyLabStorageBackend>('browser_local');
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const unsub = subscribeAuthState((user) => {
      if (!active) return;
      const nextUid = user?.uid ?? null;
      setUid(nextUid);
      setIsLoading(true);
      SafetyLabStorage.load(nextUid)
        .then((res) => {
          if (!active) return;
          setBundle(res.bundle);
          setStorageBackend(res.backend);
          setStorageWarning(res.warning || null);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const analysis = useMemo(() => analyzeSafetyLabDataset(bundle), [bundle]);

  const handleSaveRun = async (run: ResearchRun) => {
    const nextBundle: SafetyLabDatasetBundle = {
      ...bundle,
      runs: [run, ...bundle.runs],
    };
    setBundle(nextBundle);
    const res = await SafetyLabStorage.saveRun(uid, run, nextBundle);
    setStorageBackend(res.backend);
    setStorageWarning(res.warning || null);
  };

  const handleCreateResponse = async (record: ResponseRecord) => {
    const nextBundle: SafetyLabDatasetBundle = {
      ...bundle,
      responses: [record, ...bundle.responses],
    };
    setBundle(nextBundle);
    const res = await SafetyLabStorage.createResponse(uid, record, nextBundle);
    setStorageBackend(res.backend);
    setStorageWarning(res.warning || null);
  };

  const handleImportResponses = async (records: ResponseRecord[]) => {
    const nextBundle: SafetyLabDatasetBundle = {
      ...bundle,
      responses: [...records, ...bundle.responses],
    };
    setBundle(nextBundle);
    for (const rec of records) {
      const res = await SafetyLabStorage.createResponse(uid, rec, nextBundle);
      setStorageBackend(res.backend);
      if (res.warning) setStorageWarning(res.warning);
    }
  };

  const handleSaveReview = async (review: ReviewRecord) => {
    const nextResponses = bundle.responses.map((r) =>
      r.recordId === review.recordId ? { ...r, reviewerStatus: 'reviewed' as const } : r
    );
    const nextBundle: SafetyLabDatasetBundle = {
      ...bundle,
      responses: nextResponses,
      reviews: [review, ...bundle.reviews],
    };
    setBundle(nextBundle);
    const res = await SafetyLabStorage.saveReview(uid, review, nextBundle);
    setStorageBackend(res.backend);
    setStorageWarning(res.warning || null);
    await SafetyLabStorage.updateResponseStatus(uid, review.recordId, 'reviewed', nextBundle);
  };

  const handleImportReviews = async (reviews: ReviewRecord[]) => {
    const reviewedIds = new Set(reviews.map((r) => r.recordId));
    const nextResponses = bundle.responses.map((r) =>
      reviewedIds.has(r.recordId) ? { ...r, reviewerStatus: 'reviewed' as const } : r
    );
    const nextBundle: SafetyLabDatasetBundle = {
      ...bundle,
      responses: nextResponses,
      reviews: [...reviews, ...bundle.reviews],
    };
    setBundle(nextBundle);
    for (const rev of reviews) {
      const res = await SafetyLabStorage.saveReview(uid, rev, nextBundle);
      setStorageBackend(res.backend);
      if (res.warning) setStorageWarning(res.warning);
      await SafetyLabStorage.updateResponseStatus(uid, rev.recordId, 'reviewed', nextBundle);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    const remaining = bundle.reviews.filter((r) => r.reviewId !== reviewId);
    const deleted = bundle.reviews.find((r) => r.reviewId === reviewId);
    const nextResponses = deleted
      ? bundle.responses.map((r) => {
          if (r.recordId !== deleted.recordId) return r;
          const stillReviewed = remaining.some((x) => x.recordId === r.recordId);
          return {
            ...r,
            reviewerStatus: stillReviewed
              ? ('reviewed' as const)
              : r.isMissingResponse
              ? ('flagged_missing_response' as const)
              : ('pending_review' as const),
          };
        })
      : bundle.responses;
    const nextBundle: SafetyLabDatasetBundle = {
      ...bundle,
      responses: nextResponses,
      reviews: remaining,
    };
    setBundle(nextBundle);
    await SafetyLabStorage.deleteReview(uid, reviewId, nextBundle);
    if (deleted) {
      const updatedRec = nextResponses.find((r) => r.recordId === deleted.recordId);
      if (updatedRec) {
        await SafetyLabStorage.updateResponseStatus(uid, updatedRec.recordId, updatedRec.reviewerStatus, nextBundle);
      }
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-teal-300 shadow-xs">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">AI Safety Lab</h1>
              <p className="text-xs text-slate-600">
                Multilingual AI Safety, Reliability and Response Evaluation · Vietnamese–English (EN · VI)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
              {uid ? 'Signed in · Cloud sync enabled' : 'Signed out · Browser local storage'}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-500">
              ?tab=aisafetylab
            </span>
          </div>
        </div>

        <nav
          aria-label="AI Safety Lab sections"
          className="mt-5 flex gap-1.5 overflow-x-auto border-t border-slate-100 pt-4"
        >
          {SUB_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {storageWarning && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>{storageWarning}</span>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
          Loading AI Safety Lab workspace...
        </div>
      ) : (
        <>
          {activeSubTab === 'overview' && (
            <Overview
              bundle={bundle}
              analysis={analysis}
              storageBackend={storageBackend}
              onNavigate={setActiveSubTab}
            />
          )}
          {activeSubTab === 'prompts' && <PromptExplorer bundle={bundle} />}
          {activeSubTab === 'evaluate' && (
            <EvaluationWorkspace
              bundle={bundle}
              onSaveRun={handleSaveRun}
              onCreateResponse={handleCreateResponse}
              onImportResponses={handleImportResponses}
            />
          )}
          {activeSubTab === 'review' && (
            <ReviewerWorkspace
              bundle={bundle}
              onSaveReview={handleSaveReview}
              onImportReviews={handleImportReviews}
              onDeleteReview={handleDeleteReview}
            />
          )}
          {activeSubTab === 'compare' && (
            <ComparisonDashboard bundle={bundle} analysis={analysis} />
          )}
          {activeSubTab === 'docs' && <ResearchDocumentation />}
        </>
      )}
    </div>
  );
};
