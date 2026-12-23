import React, { useState } from 'react';
import {
  Sprout,
  Camera,
  ShieldCheck,
  Trees,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Compass,
  Wind,
  HelpCircle,
  X,
} from 'lucide-react';
import type {
  GardenProgressionSnapshot,
  VitalGardenConsentRecord,
  VitalGardenSdkReadiness,
} from '../../types/vitalGarden';

interface VitalGardenHomeProps {
  readiness: VitalGardenSdkReadiness | null;
  consent: VitalGardenConsentRecord;
  progression: GardenProgressionSnapshot;
  onStartLiveFlow: () => void;
  onStartMindfulness: () => void;
  onOpenConsent: () => void;
  onOpenAchievements: () => void;
  onOpenHelp: () => void;
}

export const VitalGardenHome: React.FC<VitalGardenHomeProps> = ({
  readiness,
  consent,
  progression,
  onStartLiveFlow,
  onStartMindfulness,
  onOpenConsent,
  onOpenAchievements,
  onOpenHelp,
}) => {
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    progression.completedSessionsCount === 0
  );

  return (
    <div className="space-y-6">
      {/* First-Use Onboarding Guide */}
      {showOnboarding && (
        <section className="rounded-2xl border border-teal-400/30 bg-teal-950/35 px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="space-y-1 max-w-3xl">
            <div className="font-bold text-teal-200 uppercase tracking-wider text-[11px]">
              Welcome to VitalGarden — 2 Ways to Experience Your Sanctuary
            </div>
            <p className="text-slate-200 leading-relaxed">
              1) <strong>Live Camera Garden</strong> connects with explicit consent to <code className="text-emerald-300">@smartspectra/node-sdk</code> for real-time contactless sensing · 2) <strong>Mindfulness Studio</strong> guides 1–5 minute camera-free breathing pauses anytime.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-400/40 bg-black/30 hover:bg-black/45 text-teal-100 font-semibold cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Guide &amp; Limitations</span>
            </button>
            <button
              type="button"
              aria-label="Dismiss welcome guide"
              onClick={() => setShowOnboarding(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Hero Conservatory Overview */}
      <section className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-[#10241D] via-[#0E1B17] to-[#0A1310] p-6 sm:p-8 shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <Sprout className="w-4 h-4" />
              <span>RESPIRATORY WELLNESS · MINDFULNESS</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              VitalGarden
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              An interactive wellbeing experience pairing optional, consent-led respiratory wellness sensing with camera-free guided mindfulness. Live sensing uses the native <code className="text-emerald-300 text-xs">@smartspectra/node-sdk</code> pipeline where the device and server runtime support it. Raw camera frames are processed transiently and are not intentionally stored. VitalGarden is non-diagnostic and is not a substitute for medical care.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartLiveFlow}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Enter Live Camera Garden</span>
              </button>

              <button
                type="button"
                onClick={onStartMindfulness}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl border border-teal-400/40 bg-teal-500/15 hover:bg-teal-500/25 text-teal-100 font-semibold text-sm transition cursor-pointer"
              >
                <Wind className="w-4 h-4" />
                <span>Mindfulness Studio (Camera-Free)</span>
              </button>

              <button
                type="button"
                onClick={onOpenConsent}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-white/15 bg-black/30 hover:bg-black/45 text-slate-200 font-semibold text-sm transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>Consent &amp; Privacy</span>
              </button>
            </div>
          </div>

          {/* Sanctuary Growth Snapshot */}
          <div className="lg:col-span-4 rounded-xl border border-emerald-400/20 bg-black/30 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
                <Trees className="w-4 h-4" />
                Your Living Sanctuary
              </span>
              <button
                type="button"
                onClick={onOpenAchievements}
                className="text-xs text-emerald-300 hover:text-emerald-200 underline cursor-pointer"
              >
                Goals &amp; Seeds
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                <div className="text-[11px] text-slate-400">Tree Stage</div>
                <div className="text-lg font-bold text-white tabular-nums">
                  {progression.treeGrowthStage} / 5
                </div>
                <div className="text-[11px] text-emerald-300 truncate">{progression.treeStageLabel}</div>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                <div className="text-[11px] text-slate-400">Sessions · Streak</div>
                <div className="text-lg font-bold text-white tabular-nums">
                  {progression.completedSessionsCount} · {progression.dailyStreakDays}d
                </div>
                <div className="text-[11px] text-slate-300 tabular-nums">
                  {Math.round(progression.totalParticipationSeconds / 60)} min total
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-300 flex items-center justify-between border-t border-white/10 pt-3">
              <span>Unlocked Seeds: <strong className="text-white">{progression.unlockedSeeds.length}/5</strong></span>
              <span>Zones: <strong className="text-white">{progression.unlockedZones.length}/4</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* Honest SDK Readiness & Privacy Posture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#12211C] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Live SmartSpectra SDK Status
            </h2>
            {readiness?.sdkReadyForLive &&
            readiness.state !== 'AUTHENTICATION_FAILED' &&
            readiness.state !== 'ERROR' ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {readiness.authVerified
                  ? 'Authenticated (Live SDK)'
                  : readiness.state === 'LIVE_RUNNING'
                    ? 'Live Running'
                    : 'Key Configured (Not Yet Verified)'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-200">
                <AlertCircle className="w-3.5 h-3.5" />
                {readiness?.state === 'CREDENTIAL_NOT_CONFIGURED'
                  ? 'PRESAGE_API_KEY Unset'
                  : readiness?.state?.replace(/_/g, ' ') || 'Checking'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {readiness
              ? readiness.diagnosticMessage
              : 'Checking server SmartSpectra @smartspectra/node-sdk v3.4.0 readiness...'}
          </p>
          {readiness && !readiness.requestedMetrics.includes('cardio.pulseRate') && (
            <div className="rounded-lg border border-teal-400/25 bg-teal-950/30 px-3 py-2 text-[11px] text-teal-100 leading-relaxed">
              Breathing sensing is available in CPU mode. Pulse, HRV and facial expression measurements require a compatible inference runtime.
            </div>
          )}
          {readiness && readiness.requestedMetrics.length > 0 && (
            <div className="text-[11px] font-mono text-slate-300 truncate">
              Metrics: {readiness.requestedMetrics.join(', ')}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
            <div className="rounded-lg bg-black/25 border border-white/10 px-2.5 py-2">
              <div className="text-slate-400">SDK Native</div>
              <div className="font-mono text-white">{readiness?.sdkInstalled ? `v${readiness.sdkVersion}` : 'Missing'}</div>
            </div>
            <div className="rounded-lg bg-black/25 border border-white/10 px-2.5 py-2">
              <div className="text-slate-400">Platform</div>
              <div className="font-mono text-white">{readiness?.nativePlatform || 'checking'}</div>
            </div>
            <div className="rounded-lg bg-black/25 border border-white/10 px-2.5 py-2">
              <div className="text-slate-400">API Key</div>
              <div className="font-mono text-white">{readiness?.hasApiKey ? 'Set' : 'Unset'}</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#12211C] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-teal-300" />
              Participation-Only Garden Rules
            </h2>
            <span className="text-[11px] font-semibold text-emerald-300">
              {consent.cameraConsentGranted ? 'Camera Consented' : 'Consent Pending'}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Seeds, flowers, tree growth stages, and zones unlock strictly through gentle participation and return visits. VitalGarden never rewards changing your heart rate or breathing numbers, and provides no medical diagnosis.
          </p>
          <div className="text-[11px] text-slate-400 border-t border-white/10 pt-2.5 flex flex-wrap gap-x-4 gap-y-1">
            <span>• Pause &amp; Stop controls always visible</span>
            <span>• Raw video never stored</span>
            <span>• AI reflections OFF by default</span>
          </div>
        </div>
      </div>
    </div>
  );
};
