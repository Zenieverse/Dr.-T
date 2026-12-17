/**
 * Presage VitalGarden — Core Domain Types & Granular 16-State Signal Model
 * Presage SmartSpectra SDK Challenge — Round Two (December 2026)
 *
 * Non-diagnostic interactive wellbeing experience powered by @smartspectra/node-sdk.
 * Live measurements are strictly separated from Demo simulation and Camera-Free Mindfulness Studio.
 */

export const VITALGARDEN_APP_VERSION = '2.0.0-r2';

export type VitalGardenSignalState =
  | 'NOT_INITIALIZED'
  | 'SDK_NOT_INSTALLED'
  | 'RUNTIME_UNSUPPORTED'
  | 'CREDENTIAL_NOT_CONFIGURED'
  | 'AUTHENTICATION_FAILED'
  | 'SDK_UNAVAILABLE'
  | 'CONSENT_REQUIRED'
  | 'CAMERA_PERMISSION_REQUIRED'
  | 'CAMERA_UNAVAILABLE'
  | 'SIGNAL_INITIALIZING'
  | 'SIGNAL_ACQUIRING'
  | 'SIGNAL_QUALITY_INSUFFICIENT'
  | 'LIVE_READY'
  | 'LIVE_RUNNING'
  | 'PAUSED'
  | 'SIGNAL_UNAVAILABLE'
  | 'SESSION_STOPPED'
  | 'DEMO_MODE'
  | 'ERROR';

export type VitalGardenSessionMode = 'live' | 'demo' | 'mindfulness';

export type MindfulnessProgramId =
  | 'one_minute_pause'
  | 'three_minute_breath'
  | 'five_minute_meditation';

export type MetricOrigin =
  | 'live_sdk'
  | 'demo_simulated'
  | 'unavailable';

export type MetricAvailabilityStatus =
  | 'live_verified'
  | 'low_quality'
  | 'acquiring'
  | 'unavailable'
  | 'demo_simulated';

export interface SignalReading<T = number> {
  value: T | null;
  unit?: string;
  confidence: number | null; // 0..100 from SmartSpectra IMeasurementWithConfidence / IHrv
  stable: boolean | null;
  timestampUs: number | null;
  status: MetricAvailabilityStatus;
  origin: MetricOrigin;
}

export interface HrvSignalReading {
  rmssdMs: number | null;
  sdnnMs: number | null;
  meanNnMs: number | null;
  confidence: number | null;
  stable: boolean | null;
  timestampUs: number | null;
  status: MetricAvailabilityStatus;
  origin: MetricOrigin;
}

export interface ExpressionSignalReading {
  dominantLabel: string | null;
  confidence: number | null;
  stable: boolean | null;
  timestampUs: number | null;
  status: MetricAvailabilityStatus;
  origin: MetricOrigin;
}

export type VitalGardenPipelineStageKey =
  | 'CAMERA_PERMISSION'
  | 'CAMERA_STREAM_ACTIVE'
  | 'FRAME_CAPTURE_ACTIVE'
  | 'FRAME_TRANSPORT_ACTIVE'
  | 'FRAME_RECEIVED_SERVER'
  | 'FRAME_VALIDATION'
  | 'SDK_INPUT_ACCEPTED'
  | 'SDK_PROCESSING'
  | 'SDK_AUTHENTICATED'
  | 'MEASUREMENT_DECODED'
  | 'MEASUREMENT_FRESH'
  | 'LIVE_RUNNING';

export type VitalGardenPipelineStageStatus =
  | 'pending'
  | 'active'
  | 'passed'
  | 'degraded'
  | 'failed';

export interface VitalGardenPipelineStageEntry {
  stage: VitalGardenPipelineStageKey;
  label: string;
  status: VitalGardenPipelineStageStatus;
  timestampIso: string | null;
  detail: string;
}

