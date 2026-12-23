import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraOff,
  CheckCircle2,
  EyeOff,
  Save,
  Sparkles,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  VitalGardenClientService,
  createUnavailableLiveSignals,
  getSeedDisplayName,
  getZoneDisplayName,
} from '../../services/vitalGardenService';
import {
  VITALGARDEN_CONSENT_VERSION,
  VitalGardenPrivacyService,
} from '../../services/vitalGardenPrivacyService';
import { VitalGardenSessionService } from '../../services/vitalGardenSessionService';
import { VitalGardenScene } from './VitalGardenScene';
import { VitalGardenControls } from './VitalGardenControls';
import { VitalGardenLiveSignalsPanel } from './VitalGardenLiveSignals';
import { VitalGardenConsent } from './VitalGardenConsent';
import {
  BACKPRESSURE_CAPTURE_WIDTH,
  DEFAULT_CAPTURE_TARGET_WIDTH,
  RollingFrameRateCounter,
  VitalGardenFrameQueue,
  VitalGardenTimestampTracker,
  type CaptureClockSource,
} from '../../services/vitalGardenPipelineUtils';
import {
  createEmptyPipelineDiagnostics,
  mapSmartSpectraErrorCategory,
  type GardenProgressionSnapshot,
  type GardenSeedType,
  type GardenWeatherId,
  type GardenZoneId,
  type VitalGardenAccessibilitySettings,
  type VitalGardenConsentRecord,
  type VitalGardenLiveSignals,
  type VitalGardenOptInReflection,
  type VitalGardenPipelineDiagnostics,
  type VitalGardenPipelineStageKey,
  type VitalGardenPipelineStageStatus,
  type VitalGardenSdkReadiness,
} from '../../types/vitalGarden';

interface VitalGardenSessionProps {
  readiness: VitalGardenSdkReadiness | null;
  consent: VitalGardenConsentRecord;
  progression: GardenProgressionSnapshot;
  a11y: VitalGardenAccessibilitySettings;
  onChangeA11y: (next: VitalGardenAccessibilitySettings) => void;
  onConsentChange: (next: VitalGardenConsentRecord) => void;
  onReadinessChange?: (next: VitalGardenSdkReadiness) => void;
  onSessionSaved: () => Promise<void>;
  onEnterMindfulness?: () => void;
  onOpenHelp?: () => void;
}

