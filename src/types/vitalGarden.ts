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
    message: string;
    retryable: boolean;
  } | null;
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
    | 'ERROR'
  >;
  telemetryOptOutSupported: boolean;
  activeSessionId: string | null;
  requestedMetrics: string[];
  aiReflectionConfigured: boolean;
  diagnosticMessage: string;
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
  telemetryEnabled: boolean; // SDK aggregate telemetry opt-in/out; user can turn off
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