export type VitalGardenErrorCategory =
  | 'AUTHENTICATION_FAILED'
  | 'CONFIGURATION_FAILED'
  | 'INPUT_UNAVAILABLE'
  | 'PROCESSING_FAILED'
  | 'FRAME_CONVERSION_FAILED'
  | 'NON_MONOTONIC_TIMESTAMP'
  | 'TIMESTAMP_GAP'
  | 'CREDIT_EXHAUSTED'
  | 'NETWORK_ERROR'
  | 'INVALID_STATE'
  | 'NONE';

export interface VitalGardenRuntimeDiagnosticDetails {
  runtimeMode: 'cpu_respiratory' | 'vulkan_full';
  vulkanSupported: boolean;
  requestedMetrics: string[];
  lastFrameSpec: {
    width: number;
    height: number;
    stride: number;
    byteLength: number;
    pixelFormat?: 'RGB' | 'RGBA';
    mirroredPreviewOnly?: boolean;
    meanLuma?: number;
    lumaSpread?: number;
    frameValid?: boolean;
    captureSource?: 'rvfc' | 'raf_fallback';
  } | null;
  timestampStats: {
    minDeltaUs: number | null;
    maxDeltaUs: number | null;
    lastDeltaUs: number | null;
    monotonicViolations: number;
    gapViolations?: number;
    lastGapDeltaUs?: number | null;
    lastGapReason?: string | null;
    maxAllowedGapUs?: number;
  };
  nativeLifecycle: {
    preSubmitStatus: string | null;
    postSubmitStatus: string | null;
    stoppedOrDestroyed: boolean;
    failureStage: string | null;
    lastValidationCode: number | null;
    lastValidationLabel: string | null;
    originalSdkMessage: string | null;
    retryable: boolean | null;
    recoveryAttempts?: number;
    recoveryReason?: string | null;
  };
  faceValidation?: {
    consecutiveNoFaceCount: number;
    lastValidFaceAtIso: string | null;
    lowLightFrames: number;
    blankFrames: number;
    guidanceHint: string | null;
  };
}

export interface VitalGardenPipelineDiagnostics {
  sessionIdRedacted: string | null;
  stages: Record<VitalGardenPipelineStageKey, VitalGardenPipelineStageEntry>;
  counts: {
    capturedFrames: number;
    queuedFrames?: number;
    dispatchedFrames?: number;
    dispatchedBatches?: number;
    failedBatches?: number;
    sentFrames: number;
    clientDroppedFrames: number;
    blankOrInvalidFrames?: number;
    serverReceivedFrames: number;
    validatedOkFrames?: number;
    submittedToSdkFrames?: number;
    sdkAcceptedFrames: number;
    sdkDroppedFrames: number;
    sdkRejectedFrames: number;
    decodedPackets: number;
    timestampGapEvents?: number;
  };
  fps: {
    captureFps: number;
    transportFps: number;
    serverReceiptFps?: number;
    sdkInputFps: number;
  };
  timestamps: {
    lastClientFrameTsUs: number | null;
    lastServerFrameTsUs: number | null;
    lastFrameSentThroughTsUs: number | null;
    lastMetricsReceivedAtIso: string | null;
    oldestQueuedFrameAgeMs?: number | null;
    lastBatchLatencyMs?: number | null;
    lastRequestId?: string | null;
    captureClockSource?: 'rvfc' | 'raf_fallback' | 'none';
    lastGapDeltaUs?: number | null;
    lastGapOffendingTsUs?: number | null;
  };
  frameSentThroughCount: number;
  frameDroppedThroughCount: number;
  authVerified: boolean;
  errorCategory: VitalGardenErrorCategory;
  errorCode: number | null;
  lastUpdatedIso: string;
  runtimeDetails?: VitalGardenRuntimeDiagnosticDetails;
}

export interface ValidationFeedback {
  code: number;
  label: string;
  hint: string;
  timestampUs: number;
}

