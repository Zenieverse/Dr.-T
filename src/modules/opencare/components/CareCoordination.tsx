import React, { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { OPENCARE_PUBLIC_ORIGIN } from '../data/opencareData';
import {
  createLocalCareNavigationPlan,
  evaluateOpenCareSafety,
  queryPartnerDemoFixtures,
  recordLocalConsentDecision,
} from '../services/opencareClient';
import {
  CareNavigationPlan,
  DelegationTraceStep,
  OpenCareRuntimeState,
  PartnerDemoListing,
  SafetyEvaluationResult,
} from '../types/opencare';

interface CareCoordinationProps {
  runtimeState: OpenCareRuntimeState;
  onStateChange: (next: OpenCareRuntimeState) => void;
}

export const CareCoordination: React.FC<CareCoordinationProps> = ({
  runtimeState,
  onStateChange,
}) => {
  const [requestText, setRequestText] = useState<string>(
    'Find a non-emergency primary care navigation desk with telehealth and Vietnamese language support.'
  );
  const [modality, setModality] = useState<'in_person' | 'telehealth' | 'either'>('telehealth');
  const [language, setLanguage] = useState<'en' | 'vi' | 'es' | 'other'>('vi');
  const [timeframe, setTimeframe] = useState<string>('within 2 weeks');
  const [requireStepFree, setRequireStepFree] = useState<boolean>(true);
  const [requireEveningHours, setRequireEveningHours] = useState<boolean>(false);

  const [safetyResult, setSafetyResult] = useState<SafetyEvaluationResult | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [createdPlan, setCreatedPlan] = useState<CareNavigationPlan | null>(null);
  const [trace, setTrace] = useState<DelegationTraceStep[]>([]);
  const [pendingPartnerPreview, setPendingPartnerPreview] = useState<boolean>(false);
  const [partnerResults, setPartnerResults] = useState<PartnerDemoListing[] | null>(null);
  const [partnerDecisionMessage, setPartnerDecisionMessage] = useState<string | null>(null);

  const minimalPartnerPayload = {
    serviceType: 'all',
    language: language === 'other' ? 'en' : language,
    requireStepFree,
    requireTelehealth: modality === 'telehealth',
    requireEveningHours,
  };

  const handleRunWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    setPlanError(null);
    setPartnerResults(null);
    setPartnerDecisionMessage(null);
    setPendingPartnerPreview(false);

    const safety = evaluateOpenCareSafety(requestText);
    setSafetyResult(safety);

    if (!safety.ok) {
      setPlanError(safety.reason || 'Provide a non-empty care-navigation request.');
      return;
    }

    if (safety.level === 'emergency_escalation') {
      setCreatedPlan(null);
      setTrace([
        {
          step: 1,
          agentId: 'opencare_orchestrator',
          agentName: 'OpenCare Orchestrator',
          action: 'Route incoming request to deterministic Safety Sentinel first',
          status: 'completed',
          detail: 'Autonomous delegation paused pending emergency check.',
        },
        {
          step: 2,
          agentId: 'safety_sentinel',
          agentName: 'Safety Sentinel',
          action: 'website_get_safety_guidance',
          status: 'blocked_for_safety',
          detail: `Emergency cue detected: ${(safety.matchedSignals || []).map((s) => s.label).join(', ')}. Automated navigation halted.`,
        },
      ]);
      return;
    }

    const planRes = createLocalCareNavigationPlan(runtimeState, {
      goal: requestText,
      modality,
      language,
      timeframe,
    });

    if (!planRes.ok) {
      setPlanError(planRes.reason);
      return;
    }

    onStateChange(planRes.state);
    setCreatedPlan(planRes.plan);
    setPendingPartnerPreview(true);
    setTrace([
      {
        step: 1,
        agentId: 'safety_sentinel',
        agentName: 'Safety Sentinel',
        action: 'website_get_safety_guidance',
        status: 'completed',
        detail: `Deterministic screening returned: ${safety.level}. Zero autonomous LLM override.`,
      },
      {
        step: 2,
        agentId: 'health_intake_agent',
        agentName: 'Health Intake Agent',
        action: 'Structure non-personal criteria',
        status: 'completed',
        detail: `Modality=${modality}, language=${language.toUpperCase()}, timeframe="${timeframe}".`,
      },
      {
        step: 3,
        agentId: 'care_navigator',
        agentName: 'Care Navigator',
        action: 'website_create_care_navigation_plan',
        status: 'completed',
        detail: `Saved plan ${planRes.plan.planId} locally in visitor browser.`,
      },
      {
        step: 4,
        agentId: 'consent_guardian',
        agentName: 'Consent Guardian',
        action: 'Prepare minimal partner payload preview',
        status: 'awaiting_consent',
        detail: 'Waiting for explicit Approve or Decline before querying OpenCare Partner Directory (Demo).',
      },
    ]);
  };

  const handlePartnerConsent = (decision: 'approved' | 'declined') => {
    const partnerOrigin =
      typeof window !== 'undefined' ? window.location.origin : OPENCARE_PUBLIC_ORIGIN;
    const fields = Object.keys(minimalPartnerPayload);
    const consentRes = recordLocalConsentDecision(runtimeState, {
      partnerOrigin,
      decision,
      sharedFields: fields,
      purpose: 'Query OpenCare Partner Directory (Demo) with non-personal service criteria.',
      expectedVersion: runtimeState.version,
    });
    if (!consentRes.ok) {
      setPlanError(consentRes.reason);
      return;
    }
    onStateChange(consentRes.state);
    setPendingPartnerPreview(false);

    if (decision === 'declined') {
      setPartnerResults(null);
      setPartnerDecisionMessage('Partner lookup declined. Zero fields were sent to the partner directory.');
      setTrace((prev) => [
        ...prev.slice(0, 3),
        {
          step: 4,
          agentId: 'consent_guardian',
          agentName: 'Consent Guardian',
          action: 'website_record_consent_decision (declined)',
          status: 'declined',
          detail: `Recorded ${consentRes.record.consentId}. External query stopped.`,
        },
      ]);
      return;
    }

    const matches = queryPartnerDemoFixtures(minimalPartnerPayload);
    setPartnerResults(matches);
    setPartnerDecisionMessage(
      `Consent approved (${consentRes.record.consentId}). Queried synthetic demonstration fixtures using non-PII criteria only.`
    );
    setTrace((prev) => [
      ...prev.slice(0, 3),
      {
        step: 4,
        agentId: 'consent_guardian',
        agentName: 'Consent Guardian',
        action: 'website_record_consent_decision (approved)',
        status: 'completed',
        detail: `Approved fields: ${fields.join(', ')}. Matched ${matches.length} demo fixture(s).`,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleRunWorkflow}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Care Coordination Workbench</h3>
            <p className="mt-1 text-xs text-slate-600">
              Every request passes deterministic Safety Sentinel screening first, rejects personal
              identifiers, creates a local plan, and pauses before any partner directory lookup.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="opencare-request" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Non-emergency care navigation goal (avoid names, emails, phone numbers, or IDs)
          </label>
          <textarea
            id="opencare-request"
            rows={3}
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-hidden focus:ring-2 focus:ring-teal-700/20"
            placeholder="Describe what administrative navigation help you need..."
          />
          <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
            <button
              type="button"
              onClick={() =>
                setRequestText(
                  'Find a non-emergency primary care navigation desk with telehealth and Vietnamese language support.'
                )
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700 hover:bg-slate-100"
            >
              Sample: Telehealth VI
            </button>
            <button
              type="button"
              onClick={() => setRequestText('I have crushing chest pain and trouble breathing right now.')}
              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-800 hover:bg-rose-100"
            >
              Test Emergency Boundary
            </button>
            <button
              type="button"
              onClick={() => setRequestText('Contact me at patient.demo@example.com for follow-up.')}
              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900 hover:bg-amber-100"
            >
              Test PII Refusal
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="opencare-modality" className="block text-xs font-semibold text-slate-700 mb-1">
              Modality
            </label>
            <select
              id="opencare-modality"
              value={modality}
              onChange={(e) => setModality(e.target.value as 'in_person' | 'telehealth' | 'either')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="telehealth">Telehealth</option>
              <option value="in_person">In-person</option>
              <option value="either">Either</option>
            </select>
          </div>
          <div>
            <label htmlFor="opencare-lang" className="block text-xs font-semibold text-slate-700 mb-1">
              Language Preference
            </label>
            <select
              id="opencare-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en' | 'vi' | 'es' | 'other')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="en">English (EN)</option>
              <option value="vi">Vietnamese (VI)</option>
              <option value="es">Spanish (ES)</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="opencare-time" className="block text-xs font-semibold text-slate-700 mb-1">
              Timeframe
            </label>
            <input
              id="opencare-time"
              type="text"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requireStepFree}
              onChange={(e) => setRequireStepFree(e.target.checked)}
              className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
            Require step-free access
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requireEveningHours}
              onChange={(e) => setRequireEveningHours(e.target.checked)}
              className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
            Require evening hours
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
        >
          <ClipboardList className="h-4 w-4" />
          Run Safety Screen & Create Plan
        </button>

        {planError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 flex items-start gap-2">
            <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{planError}</span>
          </div>
        )}
      </form>

      {safetyResult && safetyResult.ok && (
        <section
          className={`rounded-2xl border p-5 flex items-start gap-3 ${
            safetyResult.level === 'emergency_escalation'
              ? 'border-rose-300 bg-rose-50 text-rose-950'
              : safetyResult.level === 'urgent_clinician_review'
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
          }`}
        >
          {safetyResult.level === 'emergency_escalation' ? (
            <AlertOctagon className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
          ) : safetyResult.level === 'urgent_clinician_review' ? (
            <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
          )}
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-bold">
              Safety Sentinel:{' '}
              {safetyResult.level === 'emergency_escalation'
                ? 'Emergency Escalation Triggered'
                : safetyResult.level === 'urgent_clinician_review'
                  ? 'Urgent Clinician Review Advised'
                  : 'Non-Emergency Navigation Permitted'}
            </p>
            <p>{safetyResult.guidance}</p>
            <p className="text-[11px] opacity-80">{safetyResult.disclaimer}</p>
          </div>
        </section>
      )}

      {trace.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h4 className="text-sm font-bold text-slate-900">Specialist Delegation Trace</h4>
          <div className="space-y-2.5">
            {trace.map((item) => (
              <div
                key={`${item.step}-${item.agentId}`}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
              >
                <span className="font-mono font-bold text-slate-500 mt-0.5">0{item.step}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{item.agentName}</span>
                    <span className="font-mono text-[11px] text-slate-600">{item.action}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {createdPlan && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs font-mono text-teal-700">{createdPlan.planId}</p>
              <h4 className="text-base font-bold text-slate-900">Administrative Care-Navigation Checklist</h4>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
          </div>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700">
            {createdPlan.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <p className="text-[11px] text-slate-500">{createdPlan.nonDiagnosticNotice}</p>
        </section>
      )}

      {pendingPartnerPreview && (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-6 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-indigo-950">
              Consent Gate: OpenCare Partner Directory (Demo)
            </h4>
            <p className="mt-1 text-xs text-indigo-900">
              Review the exact minimal payload before querying the demonstration partner directory.
              Zero personal identifiers (name, email, phone, DOB, MRN, diagnosis) are included.
            </p>
          </div>
          <pre className="rounded-xl border border-indigo-200 bg-white p-3.5 text-xs font-mono text-slate-800 overflow-x-auto">
            {JSON.stringify(minimalPartnerPayload, null, 2)}
          </pre>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handlePartnerConsent('approved')}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Approve & Query Demo Partner
            </button>
            <button
              type="button"
              onClick={() => handlePartnerConsent('declined')}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Decline Partner Lookup
            </button>
          </div>
        </section>
      )}

      {partnerDecisionMessage && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700">
          {partnerDecisionMessage}
        </div>
      )}

      {partnerResults && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900">
              Demo Partner Matches ({partnerResults.length})
            </h4>
            <span className="text-[11px] font-semibold text-amber-800">
              Synthetic demonstration fixtures — NOT real healthcare providers
            </span>
          </div>
          {partnerResults.length === 0 ? (
            <p className="text-xs text-slate-600">
              No synthetic fixtures matched every selected filter. Relax evening hours or language filters to inspect more fixtures.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {partnerResults.map((item) => (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">{item.name}</p>
                    <span className="font-mono text-[10px] text-slate-500">{item.id}</span>
                  </div>
                  <p className="text-slate-600">
                    Languages: {item.languages.join(', ').toUpperCase()} · Step-free: {item.stepFreeAccess ? 'Yes' : 'No'} · Telehealth: {item.telehealthAvailable ? 'Yes' : 'No'} · Evening: {item.eveningHours ? 'Yes' : 'No'}
                  </p>
                  <p className="text-slate-500">
                    Mon–Fri {item.hours.mon_fri} · Sat {item.hours.sat} · Sun {item.hours.sun}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
