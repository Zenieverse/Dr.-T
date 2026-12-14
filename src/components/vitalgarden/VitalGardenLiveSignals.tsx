import React from 'react';
import { Activity, Wind, Heart, Smile, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type {
  MetricAvailabilityStatus,
  VitalGardenLiveSignals,
  VitalGardenSdkReadiness,
  VitalGardenSignalState,
} from '../../types/vitalGarden';

interface VitalGardenLiveSignalsProps {
  signals: VitalGardenLiveSignals;
  readiness: VitalGardenSdkReadiness | null;
}

const STATE_DESCRIPTIONS: Record<VitalGardenSignalState, string> = {
  NOT_INITIALIZED: 'Ready to begin when you start a consented Live Camera Garden session or visit Mindfulness Studio.',
  SDK_NOT_INSTALLED: '@smartspectra/node-sdk is not installed on this server.',
  RUNTIME_UNSUPPORTED: 'Server Node.js version or OS architecture does not match @smartspectra/node-sdk prebuilt binaries.',
  CREDENTIAL_NOT_CONFIGURED:
    'Server secret PRESAGE_API_KEY is not configured. Live SmartSpectra measurement cannot run; Camera-Free Mindfulness Studio remains available.',
  AUTHENTICATION_FAILED:
    'Presage SmartSpectra rejected authentication (invalid key or credits exhausted). Check PRESAGE_API_KEY configuration.',
  SDK_UNAVAILABLE:
    'SmartSpectra native FFI library could not initialize on this host. Camera-Free Mindfulness Studio remains available.',
  CONSENT_REQUIRED: 'Camera access awaits your explicit privacy consent.',
  CAMERA_PERMISSION_REQUIRED:
    'Camera permission is required in your browser to begin live optical sensing.',
  CAMERA_UNAVAILABLE: 'No accessible camera device was detected or camera is in use by another app.',
  SIGNAL_INITIALIZING: 'Starting the SmartSpectra C ABI processing graph...',
  SIGNAL_ACQUIRING: 'Warming up optical sensing pipeline; keep face softly illuminated and centered.',
  SIGNAL_QUALITY_INSUFFICIENT:
    'Signal stability or framing confidence is currently insufficient. Follow the validation hint below.',
  LIVE_READY: 'Server SmartSpectra native runtime and credential are configured and ready for live capture.',
  LIVE_RUNNING: 'Receiving live decoded SmartSpectra physiological measurements.',
  PAUSED: 'Live session paused cleanly; frame capture halted.',
  SIGNAL_UNAVAILABLE: 'No fresh valid metric packet received yet from SmartSpectra.',
  SESSION_STOPPED: 'Session ended cleanly and camera stream released.',
  DEMO_MODE: 'Diagnostic test simulation stream.',
  ERROR: 'An SDK or capture error occurred; see technical diagnostics below.',
};

function formatSignalTimestamp(
  tsUs: number | null,
  status: MetricAvailabilityStatus,
  fallbackIso: string,
): string {
  if (status === 'unavailable') {
    return 'No active sample';
  }
  if (status === 'acquiring') {
    return 'Awaiting SmartSpectra sample';
  }
  if (typeof tsUs === 'number' && Number.isFinite(tsUs) && tsUs > 0) {
    return `Sample ts: ${Math.round(tsUs / 1000)} ms`;
  }
  const t = new Date(fallbackIso);
  return Number.isNaN(t.getTime()) ? 'Awaiting sample' : `Updated ${t.toLocaleTimeString()}`;
}

function StatusChip({ status }: { status: MetricAvailabilityStatus }) {
  switch (status) {
    case 'live_verified':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[10px] font-semibold">
          <CheckCircle2 className="w-3 h-3" />
          LIVE SDK
        </span>
      );
    case 'demo_simulated':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-semibold">
          SIMULATED DEMO
        </span>
      );
    case 'low_quality':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[10px] font-semibold">
          LOW QUALITY
        </span>
      );
    case 'acquiring':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-200 text-[10px] font-semibold">
          ACQUIRING
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 border border-white/10 text-slate-300 text-[10px] font-semibold">
          UNAVAILABLE
        </span>
      );
  }
}