export interface VitalGardenLiveSignals {
  state: VitalGardenSignalState;
  mode: VitalGardenSessionMode;
  processingStatus: number | null;
  processingStatusLabel: string;
  validation: ValidationFeedback | null;
  pulseRate: SignalReading<number>;
  breathingRate: SignalReading<number>;
  breathingAmplitude: SignalReading<number>;
  breathingPhaseValue: SignalReading<number>; // upperTrace latest point for botanical breathing synchrony
  hrv: HrvSignalReading;
  expression: ExpressionSignalReading;
  signalTypesAvailable: Array<'pulseRate' | 'breathingRate' | 'breathingAmplitude' | 'hrv' | 'expression'>;
  signalQualityStatus: 'verified' | 'low_quality' | 'acquiring' | 'unavailable' | 'demo_simulated';
  lastUpdatedIso: string;
  sdkError: {
    code: number;
    label: string;
    category?: VitalGardenErrorCategory;
    message: string;
    retryable: boolean;
  } | null;
  diagnostics?: VitalGardenPipelineDiagnostics;
}

export interface VitalGardenSdkReadiness {
  appVersion: string;
  sdkInstalled: boolean;
  sdkVersion: string;
  nativePlatform: string;
  nodeVersion: string;
  runtimeSupported: boolean;
  hasApiKey: boolean;
  credentialVarName: 'PRESAGE_API_KEY';
  authVerified: boolean; // True ONLY after active session receives verified non-401 SDK response
  sdkReadyForLive: boolean;
  state: Extract<
    VitalGardenSignalState,
    | 'NOT_INITIALIZED'
    | 'SDK_NOT_INSTALLED'
    | 'RUNTIME_UNSUPPORTED'
    | 'CREDENTIAL_NOT_CONFIGURED'
    | 'AUTHENTICATION_FAILED'
    | 'SDK_UNAVAILABLE'
    | 'LIVE_READY'
    | 'LIVE_RUNNING'
    | 'SIGNAL_ACQUIRING'
    | 'SIGNAL_QUALITY_INSUFFICIENT'
    | 'SIGNAL_UNAVAILABLE'
    | 'ERROR'
  >;
  telemetryOptOutSupported: boolean;
  activeSessionId: string | null;
  requestedMetrics: string[];
  aiReflectionConfigured: boolean;
  diagnosticMessage: string;
  lastDiagnostics?: VitalGardenPipelineDiagnostics | null;
}

export type GardenSeedType =
  | 'sage_sapling'
  | 'moon_lotus'
  | 'sun_fern'
  | 'starlight_orchid'
  | 'cedar_ancient';

export type GardenZoneId =
  | 'dewdrop_clearing'
  | 'whispering_stream'
  | 'lantern_meadow'
  | 'canopy_sanctuary';

export type GardenWeatherId =
  | 'morning_mist'
  | 'golden_sunbeams'
  | 'gentle_rain'
  | 'twilight_fireflies';

export interface GardenProgressionSnapshot {
  totalParticipationSeconds: number;
  completedSessionsCount: number;
  liveSessionsCount: number;
  demoSessionsCount: number;
  mindfulnessSessionsCount: number;
  dailyStreakDays: number;
  todaySeconds: number;
  treeGrowthStage: 1 | 2 | 3 | 4 | 5;
  treeStageLabel: string;
  activeSeed: GardenSeedType;
  unlockedSeeds: GardenSeedType[];
  unlockedFlowers: string[];
  unlockedZones: GardenZoneId[];
  milestonesReached: string[];
  achievementsUnlocked: string[];
}

export interface VitalGardenUserGoals {
  dailyMinutesGoal: number;
  weeklySessionsGoal: number;
  focusIntention: string;
}

export interface VitalGardenSessionRecord {
  sessionId: string;
  userId: string;
  createdAt: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  consentVersion: string;
  consentTimestamp: string;
  signalTypesAvailable: string[];
  signalQualityStatus: 'verified' | 'low_quality' | 'acquiring' | 'unavailable' | 'demo_simulated';
  sessionMode: VitalGardenSessionMode;
  gardenProgress: {
    seedPlanted: GardenSeedType;
    zoneVisited: GardenZoneId;
    weatherExperienced: GardenWeatherId;
    breathingGuideUsed: boolean;
    breathCyclesCompleted: number;
    treeGrowthStageAfter: 1 | 2 | 3 | 4 | 5;
    flowersUnlockedInSession: string[];
    milestonesUnlockedInSession: string[];
    mindfulnessProgramId?: MindfulnessProgramId;
  };
  deletionStatus: 'active' | 'deleted';
}

