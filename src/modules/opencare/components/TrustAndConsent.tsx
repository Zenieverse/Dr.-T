import React, { useState } from 'react';
import { History, Lock, ShieldCheck, XCircle } from 'lucide-react';
import { OPENCARE_PUBLIC_ORIGIN } from '../data/opencareData';
import { recordLocalConsentDecision } from '../services/opencareClient';
import { OpenCareRuntimeState } from '../types/opencare';

interface TrustAndConsentProps {
  runtimeState: OpenCareRuntimeState;
  pendingOrigin: string | null;
  pendingBrand: string | null;
  onStateChange: (next: OpenCareRuntimeState) => void;
  onClearPending: () => void;
}

export const TrustAndConsent: React.FC<TrustAndConsentProps> = ({
  runtimeState,
  pendingOrigin,
  pendingBrand,
  onStateChange,
  onClearPending,
}) => {
  const [partnerOrigin, setPartnerOrigin] = useState<string>(
    pendingOrigin || `${OPENCARE_PUBLIC_ORIGIN}`
  );
  const [purpose, setPurpose] = useState<string>(
    pendingBrand
      ? `Validate and query non-personal service criteria with ${pendingBrand}.`
      : 'Query public non-personal clinic hours, language support, and step-free accessibility.'
  );
  const [fieldsInput, setFieldsInput] = useState<string>(
    'serviceType, language, requireStepFree, requireTelehealth'
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const submitDecision = (decision: 'approved' | 'declined' | 'revoked', originOverride?: string) => {
    const sharedFields = fieldsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = recordLocalConsentDecision(runtimeState, {
      partnerOrigin: originOverride || partnerOrigin,
      decision,
      sharedFields,
      purpose,
      expectedVersion: runtimeState.version,
    });
    if (!res.ok) {
      setFeedback({ ok: false, text: res.reason });
      return;
    }
    onStateChange(res.state);
    setFeedback({
      ok: true,
      text: `Recorded ${res.record.decision} decision (${res.record.consentId}) for ${res.record.partnerOrigin}.`,
    });
    onClearPending();
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="h-4 w-4 text-teal-700" />
              Partner Permission Preview & Consent Gate
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Preview exact fields before any partner origin is approved. Personal identifiers (name,
              email, phone, SSN, DOB, address, MRN, diagnosis) are deterministically refused.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">State v{runtimeState.version}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="consent-origin" className="block text-xs font-semibold text-slate-700 mb-1">
              Partner Origin (HTTPS required outside localhost)
            </label>
            <input
              id="consent-origin"
              type="url"
              value={partnerOrigin}
              onChange={(e) => setPartnerOrigin(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="consent-fields" className="block text-xs font-semibold text-slate-700 mb-1">
              Proposed Shared Fields (comma-separated)
            </label>
            <input
              id="consent-fields"
              type="text"
              value={fieldsInput}
              onChange={(e) => setFieldsInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="consent-purpose" className="block text-xs font-semibold text-slate-700 mb-1">
            Stated Purpose
          </label>
          <input
            id="consent-purpose"
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => submitDecision('approved')}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Approve Origin
          </button>
          <button
            type="button"
            onClick={() => submitDecision('declined')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => submitDecision('revoked')}
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            Revoke Future Access
          </button>
          <button
            type="button"
            onClick={() => setFieldsInput('serviceType, patientEmail, diagnosis')}
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
          >
            Test PII Blocker
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-xl border p-3.5 text-xs flex items-start gap-2 ${
              feedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {feedback.ok ? (
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h4 className="text-sm font-bold text-slate-900">
            Recorded Consent Decisions ({runtimeState.consentDecisions.length})
          </h4>
          {runtimeState.consentDecisions.length === 0 ? (
            <p className="text-xs text-slate-500">
              No consent decisions recorded yet. Approve, decline, or revoke a partner origin above or via Care Coordination.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {runtimeState.consentDecisions.map((d) => (
                <div key={d.consentId} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-900">{d.consentId}</span>
                    <span
                      className={`font-bold uppercase text-[10px] ${
                        d.decision === 'approved'
                          ? 'text-emerald-700'
                          : d.decision === 'revoked'
                            ? 'text-rose-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {d.decision}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-600 break-all">{d.partnerOrigin}</p>
                  <p className="text-slate-700">{d.purpose}</p>
                  <p className="text-[11px] text-slate-500">
                    Fields: {d.sharedFields.length > 0 ? d.sharedFields.join(', ') : 'None'}
                  </p>
                  {d.decision === 'approved' && (
                    <button
                      type="button"
                      onClick={() => submitDecision('revoked', d.partnerOrigin)}
                      className="text-[11px] font-semibold text-rose-700 hover:underline pt-0.5"
                    >
                      Revoke this origin
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <History className="h-4 w-4 text-slate-600" />
            Local Audit History ({runtimeState.auditLog.length})
          </h4>
          {runtimeState.auditLog.length === 0 ? (
            <p className="text-xs text-slate-500">
              No audit events recorded yet. Actions are logged locally in this browser.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {runtimeState.auditLog.map((entry) => (
                <div key={entry.auditId} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{entry.eventType}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-slate-600">{entry.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
