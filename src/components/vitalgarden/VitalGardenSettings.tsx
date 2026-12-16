import React, { useState } from 'react';
import { Settings, ShieldCheck, Trash2, EyeOff, Download, UserCheck } from 'lucide-react';
import {
  VITALGARDEN_APP_VERSION,
  type VitalGardenAccessibilitySettings,
  type VitalGardenConsentRecord,
} from '../../types/vitalGarden';

interface VitalGardenSettingsProps {
  consent: VitalGardenConsentRecord;
  a11y: VitalGardenAccessibilitySettings;
  isSignedIn: boolean;
  accountLabel: string;
  onSignInGoogle: () => Promise<void>;
  onUpdateConsent: (
    updates: Partial<
      Pick<
        VitalGardenConsentRecord,
        'cameraConsentGranted' | 'telemetryEnabled' | 'aiReflectionOptIn' | 'retentionDays'
      >
    >
  ) => Promise<void>;
  onWithdrawConsent: () => Promise<void>;
  onChangeA11y: (next: VitalGardenAccessibilitySettings) => void;
  onExportData: () => Promise<void>;
  onDeleteAllSessions: () => Promise<void>;
}

export const VitalGardenSettings: React.FC<VitalGardenSettingsProps> = ({
  consent,
  a11y,
  isSignedIn,
  accountLabel,
  onSignInGoogle,
  onUpdateConsent,
  onWithdrawConsent,
  onChangeA11y,
  onExportData,
  onDeleteAllSessions,
}) => {
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12211C] p-6 text-slate-100 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <span>Privacy, Data Retention &amp; Accessibility Controls</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Manage camera consent, SmartSpectra aggregate telemetry opt-out, automatic retention schedule, optional AI reflections, data export, and saved session records.
          </p>
        </div>
        <span className="text-[11px] font-mono text-emerald-300 bg-black/30 border border-white/10 px-2.5 py-1 rounded-lg">
          VitalGarden v{VITALGARDEN_APP_VERSION}
        </span>
      </div>

      {statusNotice && (
        <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
          {statusNotice}
        </div>
      )}

      {/* Account & Storage Isolation */}
      <section className="rounded-xl border border-white/10 bg-black/25 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-white flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>
              {isSignedIn ? 'Cloud Firestore Account Sync Active' : 'Guest Local Browser Mode'}
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-0.5">
            Active scope: <span className="font-mono text-emerald-200">{accountLabel}</span> ·{' '}
            {isSignedIn
              ? 'Consent and participation summaries sync privately to your Firebase UID.'
              : 'Records remain isolated to this browser unless you sign in with Google.'}
          </p>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={async () => {
              await onSignInGoogle();
              setStatusNotice('Account sync refreshed.');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-semibold cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Sign In for Cloud Sync</span>
          </button>
        )}
      </section>

      {/* Privacy Preferences */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-emerald-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          Privacy &amp; Data Governance
        </h3>

        <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">Camera Consent Status</div>
              <div className="text-xs text-slate-300">
                {consent.cameraConsentGranted
                  ? `Granted (${consent.consentVersion})`
                  : 'Not granted — live camera capture is blocked.'}
              </div>
            </div>
            {consent.cameraConsentGranted && (
              <button
                type="button"
                onClick={async () => {
                  await onWithdrawConsent();
                  setStatusNotice('Camera consent withdrawn and opt-in AI reflections disabled.');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-semibold cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Withdraw Camera Consent</span>
              </button>
            )}
          </div>

          <label className="flex items-start justify-between gap-4 border-t border-white/10 pt-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">
                SmartSpectra SDK Telemetry (<code className="text-emerald-300">enableTelemetry</code> · Default: OFF)
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Passed explicitly to the native SmartSpectraSDK constructor. VitalGarden defaults this to <strong>OFF (false)</strong> unless opted in; upstream Presage server logs are governed by Presage policies and cannot be remotely deleted by VitalGarden.
              </p>
            </div>
            <input
              type="checkbox"
              checked={consent.telemetryEnabled}
              onChange={async (e) => {
                await onUpdateConsent({ telemetryEnabled: e.target.checked });
                setStatusNotice(
                  e.target.checked
                    ? 'SmartSpectra aggregate SDK telemetry enabled for future sessions.'
                    : 'SmartSpectra aggregate SDK telemetry opted out.'
                );
              }}
              className="mt-1 h-5 w-5 accent-emerald-400 cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-start justify-between gap-4 border-t border-white/10 pt-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">
                Optional Post-Session Gemini Journal Reflection (Default: OFF)
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                When enabled, allows optional post-session reflection generation using participation summary only (never camera frames or diagnostic labels).
              </p>
            </div>
            <input
              type="checkbox"
              checked={consent.aiReflectionOptIn}
              onChange={async (e) => {
                await onUpdateConsent({ aiReflectionOptIn: e.target.checked });
                setStatusNotice(
                  e.target.checked
                    ? 'Optional post-session reflection opted in.'
                    : 'Optional post-session reflection disabled.'
                );
              }}
              className="mt-1 h-5 w-5 accent-emerald-400 cursor-pointer shrink-0"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3">
            <div>
              <div className="text-sm font-semibold text-white">
                Session History Retention Window
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Automatically prunes participation summaries older than your chosen window.
              </p>
            </div>
            <select
              aria-label="Session history retention window"
              value={consent.retentionDays ?? 30}
              onChange={async (e) => {
                const days = Number(e.target.value) as 0 | 7 | 30 | 90;
                await onUpdateConsent({ retentionDays: days });
                setStatusNotice(
                  days === 0
                    ? 'Retention set to Manual Deletion Only.'
                    : `Retention set to automatically prune summaries older than ${days} days.`
                );
              }}
              className="min-h-[38px] rounded-xl bg-black/40 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <option value={7}>7 days</option>
              <option value={30}>30 days (Recommended)</option>
              <option value={90}>90 days</option>
              <option value={0}>Manual deletion only</option>
            </select>
          </div>
        </div>
      </section>

      {/* Accessibility Preferences */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-emerald-200">Accessibility &amp; Sensory Comfort</h3>
        <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm text-white">Reduced Motion (disables canopy sway &amp; weather particles)</span>
            <input
              type="checkbox"
              checked={a11y.reducedMotion}
              onChange={(e) => onChangeA11y({ ...a11y, reducedMotion: e.target.checked })}
              className="h-5 w-5 accent-emerald-400 cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-4 border-t border-white/10 pt-3 cursor-pointer">
            <span className="text-sm text-white">High Contrast Canvas Borders &amp; Text</span>
            <input
              type="checkbox"
              checked={a11y.highContrast}
              onChange={(e) => onChangeA11y({ ...a11y, highContrast: e.target.checked })}
              className="h-5 w-5 accent-emerald-400 cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-4 border-t border-white/10 pt-3 cursor-pointer">
            <span className="text-sm text-white">Optional 4–6 Visual Breathing Pacer Overlay</span>
            <input
              type="checkbox"
              checked={a11y.guidedBreathingEnabled}
              onChange={(e) =>
                onChangeA11y({ ...a11y, guidedBreathingEnabled: e.target.checked })
              }
              className="h-5 w-5 accent-emerald-400 cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* Data Export */}
      <section className="rounded-xl border border-emerald-400/25 bg-emerald-950/20 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-emerald-200">Export Your VitalGarden Data</div>
          <p className="text-xs text-slate-300 mt-0.5">
            Download a portable JSON copy of your consent preferences, personal goals, and saved participation summaries.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await onExportData();
            setStatusNotice('Exported VitalGarden JSON archive.');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl border border-emerald-400/40 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 text-xs font-bold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export My Data (JSON)</span>
        </button>
      </section>

      {/* Data Erasure */}
      <section className="rounded-xl border border-rose-400/25 bg-rose-950/20 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-rose-200">Delete Stored Session Summaries</div>
          <p className="text-xs text-slate-300 mt-0.5">
            Permanently deletes your saved VitalGarden participation history from local and cloud storage.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await onDeleteAllSessions();
            setStatusNotice('All VitalGarden session summaries deleted.');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete All VitalGarden Sessions</span>
        </button>
      </section>
    </div>
  );
};