export interface VitalGardenConsentRecord {
  userId: string;
  consentVersion: string;
  cameraConsentGranted: boolean;
  telemetryEnabled: boolean; // SDK aggregate telemetry; VitalGarden defaults OFF (false), explicit opt-in only
  aiReflectionOptIn: boolean;  // OFF by default; explicitly opt-in only
  retentionDays: 0 | 7 | 30 | 90; // 0 = manual deletion only
  consentGrantedAt: string | null;
  consentWithdrawnAt: string | null;
  updatedAt: string;
}

export interface VitalGardenAccessibilitySettings {
  reducedMotion: boolean;
  highContrast: boolean;
  guidedBreathingEnabled: boolean;
  soundCueMuted: boolean;
}

export interface VitalGardenOptInReflection {
  reflection: string;
  gardenNote: string;
  disclaimer: string;
  generatedAt: string;
  isAiGenerated: boolean;
}

export const PIPELINE_STAGE_ORDER: ReadonlyArray<{
  key: VitalGardenPipelineStageKey;
  label: string;
}> = [
  { key: 'CAMERA_PERMISSION', label: 'Camera Permission' },
  { key: 'CAMERA_STREAM_ACTIVE', label: 'Camera Stream Active' },
  { key: 'FRAME_CAPTURE_ACTIVE', label: 'Frame Capture Active' },
  { key: 'FRAME_TRANSPORT_ACTIVE', label: 'Frame Transport Active' },
  { key: 'FRAME_RECEIVED_SERVER', label: 'Server Received Frame' },
  { key: 'FRAME_VALIDATION', label: 'Frame Validation' },
  { key: 'SDK_INPUT_ACCEPTED', label: 'SDK Input Accepted' },
  { key: 'SDK_PROCESSING', label: 'SDK Processing' },
  { key: 'SDK_AUTHENTICATED', label: 'SDK Authenticated' },
  { key: 'MEASUREMENT_DECODED', label: 'Measurement Decoded' },
  { key: 'MEASUREMENT_FRESH', label: 'Measurement Fresh' },
  { key: 'LIVE_RUNNING', label: 'Live Running' },
];

export function createEmptyPipelineDiagnostics(): VitalGardenPipelineDiagnostics {
  const nowIso = new Date().toISOString();
  const stages = {} as Record<VitalGardenPipelineStageKey, VitalGardenPipelineStageEntry>;
  for (const item of PIPELINE_STAGE_ORDER) {
    stages[item.key] = {
      stage: item.key,
      label: item.label,
      status: 'pending',
      timestampIso: null,
      detail: 'Awaiting stage check.',
    };
  }
  return {
    sessionIdRedacted: null,
    stages,
    counts: {
      capturedFrames: 0,
      queuedFrames: 0,
      dispatchedFrames: 0,
      dispatchedBatches: 0,
      failedBatches: 0,
      sentFrames: 0,
      clientDroppedFrames: 0,
      blankOrInvalidFrames: 0,
      serverReceivedFrames: 0,
      validatedOkFrames: 0,
      submittedToSdkFrames: 0,
      sdkAcceptedFrames: 0,
      sdkDroppedFrames: 0,
      sdkRejectedFrames: 0,
      decodedPackets: 0,
      timestampGapEvents: 0,
    },
    fps: {
      captureFps: 0,
      transportFps: 0,
      serverReceiptFps: 0,
      sdkInputFps: 0,
    },
    timestamps: {
      lastClientFrameTsUs: null,
      lastServerFrameTsUs: null,
      lastFrameSentThroughTsUs: null,
      lastMetricsReceivedAtIso: null,
      oldestQueuedFrameAgeMs: null,
      lastBatchLatencyMs: null,
      lastRequestId: null,
      captureClockSource: 'none',
      lastGapDeltaUs: null,
      lastGapOffendingTsUs: null,
    },
    frameSentThroughCount: 0,
    frameDroppedThroughCount: 0,
    authVerified: false,
    errorCategory: 'NONE',
    errorCode: null,
    lastUpdatedIso: nowIso,
    runtimeDetails: {
      runtimeMode: 'cpu_respiratory',
      vulkanSupported: false,
      requestedMetrics: [],
      lastFrameSpec: null,
      timestampStats: {
        minDeltaUs: null,
        maxDeltaUs: null,
        lastDeltaUs: null,
        monotonicViolations: 0,
        gapViolations: 0,
        lastGapDeltaUs: null,
        lastGapReason: null,
        maxAllowedGapUs: 2_000_000,
      },
      nativeLifecycle: {
        preSubmitStatus: null,
        postSubmitStatus: null,
        stoppedOrDestroyed: false,
        failureStage: null,
        lastValidationCode: null,
        lastValidationLabel: null,
        originalSdkMessage: null,
        retryable: null,
        recoveryAttempts: 0,
        recoveryReason: null,
      },
      faceValidation: {
        consecutiveNoFaceCount: 0,
        lastValidFaceAtIso: null,
        lowLightFrames: 0,
        blankFrames: 0,
        guidanceHint: null,
      },
    },
  };
}