export const VitalGardenLiveSignalsPanel: React.FC<VitalGardenLiveSignalsProps> = ({
  signals,
  readiness,
}) => {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#12211C] p-5 text-slate-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Signal State &amp; Telemetry Transparency</span>
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            {signals.mode === 'demo'
              ? 'Demo simulation stream — displays synthetic curves only.'
              : STATE_DESCRIPTIONS[signals.state] || STATE_DESCRIPTIONS.NOT_INITIALIZED}
          </p>
        </div>

        <span className="px-2.5 py-1 rounded-lg bg-black/35 border border-white/10 font-mono text-[11px] text-emerald-200">
          {signals.mode === 'demo' ? 'STATE: DEMO_MODE' : `STATE: ${signals.state}`}
        </span>
      </div>

      {/* Separate Connection, SDK, Auth & Quality Status Indicators */}
      {readiness && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2">
            <div className="text-slate-400">Runtime &amp; SDK</div>
            <div className="font-mono text-white truncate">
              {readiness.sdkInstalled ? `v${readiness.sdkVersion} (${readiness.nativePlatform})` : readiness.state}
            </div>
          </div>
          <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2">
            <div className="text-slate-400">Credential ({readiness.credentialVarName})</div>
            <div className={`font-mono ${readiness.hasApiKey ? 'text-emerald-300' : 'text-amber-300'}`}>
              {readiness.hasApiKey ? 'Configured on Server' : 'Not Configured'}
            </div>
          </div>
          <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2">
            <div className="text-slate-400">Presage Auth Verified</div>
            <div className={`font-mono ${readiness.authVerified ? 'text-emerald-300' : 'text-slate-300'}`}>
              {readiness.authVerified ? 'Verified Active' : 'Pending Live Call'}
            </div>
          </div>
          <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2">
            <div className="text-slate-400">Signal Quality</div>
            <div className="font-mono text-white">{signals.signalQualityStatus}</div>
          </div>
        </div>
      )}

      {/* SDK / Error Warning if present */}
      {signals.sdkError && signals.mode === 'live' && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
          <div>
            <span className="font-semibold">{signals.sdkError.label}: </span>
            <span>{signals.sdkError.message}</span>
          </div>
        </div>
      )}

      {/* Honest Server SDK Diagnostics */}
      {readiness && signals.mode === 'live' && !readiness.sdkReadyForLive && (
        <div className="rounded-xl border border-amber-400/35 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <div>
            <span className="font-semibold">Live SmartSpectra Status ({readiness.state}): </span>
            <span>{readiness.diagnosticMessage}</span>
          </div>
        </div>
      )}

      {/* 4 Explicit Signal Cards (zero fake values when unavailable) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Breathing Rate */}
        <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-emerald-400" />
              Breathing
            </span>
            <StatusChip status={signals.breathingRate.status} />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">
            {signals.breathingRate.value !== null ? `${signals.breathingRate.value} RPM` : '—'}
          </div>
          <div className="text-[11px] text-slate-400">
            {signals.breathingRate.confidence !== null
              ? `Confidence: ${signals.breathingRate.confidence}%`
              : signals.mode === 'demo'
                ? 'Simulated respiratory rhythm'
                : 'Awaiting stable SmartSpectra rate'}
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            {formatSignalTimestamp(signals.breathingRate.timestampUs, signals.breathingRate.status, signals.lastUpdatedIso)}
          </div>
        </div>

        {/* Pulse Rate */}
        <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              Pulse Rate
            </span>
            <StatusChip status={signals.pulseRate.status} />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">
            {signals.pulseRate.value !== null ? `${signals.pulseRate.value} BPM` : '—'}
          </div>
          <div className="text-[11px] text-slate-400">
            {signals.pulseRate.confidence !== null
              ? `Confidence: ${signals.pulseRate.confidence}%`
              : signals.mode === 'demo'
                ? 'Simulated pond ripple cadence'
                : 'Awaiting SmartSpectra cardio packet'}
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            {formatSignalTimestamp(signals.pulseRate.timestampUs, signals.pulseRate.status, signals.lastUpdatedIso)}
          </div>
        </div>

        {/* HRV */}
        <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              HRV (RMSSD)
            </span>
            <StatusChip status={signals.hrv.status} />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">
            {signals.hrv.rmssdMs !== null ? `${signals.hrv.rmssdMs} ms` : '—'}
          </div>
          <div className="text-[11px] text-slate-400">
            {signals.hrv.confidence !== null
              ? `Confidence: ${signals.hrv.confidence}%`
              : signals.mode === 'demo'
                ? 'Simulated variability sample'
                : 'Available only when HRV stabilizes'}
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            {formatSignalTimestamp(signals.hrv.timestampUs, signals.hrv.status, signals.lastUpdatedIso)}
          </div>
        </div>

        {/* Facial Expression */}
        <div className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Smile className="w-3.5 h-3.5 text-amber-300" />
              Expression
            </span>
            <StatusChip status={signals.expression.status} />
          </div>
          <div className="text-lg font-bold text-white truncate">
            {signals.expression.dominantLabel ?? '—'}
          </div>
          <div className="text-[11px] text-slate-400">
            {signals.expression.confidence !== null
              ? `Confidence: ${signals.expression.confidence}%`
              : signals.mode === 'demo'
                ? 'Non-diagnostic ambient cue'
                : 'From SmartSpectra face expressions'}
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            {formatSignalTimestamp(signals.expression.timestampUs, signals.expression.status, signals.lastUpdatedIso)}
          </div>
        </div>
      </div>
    </section>
  );
};
