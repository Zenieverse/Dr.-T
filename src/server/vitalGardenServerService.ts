/**
 * Presage VitalGarden — Server-Side @smartspectra/node-sdk Adapter & Opt-In Reflection Service
 * Presage SmartSpectra SDK Challenge — Round Two
 *
 * Truthfulness & Privacy Guarantees:
 * - Zero placeholder API keys: PRESAGE_API_KEY must be present in server environment to initialize live SDK sessions.
 * - Granular failure attribution: distinguishes SDK_NOT_INSTALLED, RUNTIME_UNSUPPORTED, CREDENTIAL_NOT_CONFIGURED,
 *   AUTHENTICATION_FAILED, SDK_UNAVAILABLE, SIGNAL_QUALITY_INSUFFICIENT, LIVE_READY, and LIVE_RUNNING.
 * - Zero synthetic/fake PPG metrics in live mode: metrics come strictly from decoded @smartspectra/node-sdk packets.
 * - Zero raw video frame storage: buffers exist in memory only for the sdk.sendFrame() FFI call.
 * - Optional AI reflection (gemini-4-hydrogen) is strictly gated behind explicit user opt-in (OFF by default).
 */

import { createRequire } from 'module';
import type { GoogleGenAI } from '@google/genai';
import {
  VITALGARDEN_APP_VERSION,
  type ExpressionSignalReading,
  type HrvSignalReading,
  type MetricAvailabilityStatus,
  type SignalReading,
  type ValidationFeedback,
  type VitalGardenLiveSignals,
  type VitalGardenOptInReflection,
  type VitalGardenSdkReadiness,
  type VitalGardenSessionMode,
  type VitalGardenSignalState,
} from '../types/vitalGarden';

const SUPPORTED_PLATFORMS = new Set(['linux-x64', 'linux-arm64', 'darwin-arm64', 'win32-x64']);

const PROCESSING_STATUS_LABELS: Record<number, string> = {
  0: 'Uninitialized',
  1: 'Idle',
  2: 'Starting',
  3: 'Running',
  4: 'Stopping',
  5: 'Error',
};

const VALIDATION_MESSAGES: Record<number, { label: string; hint: string }> = {
  0: { label: 'OK', hint: 'Framing and lighting look ready for measurement.' },
  1: { label: 'No Face Found', hint: 'Center your face within the camera view.' },
  2: { label: 'Multiple Faces Found', hint: 'Ensure only one person is visible in the frame.' },
  3: { label: 'Face Not Centered', hint: 'Move slightly toward the center of the frame.' },
  4: { label: 'Face Size Out of Range', hint: 'Adjust your distance from the camera.' },
  5: { label: 'Too Dark', hint: 'Increase ambient light so your face is evenly lit.' },
  6: { label: 'Too Bright', hint: 'Reduce harsh backlighting or glare.' },
  7: { label: 'Chest Not Visible', hint: 'Step back slightly so upper shoulders are visible for breathing detection.' },
  10: { label: 'Camera Tuning', hint: 'Allow a moment for camera exposure to settle.' },
  11: { label: 'Frame Rate Too Low', hint: 'Close heavy tabs or improve lighting to keep frame rate steady.' },
  12: { label: 'Excessive Motion', hint: 'Try resting comfortably still during signal acquisition.' },
  13: { label: 'Face Too Close', hint: 'Move slightly farther back from the camera.' },
  14: { label: 'Face Too Far', hint: 'Move slightly closer to the camera.' },
  15: { label: 'Face Too High', hint: 'Tilt camera slightly up or lower your seat.' },
  16: { label: 'Face Too Low', hint: 'Tilt camera slightly down or sit upright.' },
  17: { label: 'Face Not Forward', hint: 'Look gently toward the camera lens.' },
};

const ERROR_CODE_LABELS: Record<number, string> = {
  0: 'kOk',
  1: 'kInvalidState',
  2: 'kAuthenticationFailed',
  3: 'kConfigurationFailed',
  4: 'kCreditExhausted',
  5: 'kNetworkError',
  6: 'kServerError',
  7: 'kInputUnavailable',
  8: 'kProcessingFailed',
  9: 'kFrameConversionFailed',
  10: 'kNonMonotonicTimestamp',
  11: 'kTimestampGap',
};

const EXPRESSION_LABELS: Record<number, string> = {
  0: 'Unspecified',
  1: 'Angry',
  2: 'Contempt',
  3: 'Disgust',
  4: 'Fear',
  5: 'Happy',
  6: 'Neutral',
  7: 'Sad',
  8: 'Surprise',
};

function sanitizeDiagnosticText(input: unknown, apiKeyToRedact = ''): string {
  let msg = typeof input === 'string' ? input : String(input || '');
  if (apiKeyToRedact && apiKeyToRedact.length >= 6) {
    msg = msg.split(apiKeyToRedact).join('[REDACTED]');
  }
  return msg.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]').slice(0, 320);
}