export function mapSmartSpectraErrorCategory(
  code: number | null | undefined,
  label?: string | null
): VitalGardenErrorCategory {
  if (code === 2 || label === 'kAuthenticationFailed' || label === 'CREDENTIAL_NOT_CONFIGURED') {
    return 'AUTHENTICATION_FAILED';
  }
  if (code === 4 || label === 'kCreditExhausted') {
    return 'CREDIT_EXHAUSTED';
  }
  if (code === 3 || label === 'kConfigurationFailed') {
    return 'CONFIGURATION_FAILED';
  }
  if (code === 7 || label === 'kInputUnavailable' || label === 'CAMERA_UNAVAILABLE' || label === 'CAMERA_PERMISSION_REQUIRED') {
    return 'INPUT_UNAVAILABLE';
  }
  if (code === 8 || label === 'kProcessingFailed') {
    return 'PROCESSING_FAILED';
  }
  if (code === 9 || label === 'kFrameConversionFailed') {
    return 'FRAME_CONVERSION_FAILED';
  }
  if (code === 10 || label === 'kNonMonotonicTimestamp') {
    return 'NON_MONOTONIC_TIMESTAMP';
  }
  if (code === 11 || label === 'kTimestampGap') {
    return 'TIMESTAMP_GAP';
  }
  if (code === 5 || code === 6 || label === 'kNetworkError' || label === 'kServerError' || label === 'NETWORK_ERROR') {
    return 'NETWORK_ERROR';
  }
  if (code === 1 || label === 'kInvalidState') {
    return 'INVALID_STATE';
  }
  return 'NONE';
}

export interface ValidationCoachingFeedback {
  severity: 'ok' | 'info' | 'warning';
  title: string;
  summary: string;
  actions: string[];
}

