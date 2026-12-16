import React, { useEffect, useState } from 'react';
import { ShieldCheck, Camera, Lock, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  VITALGARDEN_CONSENT_VERSION,
  VITALGARDEN_PRIVACY_DISCLOSURES,
} from '../../services/vitalGardenPrivacyService';
import type { VitalGardenConsentRecord } from '../../types/vitalGarden';

interface VitalGardenConsentProps {
  consent: VitalGardenConsentRecord;
  onGrantConsent: (opts: {
    telemetryEnabled: boolean;
    aiReflectionOptIn: boolean;
    retentionDays: 0 | 7 | 30 | 90;
  }) => Promise<void>;
  onWithdrawConsent: () => Promise<void>;
  onEnterMindfulness?: () => void;
  busy?: boolean;
}

export const VitalGardenConsent: React.FC<VitalGardenConsentProps> = ({
  consent,
  onGrantConsent,
  onWithdrawConsent,
  onEnterMindfulness,
  busy = false,
}) => {
  const [telemetryEnabled, setTelemetryEnabled] = useState<boolean>(consent.telemetryEnabled);
  const [aiReflectionOptIn, setAiReflectionOptIn] = useState<boolean>(consent.aiReflectionOptIn);
  const [retentionDays, setRetentionDays] = useState<0 | 7 | 30 | 90>(consent.retentionDays ?? 30);
  const [acknowledged, setAcknowledged] = useState<boolean>(consent.cameraConsentGranted);

  useEffect(() => {
    setTelemetryEnabled(Boolean(consent.telemetryEnabled));
    setAiReflectionOptIn(Boolean(consent.aiReflectionOptIn));
    setRetentionDays(consent.retentionDays ?? 30);
    setAcknowledged(Boolean(consent.cameraConsentGranted));
  }, [
    consent.telemetryEnabled,
    consent.aiReflectionOptIn,
    consent.retentionDays,
    consent.cameraConsentGranted,
  ]);

  return (
    <div className="rounded-2xl border border-emerald-400/20 bg-[#12211C] p-6 sm:p-8 text-slate-100 shadow-xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Camera Consent &amp; Data Handling ({VITALGARDEN_CONSENT_VERSION})</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Explicit Consent Before Camera Sensing
          </h2>
          <p className="text-sm text-slate-300">
            VitalGarden never activates your webcam until you review and explicitly consent below. You may pause, stop sensing, or withdraw consent at any moment.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-lg border text-xs font-semibold bg-black/30 border-white/10">
          {consent.cameraConsentGranted ? (
            <span className="text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Camera Consent Granted
            </span>
          ) : (
            <span className="text-amber-200 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              Camera Consent Required
            </span>
          )}
        </div>
      </div>

      {/* Plain-language disclosures grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {VITALGARDEN_PRIVACY_DISCLOSURES.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1.5"
          >
            <h3 className="text-sm font-semibold text-emerald-200">{item.title}</h3>
            <p className="text-xs leading-relaxed text-slate-300">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Granular user privacy switches */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-4 sm:p-5">
        <label className="flex items-start justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-white">
              SmartSpectra Aggregate SDK Telemetry (OFF by default)
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              VitalGarden overrides the SDK&apos;s built-in default so <code className="text-emerald-300">enableTelemetry</code> starts <strong>OFF (false)</strong>. Check only if you wish to opt in to Presage SDK aggregate diagnostics; VitalGarden cannot remotely delete logs on Presage&apos;s servers.
            </p>
          </div>
          <input
            type="checkbox"
            checked={telemetryEnabled}
            onChange={(e) => setTelemetryEnabled(e.target.checked)}
            className="mt-1 h-5 w-5 accent-emerald-400 rounded cursor-pointer shrink-0"
            aria-label="Enable SmartSpectra aggregate SDK telemetry"
          />
        </label>

        <div className="border-t border-white/10 pt-3">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">
                Optional Post-Session AI Journal Reflection (OFF by default)
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                When enabled, only your participation duration, seed/zone names, and optional journal note are sent after a session to draft a brief non-diagnostic reflection. Camera frames and physiological measurements are never sent to AI.
              </p>
            </div>
            <input
              type="checkbox"
              checked={aiReflectionOptIn}
              onChange={(e) => setAiReflectionOptIn(e.target.checked)}
              className="mt-1 h-5 w-5 accent-emerald-400 rounded cursor-pointer shrink-0"
              aria-label="Opt in to optional post-session AI reflection"
            />
          </label>
        </div>

        <div className="border-t border-white/10 pt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-white">
              Automatic Session Summary Retention Policy
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Choose when saved participation summaries expire automatically (raw video frames are never stored at all).
            </p>
          </div>
          <select
            value={retentionDays}
            onChange={(e) => setRetentionDays(Number(e.target.value) as 0 | 7 | 30 | 90)}
            aria-label="Session summary retention policy"
            className="min-h-[40px] rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs font-semibold text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
          >
            <option value={7}>Auto-delete after 7 days</option>
            <option value={30}>Auto-delete after 30 days (Recommended)</option>
            <option value={90}>Auto-delete after 90 days</option>
            <option value={0}>Keep until I manually delete</option>
          </select>
        </div>

        <div className="border-t border-white/10 pt-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 h-5 w-5 accent-emerald-400 rounded cursor-pointer shrink-0"
              aria-label="Acknowledge camera data handling and non-diagnostic disclosure"
            />
            <span className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              I understand that VitalGarden processes camera frames in memory through @smartspectra/node-sdk (communicating with Presage Technologies APIs when live) without storing raw video, saves only minimal participation summaries, and is not a medical or diagnostic tool.
            </span>
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!acknowledged || busy}
            onClick={() => onGrantConsent({ telemetryEnabled, aiReflectionOptIn, retentionDays })}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-bold text-sm transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Camera className="w-4 h-4" />
            <span>{consent.cameraConsentGranted ? 'Update Consent & Preferences' : 'Grant Camera Consent'}</span>
          </button>

          {consent.cameraConsentGranted && (
            <button
              type="button"
              disabled={busy}
              onClick={onWithdrawConsent}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-sm font-semibold transition cursor-pointer"
            >
              <EyeOff className="w-4 h-4" />
              <span>Withdraw Consent</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onEnterMindfulness && (
            <button
              type="button"
              onClick={onEnterMindfulness}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-teal-400/40 bg-teal-500/15 hover:bg-teal-500/25 text-teal-100 text-sm font-semibold transition cursor-pointer"
            >
              <span>Use Mindfulness Studio (No Camera)</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-slate-400">
        <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>Session summaries can be individually or completely deleted at any time in History &amp; Privacy Settings.</span>
      </div>
    </div>
  );
};