function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v && typeof v === 'object' && 'toNumber' in v && typeof (v as any).toNumber === 'function') {
    const n = (v as any).toNumber();
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function emptyReading<T = number>(unit?: string, status: MetricAvailabilityStatus = 'unavailable'): SignalReading<T> {
  return {
    value: null,
    unit,
    confidence: null,
    stable: null,
    timestampUs: null,
    status,
    origin: 'unavailable',
  };
}

function emptyHrv(status: MetricAvailabilityStatus = 'unavailable'): HrvSignalReading {
  return {
    rmssdMs: null,
    sdnnMs: null,
    meanNnMs: null,
    confidence: null,
    stable: null,
    timestampUs: null,
    status,
    origin: 'unavailable',
  };
}

function emptyExpression(status: MetricAvailabilityStatus = 'unavailable'): ExpressionSignalReading {
  return {
    dominantLabel: null,
    confidence: null,
    stable: null,
    timestampUs: null,
    status,
    origin: 'unavailable',
  };
}

export function createInitialSignals(
  state: VitalGardenSignalState = 'NOT_INITIALIZED',
  mode: VitalGardenSessionMode = 'live'
): VitalGardenLiveSignals {
  const baseStatus: MetricAvailabilityStatus =
    state === 'SIGNAL_ACQUIRING' || state === 'SIGNAL_INITIALIZING' ? 'acquiring' : 'unavailable';

  return {
    state,
    mode,
    processingStatus: null,
    processingStatusLabel: 'Uninitialized',
    validation: null,
    pulseRate: emptyReading<number>('BPM', baseStatus),
    breathingRate: emptyReading<number>('RPM', baseStatus),
    breathingAmplitude: emptyReading<number>('rel', baseStatus),
    breathingPhaseValue: emptyReading<number>('norm', baseStatus),
    hrv: emptyHrv(baseStatus),
    expression: emptyExpression(baseStatus),
    signalTypesAvailable: [],
    signalQualityStatus: state === 'SIGNAL_ACQUIRING' || state === 'SIGNAL_INITIALIZING' ? 'acquiring' : 'unavailable',
    lastUpdatedIso: new Date().toISOString(),
    sdkError: null,
  };
}

/**
 * Pure deterministic mapper translating decoded @smartspectra/node-sdk protobuf Metrics
 * into structured VitalGardenLiveSignals without inventing missing fields.
 */
export function decodeMetricsToVitalGardenSignals(
  decoded: any,
  context: {
    processingStatus: number | null;
    validation: ValidationFeedback | null;
    sdkError: VitalGardenLiveSignals['sdkError'];
    isAcquiring?: boolean;
  }
): VitalGardenLiveSignals {
  const defaultStatus: MetricAvailabilityStatus = context.isAcquiring ? 'acquiring' : 'unavailable';
  const availableTypes: VitalGardenLiveSignals['signalTypesAvailable'] = [];

  // 1. Cardio -> Pulse Rate (IMeasurementWithConfidence[])
  let pulseRate = emptyReading<number>('BPM', defaultStatus);
  const pulseArr = Array.isArray(decoded?.cardio?.pulseRate) ? decoded.cardio.pulseRate : [];
  if (pulseArr.length > 0) {
    const latest = pulseArr[pulseArr.length - 1];
    const val = toNumber(latest?.value);
    const conf = toNumber(latest?.confidence);
    const stable = typeof latest?.stable === 'boolean' ? latest.stable : null;
    const ts = toNumber(latest?.timestamp);
    if (val !== null && val > 0) {
      const status: MetricAvailabilityStatus =
        stable === true || (conf !== null && conf >= 40) ? 'live_verified' : 'low_quality';
      pulseRate = {
        value: Math.round(val * 10) / 10,
        unit: 'BPM',
        confidence: conf !== null ? Math.round(conf * 10) / 10 : null,
        stable,
        timestampUs: ts,
        status,
        origin: 'live_sdk',
      };
      availableTypes.push('pulseRate');
    }
  }

  // 2. Cardio -> HRV (IHrv[])
  let hrv = emptyHrv(defaultStatus);
  const hrvArr = Array.isArray(decoded?.cardio?.hrv) ? decoded.cardio.hrv : [];
  if (hrvArr.length > 0) {
    const latest = hrvArr[hrvArr.length - 1];
    const rmssd = toNumber(latest?.rmssd);
    const sdnn = toNumber(latest?.sdnn);
    const meanNn = toNumber(latest?.meanNn);
    const conf = toNumber(latest?.confidence);
    const stable = typeof latest?.stable === 'boolean' ? latest.stable : null;
    const ts = toNumber(latest?.timestamp);
    if (rmssd !== null || sdnn !== null || meanNn !== null) {
      const status: MetricAvailabilityStatus =
        stable === true || (conf !== null && conf >= 50) ? 'live_verified' : 'low_quality';
      hrv = {
        rmssdMs: rmssd !== null ? Math.round(rmssd * 10) / 10 : null,
        sdnnMs: sdnn !== null ? Math.round(sdnn * 10) / 10 : null,
        meanNnMs: meanNn !== null ? Math.round(meanNn * 10) / 10 : null,
        confidence: conf !== null ? Math.round(conf * 10) / 10 : null,
        stable,
        timestampUs: ts,
        status,
        origin: 'live_sdk',
      };
      availableTypes.push('hrv');
    }
  }

  // 3. Breathing -> Rate (IMeasurementWithConfidence[])
  let breathingRate = emptyReading<number>('RPM', defaultStatus);
  const breathArr = Array.isArray(decoded?.breathing?.rate) ? decoded.breathing.rate : [];
  if (breathArr.length > 0) {
    const latest = breathArr[breathArr.length - 1];
    const val = toNumber(latest?.value);
    const conf = toNumber(latest?.confidence);
    const stable = typeof latest?.stable === 'boolean' ? latest.stable : null;
    const ts = toNumber(latest?.timestamp);
    if (val !== null && val > 0) {
      const status: MetricAvailabilityStatus =
        stable === true || (conf !== null && conf >= 45) ? 'live_verified' : 'low_quality';
      breathingRate = {
        value: Math.round(val * 10) / 10,
        unit: 'RPM',
        confidence: conf !== null ? Math.round(conf * 10) / 10 : null,
        stable,
        timestampUs: ts,
        status,
        origin: 'live_sdk',
      };
      availableTypes.push('breathingRate');
    }
  }

  // 4. Breathing -> Amplitude & Upper Trace (IMeasurement[])
  let breathingAmplitude = emptyReading<number>('rel', defaultStatus);
  const ampArr = Array.isArray(decoded?.breathing?.amplitude) ? decoded.breathing.amplitude : [];
  if (ampArr.length > 0) {
    const latest = ampArr[ampArr.length - 1];
    const val = toNumber(latest?.value);
    const stable = typeof latest?.stable === 'boolean' ? latest.stable : null;
    const ts = toNumber(latest?.timestamp);
    if (val !== null) {
      breathingAmplitude = {
        value: Math.round(val * 1000) / 1000,
        unit: 'rel',
        confidence: null, // IMeasurement does not expose confidence score
        stable,
        timestampUs: ts,
        status: stable === false ? 'low_quality' : 'live_verified',
        origin: 'live_sdk',
      };
      availableTypes.push('breathingAmplitude');
    }
  }

  let breathingPhaseValue = emptyReading<number>('norm', defaultStatus);
  const traceArr = Array.isArray(decoded?.breathing?.upperTrace) ? decoded.breathing.upperTrace : [];
  if (traceArr.length > 0) {
    const latest = traceArr[traceArr.length - 1];
    const val = toNumber(latest?.value);
    const stable = typeof latest?.stable === 'boolean' ? latest.stable : null;
    const ts = toNumber(latest?.timestamp);
    if (val !== null) {
      breathingPhaseValue = {
        value: Math.round(val * 1000) / 1000,
        unit: 'norm',
        confidence: null,
        stable,
        timestampUs: ts,
        status: stable === false ? 'low_quality' : 'live_verified',
        origin: 'live_sdk',
      };
    }
  }

  // 5. Face -> Expressions (IExpression[])
  let expression = emptyExpression(defaultStatus);
  const exprArr = Array.isArray(decoded?.face?.expression) ? decoded.face.expression : [];
  if (exprArr.length > 0) {
    const latest = exprArr[exprArr.length - 1];
    const scores = Array.isArray(latest?.scores) ? latest.scores : [];
    const stable = typeof latest?.stable === 'boolean' ? latest.stable : null;
    const ts = toNumber(latest?.timestamp);
    let topScore: { type: number; confidence: number } | null = null;
    for (const entry of scores) {
      const c = toNumber(entry?.confidence);
      const t = typeof entry?.type === 'number' ? entry.type : 0;
      if (c !== null && t !== 0 && (!topScore || c > topScore.confidence)) {
        topScore = { type: t, confidence: c };
      }
    }
    if (topScore) {
      expression = {
        dominantLabel: EXPRESSION_LABELS[topScore.type] || 'Neutral',
        confidence: Math.round(topScore.confidence * 10) / 10,
        stable,
        timestampUs: ts,
        status: stable === false ? 'low_quality' : 'live_verified',
        origin: 'live_sdk',
      };
      availableTypes.push('expression');
    }
  }

  const hasVerifiedMetric =
    pulseRate.status === 'live_verified' ||
    breathingRate.status === 'live_verified' ||
    hrv.status === 'live_verified' ||
    breathingAmplitude.status === 'live_verified' ||
    expression.status === 'live_verified';

  const hasLowQualityMetric =
    pulseRate.status === 'low_quality' ||
    breathingRate.status === 'low_quality' ||
    hrv.status === 'low_quality' ||
    breathingAmplitude.status === 'low_quality' ||
    expression.status === 'low_quality';

  const validationDegraded =
    context.validation !== null && context.validation.code !== 0 && context.validation.code !== 10;

  let derivedState: VitalGardenSignalState;
  let qualityStatus: VitalGardenLiveSignals['signalQualityStatus'];

  if (context.sdkError) {
    derivedState =
      context.sdkError.code === 2 || context.sdkError.code === 4
        ? 'AUTHENTICATION_FAILED'
        : 'ERROR';
    qualityStatus = 'unavailable';
  } else if (hasVerifiedMetric && !validationDegraded) {
    derivedState = 'LIVE_RUNNING';
    qualityStatus = 'verified';
  } else if (hasLowQualityMetric || (hasVerifiedMetric && validationDegraded)) {
    derivedState = 'SIGNAL_QUALITY_INSUFFICIENT';
    qualityStatus = 'low_quality';
  } else if (context.isAcquiring) {
    derivedState = validationDegraded ? 'SIGNAL_QUALITY_INSUFFICIENT' : 'SIGNAL_ACQUIRING';
    qualityStatus = validationDegraded ? 'low_quality' : 'acquiring';
  } else {
    derivedState = 'SIGNAL_UNAVAILABLE';
    qualityStatus = 'unavailable';
  }

  const procStatus = context.processingStatus;

  return {
    state: derivedState,
    mode: 'live',
    processingStatus: procStatus,
    processingStatusLabel: procStatus !== null ? PROCESSING_STATUS_LABELS[procStatus] || `Code ${procStatus}` : 'Uninitialized',
    validation: context.validation,
    pulseRate,
    breathingRate,
    breathingAmplitude,
    breathingPhaseValue,
    hrv,
    expression,
    signalTypesAvailable: availableTypes,
    signalQualityStatus: qualityStatus,
    lastUpdatedIso: new Date().toISOString(),
    sdkError: context.sdkError,
  };
}

let cachedModule: any = null;
let cachedLoadError: string | null = null;
let cachedLoadErrorKind: 'SDK_NOT_INSTALLED' | 'SDK_UNAVAILABLE' | null = null;

function loadSmartSpectraModule(): any {
  if (cachedModule) return cachedModule;
  try {
    const req =
      typeof require !== 'undefined'
        ? require
        : createRequire(process.cwd() + '/package.json');
    cachedModule = req('@smartspectra/node-sdk');
    cachedLoadError = null;
    cachedLoadErrorKind = null;
    return cachedModule;
  } catch (err: any) {
    const rawMsg = String(err?.message || 'Unable to load @smartspectra/node-sdk');
    const code = String(err?.code || '');
    cachedLoadError = sanitizeDiagnosticText(rawMsg);
    cachedLoadErrorKind =
      code === 'MODULE_NOT_FOUND' || rawMsg.includes('Cannot find module')
        ? 'SDK_NOT_INSTALLED'
        : 'SDK_UNAVAILABLE';
    return null;
  }
}

export function checkRuntimeCompatibility(): {
  supported: boolean;
  nativePlatform: string;
  nodeVersion: string;
  reason?: string;
} {
  const nativePlatform = `${process.platform}-${process.arch}`;
  const nodeVersion = process.version;
  const major = Number(nodeVersion.replace(/^v/, '').split('.')[0] || 0);

  if (major < 20) {
    return {
      supported: false,
      nativePlatform,
      nodeVersion,
      reason: `Node.js >= 20 is required by @smartspectra/node-sdk (detected ${nodeVersion}).`,
    };
  }
  if (!SUPPORTED_PLATFORMS.has(nativePlatform)) {
    return {
      supported: false,
      nativePlatform,
      nodeVersion,
      reason: `Platform ${nativePlatform} is not supported by @smartspectra/node-sdk v3.4.0 native binaries.`,
    };
  }
  return { supported: true, nativePlatform, nodeVersion };
}

export class VitalGardenServerService {
  private static instance: VitalGardenServerService | null = null;

  private sdk: any = null;
  private activeSessionId: string | null = null;
  private isStartingOrRunning = false;
  private lastSentTimestampUs = 0;
  private lastDecodedRaw: any = null;
  private lastValidation: ValidationFeedback | null = null;
  private lastProcessingStatus: number | null = null;
  private lastSdkError: VitalGardenLiveSignals['sdkError'] = null;
  private authVerifiedInActiveSession = false;
  private telemetryEnabled = true;

  public static getInstance(): VitalGardenServerService {
    if (!VitalGardenServerService.instance) {
      VitalGardenServerService.instance = new VitalGardenServerService();
    }
    return VitalGardenServerService.instance;
  }

  public static resetForTests(): void {
    VitalGardenServerService.instance = null;
  }

  private getConfiguredApiKey(): string {
    return (process.env.PRESAGE_API_KEY || '').trim();
  }

  public getReadinessStatus(): VitalGardenSdkReadiness {
    const runtime = checkRuntimeCompatibility();
    const mod = runtime.supported ? loadSmartSpectraModule() : null;
    const apiKey = this.getConfiguredApiKey();
    const sdkInstalled = Boolean(mod && typeof mod.SmartSpectraSDK === 'function');
    const hasApiKey = apiKey.length > 0;
    const sdkReadyForLive = runtime.supported && sdkInstalled && hasApiKey;
    const aiReflectionConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());

    let state: VitalGardenSdkReadiness['state'] = 'LIVE_READY';
    let diagnosticMessage =
      'SmartSpectra native runtime and PRESAGE_API_KEY are configured. Authentication with Presage servers is verified once a consented live session starts.';

    if (!runtime.supported) {
      state = 'RUNTIME_UNSUPPORTED';
      diagnosticMessage = runtime.reason || 'Unsupported server OS/Node runtime.';
    } else if (!sdkInstalled) {
      state = cachedLoadErrorKind || 'SDK_NOT_INSTALLED';
      diagnosticMessage =
        cachedLoadError || '@smartspectra/node-sdk is not installed or failed to load native FFI library.';
    } else if (!hasApiKey) {
      state = 'CREDENTIAL_NOT_CONFIGURED';
      diagnosticMessage =
        'PRESAGE_API_KEY is not configured in server environment variables or secrets. Live SmartSpectra capture requires an authorized key; Demo Mode and Camera-Free Mindfulness Studio remain available.';
    } else if (
      this.lastSdkError &&
      (this.lastSdkError.code === 2 || this.lastSdkError.code === 4)
    ) {
      state = 'AUTHENTICATION_FAILED';
      diagnosticMessage = sanitizeDiagnosticText(this.lastSdkError.message, apiKey);
    } else if (this.lastSdkError) {
      state = 'ERROR';
      diagnosticMessage = sanitizeDiagnosticText(this.lastSdkError.message, apiKey);
    } else if (this.isStartingOrRunning) {
      state = this.lastDecodedRaw ? 'LIVE_RUNNING' : 'SIGNAL_ACQUIRING';
      diagnosticMessage = this.lastDecodedRaw
        ? 'Receiving live decoded SmartSpectra physiological packets.'
        : 'SmartSpectra custom-frame pipeline active; acquiring live signal.';
    }

    return {
      appVersion: VITALGARDEN_APP_VERSION,
      sdkInstalled,
      sdkVersion: mod?.SmartSpectraSDK?.version || '3.4.0',
      nativePlatform: runtime.nativePlatform,
      nodeVersion: runtime.nodeVersion,
      runtimeSupported: runtime.supported,
      hasApiKey,
      credentialVarName: 'PRESAGE_API_KEY',
      authVerified: this.authVerifiedInActiveSession,
      sdkReadyForLive,
      state,
      telemetryOptOutSupported: true,
      activeSessionId: this.activeSessionId,
      requestedMetrics: [
        'cardio.pulseRate',
        'cardio.hrv',
        'breathing.rate',
        'breathing.amplitude',
        'breathing.upperTrace',
        'face.expression',
      ],
      aiReflectionConfigured,
      diagnosticMessage,
    };
  }

  public async startSession(options?: {
    telemetryEnabled?: boolean;
  }): Promise<{
    ok: boolean;
    sessionId?: string;
    state: VitalGardenSignalState;
    diagnosticMessage: string;
    sdkError?: VitalGardenLiveSignals['sdkError'];
  }> {
    const runtime = checkRuntimeCompatibility();
    if (!runtime.supported) {
      return {
        ok: false,
        state: 'RUNTIME_UNSUPPORTED',
        diagnosticMessage: runtime.reason || 'Unsupported server runtime.',
      };
    }

    const mod = loadSmartSpectraModule();
    if (!mod || typeof mod.SmartSpectraSDK !== 'function') {
      return {
        ok: false,
        state: cachedLoadErrorKind || 'SDK_NOT_INSTALLED',
        diagnosticMessage: cachedLoadError || '@smartspectra/node-sdk could not be loaded.',
      };
    }

    const apiKey = this.getConfiguredApiKey();
    if (!apiKey) {
      return {
        ok: false,
        state: 'CREDENTIAL_NOT_CONFIGURED',
        diagnosticMessage:
          'Server environment variable PRESAGE_API_KEY is unset. Refusing to start an unauthenticated live session.',
      };
    }

    // Native SDK state is process-global: ensure previous instance is fully destroyed first
    if (this.sdk) {
      await this.stopSession(this.activeSessionId || undefined);
    }

    const telemetry = options?.telemetryEnabled !== false;
    this.telemetryEnabled = telemetry;
    this.lastDecodedRaw = null;
    this.lastValidation = null;
    this.lastSdkError = null;
    this.lastProcessingStatus = null;
    this.lastSentTimestampUs = 0;
    this.authVerifiedInActiveSession = false;

    try {
      const {
        SmartSpectraSDK,
        SmartSpectraLogLevel,
        MetricType,
        FrameTransform,
        decodeMetrics,
      } = mod;

      const requestedMetrics = [
        MetricType.PULSE_RATE,
        MetricType.HRV,
        MetricType.BREATHING_RATE,
        MetricType.BREATHING_AMPLITUDE,
        MetricType.CHEST_BREATHING,
        MetricType.EXPRESSIONS,
      ].filter((m) => typeof m === 'number');

      const sdk = new SmartSpectraSDK({
        apiKey,
        requestedMetrics,
        enableAccumulatedOutput: false,
        enableTelemetry: telemetry,
        logLevel: SmartSpectraLogLevel?.kWarning ?? 2,
      });

      sdk.on('processingStatus', (status: number) => {
        this.lastProcessingStatus = status;
      });

      sdk.on('validationStatus', (code: number, timestampUs: number, hint: string) => {
        const meta = VALIDATION_MESSAGES[code] || {
          label: `Validation ${code}`,
          hint: hint || 'Adjust lighting and framing.',
        };
        this.lastValidation = {
          code,
          label: meta.label,
          hint: hint && hint.trim() ? sanitizeDiagnosticText(hint, apiKey) : meta.hint,
          timestampUs: Number(timestampUs) || 0,
        };
      });

      sdk.on('metrics', (buf: Buffer) => {
        try {
          if (typeof decodeMetrics === 'function') {
            const decoded = decodeMetrics(buf);
            if (!Buffer.isBuffer(decoded)) {
              this.lastDecodedRaw = decoded;
              if (!this.lastSdkError) {
                this.authVerifiedInActiveSession = true;
              }
            }
          }
        } catch (err: any) {
          console.warn('[VitalGardenServerService] Metrics decode warning:', sanitizeDiagnosticText(err?.message));
        }
      });

      sdk.on('error', (code: number, message: string, retryable: boolean) => {
        const cleanMsg = sanitizeDiagnosticText(message || 'SmartSpectra SDK reported an error.', apiKey);
        if (code === 2 || code === 4) {
          this.authVerifiedInActiveSession = false;
        }
        this.lastSdkError = {
          code,
          label: ERROR_CODE_LABELS[code] || `Error(${code})`,
          message: cleanMsg,
          retryable: Boolean(retryable),
        };
      });

      sdk.useCustomInput(FrameTransform?.kNone ?? 0);
      sdk.start();

      const sessionId = `vg_live_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      this.sdk = sdk;
      this.activeSessionId = sessionId;
      this.isStartingOrRunning = true;

      return {
        ok: true,
        sessionId,
        state: 'SIGNAL_ACQUIRING',
        diagnosticMessage: 'SmartSpectra session started. Acquiring live optical signal.',
      };
    } catch (err: any) {
      const code = typeof err?.code === 'number' ? err.code : 3;
      const sdkError = {
        code,
        label: ERROR_CODE_LABELS[code] || 'kConfigurationFailed',
        message: sanitizeDiagnosticText(err?.message || 'SmartSpectra SDK initialization failed.', apiKey),
        retryable: Boolean(err?.retryable),
      };
      this.lastSdkError = sdkError;
      this.sdk = null;
      this.activeSessionId = null;
      this.isStartingOrRunning = false;
      this.authVerifiedInActiveSession = false;

      const mappedState: VitalGardenSignalState =
        code === 2 || code === 4
          ? 'AUTHENTICATION_FAILED'
          : code === 3
            ? 'SDK_UNAVAILABLE'
            : 'ERROR';

      return {
        ok: false,
        state: mappedState,
        diagnosticMessage: sdkError.message,
        sdkError,
      };
    }
  }

  public async processFrame(params: {
    sessionId: string;
    frameBuffer: Buffer;
    width: number;
    height: number;
    stride: number;
    timestampUs: number;
  }): Promise<{
    accepted: boolean;
    signals: VitalGardenLiveSignals;
    errorMessage?: string;
  }> {
    const apiKey = this.getConfiguredApiKey();
    if (!apiKey) {
      const errSignals = createInitialSignals('CREDENTIAL_NOT_CONFIGURED', 'live');
      errSignals.sdkError = {
        code: 2,
        label: 'CREDENTIAL_NOT_CONFIGURED',
        message: 'Server PRESAGE_API_KEY is not configured.',
        retryable: false,
      };
      return {
        accepted: false,
        signals: errSignals,
        errorMessage: errSignals.sdkError.message,
      };
    }

    if (!this.sdk || !this.isStartingOrRunning || this.activeSessionId !== params.sessionId) {
      const errSignals = createInitialSignals('ERROR', 'live');
      errSignals.sdkError = {
        code: 1,
        label: 'kInvalidState',
        message: 'No active VitalGarden SmartSpectra session matches this frame request.',
        retryable: false,
      };
      return {
        accepted: false,
        signals: errSignals,
        errorMessage: errSignals.sdkError.message,
      };
    }

    // Surface async authentication failure cleanly if Presage server rejected credentials
    if (this.lastSdkError && (this.lastSdkError.code === 2 || this.lastSdkError.code === 4)) {
      const authSignals = decodeMetricsToVitalGardenSignals(null, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: this.lastSdkError,
        isAcquiring: false,
      });
      return {
        accepted: false,
        signals: authSignals,
        errorMessage: this.lastSdkError.message,
      };
    }

    if (!Number.isFinite(params.timestampUs) || params.timestampUs <= 0) {
      const badTsSignals = decodeMetricsToVitalGardenSignals(this.lastDecodedRaw, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: {
          code: 10,
          label: 'kNonMonotonicTimestamp',
          message: 'Frame timestampUs must be a positive finite microsecond value.',
          retryable: true,
        },
        isAcquiring: true,
      });
      return {
        accepted: false,
        signals: badTsSignals,
        errorMessage: 'Invalid frame timestampUs.',
      };
    }

    if (this.lastSentTimestampUs > 0 && params.timestampUs <= this.lastSentTimestampUs) {
      const nonMonoSignals = decodeMetricsToVitalGardenSignals(this.lastDecodedRaw, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: {
          code: 10,
          label: 'kNonMonotonicTimestamp',
          message: `Frame timestamp (${params.timestampUs}us) must strictly exceed previous timestamp (${this.lastSentTimestampUs}us).`,
          retryable: true,
        },
        isAcquiring: true,
      });
      return {
        accepted: false,
        signals: nonMonoSignals,
        errorMessage: nonMonoSignals.sdkError?.message,
      };
    }

    const expectedMinBytes = params.stride * params.height;
    if (
      params.width <= 0 ||
      params.height <= 0 ||
      params.width > 1280 ||
      params.height > 960 ||
      params.stride < params.width * 3 ||
      params.frameBuffer.length < expectedMinBytes
    ) {
      const invalidFrameSignals = decodeMetricsToVitalGardenSignals(this.lastDecodedRaw, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: {
          code: 9,
          label: 'kFrameConversionFailed',
          message: 'RGB buffer dimensions or stride are invalid or exceed 1280x960.',
          retryable: true,
        },
        isAcquiring: true,
      });
      return {
        accepted: false,
        signals: invalidFrameSignals,
        errorMessage: invalidFrameSignals.sdkError?.message,
      };
    }

    const mod = loadSmartSpectraModule();
    const pixelFormat = mod?.PixelFormat?.kRGB ?? 0;

    try {
      const accepted = this.sdk.sendFrame(
        params.frameBuffer,
        params.width,
        params.height,
        params.stride,
        pixelFormat,
        params.timestampUs
      );
      this.lastSentTimestampUs = params.timestampUs;

      const signals = decodeMetricsToVitalGardenSignals(this.lastDecodedRaw, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: this.lastSdkError,
        isAcquiring: this.isStartingOrRunning,
      });

      return {
        accepted: Boolean(accepted),
        signals,
      };
    } catch (err: any) {
      const code = typeof err?.code === 'number' ? err.code : 8;
      const sdkError = {
        code,
        label: ERROR_CODE_LABELS[code] || 'kProcessingFailed',
        message: sanitizeDiagnosticText(err?.message || 'Failed to submit frame to SmartSpectra pipeline.', apiKey),
        retryable: Boolean(err?.retryable),
      };
      this.lastSdkError = sdkError;
      const signals = decodeMetricsToVitalGardenSignals(this.lastDecodedRaw, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError,
        isAcquiring: false,
      });
      return {
        accepted: false,
        signals,
        errorMessage: sdkError.message,
      };
    }
  }

  public async stopSession(sessionId?: string): Promise<{ stopped: boolean; state: VitalGardenSignalState }> {
    if (sessionId && this.activeSessionId && sessionId !== this.activeSessionId) {
      return { stopped: false, state: 'SESSION_STOPPED' };
    }

    const activeSdk = this.sdk;
    this.sdk = null;
    this.activeSessionId = null;
    this.isStartingOrRunning = false;
    this.lastSentTimestampUs = 0;
    this.lastDecodedRaw = null;
    this.lastValidation = null;
    this.lastSdkError = null;
    this.lastProcessingStatus = null;
    this.authVerifiedInActiveSession = false;

    if (activeSdk) {
      try {
        if (typeof activeSdk.stopAsync === 'function') {
          await activeSdk.stopAsync();
        } else if (typeof activeSdk.stop === 'function') {
          activeSdk.stop();
        }
      } catch (stopErr: any) {
        console.warn('[VitalGardenServerService] stopAsync notice:', sanitizeDiagnosticText(stopErr?.message));
      }

      try {
        if (typeof activeSdk.destroy === 'function') {
          await activeSdk.destroy();
        }
      } catch (destroyErr: any) {
        console.warn('[VitalGardenServerService] destroy notice:', sanitizeDiagnosticText(destroyErr?.message));
      }
    }

    return {
      stopped: true,
      state: 'SESSION_STOPPED',
    };
  }

  /**
   * Strictly opt-in post-session botanical journaling prompt.
   * Disabled by default; never runs unless aiReflectionOptIn === true.
   * Uses summary participation context only — never receives raw frames or diagnostic claims.
   */
  public async generateOptInReflection(params: {
    aiReflectionOptIn: boolean;
    sessionMode: VitalGardenSessionMode;
    durationSeconds: number;
    seedLabel: string;
    zoneLabel: string;
    userReflectionNote?: string;
    geminiClient: GoogleGenAI | null;
  }): Promise<{ ok: boolean; status: number; data?: VitalGardenOptInReflection; error?: string }> {
    if (params.aiReflectionOptIn !== true) {
      return {
        ok: false,
        status: 403,
        error: 'Opt-in AI reflection is disabled by user privacy settings.',
      };
    }

    const disclaimer =
      'AI-GENERATED REFLECTION NOTICE: VitalGarden is a non-diagnostic interactive wellbeing space. This reflection celebrates your session participation and does not evaluate health, heart rate, stress disorders, or medical conditions.';

    if (!params.geminiClient) {
      return {
        ok: false,
        status: 503,
        error: 'Optional Gemini reflection service is not configured on this server.',
      };
    }

    try {
      const minutes = Math.max(1, Math.round(params.durationSeconds / 60));
      const cleanNote = (params.userReflectionNote || '').slice(0, 240).trim();
      const modeDesc =
        params.sessionMode === 'live'
          ? 'Live camera session'
          : params.sessionMode === 'mindfulness'
            ? 'Camera-free Mindfulness Studio session'
            : 'Simulated demo walkthrough';

      const prompt = [
        'You are the gentle botanical journal companion inside VitalGarden.',
        `Session mode: ${modeDesc}.`,
        `Participation duration: ${minutes} minute(s) in zone "${params.zoneLabel}" tending "${params.seedLabel}".`,
        cleanNote ? `User journal prompt: "${cleanNote}"` : 'User did not add a custom note.',
        'STRICT SAFETY RULES:',
        '1. Celebrate mindful time spent in the garden only. NEVER comment on heart rate, HRV, breathing rate targets, disease, or mental health diagnoses.',
        '2. Keep tone calm, grounded, and non-clinical (max 65 words).',
        '3. Return JSON: { "reflection": "...", "gardenNote": "..." }',
      ].join('\n');

      const response = await params.geminiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          systemInstruction:
            'Provide brief, gentle, non-diagnostic botanical reflections celebrating participation and calm observation.',
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      return {
        ok: true,
        status: 200,
        data: {
          reflection:
            typeof parsed.reflection === 'string' && parsed.reflection.trim()
              ? parsed.reflection.trim()
              : `Thank you for spending time tending your ${params.seedLabel} in ${params.zoneLabel}.`,
          gardenNote:
            typeof parsed.gardenNote === 'string' && parsed.gardenNote.trim()
              ? parsed.gardenNote.trim()
              : 'Every quiet pause adds steady growth to your sanctuary.',
          disclaimer,
          generatedAt: new Date().toISOString(),
          isAiGenerated: true,
        },
      };
    } catch (err: any) {
      return {
        ok: false,
        status: 502,
        error: sanitizeDiagnosticText(err?.message || 'Optional reflection generation failed.'),
      };
    }
  }
}
