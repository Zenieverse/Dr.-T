import React, { useState } from 'react';
import {
  Activity,
  Wind,
  Heart,
  Smile,
  AlertTriangle,
  CheckCircle2,
  Info,
  Camera,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  PIPELINE_STAGE_ORDER,
  getValidationCoaching,
  type MetricAvailabilityStatus,
  type VitalGardenLiveSignals,
  type VitalGardenPipelineStageStatus,
  type VitalGardenSdkReadiness,
  type VitalGardenSignalState,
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
  SIGNAL_ACQUIRING: 'Receiving input, awaiting valid SmartSpectra measurements.',
  SIGNAL_QUALITY_INSUFFICIENT:
    'Receiving real input, but signal quality or chest/face framing is currently insufficient. Adjust lighting and posture.',
  LIVE_READY: 'Configured and ready for live capture.',
  LIVE_RUNNING: 'Genuine fresh SmartSpectra measurements decoded.',
  PAUSED: 'Live session paused cleanly; frame capture halted.',
  SIGNAL_UNAVAILABLE: 'No fresh valid metric packet received yet from SmartSpectra.',
  SESSION_STOPPED: 'Session ended cleanly and camera stream released.',
  DEMO_MODE: 'Diagnostic test simulation stream.',
  ERROR: 'Actual SmartSpectra SDK or processing failure occurred; see technical diagnostics below.',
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

function stageStatusBadge(status: VitalGardenPipelineStageStatus): string {
  switch (status) {
    case 'passed':
      return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';
    case 'active':
      return 'border-sky-400/40 bg-sky-500/15 text-sky-200';
    case 'degraded':
      return 'border-amber-400/45 bg-amber-500/15 text-amber-200';
    case 'failed':
      return 'border-rose-400/45 bg-rose-500/15 text-rose-200';
    default:
      return 'border-white/10 bg-black/25 text-slate-400';
  }
}

export const VitalGardenLiveSignalsPanel: React.FC<VitalGardenLiveSignalsProps> = ({
  signals,
  readiness,
}) => {
  const [showPipelineDetails, setShowPipelineDetails] = useState(true);
  const coaching = signals.mode === 'live' ? getValidationCoaching(signals.validation) : null;
  const diag = signals.diagnostics || (signals.mode === 'live' ? readiness?.lastDiagnostics || null : null);
  const runtimeDetails = diag?.runtimeDetails;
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
            <div
              className={`font-mono ${
                readiness.state === 'AUTHENTICATION_FAILED'
                  ? 'text-rose-300'
                  : readiness.authVerified
                    ? 'text-emerald-300'
                    : 'text-slate-300'
              }`}
            >
              {readiness.state === 'AUTHENTICATION_FAILED'
                ? 'Auth Failed'
                : readiness.authVerified
                  ? 'Verified (Decoded SDK)'
                  : 'Unverified (Pending Live SDK)'}
            </div>
          </div>
          <div className="rounded-lg bg-black/25 border border-white/10 px-3 py-2">
            <div className="text-slate-400">Signal Quality</div>
            <div className="font-mono text-white">{signals.signalQualityStatus}</div>
          </div>
        </div>
      )}

      {/* Prominent SmartSpectra Signal Quality & Positioning Coaching */}
      {coaching && signals.validation && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs space-y-1.5 ${
            coaching.severity === 'ok'
              ? 'border-emerald-400/35 bg-emerald-950/30 text-emerald-100'
              : coaching.severity === 'warning'
                ? 'border-amber-400/45 bg-amber-950/35 text-amber-100'
                : 'border-sky-400/35 bg-sky-950/30 text-sky-100'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold flex items-center gap-1.5">
              <Camera className="w-4 h-4 shrink-0" />
              <span>Signal Positioning &amp; Quality: {coaching.title}</span>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/35 border border-white/10">
              ValidationCode {signals.validation.code} ({signals.validation.label})
            </span>
          </div>
          <p className="leading-relaxed opacity-95">{coaching.summary}</p>
          {coaching.actions.length > 0 && (
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] opacity-90">
              {coaching.actions.map((action, idx) => (
                <li key={idx}>{action}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* SDK / Error Warning if present */}
      {signals.sdkError && signals.mode === 'live' && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
          <div className="space-y-0.5">
            <div>
              <span className="font-semibold">
                {signals.sdkError.category || signals.sdkError.label} ({signals.sdkError.label}, code {signals.sdkError.code}):{' '}
              </span>
              <span>{signals.sdkError.message}</span>
            </div>
          </div>
        </div>
      )}

      {/* Explicit CPU vs Full Inference Capability Notice */}
      {readiness &&
        signals.mode === 'live' &&
        !readiness.requestedMetrics.includes('cardio.pulseRate') && (
          <div className="rounded-xl border border-teal-400/30 bg-teal-950/30 px-3.5 py-2.5 text-xs text-teal-100 flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-300" />
            <div className="space-y-0.5">
              <div>
                <span className="font-semibold">Inference Runtime Capability: </span>
                <span>
                  Breathing sensing is available in CPU mode. Pulse, HRV and facial expression measurements require a compatible inference runtime.
                </span>
              </div>
              <div className="text-[11px] text-teal-200/80 font-mono">
                Effective metrics: {readiness.requestedMetrics.join(', ')}
              </div>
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
                : readiness && !readiness.requestedMetrics.includes('cardio.pulseRate')
                  ? 'Requires compatible inference runtime'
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
                : readiness && !readiness.requestedMetrics.includes('cardio.hrv')
                  ? 'Requires compatible inference runtime'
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
                : readiness && !readiness.requestedMetrics.includes('face.expression')
                  ? 'Requires compatible inference runtime'
                  : 'From SmartSpectra face expressions'}
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            {formatSignalTimestamp(signals.expression.timestampUs, signals.expression.status, signals.lastUpdatedIso)}
          </div>
        </div>
      </div>

      {signals.mode === 'live' && (
        <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2.5">
          <span>
            Non-diagnostic optical breathing awareness only — not a medical device or clinical diagnosis.
          </span>
        </div>
      )}

      {/* End-to-End 12-Stage Sensing Pipeline Diagnostics (zero secret values / zero raw frames) */}
      {signals.mode === 'live' && diag && (
        <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-3">
          {(() => {
            const firstProblemStage = PIPELINE_STAGE_ORDER
              .map((item) => diag.stages[item.key])
              .find((entry) => entry.status === 'failed' || entry.status === 'degraded');

            if (!firstProblemStage && diag.errorCategory === 'NONE') return null;

            const isFailed = firstProblemStage?.status === 'failed' || diag.errorCategory !== 'NONE';
            return (
              <div
                className={`rounded-lg border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                  isFailed
                    ? 'border-rose-400/40 bg-rose-950/35 text-rose-100'
                    : 'border-amber-400/40 bg-amber-950/30 text-amber-100'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Pipeline Bottleneck:{' '}
                      {firstProblemStage ? `${firstProblemStage.label} (${firstProblemStage.status.toUpperCase()})` : diag.errorCategory}
                    </span>
                  </div>
                  <div className="opacity-90">
                    {firstProblemStage?.detail || runtimeDetails?.timestampStats.lastGapReason || 'See stage trace below.'}
                  </div>
                </div>
                {diag.timestamps.lastRequestId && (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/35 border border-white/10">
                    req: {diag.timestamps.lastRequestId}
                  </span>
                )}
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-100">
                SmartSpectra Pipeline Diagnostics
              </span>
              {diag.sessionIdRedacted && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/10 text-slate-300">
                  session: {diag.sessionIdRedacted}
                </span>
              )}
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/10 text-emerald-200">
                SDK Status: {signals.processingStatusLabel}
              </span>
              {diag.timestamps.captureClockSource && diag.timestamps.captureClockSource !== 'none' && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/10 text-sky-200">
                  Clock: {diag.timestamps.captureClockSource === 'rvfc' ? 'rVFC' : 'rAF fallback'}
                </span>
              )}
              {diag.errorCategory !== 'NONE' && (
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/35 text-rose-200">
                  Error: {diag.errorCategory}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowPipelineDetails((v) => !v)}
              aria-expanded={showPipelineDetails}
              aria-controls="vitalgarden-stage-trace"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
            >
              <span>{showPipelineDetails ? 'Hide Stage Trace' : 'Show Stage Trace'}</span>
              {showPipelineDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-[10px] font-mono">
            <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
              <div className="text-slate-400">Capture / Transport</div>
              <div className="text-white">{diag.fps.captureFps} / {diag.fps.transportFps} FPS</div>
            </div>
            <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
              <div className="text-slate-400">Server Rx / SDK Input</div>
              <div className="text-white">{diag.fps.serverReceiptFps ?? 0} / {diag.fps.sdkInputFps} FPS</div>
            </div>
            <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
              <div className="text-slate-400">Cap / Sent / Server Rx</div>
              <div className="text-white">
                {diag.counts.capturedFrames} / {diag.counts.sentFrames} / {diag.counts.serverReceivedFrames}
              </div>
            </div>
            <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
              <div className="text-slate-400">SDK Accept / Drop / Rej</div>
              <div className="text-white">
                {diag.counts.sdkAcceptedFrames} / {diag.counts.sdkDroppedFrames} / {diag.counts.sdkRejectedFrames}
              </div>
            </div>
            <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
              <div className="text-slate-400">Queue / Oldest / RTT</div>
              <div className="text-white truncate">
                {diag.counts.queuedFrames ?? 0}f · {diag.timestamps.oldestQueuedFrameAgeMs !== null && diag.timestamps.oldestQueuedFrameAgeMs !== undefined ? `${diag.timestamps.oldestQueuedFrameAgeMs}ms` : '0ms'} · {diag.timestamps.lastBatchLatencyMs !== null && diag.timestamps.lastBatchLatencyMs !== undefined ? `${diag.timestamps.lastBatchLatencyMs}ms` : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
              <div className="text-slate-400">SentThrough / Decoded</div>
              <div className="text-white">{diag.frameSentThroughCount} / {diag.counts.decodedPackets}</div>
            </div>
          </div>

          {runtimeDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[10px] font-mono">
              <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
                <div className="text-slate-400">Runtime / Metrics</div>
                <div className="text-white truncate">
                  {runtimeDetails.runtimeMode === 'vulkan_full' ? 'Vulkan Full' : 'CPU Respiratory'} ({runtimeDetails.requestedMetrics.length})
                </div>
              </div>
              <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
                <div className="text-slate-400">Pixel Spec &amp; Luma</div>
                <div className="text-white truncate">
                  {runtimeDetails.lastFrameSpec
                    ? `${runtimeDetails.lastFrameSpec.width}x${runtimeDetails.lastFrameSpec.height} ${runtimeDetails.lastFrameSpec.pixelFormat || 'RGB'} · Luma ${runtimeDetails.lastFrameSpec.meanLuma ?? '—'}`
                    : '—'}
                </div>
              </div>
              <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
                <div className="text-slate-400">Timestamp Deltas &amp; Gaps</div>
                <div className="text-white truncate">
                  {runtimeDetails.timestampStats.minDeltaUs !== null && runtimeDetails.timestampStats.maxDeltaUs !== null
                    ? `${Math.round(runtimeDetails.timestampStats.minDeltaUs / 1000)}–${Math.round(runtimeDetails.timestampStats.maxDeltaUs / 1000)} ms (gaps: ${runtimeDetails.timestampStats.gapViolations ?? diag.counts.timestampGapEvents ?? 0}, mono: ${runtimeDetails.timestampStats.monotonicViolations})`
                    : `gaps: ${runtimeDetails.timestampStats.gapViolations ?? 0}, mono: ${runtimeDetails.timestampStats.monotonicViolations}`}
                </div>
              </div>
              <div className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5">
                <div className="text-slate-400">Face Validation &amp; Lifecycle</div>
                <div className="text-white truncate">
                  {runtimeDetails.faceValidation && runtimeDetails.faceValidation.consecutiveNoFaceCount > 0
                    ? `NoFace streak: ${runtimeDetails.faceValidation.consecutiveNoFaceCount} (dark: ${runtimeDetails.faceValidation.lowLightFrames}, blank: ${runtimeDetails.faceValidation.blankFrames})`
                    : runtimeDetails.nativeLifecycle.failureStage
                      ? `${runtimeDetails.nativeLifecycle.failureStage}${runtimeDetails.nativeLifecycle.stoppedOrDestroyed ? ' (cleaned)' : ''}`
                      : runtimeDetails.nativeLifecycle.recoveryAttempts && runtimeDetails.nativeLifecycle.recoveryAttempts > 0
                        ? `Recovered (${runtimeDetails.nativeLifecycle.recoveryAttempts}x)`
                        : runtimeDetails.nativeLifecycle.postSubmitStatus || 'Active'}
                </div>
              </div>
            </div>
          )}

          <div
            id="vitalgarden-stage-trace"
            hidden={!showPipelineDetails}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1"
          >
              {PIPELINE_STAGE_ORDER.map((item) => {
                const entry = diag.stages[item.key];
                return (
                  <div
                    key={item.key}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] space-y-0.5 ${stageStatusBadge(entry.status)}`}
                  >
                    <div className="flex items-center justify-between gap-1 font-semibold">
                      <span className="truncate">{item.label}</span>
                      <span className="font-mono text-[9px] uppercase">{entry.status}</span>
                    </div>
                    <div className="text-[10px] opacity-90 line-clamp-2">{entry.detail}</div>
                    <div className="font-mono text-[9px] opacity-70">
                      {entry.timestampIso ? new Date(entry.timestampIso).toLocaleTimeString() : 'pending'}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </section>
  );
};
