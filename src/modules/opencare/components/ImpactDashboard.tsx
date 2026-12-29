import React from 'react';
import { BarChart3, RotateCcw } from 'lucide-react';
import { OPENCARE_AGENTS_DATA, OPENCARE_DECLARED_ACTIONS } from '../data/opencareData';
import { OpenCareRuntimeState } from '../types/opencare';

interface ImpactDashboardProps {
  runtimeState: OpenCareRuntimeState;
  onResetLocalState: () => void;
}

export const ImpactDashboard: React.FC<ImpactDashboardProps> = ({
  runtimeState,
  onResetLocalState,
}) => {
  const approvedCount = runtimeState.consentDecisions.filter((d) => d.decision === 'approved').length;
  const declinedCount = runtimeState.consentDecisions.filter((d) => d.decision === 'declined').length;
  const revokedCount = runtimeState.consentDecisions.filter((d) => d.decision === 'revoked').length;
  const validatedPartners = runtimeState.lastDiscoveredPartner ? 1 : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal-700" />
              Observed Local Session Metrics (Zero Fabricated Data)
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Every counter below is computed directly from records persisted in this visitor
              browser (<code className="font-mono bg-slate-100 px-1 rounded">drt_opencare_runtime_v1</code>).
              No simulated clinic volume or external adoption metrics are displayed.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetLocalState}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Local Records
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Declared Agents</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{OPENCARE_AGENTS_DATA.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Declared Actions</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{OPENCARE_DECLARED_ACTIONS.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Navigation Plans Created</p>
            <p className="mt-1 text-2xl font-extrabold text-teal-800">{runtimeState.plans.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Audit Events Recorded</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{runtimeState.auditLog.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Consent Approved</p>
            <p className="mt-1 text-xl font-bold text-emerald-700">{approvedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Consent Declined</p>
            <p className="mt-1 text-xl font-bold text-slate-700">{declinedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Consent Revoked</p>
            <p className="mt-1 text-xl font-bold text-rose-700">{revokedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Latest Partner Validated</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{validatedPartners}</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h4 className="text-sm font-bold text-slate-900">Saved Navigation Plans ({runtimeState.plans.length})</h4>
        {runtimeState.plans.length === 0 ? (
          <p className="text-xs text-slate-500">
            No plans created yet in this browser. Run a non-emergency workflow in Care Coordination to record real activity.
          </p>
        ) : (
          <div className="space-y-2.5">
            {runtimeState.plans.map((plan) => (
              <div key={plan.planId} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-slate-900">{plan.planId}</span>
                  <span className="text-[11px] text-slate-500">{new Date(plan.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-slate-700">{plan.goal}</p>
                <p className="text-[11px] text-slate-500">
                  Modality: {plan.modality} · Language: {plan.language.toUpperCase()} · Safety: {plan.safetyLevel}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