export const VitalGardenSession: React.FC<VitalGardenSessionProps> = ({
  readiness,
  consent,
  progression,
  a11y,
  onChangeA11y,
  onConsentChange,
  onReadinessChange,
  onSessionSaved,
  onEnterMindfulness,
  onOpenHelp,
}) => {
  const mode = 'live' as const;
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [signals, setSignals] = useState<VitalGardenLiveSignals>(() =>
    createUnavailableLiveSignals(
      !consent.cameraConsentGranted ? 'CONSENT_REQUIRED' : 'NOT_INITIALIZED'
    )
  );
  const [selectedSeed, setSelectedSeed] = useState<GardenSeedType>(progression.activeSeed);
  const [selectedZone, setSelectedZone] = useState<GardenZoneId>('dewdrop_clearing');
  const [selectedWeather, setSelectedWeather] = useState<GardenWeatherId>('morning_mist');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Completed session summary state
  const [completedSummary, setCompletedSummary] = useState<{
    startedAt: string;
    endedAt: string;
    durationSeconds: number;
    mode: 'live';
    signalTypesAvailable: string[];
    signalQualityStatus: VitalGardenLiveSignals['signalQualityStatus'];
    breathCyclesCompleted: number;
    saved: boolean;
  } | null>(null);

  const [reflectionNoteInput, setReflectionNoteInput] = useState<string>('');
  const [reflectionResult, setReflectionResult] = useState<VitalGardenOptInReflection | null>(null);
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [reflectionLoading, setReflectionLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sdkSessionIdRef = useRef<string | null>(null);
  const sdkSessionTokenRef = useRef<string | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const captureRafRef = useRef<number | null>(null);
  const captureRvfcHandleRef = useRef<number | null>(null);
  const clockIntervalRef = useRef<number | null>(null);
  const startedAtIsoRef = useRef<string | null>(null);
  const activeElapsedMsRef = useRef<number>(0);
  const resumePerfMsRef = useRef<number>(0);
  const pausedAtMsRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const isStartingRef = useRef<boolean>(false);
  const frameInFlightRef = useRef<boolean>(false);
  const activeAbortControllersRef = useRef<Set<AbortController>>(new Set());
  const sessionGenerationRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const timestampTrackerRef = useRef<VitalGardenTimestampTracker>(new VitalGardenTimestampTracker());
  const frameQueueRef = useRef<VitalGardenFrameQueue>(new VitalGardenFrameQueue());
  const captureRateCounterRef = useRef<RollingFrameRateCounter>(new RollingFrameRateCounter());
  const transportRateCounterRef = useRef<RollingFrameRateCounter>(new RollingFrameRateCounter());
  const smoothedLatencyMsRef = useRef<number | null>(null);
  const lastBatchLatencyMsRef = useRef<number | null>(null);
  const lastRequestIdRef = useRef<string | null>(null);
  const captureClockSourceRef = useRef<CaptureClockSource | 'none'>('none');
  const lastFrameQualityRef = useRef<{
    width: number;
    height: number;
    stride: number;
    byteLength: number;
    meanLuma: number;
    lumaSpread: number;
    frameValid: boolean;
    captureSource: CaptureClockSource;
  } | null>(null);
  const lowLightFramesRef = useRef<number>(0);
  const blankFramesRef = useRef<number>(0);
  const gapRecoveryAttemptsRef = useRef<number>(0);
  const isRecoveringGapRef = useRef<boolean>(false);
  const availableTypesSetRef = useRef<Set<string>>(new Set());
  const lastQualityRef = useRef<VitalGardenLiveSignals['signalQualityStatus']>('unavailable');
  const lastSyncedReadinessKeyRef = useRef<string>('');
  const clientDiagRef = useRef<VitalGardenPipelineDiagnostics>(createEmptyPipelineDiagnostics());

  const cancelCaptureCallbacks = useCallback(() => {
    if (captureRafRef.current !== null) {
      window.cancelAnimationFrame(captureRafRef.current);
      captureRafRef.current = null;
    }
    const video = videoRef.current as (HTMLVideoElement & {
      cancelVideoFrameCallback?: (handle: number) => void;
    }) | null;
    if (
      captureRvfcHandleRef.current !== null &&
      video &&
      typeof video.cancelVideoFrameCallback === 'function'
    ) {
      try {
        video.cancelVideoFrameCallback(captureRvfcHandleRef.current);
      } catch {
        // ignore if already fired
      }
      captureRvfcHandleRef.current = null;
    }
  }, []);

  const abortInFlightBatches = useCallback(() => {
    for (const controller of activeAbortControllersRef.current) {
      try {
        controller.abort();
      } catch {
        // ignore
      }
    }
    activeAbortControllersRef.current.clear();
    frameInFlightRef.current = false;
  }, []);

  const updateClientStage = useCallback(
    (
      stage: VitalGardenPipelineStageKey,
      status: VitalGardenPipelineStageStatus,
      detail: string
    ) => {
      const prev = clientDiagRef.current.stages[stage];
      clientDiagRef.current = {
        ...clientDiagRef.current,
        stages: {
          ...clientDiagRef.current.stages,
          [stage]: {
            stage,
            label: prev.label,
            status,
            timestampIso: new Date().toISOString(),
            detail,
          },
        },
        lastUpdatedIso: new Date().toISOString(),
      };
    },
    []
  );

  const mergeServerDiagnostics = useCallback(
    (serverDiag?: VitalGardenPipelineDiagnostics | null): VitalGardenPipelineDiagnostics => {
      const client = clientDiagRef.current;
      const nowMs = Date.now();
      const captureFps = captureRateCounterRef.current.computeFps(nowMs);
      const transportFps = transportRateCounterRef.current.computeFps(nowMs);
      const trackerStats = timestampTrackerRef.current.getStats();
      const queueDepth = frameQueueRef.current.length;
      const oldestQueuedFrameAgeMs = frameQueueRef.current.getOldestAgeMs(nowMs);
      const lastSpec = lastFrameQualityRef.current;

      const base = serverDiag ? { ...serverDiag } : { ...client };
      const mergedCounts = {
        ...base.counts,
        capturedFrames: client.counts.capturedFrames,
        queuedFrames: queueDepth,
        dispatchedFrames: client.counts.dispatchedFrames ?? 0,
        dispatchedBatches: client.counts.dispatchedBatches ?? 0,
        failedBatches: client.counts.failedBatches ?? 0,
        sentFrames: serverDiag
          ? Math.max(client.counts.sentFrames, serverDiag.counts.serverReceivedFrames)
          : client.counts.sentFrames,
        clientDroppedFrames: client.counts.clientDroppedFrames,
        blankOrInvalidFrames: blankFramesRef.current,
      };

      const mergedTimestamps = {
        ...base.timestamps,
        lastClientFrameTsUs: trackerStats.lastTimestampUs ?? client.timestamps.lastClientFrameTsUs,
        oldestQueuedFrameAgeMs,
        lastBatchLatencyMs: lastBatchLatencyMsRef.current,
        lastRequestId: lastRequestIdRef.current ?? base.timestamps.lastRequestId ?? null,
        captureClockSource: captureClockSourceRef.current,
        lastGapDeltaUs:
          base.timestamps.lastGapDeltaUs ?? trackerStats.lastGapDeltaUs ?? null,
        lastGapOffendingTsUs:
          base.timestamps.lastGapOffendingTsUs ?? trackerStats.lastGapOffendingTsUs ?? null,
      };

      const mergedRuntimeDetails = base.runtimeDetails
        ? {
            ...base.runtimeDetails,
            lastFrameSpec: base.runtimeDetails.lastFrameSpec
              ? {
                  ...base.runtimeDetails.lastFrameSpec,
                  pixelFormat: 'RGB' as const,
                  mirroredPreviewOnly: true,
                  ...(lastSpec
                    ? {
                        meanLuma: lastSpec.meanLuma,
                        lumaSpread: lastSpec.lumaSpread,
                        frameValid: lastSpec.frameValid,
                        captureSource: lastSpec.captureSource,
                      }
                    : {}),
                }
              : lastSpec
                ? {
                    ...lastSpec,
                    pixelFormat: 'RGB' as const,
                    mirroredPreviewOnly: true,
                  }
                : null,
            timestampStats: {
              ...base.runtimeDetails.timestampStats,
              minDeltaUs:
                base.runtimeDetails.timestampStats.minDeltaUs ?? trackerStats.minDeltaUs,
              maxDeltaUs:
                base.runtimeDetails.timestampStats.maxDeltaUs ?? trackerStats.maxDeltaUs,
              lastDeltaUs:
                base.runtimeDetails.timestampStats.lastDeltaUs ?? trackerStats.lastDeltaUs,
              monotonicViolations: Math.max(
                base.runtimeDetails.timestampStats.monotonicViolations,
                trackerStats.monotonicViolations
              ),
              gapViolations: Math.max(
                base.runtimeDetails.timestampStats.gapViolations ?? 0,
                trackerStats.gapViolations
              ),
              lastGapDeltaUs:
                base.runtimeDetails.timestampStats.lastGapDeltaUs ?? trackerStats.lastGapDeltaUs,
              lastGapReason:
                base.runtimeDetails.timestampStats.lastGapReason ?? trackerStats.lastGapReason,
              maxAllowedGapUs:
                base.runtimeDetails.timestampStats.maxAllowedGapUs ?? 2_000_000,
            },
            nativeLifecycle: {
              ...base.runtimeDetails.nativeLifecycle,
              recoveryAttempts: gapRecoveryAttemptsRef.current,
            },
            faceValidation: {
              consecutiveNoFaceCount:
                base.runtimeDetails.faceValidation?.consecutiveNoFaceCount ?? 0,
              lastValidFaceAtIso:
                base.runtimeDetails.faceValidation?.lastValidFaceAtIso ?? null,
              lowLightFrames: lowLightFramesRef.current,
              blankFrames: blankFramesRef.current,
              guidanceHint: base.runtimeDetails.faceValidation?.guidanceHint ?? null,
            },
          }
        : undefined;

      return {
        ...base,
        stages: serverDiag
          ? {
              ...serverDiag.stages,
              CAMERA_PERMISSION: client.stages.CAMERA_PERMISSION,
              CAMERA_STREAM_ACTIVE: client.stages.CAMERA_STREAM_ACTIVE,
              FRAME_CAPTURE_ACTIVE: client.stages.FRAME_CAPTURE_ACTIVE,
              FRAME_TRANSPORT_ACTIVE: client.stages.FRAME_TRANSPORT_ACTIVE,
            }
          : client.stages,
        counts: mergedCounts,
        fps: {
          captureFps,
          transportFps,
          serverReceiptFps: serverDiag?.fps.serverReceiptFps ?? 0,
          sdkInputFps: serverDiag?.fps.sdkInputFps ?? 0,
        },
        timestamps: mergedTimestamps,
        ...(mergedRuntimeDetails ? { runtimeDetails: mergedRuntimeDetails } : {}),
        lastUpdatedIso: new Date().toISOString(),
      };
    },
    []
  );

  const cleanupHardwareAndSdk = useCallback(
    async (consentWithdrawn = false) => {
      sessionGenerationRef.current += 1;
      cancelCaptureCallbacks();
      if (frameIntervalRef.current !== null) {
        window.clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
      }
      if (clockIntervalRef.current !== null) {
        window.clearInterval(clockIntervalRef.current);
        clockIntervalRef.current = null;
      }

      abortInFlightBatches();
      frameQueueRef.current.clear();
      VitalGardenClientService.stopMediaStream(streamRef.current, videoRef.current);
      streamRef.current = null;
      if (mountedRef.current) {
        setCameraActive(false);
      }

      const activeId = sdkSessionIdRef.current;
      const activeToken = sdkSessionTokenRef.current;
      sdkSessionIdRef.current = null;
      sdkSessionTokenRef.current = null;
      if (activeId) {
        await VitalGardenClientService.stopLiveSdkSession(activeId, activeToken, consentWithdrawn);
      }
    },
    [abortInFlightBatches, cancelCaptureCallbacks]
  );

  // Guarantee immediate camera & SDK shutdown on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      void cleanupHardwareAndSdk();
    };
  }, [cleanupHardwareAndSdk]);

  const pauseSession = useCallback(() => {
    if (!isActive || isPausedRef.current) return;
    if (resumePerfMsRef.current > 0) {
      activeElapsedMsRef.current += Math.max(0, performance.now() - resumePerfMsRef.current);
      resumePerfMsRef.current = 0;
    }
    pausedAtMsRef.current = Date.now();
    isPausedRef.current = true;
    abortInFlightBatches();
    frameQueueRef.current.clear();
    updateClientStage(
      'FRAME_CAPTURE_ACTIVE',
      'active',
      'Session paused; capture & transport halted cleanly.'
    );
    setIsPaused(true);
    setSignals((prev) => ({
      ...prev,
      state: 'PAUSED',
      diagnostics: mergeServerDiagnostics(prev.diagnostics),
    }));
  }, [abortInFlightBatches, isActive, mergeServerDiagnostics, updateClientStage]);

  const resumeSession = useCallback(() => {
    if (!isActive || !isPausedRef.current) return;
    const pausedDurationMs = pausedAtMsRef.current > 0 ? Date.now() - pausedAtMsRef.current : 0;
    pausedAtMsRef.current = 0;
    resumePerfMsRef.current = performance.now();
    isPausedRef.current = false;
    setIsPaused(false);
    // If paused longer than 1.5s, re-sync native session cleanly rather than feeding a >2s gap
    if (pausedDurationMs >= 1500 && sdkSessionIdRef.current && streamRef.current) {
      const oldId = sdkSessionIdRef.current;
      const oldTok = sdkSessionTokenRef.current;
      sdkSessionIdRef.current = null;
      sdkSessionTokenRef.current = null;
      frameQueueRef.current.clear();
      timestampTrackerRef.current.reset();
      void (async () => {
        if (oldId) {
          await VitalGardenClientService.stopLiveSdkSession(oldId, oldTok, false);
        }
        if (!mountedRef.current || isPausedRef.current) return;
        const restarted = await VitalGardenClientService.startLiveSdkSession({
          telemetryEnabled: consent.telemetryEnabled,
          consentGranted: consent.cameraConsentGranted,
          consentVersion: consent.consentVersion || VITALGARDEN_CONSENT_VERSION,
        });
        if (mountedRef.current && restarted.ok && restarted.sessionId) {
          sdkSessionIdRef.current = restarted.sessionId;
          sdkSessionTokenRef.current = restarted.sessionToken || null;
          setSignals((prev) => ({
            ...prev,
            state: 'SIGNAL_ACQUIRING',
            diagnostics: mergeServerDiagnostics(prev.diagnostics),
          }));
        }
      })();
      return;
    }
    setSignals((prev) => ({
      ...prev,
      state: 'SIGNAL_ACQUIRING',
      diagnostics: mergeServerDiagnostics(prev.diagnostics),
    }));
  }, [consent.cameraConsentGranted, consent.consentVersion, consent.telemetryEnabled, isActive, mergeServerDiagnostics]);

  // Automatically pause live frame capture when the browser tab becomes hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      if (document.hidden && isActive && !isPausedRef.current) {
        pauseSession();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [isActive, pauseSession]);

  const stopSession = useCallback(async () => {
    await cleanupHardwareAndSdk();
    const endedAt = new Date().toISOString();
    const startedAt = startedAtIsoRef.current || endedAt;
    const extraMs =
      !isPausedRef.current && resumePerfMsRef.current > 0
        ? Math.max(0, performance.now() - resumePerfMsRef.current)
        : 0;
    const totalMs = activeElapsedMsRef.current + extraMs;
    const dur = Math.max(1, Math.round(totalMs > 0 ? totalMs / 1000 : elapsedSeconds));

    isPausedRef.current = false;
    setIsPaused(false);
    setIsActive(false);
    setSignals((prev) => ({
      ...prev,
      state: 'SESSION_STOPPED',
    }));

    setCompletedSummary({
      startedAt,
      endedAt,
      durationSeconds: dur,
      mode: 'live',
      signalTypesAvailable: Array.from(availableTypesSetRef.current),
      signalQualityStatus: lastQualityRef.current,
      breathCyclesCompleted: Math.floor(dur / 10),
      saved: false,
    });
  }, [cleanupHardwareAndSdk, elapsedSeconds]);

  const handleWithdrawConsentHere = useCallback(async () => {
    await cleanupHardwareAndSdk(true);
    await VitalGardenClientService.revokeConsentOnServer();
    const updated = await VitalGardenPrivacyService.withdrawConsent();
    isPausedRef.current = false;
    setIsPaused(false);
    setIsActive(false);
    onConsentChange(updated);
    setSignals(createUnavailableLiveSignals('CONSENT_REQUIRED'));
  }, [cleanupHardwareAndSdk, onConsentChange]);

  const startLiveSession = useCallback(async () => {
    if (isStartingRef.current) {
      return;
    }
    isStartingRef.current = true;
    if (mountedRef.current) {
      setIsStarting(true);
    }

    try {
      // Recovery Steps 1-3: Stop active frame loop, release prior camera stream, stop & invalidate previous SDK session, clear stale metrics/state
      await cleanupHardwareAndSdk();
      if (!mountedRef.current) return;

      const runGeneration = ++sessionGenerationRef.current;
      isPausedRef.current = false;
      pausedAtMsRef.current = 0;
      activeElapsedMsRef.current = 0;
      resumePerfMsRef.current = 0;
      timestampTrackerRef.current.reset();
      frameQueueRef.current.resetAll();
      captureRateCounterRef.current.reset();
      transportRateCounterRef.current.reset();
      smoothedLatencyMsRef.current = null;
      lastBatchLatencyMsRef.current = null;
      lastRequestIdRef.current = null;
      captureClockSourceRef.current = 'none';
      lastFrameQualityRef.current = null;
      lowLightFramesRef.current = 0;
      blankFramesRef.current = 0;
      gapRecoveryAttemptsRef.current = 0;
      isRecoveringGapRef.current = false;
      availableTypesSetRef.current = new Set();
      lastQualityRef.current = 'unavailable';
      lastSyncedReadinessKeyRef.current = '';
      clientDiagRef.current = createEmptyPipelineDiagnostics();

      setIsPaused(false);
      setIsActive(false);
      setElapsedSeconds(0);
      setCompletedSummary(null);
      setReflectionResult(null);
      setReflectionError(null);

      // Recovery Step 4a: Strictly verify explicit camera consent BEFORE touching getUserMedia
      if (!consent.cameraConsentGranted) {
        updateClientStage('CAMERA_PERMISSION', 'failed', 'Explicit privacy consent required.');
        setSignals({
          ...createUnavailableLiveSignals('CONSENT_REQUIRED'),
          diagnostics: mergeServerDiagnostics(null),
        });
        return;
      }

      // Recovery Step 4b: Check honest server SDK readiness (never fake live with missing key)
      const liveStatus = await VitalGardenClientService.getSdkReadiness();
      if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) {
        return;
      }
      onReadinessChange?.(liveStatus);
      if (!liveStatus.sdkReadyForLive) {
        const unavail = createUnavailableLiveSignals(liveStatus.state);
        const cat = mapSmartSpectraErrorCategory(
          liveStatus.state === 'CREDENTIAL_NOT_CONFIGURED' || liveStatus.state === 'AUTHENTICATION_FAILED' ? 2 : 3,
          liveStatus.state
        );
        unavail.sdkError = {
          code: liveStatus.state === 'CREDENTIAL_NOT_CONFIGURED' || liveStatus.state === 'AUTHENTICATION_FAILED' ? 2 : 3,
          label: liveStatus.state,
          category: cat,
          message: liveStatus.diagnosticMessage,
          retryable: liveStatus.state !== 'RUNTIME_UNSUPPORTED' && liveStatus.state !== 'SDK_NOT_INSTALLED',
        };
        updateClientStage('SDK_AUTHENTICATED', 'failed', liveStatus.diagnosticMessage);
        clientDiagRef.current.errorCategory = cat;
        setSignals({
          ...unavail,
          diagnostics: mergeServerDiagnostics(null),
        });
        return;
      }

      updateClientStage('SDK_AUTHENTICATED', 'active', 'PRESAGE_API_KEY present; awaiting live session handshake.');
      setSignals({
        ...createUnavailableLiveSignals('SIGNAL_INITIALIZING'),
        diagnostics: mergeServerDiagnostics(null),
      });

      // Recovery Step 4c: Acquire fresh camera MediaStream
      const camResult = await VitalGardenClientService.requestCameraStream();
      if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) {
        if (camResult.ok) {
          VitalGardenClientService.stopMediaStream(camResult.stream, null);
        }
        return;
      }
      if (!camResult.ok) {
        const camErr = createUnavailableLiveSignals(camResult.state);
        camErr.sdkError = {
          code: 7,
          label: camResult.state,
          category: 'INPUT_UNAVAILABLE',
          message: camResult.reason,
          retryable: true,
        };
        updateClientStage(
          camResult.state === 'CAMERA_PERMISSION_REQUIRED' ? 'CAMERA_PERMISSION' : 'CAMERA_STREAM_ACTIVE',
          'failed',
          camResult.reason
        );
        clientDiagRef.current.errorCategory = 'INPUT_UNAVAILABLE';
        clientDiagRef.current.errorCode = 7;
        setSignals({
          ...camErr,
          diagnostics: mergeServerDiagnostics(null),
        });
        return;
      }

      updateClientStage('CAMERA_PERMISSION', 'passed', 'Browser camera permission granted.');
      streamRef.current = camResult.stream;
      setCameraActive(true);
      const trackInfo = camResult.stream.getVideoTracks()[0];
      updateClientStage(
        'CAMERA_STREAM_ACTIVE',
        'active',
        `Stream track ready (${trackInfo?.label ? 'video input active' : 'camera active'}), waiting for video playback.`
      );

      camResult.stream.getVideoTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          if (streamRef.current !== camResult.stream) return;
          void cleanupHardwareAndSdk();
          isPausedRef.current = false;
          if (mountedRef.current) {
            setIsPaused(false);
            setIsActive(false);
            updateClientStage('CAMERA_STREAM_ACTIVE', 'failed', 'Video track ended unexpectedly.');
            clientDiagRef.current.errorCategory = 'INPUT_UNAVAILABLE';
            clientDiagRef.current.errorCode = 7;
            const lostCam = createUnavailableLiveSignals('CAMERA_UNAVAILABLE');
            lostCam.sdkError = {
              code: 7,
              label: 'CAMERA_UNAVAILABLE',
              category: 'INPUT_UNAVAILABLE',
              message: 'Camera stream ended or device was disconnected mid-session.',
              retryable: true,
            };
            lostCam.diagnostics = mergeServerDiagnostics(null);
            setSignals(lostCam);
          }
        });
      });

      if (videoRef.current) {
        videoRef.current.srcObject = camResult.stream;
        try {
          await videoRef.current.play();
        } catch {
          // Wait briefly for metadata if needed below
        }
        // Confirm actual decoded video dimensions before proceeding
        const waitStart = performance.now();
        while (
          videoRef.current &&
          (videoRef.current.readyState < 2 || videoRef.current.videoWidth === 0) &&
          performance.now() - waitStart < 1500
        ) {
          await new Promise((r) => setTimeout(r, 60));
        }
        if (videoRef.current && videoRef.current.videoWidth > 0) {
          updateClientStage(
            'CAMERA_STREAM_ACTIVE',
            'passed',
            `Visible stream decoding ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}.`
          );
        }
      }
      if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) {
        VitalGardenClientService.stopMediaStream(camResult.stream, videoRef.current);
        return;
      }

      // Recovery Step 5: Create fresh SmartSpectra backend session with fresh sessionId + sessionToken
      const sdkStart = await VitalGardenClientService.startLiveSdkSession({
        telemetryEnabled: consent.telemetryEnabled,
        consentGranted: consent.cameraConsentGranted,
        consentVersion: consent.consentVersion || VITALGARDEN_CONSENT_VERSION,
      });
      if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) {
        VitalGardenClientService.stopMediaStream(camResult.stream, videoRef.current);
        if (sdkStart.ok && sdkStart.sessionId) {
          void VitalGardenClientService.stopLiveSdkSession(sdkStart.sessionId, sdkStart.sessionToken);
        }
        return;
      }
      if (!sdkStart.ok || !sdkStart.sessionId) {
        await cleanupHardwareAndSdk();
        const refreshed = await VitalGardenClientService.getSdkReadiness();
        if (mountedRef.current) {
          onReadinessChange?.(refreshed);
          setIsActive(false);
          const sdkErr = createUnavailableLiveSignals(sdkStart.state);
          const errCode =
            sdkStart.state === 'AUTHENTICATION_FAILED' || sdkStart.state === 'CREDENTIAL_NOT_CONFIGURED'
              ? 2
              : sdkStart.state === 'ERROR'
                ? 1
                : 3;
          sdkErr.sdkError = {
            code: errCode,
            label: sdkStart.state,
            category: mapSmartSpectraErrorCategory(errCode, sdkStart.state),
            message: sdkStart.diagnosticMessage,
            retryable: true,
          };
          updateClientStage('SDK_PROCESSING', 'failed', sdkStart.diagnosticMessage);
          sdkErr.diagnostics = mergeServerDiagnostics(null);
          setSignals(sdkErr);
        }
        return;
      }

      // Recovery Step 6: Only start capture & clock loops AFTER valid session creation
      sdkSessionIdRef.current = sdkStart.sessionId;
      sdkSessionTokenRef.current = sdkStart.sessionToken || null;
      startedAtIsoRef.current = new Date().toISOString();
      activeElapsedMsRef.current = 0;
      resumePerfMsRef.current = performance.now();
      isPausedRef.current = false;
      setIsPaused(false);
      timestampTrackerRef.current.reset();
      frameQueueRef.current.resetAll();
      availableTypesSetRef.current = new Set();
      lastQualityRef.current = 'acquiring';
      setElapsedSeconds(0);
      setIsActive(true);
      updateClientStage('SDK_PROCESSING', 'active', 'SmartSpectra custom-input session started.');
      setSignals({
        ...createUnavailableLiveSignals('SIGNAL_ACQUIRING'),
        diagnostics: mergeServerDiagnostics(null),
      });

      const postStartReadiness = await VitalGardenClientService.getSdkReadiness();
      if (runGeneration === sessionGenerationRef.current && mountedRef.current) {
        onReadinessChange?.(postStartReadiness);
      }

      // Elapsed clock
      clockIntervalRef.current = window.setInterval(() => {
        if (isPausedRef.current) return;
        const elapsed = Math.max(
          0,
          (activeElapsedMsRef.current + (performance.now() - resumePerfMsRef.current)) / 1000
        );
        setElapsedSeconds(Math.floor(elapsed));
      }, 1000);

      // Clean bounded recovery when a real-time >1.8s / 2.0s timestamp gap happens
      const recoverSessionAfterTimestampGap = async (gapReason: string) => {
        if (
          isRecoveringGapRef.current ||
          runGeneration !== sessionGenerationRef.current ||
          !mountedRef.current ||
          isPausedRef.current
        ) {
          return;
        }
        isRecoveringGapRef.current = true;
        const staleSessionId = sdkSessionIdRef.current;
        const staleSessionToken = sdkSessionTokenRef.current;
        sdkSessionIdRef.current = null;
        sdkSessionTokenRef.current = null;
        abortInFlightBatches();
        frameQueueRef.current.clear();

        try {
          if (staleSessionId) {
            await VitalGardenClientService.stopLiveSdkSession(
              staleSessionId,
              staleSessionToken,
              false
            );
          }
          if (
            runGeneration !== sessionGenerationRef.current ||
            !mountedRef.current ||
            isPausedRef.current
          ) {
            return;
          }

          if (gapRecoveryAttemptsRef.current >= 2) {
            await cleanupHardwareAndSdk();
            const gapErrSignals = createUnavailableLiveSignals('ERROR');
            gapErrSignals.sdkError = {
              code: 11,
              label: 'kTimestampGap',
              category: 'TIMESTAMP_GAP',
              message: `${gapReason} Persistent transport/capture stall blocked live continuity.`,
              retryable: true,
            };
            clientDiagRef.current.errorCategory = 'TIMESTAMP_GAP';
            clientDiagRef.current.errorCode = 11;
            updateClientStage('FRAME_TRANSPORT_ACTIVE', 'failed', gapErrSignals.sdkError.message);
            gapErrSignals.diagnostics = mergeServerDiagnostics(null);
            setIsActive(false);
            setIsPaused(false);
            setSignals(gapErrSignals);
            return;
          }

          gapRecoveryAttemptsRef.current += 1;
          updateClientStage(
            'SDK_INPUT_ACCEPTED',
            'degraded',
            `Resynchronizing SmartSpectra stream cleanly after gap (${gapReason}).`
          );

          const restarted = await VitalGardenClientService.startLiveSdkSession({
            telemetryEnabled: consent.telemetryEnabled,
            consentGranted: consent.cameraConsentGranted,
            consentVersion: consent.consentVersion || VITALGARDEN_CONSENT_VERSION,
          });
          if (
            runGeneration !== sessionGenerationRef.current ||
            !mountedRef.current ||
            isPausedRef.current
          ) {
            if (restarted.ok && restarted.sessionId) {
              void VitalGardenClientService.stopLiveSdkSession(
                restarted.sessionId,
                restarted.sessionToken,
                false
              );
            }
            return;
          }
          if (!restarted.ok || !restarted.sessionId) {
            await cleanupHardwareAndSdk();
            const errSig = createUnavailableLiveSignals(restarted.state);
            errSig.sdkError = {
              code: 11,
              label: 'kTimestampGap',
              category: 'TIMESTAMP_GAP',
              message: restarted.diagnosticMessage,
              retryable: true,
            };
            errSig.diagnostics = mergeServerDiagnostics(null);
            setIsActive(false);
            setSignals(errSig);
            return;
          }

          sdkSessionIdRef.current = restarted.sessionId;
          sdkSessionTokenRef.current = restarted.sessionToken || null;
          timestampTrackerRef.current.reset();
          frameQueueRef.current.resetAll();
          updateClientStage(
            'SDK_PROCESSING',
            'active',
            `Cleanly recovered SmartSpectra stream (attempt ${gapRecoveryAttemptsRef.current}).`
          );
          setSignals((prev) => ({
            ...createUnavailableLiveSignals('SIGNAL_ACQUIRING'),
            diagnostics: mergeServerDiagnostics(prev.diagnostics),
          }));
        } finally {
          isRecoveringGapRef.current = false;
        }
      };

      // Step 7b: Low-overhead binary micro-batch server transport with Request ID, AbortController & truthful counters
      const flushQueue = async () => {
        if (
          isPausedRef.current ||
          isRecoveringGapRef.current ||
          frameInFlightRef.current
        ) {
          return;
        }
        const sessionId = sdkSessionIdRef.current;
        if (!sessionId || frameQueueRef.current.length === 0) return;

        const batch = frameQueueRef.current.dequeueBatch(10);
        if (batch.length === 0) return;

        const dispatchGeneration = runGeneration;
        const controller = new AbortController();
        activeAbortControllersRef.current.add(controller);
        frameInFlightRef.current = true;
        const requestId = `vgbin_${Date.now().toString(36)}_${batch[0].seq}_${batch[batch.length - 1].seq}`;
        lastRequestIdRef.current = requestId;
        clientDiagRef.current.counts.dispatchedFrames =
          (clientDiagRef.current.counts.dispatchedFrames ?? 0) + batch.length;
        clientDiagRef.current.counts.dispatchedBatches =
          (clientDiagRef.current.counts.dispatchedBatches ?? 0) + 1;

        let shouldContinue = false;
        try {
          const resp = await VitalGardenClientService.sendLiveFrameBinaryBatch({
            sessionId,
            sessionToken: sdkSessionTokenRef.current,
            requestId,
            signal: controller.signal,
            frames: batch,
          });

          if (
            resp.aborted ||
            dispatchGeneration !== sessionGenerationRef.current ||
            sdkSessionIdRef.current !== sessionId ||
            !mountedRef.current ||
            isPausedRef.current
          ) {
            return;
          }

          lastBatchLatencyMsRef.current = resp.latencyMs;
          smoothedLatencyMsRef.current =
            smoothedLatencyMsRef.current === null
              ? resp.latencyMs
              : Math.round(smoothedLatencyMsRef.current * 0.65 + resp.latencyMs * 0.35);

          if (resp.httpStatus >= 200 && resp.httpStatus < 500 && resp.serverReceivedCount > 0) {
            clientDiagRef.current.counts.sentFrames += resp.serverReceivedCount;
            if (resp.acceptedCount > 0) {
              transportRateCounterRef.current.record(resp.acceptedCount, Date.now());
            }
          } else {
            clientDiagRef.current.counts.failedBatches =
              (clientDiagRef.current.counts.failedBatches ?? 0) + 1;
            clientDiagRef.current.counts.clientDroppedFrames += batch.length;
          }

          if (resp.acceptedCount > 0) {
            updateClientStage(
              'FRAME_TRANSPORT_ACTIVE',
              resp.droppedCount > 0 || resp.rejectedCount > 0 ? 'degraded' : 'passed',
              `Batch ${resp.requestId || requestId}: ${resp.acceptedCount}/${batch.length} accepted (${resp.latencyMs}ms, ${transportRateCounterRef.current.computeFps()} FPS)`
            );
          } else {
            updateClientStage(
              'FRAME_TRANSPORT_ACTIVE',
              resp.httpStatus === 400 ? 'degraded' : 'failed',
              resp.errorMessage || `Batch ${requestId} failed (HTTP ${resp.httpStatus})`
            );
          }

          if (resp?.signals) {
            const mergedDiagnostics = mergeServerDiagnostics(resp.signals.diagnostics);
            const enrichedSignals: VitalGardenLiveSignals = {
              ...resp.signals,
              diagnostics: mergedDiagnostics,
            };

            const st = enrichedSignals.state;
            const errCode = enrichedSignals.sdkError?.code;
            const lbl = enrichedSignals.sdkError?.label || '';

            // Timestamp gap on server: NEVER hammer a wedged session with 180 more failing frames; recover cleanly
            if (
              errCode === 11 ||
              lbl === 'kTimestampGap' ||
              resp.requiresSessionRestart
            ) {
              setSignals(enrichedSignals);
              void recoverSessionAfterTimestampGap(
                enrichedSignals.sdkError?.message || 'Server reported TIMESTAMP_GAP'
              );
              return;
            }

            const isTransientNonGapFrameNotice =
              resp.httpStatus === 400 && (errCode === 9 || errCode === 10);

            if (
              !isTransientNonGapFrameNotice &&
              (st === 'AUTHENTICATION_FAILED' ||
                st === 'CREDENTIAL_NOT_CONFIGURED' ||
                st === 'SDK_UNAVAILABLE' ||
                st === 'RUNTIME_UNSUPPORTED' ||
                st === 'SDK_NOT_INSTALLED' ||
                st === 'SESSION_STOPPED' ||
                st === 'ERROR' ||
                lbl === 'SESSION_EXPIRED' ||
                lbl === 'SESSION_FORBIDDEN' ||
                lbl === 'kInvalidState')
            ) {
              await cleanupHardwareAndSdk();
              const latestReadiness = await VitalGardenClientService.getSdkReadiness();
              if (mountedRef.current) {
                onReadinessChange?.(latestReadiness);
                setIsActive(false);
                setIsPaused(false);
                setSignals(enrichedSignals);
              }
              return;
            }

            const nextReadinessKey = `${Boolean(enrichedSignals.diagnostics?.authVerified)}:${enrichedSignals.state}`;
            if (
              onReadinessChange &&
              nextReadinessKey !== lastSyncedReadinessKeyRef.current &&
              (Boolean(enrichedSignals.diagnostics?.authVerified) !== Boolean(readiness?.authVerified) ||
                (readiness && readiness.state !== enrichedSignals.state))
            ) {
              lastSyncedReadinessKeyRef.current = nextReadinessKey;
              void VitalGardenClientService.getSdkReadiness()
                .then((serverReadiness) => {
                  if (
                    mountedRef.current &&
                    dispatchGeneration === sessionGenerationRef.current &&
                    sdkSessionIdRef.current === sessionId
                  ) {
                    onReadinessChange(serverReadiness);
                  }
                })
                .catch(() => undefined);
            }

            enrichedSignals.signalTypesAvailable.forEach((t) =>
              availableTypesSetRef.current.add(t)
            );
            lastQualityRef.current = enrichedSignals.signalQualityStatus;
            setSignals(enrichedSignals);
          }

          shouldContinue = frameQueueRef.current.length >= 1;
        } finally {
          activeAbortControllersRef.current.delete(controller);
          if (dispatchGeneration === sessionGenerationRef.current) {
            frameInFlightRef.current = false;
            if (
              shouldContinue &&
              !isPausedRef.current &&
              !isRecoveringGapRef.current &&
              sdkSessionIdRef.current === sessionId
            ) {
              void flushQueue();
            }
          }
        }
      };

      // Step 7a: Actual video-frame capture via requestVideoFrameCallback (primary) + rAF fallback.
      // Never duplicates identical frames with synthetic timestamps; enforces backpressure BEFORE queuing.
      let lastCapturePerfMs = 0;
      let lastCapturedVideoTime = -1;
      let lastPresentedFrames = -1;

      const processCapturedVideoTick = (
        captureClockMs: number,
        source: CaptureClockSource,
        presentedFrames?: number
      ) => {
        if (
          runGeneration !== sessionGenerationRef.current ||
          !mountedRef.current ||
          isPausedRef.current ||
          isRecoveringGapRef.current
        ) {
          return;
        }

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !sdkSessionIdRef.current) return;

        // Avoid re-capturing identical paused/unadvanced video frames
        if (typeof presentedFrames === 'number' && presentedFrames === lastPresentedFrames) {
          return;
        }
        if (source === 'raf_fallback' && video.currentTime === lastCapturedVideoTime) {
          return;
        }

        const guidance = frameQueueRef.current.getBackpressureGuidance(
          smoothedLatencyMsRef.current,
          Date.now()
        );
        if (guidance.requiresStreamReset) {
          void recoverSessionAfterTimestampGap(guidance.reason || 'Queue age approached 2s ceiling');
          return;
        }
        if (guidance.pauseCapture) {
          updateClientStage(
            'FRAME_TRANSPORT_ACTIVE',
            'degraded',
            guidance.reason || 'Upload backpressure paused capture cleanly.'
          );
          return;
        }

        if (lastCapturePerfMs > 0 && captureClockMs - lastCapturePerfMs < guidance.targetIntervalMs) {
          return;
        }

        const targetWidth =
          guidance.targetWidth === BACKPRESSURE_CAPTURE_WIDTH
            ? BACKPRESSURE_CAPTURE_WIDTH
            : DEFAULT_CAPTURE_TARGET_WIDTH;
        const packed = VitalGardenClientService.extractRgbBytesFromVideo(video, canvas, targetWidth);
        if (!packed) {
          clientDiagRef.current.counts.clientDroppedFrames += 1;
          updateClientStage(
            'FRAME_CAPTURE_ACTIVE',
            'degraded',
            `Waiting for decoded video frame (readyState=${video.readyState}, ${video.videoWidth}x${video.videoHeight}).`
          );
          return;
        }

        lastCapturePerfMs = captureClockMs;
        lastCapturedVideoTime = video.currentTime;
        if (typeof presentedFrames === 'number') {
          lastPresentedFrames = presentedFrames;
        }
        captureClockSourceRef.current = source;

        if (packed.isBlankOrCorrupt) {
          blankFramesRef.current += 1;
          clientDiagRef.current.counts.clientDroppedFrames += 1;
          lastFrameQualityRef.current = {
            width: packed.width,
            height: packed.height,
            stride: packed.stride,
            byteLength: packed.rgb.byteLength,
            meanLuma: packed.meanLuma,
            lumaSpread: packed.lumaSpread,
            frameValid: false,
            captureSource: source,
          };
          updateClientStage(
            'FRAME_CAPTURE_ACTIVE',
            'degraded',
            packed.qualityReason || 'Camera frame appears blank or occluded.'
          );
          return;
        }

        if (packed.isLowLight) {
          lowLightFramesRef.current += 1;
        }

        const tsEval = timestampTrackerRef.current.nextFromMonotonicMs(captureClockMs, Date.now());
        if (!tsEval.ok) {
          clientDiagRef.current.counts.clientDroppedFrames += 1;
          if (tsEval.reason === 'TIMESTAMP_GAP') {
            void recoverSessionAfterTimestampGap(
              tsEval.detail || 'Capture timestamp gap exceeded safe threshold'
            );
          }
          return;
        }

        const enqueued = frameQueueRef.current.enqueue({
          rgb: packed.rgb,
          width: packed.width,
          height: packed.height,
          stride: packed.stride,
          timestampUs: tsEval.timestampUs,
          enqueuedAtMs: Date.now(),
          meanLuma: packed.meanLuma,
          lumaSpread: packed.lumaSpread,
          captureSource: source,
        });
        if (!enqueued) {
          clientDiagRef.current.counts.clientDroppedFrames += 1;
          return;
        }

        lastFrameQualityRef.current = {
          width: packed.width,
          height: packed.height,
          stride: packed.stride,
          byteLength: packed.rgb.byteLength,
          meanLuma: packed.meanLuma,
          lumaSpread: packed.lumaSpread,
          frameValid: true,
          captureSource: source,
        };
        clientDiagRef.current.counts.capturedFrames += 1;
        clientDiagRef.current.timestamps.lastClientFrameTsUs = tsEval.timestampUs;
        captureRateCounterRef.current.record(1, Date.now());
        updateClientStage(
          'FRAME_CAPTURE_ACTIVE',
          'passed',
          `Capturing ${packed.width}x${packed.height} RGB (${source}, luma ${packed.meanLuma}) at ${captureRateCounterRef.current.computeFps()} FPS.`
        );

        if (!frameInFlightRef.current && frameQueueRef.current.length >= 2) {
          void flushQueue();
        }
      };

      const rvfcVideo = videoRef.current as (HTMLVideoElement & {
        requestVideoFrameCallback?: (
          cb: (now: number, metadata: { presentedFrames?: number; expectedDisplayTime?: number }) => void
        ) => number;
      }) | null;

      if (rvfcVideo && typeof rvfcVideo.requestVideoFrameCallback === 'function') {
        const onRvfcFrame = (
          nowPerfMs: number,
          metadata: { presentedFrames?: number; expectedDisplayTime?: number }
        ) => {
          if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) return;
          captureRvfcHandleRef.current = rvfcVideo.requestVideoFrameCallback!(onRvfcFrame);
          processCapturedVideoTick(nowPerfMs, 'rvfc', metadata?.presentedFrames);
        };
        captureRvfcHandleRef.current = rvfcVideo.requestVideoFrameCallback(onRvfcFrame);
      } else {
        const captureLoop = (nowPerfMs: number) => {
          if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) return;
          captureRafRef.current = window.requestAnimationFrame(captureLoop);
          processCapturedVideoTick(nowPerfMs, 'raf_fallback');
        };
        captureRafRef.current = window.requestAnimationFrame(captureLoop);
      }

      frameIntervalRef.current = window.setInterval(() => {
        void flushQueue();
      }, 45);
    } finally {
      isStartingRef.current = false;
      if (mountedRef.current) {
        setIsStarting(false);
      }
    }
  }, [
    abortInFlightBatches,
    cleanupHardwareAndSdk,
    consent.cameraConsentGranted,
    consent.consentVersion,
    consent.telemetryEnabled,
    mergeServerDiagnostics,
    onReadinessChange,
    readiness,
    updateClientStage,
  ]);

  const handleSaveCompletedSession = async () => {
    if (!completedSummary || completedSummary.saved) return;
    setSaving(true);
    try {
      await VitalGardenSessionService.saveSession({
        startedAt: completedSummary.startedAt,
        endedAt: completedSummary.endedAt,
        durationSeconds: completedSummary.durationSeconds,
        consentVersion: consent.consentVersion || VITALGARDEN_CONSENT_VERSION,
        consentTimestamp:
          consent.consentGrantedAt || consent.updatedAt || new Date().toISOString(),
        signalTypesAvailable: completedSummary.signalTypesAvailable,
        signalQualityStatus: completedSummary.signalQualityStatus,
        sessionMode: completedSummary.mode,
        seedPlanted: selectedSeed,
        zoneVisited: selectedZone,
        weatherExperienced: selectedWeather,
        breathingGuideUsed: a11y.guidedBreathingEnabled,
        breathCyclesCompleted: completedSummary.breathCyclesCompleted,
      });
      setCompletedSummary((prev) => (prev ? { ...prev, saved: true } : prev));
      await onSessionSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleRequestReflection = async () => {
    if (!completedSummary || !consent.aiReflectionOptIn) return;
    setReflectionLoading(true);
    setReflectionError(null);
    try {
      const res = await VitalGardenClientService.requestOptInReflection({
        aiReflectionOptIn: consent.aiReflectionOptIn,
        sessionMode: completedSummary.mode,
        durationSeconds: completedSummary.durationSeconds,
        seedLabel: getSeedDisplayName(selectedSeed),
        zoneLabel: getZoneDisplayName(selectedZone),
        userReflectionNote: reflectionNoteInput,
      });
      if (res.ok && res.data) {
        setReflectionResult(res.data);
      } else {
        setReflectionError(res.error || 'Reflection could not be generated.');
      }
    } finally {
      setReflectionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Offscreen RGB conversion scratch canvas only (video element renders visibly inside VitalGardenScene) */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {/* Explicit Consent Gate when user chooses Live Mode without active consent */}
      {!consent.cameraConsentGranted && (
        <VitalGardenConsent
          consent={consent}
          onGrantConsent={async (opts) => {
            const updated = await VitalGardenPrivacyService.grantCameraConsent(opts);
            onConsentChange(updated);
            setSignals(createUnavailableLiveSignals('NOT_INITIALIZED'));
          }}
          onWithdrawConsent={handleWithdrawConsentHere}
          onEnterMindfulness={onEnterMindfulness}
        />
      )}

      {/* Honest Fallback / Recovery Alert when SDK, Credential, or Camera cannot start */}
      {(signals.state === 'CREDENTIAL_NOT_CONFIGURED' ||
        signals.state === 'AUTHENTICATION_FAILED' ||
        signals.state === 'RUNTIME_UNSUPPORTED' ||
        signals.state === 'SDK_NOT_INSTALLED' ||
        signals.state === 'SDK_UNAVAILABLE' ||
        signals.state === 'CAMERA_PERMISSION_REQUIRED' ||
        signals.state === 'CAMERA_UNAVAILABLE' ||
        signals.state === 'ERROR') && (
        <div role="alert" aria-live="assertive" className="rounded-2xl border border-amber-400/35 bg-amber-950/35 p-5 text-amber-100 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-white">
                Live Sensing Unavailable ({signals.state.replace(/_/g, ' ')})
              </h3>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                {signals.sdkError?.message ||
                  'Live SmartSpectra camera sensing is not currently active in this environment. VitalGarden never substitutes simulated values as live signals.'}
              </p>
              {signals.state === 'CAMERA_PERMISSION_REQUIRED' && (
                <div className="rounded-lg border border-amber-400/25 bg-black/30 px-3 py-2.5 space-y-1.5">
                  <p className="text-xs font-semibold text-white">How to restore camera access</p>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] leading-relaxed text-amber-100/90">
                    <li>Open this site's permissions from your browser address bar or site settings.</li>
                    <li>Set Camera to Allow, then reload this page if the browser asks you to.</li>
                    <li>On iPhone or iPad, also check iOS Settings for the browser's Camera permission and the website's camera setting.</li>
                    <li>Return here and select “Retry Live Camera Check”. You can use Mindfulness Studio without enabling the camera.</li>
                  </ol>
                  <p className="text-[10px] text-amber-200/80">Camera access requires a secure HTTPS page (or localhost). VitalGarden will ask the browser again only when you retry.</p>
                </div>
              )}
              {signals.state === 'CAMERA_UNAVAILABLE' && (
                <p className="rounded-lg border border-amber-400/25 bg-black/30 px-3 py-2 text-[11px] leading-relaxed text-amber-100/90">
                  Check that a camera is connected and not being used by another app or browser tab. Close other camera sessions, reconnect the device if needed, then retry. Camera-Free Mindfulness Studio remains available.
                </p>
              )}
              {signals.state === 'CREDENTIAL_NOT_CONFIGURED' && (
                <p className="text-[11px] text-amber-200/90 bg-black/30 border border-amber-400/20 rounded-lg px-3 py-2">
                  Deployment note: Configure <code className="text-emerald-300">PRESAGE_API_KEY</code> in your server environment or Google Cloud Run secret manager to enable live SmartSpectra measurements. Never expose or paste API keys into client source code.
                </p>
              )}
              {signals.state === 'AUTHENTICATION_FAILED' && (
                <p className="text-[11px] text-rose-200 bg-black/30 border border-rose-400/25 rounded-lg px-3 py-2">
                  Presage SmartSpectra rejected the configured credential or credits are exhausted. Verify your active Presage account key in server secrets.
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[10px] font-mono text-amber-100/85">
                <div className="rounded-lg bg-black/30 border border-amber-400/20 px-2.5 py-1.5">
                  SDK: {readiness?.sdkInstalled ? `v${readiness.sdkVersion}` : 'Missing'}
                </div>
                <div className="rounded-lg bg-black/30 border border-amber-400/20 px-2.5 py-1.5">
                  Error: {signals.sdkError?.label || signals.state}
                </div>
                <div className="rounded-lg bg-black/30 border border-amber-400/20 px-2.5 py-1.5">
                  Camera: {cameraActive ? 'Active' : 'Released'}
                </div>
                <div className="rounded-lg bg-black/30 border border-amber-400/20 px-2.5 py-1.5 truncate">
                  {signals.sdkError?.code === 1
                    ? 'Hint: Retry cleanly'
                    : `Updated: ${new Date(signals.lastUpdatedIso).toLocaleTimeString()}`}
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isStarting}
              onClick={() => void startLiveSession()}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 text-xs font-bold transition cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span>{isStarting ? 'Retrying Live Check...' : 'Retry Live Camera Check'}</span>
            </button>
            {onEnterMindfulness && (
              <button
                type="button"
                onClick={onEnterMindfulness}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-teal-500/20 border border-teal-400/40 hover:bg-teal-500/30 text-teal-100 text-xs font-semibold transition cursor-pointer"
              >
                <span>Open Camera-Free Mindfulness Studio</span>
              </button>
            )}
            {onOpenHelp && (
              <button
                type="button"
                onClick={onOpenHelp}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border border-white/15 bg-black/30 hover:bg-black/45 text-slate-200 text-xs font-semibold transition cursor-pointer"
              >
                <span>Support &amp; Troubleshooting</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Living Botanical Scene with visible camera preview & framing reticle */}
      <VitalGardenScene
        mode={mode}
        isActive={isActive}
        isPaused={isPaused}
        cameraActive={cameraActive}
        videoRef={videoRef}
        signals={signals}
        treeStage={progression.treeGrowthStage}
        treeStageLabel={progression.treeStageLabel}
        seedType={selectedSeed}
        zoneId={selectedZone}
        weatherId={selectedWeather}
        unlockedFlowers={progression.unlockedFlowers}
        elapsedSeconds={elapsedSeconds}
        guidedBreathingEnabled={a11y.guidedBreathingEnabled}
        reducedMotion={a11y.reducedMotion}
        highContrast={a11y.highContrast}
        onPauseSession={pauseSession}
        onResumeSession={resumeSession}
        onStopSession={() => void stopSession()}
      />

      {/* Interactive Garden Controls */}
      <VitalGardenControls
        mode={mode}
        isActive={isActive}
        isStarting={isStarting}
        isPaused={isPaused}
        cameraConsentGranted={consent.cameraConsentGranted}
        sdkReadyForLive={Boolean(readiness?.sdkReadyForLive)}
        selectedSeed={selectedSeed}
        unlockedSeeds={progression.unlockedSeeds}
        selectedZone={selectedZone}
        unlockedZones={progression.unlockedZones}
        selectedWeather={selectedWeather}
        a11y={a11y}
        onSelectSeed={setSelectedSeed}
        onSelectZone={setSelectedZone}
        onSelectWeather={setSelectedWeather}
        onChangeA11y={onChangeA11y}
        onStartLive={() => void startLiveSession()}
        onPauseSession={pauseSession}
        onResumeSession={resumeSession}
        onStopSession={() => void stopSession()}
      />

      {/* Quick In-Session Consent Revocation Bar */}
      {consent.cameraConsentGranted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-4 py-2.5 text-xs text-slate-300">
          <span>
            Camera consent active (<span className="font-mono text-emerald-300">{consent.consentVersion}</span>). Video is sampled in memory only and never saved.
          </span>
          <button
            type="button"
            onClick={() => void handleWithdrawConsentHere()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 font-semibold transition cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Withdraw Consent &amp; Revoke Camera</span>
          </button>
        </div>
      )}

      {/* Post-Session Participation Summary & Opt-in Reflection */}
      {completedSummary && (
        <section className="rounded-2xl border border-emerald-400/30 bg-[#12211C] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Session Complete (Live Camera Garden)
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {completedSummary.durationSeconds} seconds spent tending {getSeedDisplayName(selectedSeed)}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!completedSummary.saved ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveCompletedSession()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Participation Summary'}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Saved to History
                </span>
              )}

              <button
                type="button"
                onClick={() => setCompletedSummary(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl border border-white/15 bg-black/25 hover:bg-black/40 text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Dismiss</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-black/25 border border-white/10 p-3">
              <div className="text-slate-400">Zone Visited</div>
              <div className="font-semibold text-white mt-0.5">{getZoneDisplayName(selectedZone)}</div>
            </div>
            <div className="rounded-xl bg-black/25 border border-white/10 p-3">
              <div className="text-slate-400">Signal Quality Status</div>
              <div className="font-mono text-emerald-200 mt-0.5">{completedSummary.signalQualityStatus}</div>
            </div>
            <div className="rounded-xl bg-black/25 border border-white/10 p-3">
              <div className="text-slate-400">Raw Video Frames Stored</div>
              <div className="font-semibold text-white mt-0.5">0 frames (never saved)</div>
            </div>
          </div>

          {/* Strictly Opt-In AI Reflection Block */}
          <div className="rounded-xl border border-white/10 bg-black/20 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Optional Post-Session Botanical Journal Reflection
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {consent.aiReflectionOptIn ? 'OPTED IN' : 'DISABLED (DEFAULT)'}
              </span>
            </div>

            {consent.aiReflectionOptIn ? (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={reflectionNoteInput}
                    onChange={(e) => setReflectionNoteInput(e.target.value)}
                    placeholder="Optional note on your pause (never analyzed medically)..."
                    className="flex-1 min-h-[40px] rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
                  />
                  <button
                    type="button"
                    disabled={reflectionLoading}
                    onClick={() => void handleRequestReflection()}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition cursor-pointer shrink-0"
                  >
                    {reflectionLoading ? 'Generating...' : 'Generate Reflection'}
                  </button>
                </div>
                {reflectionError && (
                  <p className="text-xs text-amber-200">{reflectionError}</p>
                )}
                {reflectionResult && (
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/30 p-3.5 space-y-1.5 text-xs">
                    <p className="text-slate-100 leading-relaxed">{reflectionResult.reflection}</p>
                    <p className="text-emerald-300 font-medium">{reflectionResult.gardenNote}</p>
                    <p className="text-[11px] text-slate-400 pt-1">{reflectionResult.disclaimer}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                AI reflections are off by default so no session text or context is sent to Gemini unless you explicitly enable it in Privacy Settings.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Honest Live Signals & State Telemetry Panel */}
      <VitalGardenLiveSignalsPanel signals={signals} readiness={readiness} />
    </div>
  );
};
