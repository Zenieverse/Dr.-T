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
  const clockIntervalRef = useRef<number | null>(null);
  const startedAtIsoRef = useRef<string | null>(null);
  const activeElapsedMsRef = useRef<number>(0);
  const resumePerfMsRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);
  const isStartingRef = useRef<boolean>(false);
  const frameInFlightRef = useRef<boolean>(false);
  const sessionGenerationRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const lastTimestampUsRef = useRef<number>(0);
  const availableTypesSetRef = useRef<Set<string>>(new Set());
  const lastQualityRef = useRef<VitalGardenLiveSignals['signalQualityStatus']>('unavailable');
  const lastSyncedReadinessKeyRef = useRef<string>('');
  const clientDiagRef = useRef<VitalGardenPipelineDiagnostics>(createEmptyPipelineDiagnostics());
  const queuedFramesRef = useRef<
    Array<{ rgb: Uint8Array; width: number; height: number; stride: number; timestampUs: number }>
  >([]);
  const recentCaptureTimesRef = useRef<number[]>([]);
  const recentTransportTimesRef = useRef<number[]>([]);

  const computeRollingFps = useCallback((arrRef: React.MutableRefObject<number[]>, nowMs = Date.now()) => {
    const filtered = arrRef.current.filter((t) => nowMs - t <= 3000);
    arrRef.current = filtered;
    if (filtered.length < 2) return filtered.length;
    const spanMs = Math.max(250, nowMs - filtered[0]);
    return Math.round(((filtered.length - 1) / (spanMs / 1000)) * 10) / 10;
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
      const captureFps = computeRollingFps(recentCaptureTimesRef, nowMs);
      const transportFps = computeRollingFps(recentTransportTimesRef, nowMs);

      if (!serverDiag) {
        return {
          ...client,
          fps: {
            ...client.fps,
            captureFps,
            transportFps,
          },
          lastUpdatedIso: new Date().toISOString(),
        };
      }

      return {
        ...serverDiag,
        stages: {
          ...serverDiag.stages,
          CAMERA_PERMISSION: client.stages.CAMERA_PERMISSION,
          CAMERA_STREAM_ACTIVE: client.stages.CAMERA_STREAM_ACTIVE,
          FRAME_CAPTURE_ACTIVE: client.stages.FRAME_CAPTURE_ACTIVE,
          FRAME_TRANSPORT_ACTIVE: client.stages.FRAME_TRANSPORT_ACTIVE,
        },
        counts: {
          ...serverDiag.counts,
          capturedFrames: client.counts.capturedFrames,
          sentFrames: client.counts.sentFrames,
          clientDroppedFrames: client.counts.clientDroppedFrames,
        },
        fps: {
          captureFps,
          transportFps,
          sdkInputFps: serverDiag.fps.sdkInputFps,
        },
        timestamps: {
          ...serverDiag.timestamps,
          lastClientFrameTsUs: client.timestamps.lastClientFrameTsUs,
        },
        lastUpdatedIso: new Date().toISOString(),
      };
    },
    [computeRollingFps]
  );

  const cleanupHardwareAndSdk = useCallback(async (consentWithdrawn = false) => {
    sessionGenerationRef.current += 1;
    if (captureRafRef.current !== null) {
      window.cancelAnimationFrame(captureRafRef.current);
      captureRafRef.current = null;
    }
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (clockIntervalRef.current !== null) {
      window.clearInterval(clockIntervalRef.current);
      clockIntervalRef.current = null;
    }

    queuedFramesRef.current = [];
    VitalGardenClientService.stopMediaStream(streamRef.current, videoRef.current);
    streamRef.current = null;
    frameInFlightRef.current = false;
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
  }, []);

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
    isPausedRef.current = true;
    setIsPaused(true);
    setSignals((prev) => ({ ...prev, state: 'PAUSED' }));
  }, [isActive]);

  const resumeSession = useCallback(() => {
    if (!isActive || !isPausedRef.current) return;
    resumePerfMsRef.current = performance.now();
    isPausedRef.current = false;
    setIsPaused(false);
    setSignals((prev) => ({ ...prev, state: 'SIGNAL_ACQUIRING' }));
  }, [isActive]);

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
      activeElapsedMsRef.current = 0;
      resumePerfMsRef.current = 0;
      lastTimestampUsRef.current = 0;
      availableTypesSetRef.current = new Set();
      lastQualityRef.current = 'unavailable';
      lastSyncedReadinessKeyRef.current = '';
      clientDiagRef.current = createEmptyPipelineDiagnostics();
      queuedFramesRef.current = [];
      recentCaptureTimesRef.current = [];
      recentTransportTimesRef.current = [];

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
      lastTimestampUsRef.current = Math.round(performance.now() * 1000);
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

      // Step 7a: ~28-30 FPS visible-video capture loop via requestAnimationFrame
      // SmartSpectra native FPS_NR_EFF enforces >= 20.0 FPS effective input rate; keeping capture >= 25 FPS avoids kProcessingFailed.
      let lastCapturePerfMs = 0;
      let lastCapturedVideoTime = -1;
      const captureLoop = (nowPerfMs: number) => {
        if (runGeneration !== sessionGenerationRef.current || !mountedRef.current) {
          return;
        }
        captureRafRef.current = window.requestAnimationFrame(captureLoop);

        if (isPausedRef.current) return;
        if (nowPerfMs - lastCapturePerfMs < 29) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !sdkSessionIdRef.current) return;

        // Avoid tight spin on identical video.currentTime while never skipping 60Hz ticks into a >=50ms (<=20 FPS) stall
        if (
          video.currentTime === lastCapturedVideoTime &&
          nowPerfMs - lastCapturePerfMs < 36
        ) {
          return;
        }

        const packed = VitalGardenClientService.extractRgbBytesFromVideo(video, canvas, 192);
        if (!packed) {
          clientDiagRef.current.counts.clientDroppedFrames += 1;
          updateClientStage(
            'FRAME_CAPTURE_ACTIVE',
            'degraded',
            `Waiting for active decoded video frame (readyState=${video.readyState}, ${video.videoWidth}x${video.videoHeight}).`
          );
          return;
        }

        lastCapturePerfMs = nowPerfMs;
        lastCapturedVideoTime = video.currentTime;

        const nextTs = Math.max(
          lastTimestampUsRef.current + 16667,
          Math.round(nowPerfMs * 1000)
        );
        lastTimestampUsRef.current = nextTs;

        if (queuedFramesRef.current.length >= 45) {
          queuedFramesRef.current.shift();
          clientDiagRef.current.counts.clientDroppedFrames += 1;
        }
        queuedFramesRef.current.push({
          ...packed,
          timestampUs: nextTs,
        });

        clientDiagRef.current.counts.capturedFrames += 1;
        clientDiagRef.current.timestamps.lastClientFrameTsUs = nextTs;
        recentCaptureTimesRef.current.push(Date.now());
        updateClientStage(
          'FRAME_CAPTURE_ACTIVE',
          'passed',
          `Capturing ${packed.width}x${packed.height} RGB frames at ${computeRollingFps(recentCaptureTimesRef)} FPS.`
        );
      };
      captureRafRef.current = window.requestAnimationFrame(captureLoop);

      // Step 7b: Low-overhead binary micro-batch server transport (flushes up to 6 frames continuously -> sustained >25 FPS)
      const flushQueue = async () => {
        if (isPausedRef.current || frameInFlightRef.current) return;
        const sessionId = sdkSessionIdRef.current;
        if (!sessionId || queuedFramesRef.current.length === 0) return;

        const batch = queuedFramesRef.current.splice(0, 6);
        const dispatchGeneration = runGeneration;
        frameInFlightRef.current = true;
        let shouldContinue = false;
        try {
          const resp = await VitalGardenClientService.sendLiveFrameBinaryBatch({
            sessionId,
            sessionToken: sdkSessionTokenRef.current,
            frames: batch,
          });

          if (
            dispatchGeneration !== sessionGenerationRef.current ||
            sdkSessionIdRef.current !== sessionId ||
            !mountedRef.current ||
            isPausedRef.current
          ) {
            return;
          }

          clientDiagRef.current.counts.sentFrames += batch.length;
          const nowTransportMs = Date.now();
          for (let k = 0; k < batch.length; k++) {
            recentTransportTimesRef.current.push(nowTransportMs);
          }

          if (resp.acceptedCount > 0) {
            updateClientStage(
              'FRAME_TRANSPORT_ACTIVE',
              resp.droppedCount > 0 || resp.rejectedCount > 0 ? 'degraded' : 'passed',
              `Sent ${clientDiagRef.current.counts.sentFrames} frames (${computeRollingFps(recentTransportTimesRef, nowTransportMs)} FPS binary)`
            );
          } else {
            updateClientStage(
              'FRAME_TRANSPORT_ACTIVE',
              resp.httpStatus === 400 ? 'degraded' : 'failed',
              resp.errorMessage || `Batch transport returned HTTP ${resp.httpStatus}`
            );
          }

          if (resp?.signals) {
            const mergedDiagnostics = mergeServerDiagnostics(resp.signals.diagnostics);
            const enrichedSignals: VitalGardenLiveSignals = {
              ...resp.signals,
              diagnostics: mergedDiagnostics,
            };

            const st = enrichedSignals.state;
            const lbl = enrichedSignals.sdkError?.label || '';
            const isRecoverableFrameNotice =
              resp.httpStatus === 400 &&
              (enrichedSignals.sdkError?.code === 9 ||
                enrichedSignals.sdkError?.code === 10 ||
                enrichedSignals.sdkError?.code === 11);

            if (
              !isRecoverableFrameNotice &&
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

          shouldContinue = queuedFramesRef.current.length >= 2;
        } finally {
          if (dispatchGeneration === sessionGenerationRef.current) {
            frameInFlightRef.current = false;
            if (shouldContinue && !isPausedRef.current && sdkSessionIdRef.current === sessionId) {
              void flushQueue();
            }
          }
        }
      };

      frameIntervalRef.current = window.setInterval(() => {
        void flushQueue();
      }, 90);
    } finally {
      isStartingRef.current = false;
      if (mountedRef.current) {
        setIsStarting(false);
      }
    }
  }, [
    cleanupHardwareAndSdk,
    computeRollingFps,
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
        <div className="rounded-2xl border border-amber-400/35 bg-amber-950/35 p-5 text-amber-100 space-y-3">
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