export function getValidationCoaching(
  validation: ValidationFeedback | null
): ValidationCoachingFeedback | null {
  if (!validation) return null;
  switch (validation.code) {
    case 0:
      return {
        severity: 'ok',
        title: 'Framing & Lighting Ready',
        summary: validation.hint || 'Face and upper chest visibility look steady for SmartSpectra sensing.',
        actions: ['Hold this relaxed posture and breathe naturally.'],
      };
    case 1:
      return {
        severity: 'warning',
        title: 'No Face Detected',
        summary: validation.hint || 'SmartSpectra could not locate a face in the current frames.',
        actions: [
          'Sit directly in front of the camera with your face inside the preview oval.',
          'Increase front lighting and uncover glasses glare or camera lens.',
        ],
      };
    case 2:
      return {
        severity: 'warning',
        title: 'Multiple Faces Detected',
        summary: validation.hint || 'More than one face is visible in camera view.',
        actions: [
          'Ensure only one person is visible inside the camera frame.',
        ],
      };
    case 3:
      return {
        severity: 'warning',
        title: 'Face Off-Center',
        summary: validation.hint || 'Move slightly toward the horizontal center of the camera preview.',
        actions: [
          'Align your head and shoulders with the center framing guide.',
        ],
      };
    case 4:
    case 13:
      return {
        severity: 'warning',
        title: 'Too Close to Camera',
        summary: validation.hint || 'Move back slightly so your full face and upper chest are visible.',
        actions: [
          'Sit 45–70 cm (arm’s length) back from the webcam.',
          'Check that both your forehead/chin and upper chest fit in the preview.',
        ],
      };
    case 14:
      return {
        severity: 'warning',
        title: 'Too Far From Camera',
        summary: validation.hint || 'Move closer so SmartSpectra can resolve facial and chest micro-signals.',
        actions: [
          'Move slightly closer until your face fills the center oval.',
        ],
      };
    case 5:
      return {
        severity: 'warning',
        title: 'Poor Lighting (Too Dark)',
        summary: validation.hint || 'Ambient light is too dim for reliable optical pulse/breathing extraction.',
        actions: [
          'Turn on a soft front lamp or face a window with even natural light.',
          'Increase screen brightness if testing in a dim room.',
        ],
      };
    case 6:
      return {
        severity: 'warning',
        title: 'Excessive Brightness / Backlight',
        summary: validation.hint || 'Harsh backlight or glare is washing out skin-tone optical contrast.',
        actions: [
          'Avoid sitting directly in front of an uncovered sunny window or bright lamp.',
        ],
      };
    case 7:
      return {
        severity: 'warning',
        title: 'Upper Chest Not Visible',
        summary: validation.hint || 'Respiratory sensing needs upper shoulders and collarbone/chest area in view.',
        actions: [
          'Tilt the webcam/laptop screen slightly downward or sit back slightly.',
          'Include your face plus upper shoulders/chest inside the self-view box.',
        ],
      };
    case 10:
      return {
        severity: 'info',
        title: 'Camera Exposure Tuning',
        summary: validation.hint || 'Allow a brief moment for webcam exposure and focus to settle.',
        actions: ['Wait 2–3 seconds while staying still.'],
      };
    case 11:
      return {
        severity: 'warning',
        title: 'Low Frame Rate / Stale Signal',
        summary: validation.hint || 'Incoming frame cadence dropped below SmartSpectra’s smooth optical threshold.',
        actions: [
          'Keep this browser tab active and in focus.',
          'Close background CPU-heavy tabs and brighten lighting so webcam shutter speed increases.',
        ],
      };
    case 12:
      return {
        severity: 'warning',
        title: 'Excessive Motion',
        summary: validation.hint || 'Head or shoulder movement is obscuring subtle optical blood-volume pulses.',
        actions: [
          'Rest comfortably still and avoid talking or nodding while acquiring signal.',
        ],
      };
    case 15:
      return {
        severity: 'warning',
        title: 'Face Too High in Frame',
        summary: validation.hint || 'Tilt camera slightly upward or sit slightly lower.',
        actions: ['Center your face in the preview oval.'],
      };
    case 16:
      return {
        severity: 'warning',
        title: 'Face Too Low in Frame',
        summary: validation.hint || 'Tilt camera slightly downward so face and upper chest are both visible.',
        actions: ['Raise camera angle or sit upright so upper chest stays in view.'],
      };
    case 17:
      return {
        severity: 'warning',
        title: 'Face Not Facing Camera',
        summary: validation.hint || 'Look straight toward the webcam lens for reliable optical detection.',
        actions: ['Turn your face directly toward the camera.'],
      };
    default:
      return {
        severity: 'info',
        title: validation.label,
        summary: validation.hint,
        actions: ['Follow the framing and lighting guide in the self-view preview.'],
      };
  }
}
