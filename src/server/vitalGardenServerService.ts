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

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import type { GoogleGenAI } from '@google/genai';
import { PresageServerService } from './presageServerService';
import {
  activateNativeSessionOwnerUnlocked,
  clearNativeSessionOwnerUnlocked,
  withSmartSpectraNativeLock,
} from './smartSpectraNativeLock';
import {
  VITALGARDEN_APP_VERSION,
  createEmptyPipelineDiagnostics,
  mapSmartSpectraErrorCategory,
  type ExpressionSignalReading,
  type HrvSignalReading,
  type MetricAvailabilityStatus,
  type SignalReading,
  type ValidationFeedback,
  type VitalGardenLiveSignals,
  type VitalGardenOptInReflection,
  type VitalGardenPipelineDiagnostics,
  type VitalGardenPipelineStageKey,
  type VitalGardenSdkReadiness,
  type VitalGardenSessionMode,
  type VitalGardenSignalState,
} from '../types/vitalGarden';
import {
  RollingFrameRateCounter,
  SMARTSPECTRA_NATIVE_MAX_TIMESTAMP_GAP_US,
  analyzeRgbFrameQuality,
} from '../services/vitalGardenPipelineUtils';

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

function redactSessionId(sessionId: string | null): string | null {
  if (!sessionId) return null;
  if (sessionId.length <= 12) return `${sessionId.slice(0, 4)}***`;
  return `${sessionId.slice(0, 10)}***${sessionId.slice(-3)}`;
}

function enrichSdkError(
  err: VitalGardenLiveSignals['sdkError'],
  apiKeyToRedact = ''
): VitalGardenLiveSignals['sdkError'] {
  if (!err) return null;
  return {
    ...err,
    message: sanitizeDiagnosticText(err.message, apiKeyToRedact),
    category: err.category || mapSmartSpectraErrorCategory(err.code, err.label),
  };
}

function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v && typeof v === 'object' && 'toNumber' in v && typeof (v as any).toNumber === 'function') {
    const n = (v as any).toNumber();
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function hasDecodedMeasurementPayload(decoded: any): boolean {
  if (!decoded || Buffer.isBuffer(decoded) || typeof decoded !== 'object') return false;
  const pulseArr = Array.isArray(decoded.cardio?.pulseRate) ? decoded.cardio.pulseRate : [];
  if (pulseArr.some((p: any) => { const v = toNumber(p?.value); return v !== null && v > 0; })) return true;
  const hrvArr = Array.isArray(decoded.cardio?.hrv) ? decoded.cardio.hrv : [];
  if (hrvArr.some((h: any) => toNumber(h?.rmssd) !== null || toNumber(h?.sdnn) !== null || toNumber(h?.meanNn) !== null)) return true;
  const breathArr = Array.isArray(decoded.breathing?.rate) ? decoded.breathing.rate : [];
  if (breathArr.some((b: any) => { const v = toNumber(b?.value); return v !== null && v > 0; })) return true;
  const ampArr = Array.isArray(decoded.breathing?.amplitude) ? decoded.breathing.amplitude : [];
  if (ampArr.some((a: any) => toNumber(a?.value) !== null)) return true;
  const traceArr = Array.isArray(decoded.breathing?.upperTrace) ? decoded.breathing.upperTrace : [];
  if (traceArr.some((t: any) => toNumber(t?.value) !== null)) return true;
  const exprArr = Array.isArray(decoded.face?.expression) ? decoded.face.expression : [];
  if (
    exprArr.some(
      (e: any) =>
        Array.isArray(e?.scores) &&
        e.scores.some((s: any) => toNumber(s?.confidence) !== null && typeof s?.type === 'number' && s.type !== 0)
    )
  ) {
    return true;
  }
  return false;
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
    diagnostics?: VitalGardenPipelineDiagnostics;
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
  const enrichedError = enrichSdkError(context.sdkError);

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
    sdkError: enrichedError,
    ...(context.diagnostics ? { diagnostics: context.diagnostics } : {}),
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

export interface VulkanProbeFsDeps {
  existsSync: (p: string) => boolean;
  statSync: (p: string) => { isFile: () => boolean };
  readdirSync: (p: string) => string[];
  readFileSync: (p: string, encoding: BufferEncoding) => string;
}

const SOFTWARE_VULKAN_ICD_PATTERN = /(?:lvp_icd|llvmpipe|lavapipe|swiftshader|vulkan_lvp|softpipe)/i;

function isUsableLinuxVulkanIcdFile(filePath: string, fsDeps: VulkanProbeFsDeps): boolean {
  const baseName = path.basename(filePath);
  if (SOFTWARE_VULKAN_ICD_PATTERN.test(baseName)) {
    return false;
  }
  try {
    if (!fsDeps.existsSync(filePath) || !fsDeps.statSync(filePath).isFile()) {
      return false;
    }
    const raw = fsDeps.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    const libPath = parsed?.ICD?.library_path;
    if (typeof libPath !== 'string' || libPath.trim().length === 0) {
      return false;
    }
    const cleanLibPath = libPath.trim();
    if (SOFTWARE_VULKAN_ICD_PATTERN.test(cleanLibPath)) {
      return false;
    }
    // If the ICD specifies a file path (relative or absolute), verify the driver .so exists
    if (cleanLibPath.includes('/')) {
      const resolvedLib = path.isAbsolute(cleanLibPath)
        ? cleanLibPath
        : path.resolve(path.dirname(filePath), cleanLibPath);
      if (!fsDeps.existsSync(resolvedLib)) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function hasVulkanIcdSupport(
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
  fsDeps: VulkanProbeFsDeps = fs
): boolean {
  if (env.SMARTSPECTRA_FORCE_CPU_METRICS === '1') {
    return false;
  }
  if (env.SMARTSPECTRA_FORCE_VULKAN_METRICS === '1') {
    return true;
  }
  if (platform !== 'linux') {
    return true;
  }

  // Fail closed on Linux containers without hardware GPU render/card nodes under /dev/dri
  let hasDrmHardwareNode = false;
  try {
    if (fsDeps.existsSync('/dev/dri')) {
      const driEntries = fsDeps.readdirSync('/dev/dri');
      hasDrmHardwareNode = driEntries.some((entry) => /^(?:renderD\d+|card\d+)$/i.test(entry));
    }
  } catch {
    hasDrmHardwareNode = false;
  }
  if (!hasDrmHardwareNode) {
    return false;
  }

  const explicitFiles = [env.VK_ICD_FILENAMES, env.VK_DRIVER_FILES]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .flatMap((v) => v.split(path.delimiter))
    .map((p) => p.trim())
    .filter(Boolean);

  for (const filePath of explicitFiles) {
    if (isUsableLinuxVulkanIcdFile(filePath, fsDeps)) {
      return true;
    }
  }

  const standardDirs = ['/etc/vulkan/icd.d', '/usr/share/vulkan/icd.d', '/usr/local/share/vulkan/icd.d'];
  for (const dirPath of standardDirs) {
    try {
      if (fsDeps.existsSync(dirPath)) {
        const entries = fsDeps.readdirSync(dirPath);
        for (const entry of entries) {
          if (entry.endsWith('.json') && isUsableLinuxVulkanIcdFile(path.join(dirPath, entry), fsDeps)) {
            return true;
          }
        }
      }
    } catch {
      // ignore inaccessible directories
    }
  }

  return false;
}

export function resolveVitalGardenMetricsConfig(
  mod: any,
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env
): {
  vulkanSupported: boolean;
  requestedMetricCodes: number[];
  requestedMetricNames: string[];
} {
  const MetricType = mod?.MetricType || {};
  const vulkanSupported = hasVulkanIcdSupport(platform, env);

  const breathingCodes = [
    typeof MetricType.BREATHING_RATE === 'number' ? MetricType.BREATHING_RATE : 2,
    typeof MetricType.BREATHING_AMPLITUDE === 'number' ? MetricType.BREATHING_AMPLITUDE : 3,
    typeof MetricType.CHEST_BREATHING === 'number' ? MetricType.CHEST_BREATHING : 0,
  ];
  const breathingNames = ['breathing.rate', 'breathing.amplitude', 'breathing.upperTrace'];

  if (!vulkanSupported) {
    return {
      vulkanSupported: false,
      requestedMetricCodes: breathingCodes,
      requestedMetricNames: breathingNames,
    };
  }

  const allCodes = [
    typeof MetricType.PULSE_RATE === 'number' ? MetricType.PULSE_RATE : 15,
    typeof MetricType.HRV === 'number' ? MetricType.HRV : 17,
    ...breathingCodes,
    typeof MetricType.EXPRESSIONS === 'number' ? MetricType.EXPRESSIONS : 14,
  ].filter((m) => typeof m === 'number');

  return {
    vulkanSupported: true,
    requestedMetricCodes: allCodes,
    requestedMetricNames: [
      'cardio.pulseRate',
      'cardio.hrv',
      ...breathingNames,
      'face.expression',
    ],
  };
}

const SESSION_MAX_LIFETIME_MS = 15 * 60_000;
const SESSION_IDLE_TIMEOUT_MS = 3 * 60_000;
const STALE_METRICS_MAX_AGE_MS = 6_000;

function timingSafeTokenMatch(expected: string | null, provided: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export class VitalGardenServerService {
  private static instance: VitalGardenServerService | null = null;

  private sdk: any = null;
  private activeSessionId: string | null = null;
  private activeSessionToken: string | null = null;
  private activeOwnerScope: string | null = null;
  private sessionStartedAtMs = 0;
  private sessionLastActivityAtMs = 0;
  private lastMetricsReceivedAtMs = 0;
  private isStartingOrRunning = false;
  private lastSentTimestampUs = 0;
  private lastDecodedRaw: any = null;
  private lastValidation: ValidationFeedback | null = null;
  private lastProcessingStatus: number | null = null;
  private lastSdkError: VitalGardenLiveSignals['sdkError'] = null;
  private authVerifiedInActiveSession = false;
  private telemetryEnabled = false;
  private revokedOwnerScopes = new Set<string>();
  private serverReceivedFrames = 0;
  private sdkAcceptedFrames = 0;
  private sdkDroppedFrames = 0;
  private sdkRejectedFrames = 0;
  private decodedPacketsCount = 0;
  private frameSentThroughCount = 0;
  private frameDroppedThroughCount = 0;
  private lastFrameSentThroughTsUs: number | null = null;
  private recentSdkFrameTimesMs: number[] = [];
  private stageTimestamps: Partial<Record<VitalGardenPipelineStageKey, string>> = {};
  private activeRuntimeMode: 'cpu_respiratory' | 'vulkan_full' = 'cpu_respiratory';
  private activeVulkanSupported = false;
  private activeRequestedMetrics: string[] = [];
  private lastFrameSpec: {
    width: number;
    height: number;
    stride: number;
    byteLength: number;
    pixelFormat?: 'RGB' | 'RGBA';
    meanLuma?: number;
    lumaSpread?: number;
    frameValid?: boolean;
  } | null = null;
  private minTimestampDeltaUs: number | null = null;
  private maxTimestampDeltaUs: number | null = null;
  private lastTimestampDeltaUs: number | null = null;
  private monotonicViolations = 0;
  private gapViolations = 0;
  private lastGapDeltaUs: number | null = null;
  private lastGapOffendingTsUs: number | null = null;
  private lastGapReason: string | null = null;
  private consecutiveTimestampGapCount = 0;
  private lastRequestId: string | null = null;
  private lastBatchLatencyMs: number | null = null;
  private validatedOkFrames = 0;
  private submittedToSdkFrames = 0;
  private consecutiveNoFaceCount = 0;
  private lastValidFaceAtIso: string | null = null;
  private lowLightFrames = 0;
  private blankFrames = 0;
  private serverReceiptRate = new RollingFrameRateCounter(3_000);
  private preSubmitStatus: number | null = null;
  private postSubmitStatus: number | null = null;
  private failureStage: string | null = null;
  private originalSdkErrorMessage: string | null = null;
  private lastFailureDiagnostics: VitalGardenPipelineDiagnostics | null = null;
  private deferredErrorCleanupTimer: ReturnType<typeof setTimeout> | null = null;

  public static getInstance(): VitalGardenServerService {
    if (!VitalGardenServerService.instance) {
      VitalGardenServerService.instance = new VitalGardenServerService();
    }
    return VitalGardenServerService.instance;
  }

  public static resetForTests(): void {
    if (VitalGardenServerService.instance) {
      VitalGardenServerService.instance.clearDeferredErrorCleanupTimer();
    }
    VitalGardenServerService.instance = null;
  }

  private clearDeferredErrorCleanupTimer(): void {
    if (this.deferredErrorCleanupTimer) {
      clearTimeout(this.deferredErrorCleanupTimer);
      this.deferredErrorCleanupTimer = null;
    }
  }

  private getConfiguredApiKey(): string {
    return (process.env.PRESAGE_API_KEY || '')
      .trim()
      .replace(/^(['"])(.*)\1$/, '$2')
      .trim();
  }

  private async enforceSessionExpiryIfNeededUnlocked(): Promise<boolean> {
    if (!this.sdk || !this.isStartingOrRunning) return false;
    const now = Date.now();
    const ageExceeded =
      this.sessionStartedAtMs > 0 && now - this.sessionStartedAtMs > SESSION_MAX_LIFETIME_MS;
    const idleExceeded =
      this.sessionLastActivityAtMs > 0 && now - this.sessionLastActivityAtMs > SESSION_IDLE_TIMEOUT_MS;
    if (ageExceeded || idleExceeded) {
      await this.forceCleanupActiveSessionUnlocked();
      return true;
    }
    return false;
  }

  private resetSessionDiagnosticsCounters(): void {
    this.serverReceivedFrames = 0;
    this.sdkAcceptedFrames = 0;
    this.sdkDroppedFrames = 0;
    this.sdkRejectedFrames = 0;
    this.decodedPacketsCount = 0;
    this.frameSentThroughCount = 0;
    this.frameDroppedThroughCount = 0;
    this.lastFrameSentThroughTsUs = null;
    this.recentSdkFrameTimesMs = [];
    this.stageTimestamps = {};
    this.lastFrameSpec = null;
    this.minTimestampDeltaUs = null;
    this.maxTimestampDeltaUs = null;
    this.lastTimestampDeltaUs = null;
    this.monotonicViolations = 0;
    this.gapViolations = 0;
    this.lastGapDeltaUs = null;
    this.lastGapOffendingTsUs = null;
    this.lastGapReason = null;
    this.consecutiveTimestampGapCount = 0;
    this.lastRequestId = null;
    this.lastBatchLatencyMs = null;
    this.validatedOkFrames = 0;
    this.submittedToSdkFrames = 0;
    this.consecutiveNoFaceCount = 0;
    this.lastValidFaceAtIso = null;
    this.lowLightFrames = 0;
    this.blankFrames = 0;
    this.serverReceiptRate.reset();
    this.preSubmitStatus = null;
    this.postSubmitStatus = null;
    this.failureStage = null;
    this.originalSdkErrorMessage = null;
  }

  private recordStageTs(stage: VitalGardenPipelineStageKey): void {
    this.stageTimestamps[stage] = new Date().toISOString();
  }

  private computeSdkInputFps(nowMs = Date.now()): number {
    this.recentSdkFrameTimesMs = this.recentSdkFrameTimesMs.filter((t) => nowMs - t <= 3000);
    if (this.recentSdkFrameTimesMs.length < 2) {
      return this.recentSdkFrameTimesMs.length;
    }
    const spanMs = Math.max(250, nowMs - this.recentSdkFrameTimesMs[0]);
    return Math.round(((this.recentSdkFrameTimesMs.length - 1) / (spanMs / 1000)) * 10) / 10;
  }

  private buildServerDiagnostics(
    fresh: { metrics: any | null; isStale: boolean },
    errorObj: VitalGardenLiveSignals['sdkError'],
    hasVerifiedMetric = false,
    stoppedOrDestroyed = false
  ): VitalGardenPipelineDiagnostics {
    const diag = createEmptyPipelineDiagnostics();
    const nowIso = new Date().toISOString();
    const hasKey = this.getConfiguredApiKey().length > 0;
    const category = errorObj
      ? mapSmartSpectraErrorCategory(errorObj.code, errorObj.label)
      : 'NONE';

    diag.sessionIdRedacted = redactSessionId(this.activeSessionId);
    diag.counts.serverReceivedFrames = this.serverReceivedFrames;
    diag.counts.validatedOkFrames = this.validatedOkFrames;
    diag.counts.submittedToSdkFrames = this.submittedToSdkFrames;
    diag.counts.sdkAcceptedFrames = this.sdkAcceptedFrames;
    diag.counts.sdkDroppedFrames = this.sdkDroppedFrames;
    diag.counts.sdkRejectedFrames = this.sdkRejectedFrames;
    diag.counts.decodedPackets = this.decodedPacketsCount;
    diag.counts.timestampGapEvents = this.gapViolations;
    diag.counts.blankOrInvalidFrames = this.blankFrames;
    diag.fps.serverReceiptFps = this.serverReceiptRate.computeFps();
    diag.fps.sdkInputFps = this.computeSdkInputFps();
    diag.timestamps.lastServerFrameTsUs =
      this.lastSentTimestampUs > 0 ? this.lastSentTimestampUs : null;
    diag.timestamps.lastFrameSentThroughTsUs = this.lastFrameSentThroughTsUs;
    diag.timestamps.lastMetricsReceivedAtIso =
      this.lastMetricsReceivedAtMs > 0 ? new Date(this.lastMetricsReceivedAtMs).toISOString() : null;
    diag.timestamps.lastRequestId = this.lastRequestId;
    diag.timestamps.lastBatchLatencyMs = this.lastBatchLatencyMs;
    diag.timestamps.lastGapDeltaUs = this.lastGapDeltaUs;
    diag.timestamps.lastGapOffendingTsUs = this.lastGapOffendingTsUs;
    diag.frameSentThroughCount = this.frameSentThroughCount;
    diag.frameDroppedThroughCount = this.frameDroppedThroughCount;
    diag.authVerified = this.authVerifiedInActiveSession;
    diag.errorCategory = category;
    diag.errorCode = errorObj ? errorObj.code : null;
    diag.lastUpdatedIso = nowIso;
    const preLabel =
      this.preSubmitStatus !== null
        ? PROCESSING_STATUS_LABELS[this.preSubmitStatus] || `Code ${this.preSubmitStatus}`
        : null;
    const postLabel =
      this.postSubmitStatus !== null
        ? PROCESSING_STATUS_LABELS[this.postSubmitStatus] || `Code ${this.postSubmitStatus}`
        : null;
    diag.runtimeDetails = {
      runtimeMode: this.activeRuntimeMode,
      vulkanSupported: this.activeVulkanSupported,
      requestedMetrics:
        this.activeRequestedMetrics.length > 0
          ? [...this.activeRequestedMetrics]
          : resolveVitalGardenMetricsConfig(loadSmartSpectraModule()).requestedMetricNames,
      lastFrameSpec: this.lastFrameSpec ? { ...this.lastFrameSpec } : null,
      timestampStats: {
        minDeltaUs: this.minTimestampDeltaUs,
        maxDeltaUs: this.maxTimestampDeltaUs,
        lastDeltaUs: this.lastTimestampDeltaUs,
        monotonicViolations: this.monotonicViolations,
        gapViolations: this.gapViolations,
        lastGapDeltaUs: this.lastGapDeltaUs,
        lastGapReason: this.lastGapReason,
        maxAllowedGapUs: SMARTSPECTRA_NATIVE_MAX_TIMESTAMP_GAP_US,
      },
      nativeLifecycle: {
        preSubmitStatus: preLabel,
        postSubmitStatus: postLabel,
        stoppedOrDestroyed,
        failureStage: this.failureStage,
        lastValidationCode: this.lastValidation?.code ?? null,
        lastValidationLabel: this.lastValidation?.label ?? null,
        originalSdkMessage: this.originalSdkErrorMessage
          ? sanitizeDiagnosticText(this.originalSdkErrorMessage, this.getConfiguredApiKey())
          : null,
        retryable: errorObj ? errorObj.retryable : null,
      },
      faceValidation: {
        consecutiveNoFaceCount: this.consecutiveNoFaceCount,
        lastValidFaceAtIso: this.lastValidFaceAtIso,
        lowLightFrames: this.lowLightFrames,
        blankFrames: this.blankFrames,
        guidanceHint: this.lastValidation?.hint || null,
      },
    };

    diag.stages.FRAME_RECEIVED_SERVER = {
      stage: 'FRAME_RECEIVED_SERVER',
      label: 'Server Received Frame',
      status: this.serverReceivedFrames > 0 ? 'passed' : 'pending',
      timestampIso: this.stageTimestamps.FRAME_RECEIVED_SERVER || null,
      detail:
        this.serverReceivedFrames > 0
          ? `${this.serverReceivedFrames} RGB frames received by API`
          : 'Waiting for browser frames.',
    };

    const val = this.lastValidation;
    diag.stages.FRAME_VALIDATION = {
      stage: 'FRAME_VALIDATION',
      label: 'Frame Validation',
      status: !val
        ? this.serverReceivedFrames > 0
          ? 'active'
          : 'pending'
        : val.code === 0
          ? 'passed'
          : val.code === 10
            ? 'active'
            : 'degraded',
      timestampIso: this.stageTimestamps.FRAME_VALIDATION || null,
      detail: val ? `${val.label} (code ${val.code}): ${val.hint}` : 'Awaiting native validation.',
    };

    const hasInputIssue =
      category === 'FRAME_CONVERSION_FAILED' ||
      category === 'NON_MONOTONIC_TIMESTAMP' ||
      category === 'TIMESTAMP_GAP' ||
      category === 'INPUT_UNAVAILABLE';
    diag.stages.SDK_INPUT_ACCEPTED = {
      stage: 'SDK_INPUT_ACCEPTED',
      label: 'SDK Input Accepted',
      status:
        hasInputIssue && this.sdkAcceptedFrames === 0
          ? 'failed'
          : this.sdkAcceptedFrames > 0
            ? this.sdkDroppedFrames > 0 || hasInputIssue
              ? 'degraded'
              : 'passed'
            : this.sdkRejectedFrames > 0
              ? 'failed'
              : 'pending',
      timestampIso: this.stageTimestamps.SDK_INPUT_ACCEPTED || null,
      detail: `${this.sdkAcceptedFrames} accepted, ${this.sdkDroppedFrames} dropped, ${this.sdkRejectedFrames} rejected (${diag.fps.sdkInputFps} FPS)`,
    };

    const pStatus = this.lastProcessingStatus;
    const procLabel =
      pStatus !== null ? PROCESSING_STATUS_LABELS[pStatus] || `Code ${pStatus}` : 'Uninitialized';
    diag.stages.SDK_PROCESSING = {
      stage: 'SDK_PROCESSING',
      label: 'SDK Processing',
      status:
        pStatus === 5 || category === 'PROCESSING_FAILED' || category === 'CONFIGURATION_FAILED' || category === 'INVALID_STATE'
          ? 'failed'
          : pStatus === 3
            ? 'passed'
            : pStatus === 2 || this.isStartingOrRunning
              ? 'active'
              : 'pending',
      timestampIso: this.stageTimestamps.SDK_PROCESSING || null,
      detail: `ProcessingStatus=${procLabel}`,
    };

    diag.stages.SDK_AUTHENTICATED = {
      stage: 'SDK_AUTHENTICATED',
      label: 'SDK Authenticated',
      status:
        category === 'AUTHENTICATION_FAILED' || category === 'CREDIT_EXHAUSTED' || !hasKey
          ? 'failed'
          : this.authVerifiedInActiveSession
            ? 'passed'
            : this.isStartingOrRunning && hasKey
              ? 'active'
              : 'pending',
      timestampIso: this.stageTimestamps.SDK_AUTHENTICATED || null,
      detail: !hasKey
        ? 'PRESAGE_API_KEY not configured'
        : category === 'AUTHENTICATION_FAILED' || category === 'CREDIT_EXHAUSTED'
          ? errorObj?.message || category
          : this.authVerifiedInActiveSession
            ? 'Verified by decoded Presage metric packet'
            : 'Key configured; awaiting first verified metric response',
    };

    diag.stages.MEASUREMENT_DECODED = {
      stage: 'MEASUREMENT_DECODED',
      label: 'Measurement Decoded',
      status: this.decodedPacketsCount > 0 ? 'passed' : this.isStartingOrRunning ? 'active' : 'pending',
      timestampIso: this.stageTimestamps.MEASUREMENT_DECODED || null,
      detail:
        this.decodedPacketsCount > 0
          ? `${this.decodedPacketsCount} protobuf metric packet(s) decoded`
          : 'Awaiting first SmartSpectra metrics packet.',
    };

    diag.stages.MEASUREMENT_FRESH = {
      stage: 'MEASUREMENT_FRESH',
      label: 'Measurement Fresh',
      status: fresh.metrics
        ? 'passed'
        : fresh.isStale
          ? 'degraded'
          : this.decodedPacketsCount > 0
            ? 'active'
            : 'pending',
      timestampIso: diag.timestamps.lastMetricsReceivedAtIso,
      detail: fresh.metrics
        ? `Fresh (<${STALE_METRICS_MAX_AGE_MS / 1000}s)`
        : fresh.isStale
          ? `Expired (> ${STALE_METRICS_MAX_AGE_MS / 1000}s without new metric packet)`
          : 'No fresh metrics yet.',
    };

    const valDegraded = val !== null && val.code !== 0 && val.code !== 10;
    diag.stages.LIVE_RUNNING = {
      stage: 'LIVE_RUNNING',
      label: 'Live Running',
      status:
        errorObj && errorObj.code !== 9 && errorObj.code !== 10 && errorObj.code !== 11
          ? 'failed'
          : fresh.metrics && hasVerifiedMetric && !valDegraded
            ? 'passed'
            : valDegraded || fresh.isStale
              ? 'degraded'
              : this.isStartingOrRunning
                ? 'active'
                : 'pending',
      timestampIso: fresh.metrics && hasVerifiedMetric && !valDegraded ? nowIso : null,
      detail:
        fresh.metrics && hasVerifiedMetric && !valDegraded
          ? 'Receiving fresh verified SmartSpectra measurements'
          : valDegraded
            ? `Blocked by validation: ${val?.label}`
            : errorObj
              ? errorObj.message
              : 'Not yet LIVE_RUNNING',
    };

    return diag;
  }

  private peekFreshDecodedMetrics(nowMs = Date.now()): { metrics: any | null; isStale: boolean } {
    if (!this.lastDecodedRaw) {
      return { metrics: null, isStale: false };
    }
    if (
      this.lastMetricsReceivedAtMs > 0 &&
      nowMs - this.lastMetricsReceivedAtMs > STALE_METRICS_MAX_AGE_MS
    ) {
      return { metrics: null, isStale: true };
    }
    return { metrics: this.lastDecodedRaw, isStale: false };
  }

  private getFreshDecodedMetrics(nowMs = Date.now()): { metrics: any | null; isStale: boolean } {
    if (!this.lastDecodedRaw) {
      return { metrics: null, isStale: false };
    }
    if (
      this.lastMetricsReceivedAtMs > 0 &&
      nowMs - this.lastMetricsReceivedAtMs > STALE_METRICS_MAX_AGE_MS
    ) {
      this.lastDecodedRaw = null;
      this.lastMetricsReceivedAtMs = 0;
      return { metrics: null, isStale: true };
    }
    return { metrics: this.lastDecodedRaw, isStale: false };
  }

  public async revokeConsentForOwner(ownerScope: string): Promise<{
    ok: true;
    stoppedActiveSession: boolean;
    state: VitalGardenSignalState;
  }> {
    return withSmartSpectraNativeLock(async () => {
      this.revokedOwnerScopes.add(ownerScope);
      if (this.sdk && (!this.activeOwnerScope || this.activeOwnerScope === ownerScope)) {
        await this.forceCleanupActiveSessionUnlocked();
        return { ok: true, stoppedActiveSession: true, state: 'SESSION_STOPPED' };
      }
      return { ok: true, stoppedActiveSession: false, state: 'CONSENT_REQUIRED' };
    });
  }

  public getReadinessStatus(): VitalGardenSdkReadiness {
    if (
      this.sdk &&
      this.isStartingOrRunning &&
      ((this.sessionStartedAtMs > 0 &&
        Date.now() - this.sessionStartedAtMs > SESSION_MAX_LIFETIME_MS) ||
        (this.sessionLastActivityAtMs > 0 &&
          Date.now() - this.sessionLastActivityAtMs > SESSION_IDLE_TIMEOUT_MS))
    ) {
      void withSmartSpectraNativeLock(() => this.enforceSessionExpiryIfNeededUnlocked());
    }

    const runtime = checkRuntimeCompatibility();
    const mod = runtime.supported ? loadSmartSpectraModule() : null;
    const apiKey = this.getConfiguredApiKey();
    const sdkInstalled = Boolean(mod && typeof mod.SmartSpectraSDK === 'function');
    const hasApiKey = apiKey.length > 0;
    const sdkReadyForLive = runtime.supported && sdkInstalled && hasApiKey;
    const aiReflectionConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());
    const fresh = this.peekFreshDecodedMetrics();

    const metricsConfig = resolveVitalGardenMetricsConfig(mod);

    let state: VitalGardenSdkReadiness['state'] = 'LIVE_READY';
    let diagnosticMessage = metricsConfig.vulkanSupported
      ? 'SmartSpectra native runtime and PRESAGE_API_KEY are configured. Authentication with Presage servers is verified once a consented live session decodes valid metrics.'
      : 'SmartSpectra CPU respiratory runtime and PRESAGE_API_KEY are configured (breathing.rate, breathing.amplitude, breathing.upperTrace). Cardio & Expression models require a Vulkan GPU/ICD on Linux.';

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
        'PRESAGE_API_KEY is not configured in server environment variables or secrets. Live SmartSpectra capture requires an authorized key; Camera-Free Mindfulness Studio remains available.';
    } else if (
      this.lastSdkError &&
      (this.lastSdkError.code === 2 || this.lastSdkError.code === 4)
    ) {
      state = 'AUTHENTICATION_FAILED';
      diagnosticMessage = sanitizeDiagnosticText(this.lastSdkError.message, apiKey);
    } else if (
      this.lastSdkError &&
      this.lastSdkError.code !== 9 &&
      this.lastSdkError.code !== 10 &&
      this.lastSdkError.code !== 11
    ) {
      state = 'ERROR';
      diagnosticMessage = sanitizeDiagnosticText(this.lastSdkError.message, apiKey);
    } else if (this.isStartingOrRunning) {
      const preview = decodeMetricsToVitalGardenSignals(fresh.metrics, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: null,
        isAcquiring: !fresh.isStale,
      });
      if (preview.state === 'LIVE_RUNNING') {
        state = 'LIVE_RUNNING';
        diagnosticMessage = 'Receiving genuine fresh decoded SmartSpectra physiological measurements.';
      } else if (preview.state === 'SIGNAL_QUALITY_INSUFFICIENT') {
        state = 'SIGNAL_QUALITY_INSUFFICIENT';
        diagnosticMessage =
          this.lastValidation?.hint ||
          'Receiving SmartSpectra input, but signal quality or framing is currently insufficient.';
      } else if (preview.state === 'SIGNAL_UNAVAILABLE') {
        state = 'SIGNAL_UNAVAILABLE';
        diagnosticMessage =
          'Prior SmartSpectra measurement expired (>6s); awaiting fresh valid measurement packet.';
      } else {
        state = 'SIGNAL_ACQUIRING';
        diagnosticMessage =
          'SmartSpectra custom-frame pipeline active; acquiring valid decoded measurement.';
      }
    }

    const readinessDiagnostics =
      state === 'ERROR' || state === 'AUTHENTICATION_FAILED'
        ? this.lastFailureDiagnostics ||
          (this.sdk ? this.buildServerDiagnostics(fresh, this.lastSdkError, false) : null)
        : this.isStartingOrRunning
          ? this.buildServerDiagnostics(fresh, null, this.authVerifiedInActiveSession)
          : null;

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
      activeSessionId: this.activeSessionId ? 'active' : null,
      requestedMetrics: metricsConfig.requestedMetricNames,
      aiReflectionConfigured,
      diagnosticMessage,
      lastDiagnostics: readinessDiagnostics,
    };
  }

  public async startSession(options?: {
    telemetryEnabled?: boolean;
    consentGranted?: boolean;
    consentVersion?: string;
    ownerScope?: string;
  }): Promise<{
    ok: boolean;
    status?: number;
    sessionId?: string;
    sessionToken?: string;
    expiresAtIso?: string;
    state: VitalGardenSignalState;
    diagnosticMessage: string;
    sdkError?: VitalGardenLiveSignals['sdkError'];
  }> {
    if (options?.consentGranted !== true) {
      return {
        ok: false,
        status: 403,
        state: 'CONSENT_REQUIRED',
        diagnosticMessage:
          'Explicit camera consent is required before starting a live SmartSpectra session.',
      };
    }

    const runtime = checkRuntimeCompatibility();
    if (!runtime.supported) {
      return {
        ok: false,
        status: 503,
        state: 'RUNTIME_UNSUPPORTED',
        diagnosticMessage: runtime.reason || 'Unsupported server runtime.',
      };
    }

    const mod = loadSmartSpectraModule();
    if (!mod || typeof mod.SmartSpectraSDK !== 'function') {
      return {
        ok: false,
        status: 503,
        state: cachedLoadErrorKind || 'SDK_NOT_INSTALLED',
        diagnosticMessage: cachedLoadError || '@smartspectra/node-sdk could not be loaded.',
      };
    }

    const apiKey = this.getConfiguredApiKey();
    if (!apiKey) {
      return {
        ok: false,
        status: 503,
        state: 'CREDENTIAL_NOT_CONFIGURED',
        diagnosticMessage:
          'Server environment variable PRESAGE_API_KEY is unset. Refusing to start an unauthenticated live session.',
      };
    }

    return withSmartSpectraNativeLock(async () => {
      await activateNativeSessionOwnerUnlocked('vitalgarden', () =>
        this.forceCleanupActiveSessionUnlocked()
      );
      // Native SDK state is process-global: ensure any prior Round One or VitalGarden session is stopped and destroyed first
      if ((PresageServerService as any).instance) {
        try {
          if (typeof (PresageServerService as any).instance.destroySessionUnlocked === 'function') {
            await (PresageServerService as any).instance.destroySessionUnlocked();
          } else {
            await (PresageServerService as any).instance.stopSession();
          }
        } catch {
          // ignore best-effort Round One drain
        }
      }
      if (this.sdk) {
        await this.forceCleanupActiveSessionUnlocked();
      }

      this.clearDeferredErrorCleanupTimer();
      const telemetry = options?.telemetryEnabled === true;
      this.telemetryEnabled = telemetry;
      this.lastDecodedRaw = null;
      this.lastMetricsReceivedAtMs = 0;
      this.lastValidation = null;
      this.lastSdkError = null;
      this.lastProcessingStatus = null;
      this.lastSentTimestampUs = 0;
      this.authVerifiedInActiveSession = false;
      this.lastFailureDiagnostics = null;
      this.resetSessionDiagnosticsCounters();
      if (options?.ownerScope) {
        this.revokedOwnerScopes.delete(options.ownerScope);
      }

      let candidateSdk: any = null;
      try {
        const {
          SmartSpectraSDK,
          SmartSpectraLogLevel,
          FrameTransform,
          decodeMetrics,
        } = mod;

        const metricsConfig = resolveVitalGardenMetricsConfig(mod);
        this.activeVulkanSupported = metricsConfig.vulkanSupported;
        this.activeRuntimeMode = metricsConfig.vulkanSupported ? 'vulkan_full' : 'cpu_respiratory';
        this.activeRequestedMetrics = [...metricsConfig.requestedMetricNames];

        const sdk = new SmartSpectraSDK({
          apiKey,
          requestedMetrics: metricsConfig.requestedMetricCodes,
          enableAccumulatedOutput: false,
          enableTelemetry: telemetry,
          logLevel: SmartSpectraLogLevel?.kWarning ?? 2,
        });
        candidateSdk = sdk;
        this.sdk = sdk;

        sdk.on('processingStatus', (status: number) => {
          if (this.sdk !== sdk) return;
          this.lastProcessingStatus = status;
          this.recordStageTs('SDK_PROCESSING');
        });

        sdk.on('validationStatus', (code: number, timestampUs: number, hint: string) => {
          if (this.sdk !== sdk) return;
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
          if (code === 0) {
            this.validatedOkFrames += 1;
            this.consecutiveNoFaceCount = 0;
            this.lastValidFaceAtIso = new Date().toISOString();
          } else if (code === 1) {
            this.consecutiveNoFaceCount += 1;
          }
          this.recordStageTs('FRAME_VALIDATION');
        });

        sdk.on('frameSentThrough', (sent: boolean, timestampUs: number) => {
          if (this.sdk !== sdk) return;
          const ts = Number(timestampUs);
          this.lastFrameSentThroughTsUs = Number.isFinite(ts) ? ts : null;
          if (sent) {
            this.frameSentThroughCount += 1;
            this.recordStageTs('SDK_INPUT_ACCEPTED');
          } else {
            this.frameDroppedThroughCount += 1;
            this.sdkDroppedFrames += 1;
          }
        });

        sdk.on('metrics', (buf: Buffer) => {
          if (this.sdk !== sdk) return;
          try {
            if (typeof decodeMetrics === 'function') {
              const decoded = decodeMetrics(buf);
              if (hasDecodedMeasurementPayload(decoded)) {
                this.lastDecodedRaw = decoded;
                this.lastMetricsReceivedAtMs = Date.now();
                this.decodedPacketsCount += 1;
                this.recordStageTs('MEASUREMENT_DECODED');
                this.recordStageTs('MEASUREMENT_FRESH');
                if (
                  !this.lastSdkError ||
                  this.lastSdkError.code === 9 ||
                  this.lastSdkError.code === 10 ||
                  this.lastSdkError.code === 11
                ) {
                  this.authVerifiedInActiveSession = true;
                  this.recordStageTs('SDK_AUTHENTICATED');
                }
              }
            }
          } catch (err: any) {
            console.warn('[VitalGardenServerService] Metrics decode warning:', sanitizeDiagnosticText(err?.message));
          }
        });

        sdk.on('error', (code: number, message: string, retryable: boolean) => {
          if (this.sdk !== sdk) return;
          const cleanRawMsg = sanitizeDiagnosticText(message || 'SmartSpectra SDK reported an error.', apiKey);
          const label = ERROR_CODE_LABELS[code] || `Error(${code})`;
          const category = mapSmartSpectraErrorCategory(code, label);
          if (code === 2 || code === 4) {
            this.authVerifiedInActiveSession = false;
          }
          this.originalSdkErrorMessage = cleanRawMsg;
          this.failureStage = this.lastProcessingStatus === 5 ? 'native_graph_processing' : 'sdk_async_error';
          const inputFps = this.computeSdkInputFps();
          let cleanMsg = cleanRawMsg;
          if (
            code === 8 &&
            (this.lastValidation?.code === 11 || (this.sdkAcceptedFrames > 0 && inputFps < 20))
          ) {
            cleanMsg = `SmartSpectra processing failed (kProcessingFailed, code 8): effective frame rate stayed below the 20 FPS minimum (observed ${inputFps} FPS, validation=${this.lastValidation?.label || 'none'}).`;
          }
          console.error('[VitalGardenServerService] SmartSpectra SDK error:', JSON.stringify({
            sessionId: redactSessionId(this.activeSessionId),
            runtimeMode: this.activeRuntimeMode,
            requestedMetrics: this.activeRequestedMetrics,
            code,
            label,
            category,
            retryable: Boolean(retryable),
            failureStage: this.failureStage,
            processingStatus: this.lastProcessingStatus,
            validationCode: this.lastValidation?.code ?? null,
            validationLabel: this.lastValidation?.label ?? null,
            serverReceivedFrames: this.serverReceivedFrames,
            sdkAcceptedFrames: this.sdkAcceptedFrames,
            sdkInputFps: inputFps,
            lastFrameSpec: this.lastFrameSpec,
            lastTimestampDeltaUs: this.lastTimestampDeltaUs,
            message: cleanMsg,
          }));
          const errorPayload = {
            code,
            label,
            category,
            message: cleanMsg,
            retryable: Boolean(retryable),
          };
          this.lastSdkError = errorPayload;

          // Safety net: if client stops sending frames after a fatal async SDK error, still tear down native handle cleanly
          if (code !== 9 && code !== 10 && code !== 11) {
            this.clearDeferredErrorCleanupTimer();
            this.deferredErrorCleanupTimer = setTimeout(() => {
              this.deferredErrorCleanupTimer = null;
              void withSmartSpectraNativeLock(async () => {
                if (this.sdk === sdk && this.lastSdkError && this.lastSdkError.code === code) {
                  await this.forceCleanupActiveSessionUnlocked(this.lastSdkError);
                }
              });
            }, 2500);
            if (typeof this.deferredErrorCleanupTimer.unref === 'function') {
              this.deferredErrorCleanupTimer.unref();
            }
          }
        });

        sdk.useCustomInput(FrameTransform?.kNone ?? 0);
        sdk.start();

        const sessionId = `vg_live_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        const sessionToken = crypto.randomBytes(24).toString('hex');
        const nowMs = Date.now();
        this.sdk = sdk;
        this.activeSessionId = sessionId;
        this.activeSessionToken = sessionToken;
        this.activeOwnerScope = options?.ownerScope || 'local';
        this.sessionStartedAtMs = nowMs;
        this.sessionLastActivityAtMs = nowMs;
        this.isStartingOrRunning = true;

        return {
          ok: true,
          status: 200,
          sessionId,
          sessionToken,
          expiresAtIso: new Date(nowMs + SESSION_MAX_LIFETIME_MS).toISOString(),
          state: 'SIGNAL_ACQUIRING',
          diagnosticMessage: 'SmartSpectra session started. Acquiring live optical signal.',
        };
      } catch (err: any) {
        const code = typeof err?.code === 'number' ? err.code : 3;
        const sdkError = {
          code,
          label: ERROR_CODE_LABELS[code] || 'kConfigurationFailed',
          message: sanitizeDiagnosticText(err?.message || 'SmartSpectra SDK initialization failed.', apiKey),
          retryable: code === 1 ? true : Boolean(err?.retryable),
        };

        if (candidateSdk && !this.sdk) {
          this.sdk = candidateSdk;
        }
        await this.forceCleanupActiveSessionUnlocked(sdkError);

        const mappedState: VitalGardenSignalState =
          code === 2 || code === 4
            ? 'AUTHENTICATION_FAILED'
            : code === 3
              ? 'SDK_UNAVAILABLE'
              : 'ERROR';

        return {
          ok: false,
          status: code === 2 || code === 4 ? 401 : code === 1 ? 409 : 503,
          state: mappedState,
          diagnosticMessage: sdkError.message,
          sdkError,
        };
      }
    });
  }

  public async processFrame(params: {
    sessionId: string;
    sessionToken?: string;
    ownerScope?: string;
    frameBuffer: Buffer;
    width: number;
    height: number;
    stride: number;
    timestampUs: number;
  }): Promise<{
    accepted: boolean;
    status?: number;
    signals: VitalGardenLiveSignals;
    errorMessage?: string;
  }> {
    const batchResult = await this.processFrameBatch({
      sessionId: params.sessionId,
      sessionToken: params.sessionToken,
      ownerScope: params.ownerScope,
      frames: [
        {
          frameBuffer: params.frameBuffer,
          width: params.width,
          height: params.height,
          stride: params.stride,
          timestampUs: params.timestampUs,
        },
      ],
    });
    return {
      accepted: batchResult.accepted,
      status: batchResult.status,
      signals: batchResult.signals,
      ...(batchResult.errorMessage ? { errorMessage: batchResult.errorMessage } : {}),
    };
  }

  public async processFrameBatch(params: {
    sessionId: string;
    sessionToken?: string;
    ownerScope?: string;
    requestId?: string;
    frames: Array<{
      frameBuffer: Buffer;
      width: number;
      height: number;
      stride: number;
      timestampUs: number;
    }>;
  }): Promise<{
    accepted: boolean;
    acceptedCount: number;
    droppedCount: number;
    rejectedCount: number;
    serverReceivedCount: number;
    requestId?: string;
    requiresSessionRestart?: boolean;
    status?: number;
    signals: VitalGardenLiveSignals;
    errorMessage?: string;
  }> {
    const batchStartMs = Date.now();
    const requestId = params.requestId ? params.requestId.slice(0, 64) : undefined;
    const apiKey = this.getConfiguredApiKey();
    if (!apiKey) {
      const errObj = {
        code: 2,
        label: 'CREDENTIAL_NOT_CONFIGURED',
        category: 'AUTHENTICATION_FAILED' as const,
        message: 'Server PRESAGE_API_KEY is not configured.',
        retryable: false,
      };
      const errSignals = createInitialSignals('CREDENTIAL_NOT_CONFIGURED', 'live');
      errSignals.sdkError = errObj;
      errSignals.diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, errObj);
      return {
        accepted: false,
        acceptedCount: 0,
        droppedCount: 0,
        rejectedCount: params.frames.length,
        serverReceivedCount: 0,
        ...(requestId ? { requestId } : {}),
        status: 503,
        signals: errSignals,
        errorMessage: errObj.message,
      };
    }

    return withSmartSpectraNativeLock(async () => {
      if (await this.enforceSessionExpiryIfNeededUnlocked()) {
        const errObj = {
          code: 1,
          label: 'SESSION_EXPIRED',
          category: 'INVALID_STATE' as const,
          message: 'VitalGarden live session expired. Start a new consented session.',
          retryable: false,
        };
        const expiredSignals = createInitialSignals('SESSION_STOPPED', 'live');
        expiredSignals.sdkError = errObj;
        expiredSignals.diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, errObj);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          requiresSessionRestart: true,
          status: 410,
          signals: expiredSignals,
          errorMessage: errObj.message,
        };
      }

      if (!this.sdk || !this.isStartingOrRunning || this.activeSessionId !== params.sessionId) {
        const errObj = {
          code: 1,
          label: 'kInvalidState',
          category: 'INVALID_STATE' as const,
          message: 'No active VitalGarden SmartSpectra session matches this frame request.',
          retryable: true,
        };
        const errSignals = createInitialSignals('ERROR', 'live');
        errSignals.sdkError = errObj;
        errSignals.diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, errObj);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          requiresSessionRestart: true,
          status: 404,
          signals: errSignals,
          errorMessage: errObj.message,
        };
      }

      if (params.ownerScope && this.revokedOwnerScopes.has(params.ownerScope)) {
        if (this.sdk && (!this.activeOwnerScope || this.activeOwnerScope === params.ownerScope)) {
          await this.forceCleanupActiveSessionUnlocked();
        }
        const errObj = {
          code: 2,
          label: 'CONSENT_REQUIRED',
          category: 'AUTHENTICATION_FAILED' as const,
          message: 'Camera consent was withdrawn. Live SmartSpectra processing has stopped.',
          retryable: false,
        };
        const consentSignals = createInitialSignals('CONSENT_REQUIRED', 'live');
        consentSignals.sdkError = errObj;
        consentSignals.diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, errObj);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          status: 403,
          signals: consentSignals,
          errorMessage: errObj.message,
        };
      }

      if (
        (this.activeOwnerScope && params.ownerScope && params.ownerScope !== this.activeOwnerScope) ||
        !timingSafeTokenMatch(this.activeSessionToken, params.sessionToken)
      ) {
        const errObj = {
          code: 2,
          label: 'SESSION_FORBIDDEN',
          category: 'AUTHENTICATION_FAILED' as const,
          message: 'Session authorization token or owner scope does not match the active session.',
          retryable: false,
        };
        const forbiddenSignals = createInitialSignals('ERROR', 'live');
        forbiddenSignals.sdkError = errObj;
        forbiddenSignals.diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, errObj);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          status: 403,
          signals: forbiddenSignals,
          errorMessage: errObj.message,
        };
      }

      this.sessionLastActivityAtMs = Date.now();
      if (requestId) {
        this.lastRequestId = requestId;
      }

      // Surface async authentication / credit / fatal SDK error cleanly and tear down handle
      if (this.lastSdkError && (this.lastSdkError.code === 2 || this.lastSdkError.code === 4)) {
        const authErr = enrichSdkError(this.lastSdkError, apiKey)!;
        const diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, authErr);
        const authSignals = decodeMetricsToVitalGardenSignals(null, {
          processingStatus: this.lastProcessingStatus,
          validation: this.lastValidation,
          sdkError: authErr,
          isAcquiring: false,
          diagnostics,
        });
        await this.forceCleanupActiveSessionUnlocked(authErr);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          requiresSessionRestart: true,
          status: 401,
          signals: authSignals,
          errorMessage: authErr.message,
        };
      }

      if (
        this.lastSdkError &&
        this.lastSdkError.code !== 9 &&
        this.lastSdkError.code !== 10 &&
        this.lastSdkError.code !== 11
      ) {
        this.clearDeferredErrorCleanupTimer();
        const fatalErr = enrichSdkError(this.lastSdkError, apiKey)!;
        const diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, fatalErr, false, true);
        const fatalSignals = decodeMetricsToVitalGardenSignals(null, {
          processingStatus: this.lastProcessingStatus,
          validation: this.lastValidation,
          sdkError: fatalErr,
          isAcquiring: false,
          diagnostics,
        });
        await this.forceCleanupActiveSessionUnlocked(fatalErr);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          requiresSessionRestart: true,
          status: fatalErr.code === 1 ? 409 : 503,
          signals: fatalSignals,
          errorMessage: fatalErr.message,
        };
      }

      // Guard against pushing frames into a native SDK session that entered Uninitialized/Idle/Stopping/Error
      const liveNativeStatus =
        typeof this.sdk.processingStatus === 'number'
          ? this.sdk.processingStatus
          : this.lastProcessingStatus;
      if (
        typeof liveNativeStatus === 'number' &&
        (liveNativeStatus === 0 || liveNativeStatus === 1 || liveNativeStatus === 4 || liveNativeStatus === 5)
      ) {
        const statusLabel = PROCESSING_STATUS_LABELS[liveNativeStatus] || `Code ${liveNativeStatus}`;
        this.failureStage = 'pre_submit_status_check';
        const stateErr = {
          code: 1,
          label: 'kInvalidState',
          category: 'INVALID_STATE' as const,
          message: `SmartSpectra session entered ${statusLabel} state and requires a fresh session start.`,
          retryable: true,
        };
        const diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, stateErr, false, true);
        const errSignals = decodeMetricsToVitalGardenSignals(null, {
          processingStatus: liveNativeStatus,
          validation: this.lastValidation,
          sdkError: stateErr,
          isAcquiring: false,
          diagnostics,
        });
        await this.forceCleanupActiveSessionUnlocked(stateErr);
        return {
          accepted: false,
          acceptedCount: 0,
          droppedCount: 0,
          rejectedCount: params.frames.length,
          serverReceivedCount: 0,
          ...(requestId ? { requestId } : {}),
          requiresSessionRestart: true,
          status: 409,
          signals: errSignals,
          errorMessage: stateErr.message,
        };
      }

      const mod = loadSmartSpectraModule();
      const pixelFormat = mod?.PixelFormat?.kRGB ?? 0;

      let acceptedCount = 0;
      let droppedCount = 0;
      let rejectedCount = 0;
      let serverReceivedInBatch = 0;
      let requiresSessionRestart = false;
      let lastFrameError: VitalGardenLiveSignals['sdkError'] = null;
      let lastDropMessage: string | null = null;

      this.serverReceiptRate.record(params.frames.length, Date.now());

      for (let i = 0; i < params.frames.length; i++) {
        const frame = params.frames[i];
        this.serverReceivedFrames += 1;
        serverReceivedInBatch += 1;
        this.recordStageTs('FRAME_RECEIVED_SERVER');

        const expectedMinBytes = frame.stride * frame.height;
        const dimensionsValid =
          frame.width > 0 &&
          frame.height > 0 &&
          frame.width <= 1280 &&
          frame.height <= 960 &&
          frame.stride >= frame.width * 3 &&
          frame.frameBuffer.length >= expectedMinBytes;

        const quality = dimensionsValid
          ? analyzeRgbFrameQuality(frame.frameBuffer, frame.width, frame.height, frame.stride)
          : {
              meanLuma: 0,
              lumaSpread: 0,
              minLuma: 0,
              maxLuma: 0,
              isBlankOrCorrupt: true,
              isLowLight: true,
              reason: 'Invalid RGB dimensions or byte length.',
            };

        if (quality.isBlankOrCorrupt) {
          this.blankFrames += 1;
        }
        if (quality.isLowLight) {
          this.lowLightFrames += 1;
        }

        this.lastFrameSpec = {
          width: frame.width,
          height: frame.height,
          stride: frame.stride,
          byteLength: frame.frameBuffer.length,
          pixelFormat: 'RGB',
          meanLuma: quality.meanLuma,
          lumaSpread: quality.lumaSpread,
          frameValid: dimensionsValid && !quality.isBlankOrCorrupt,
        };

        if (!Number.isFinite(frame.timestampUs) || frame.timestampUs <= 0) {
          this.sdkRejectedFrames += 1;
          this.monotonicViolations += 1;
          this.failureStage = 'timestamp_monotonic_check';
          rejectedCount += 1;
          lastFrameError = {
            code: 10,
            label: 'kNonMonotonicTimestamp',
            category: 'NON_MONOTONIC_TIMESTAMP',
            message: 'Frame timestampUs must be a positive finite microsecond value.',
            retryable: true,
          };
          continue;
        }

        if (this.lastSentTimestampUs > 0 && frame.timestampUs <= this.lastSentTimestampUs) {
          this.sdkRejectedFrames += 1;
          this.monotonicViolations += 1;
          this.failureStage = 'timestamp_monotonic_check';
          rejectedCount += 1;
          lastFrameError = {
            code: 10,
            label: 'kNonMonotonicTimestamp',
            category: 'NON_MONOTONIC_TIMESTAMP',
            message: `Frame timestamp (${frame.timestampUs}us) must strictly exceed previous timestamp (${this.lastSentTimestampUs}us).`,
            retryable: true,
          };
          continue;
        }

        if (!dimensionsValid) {
          this.sdkRejectedFrames += 1;
          this.failureStage = 'frame_conversion_check';
          rejectedCount += 1;
          lastFrameError = {
            code: 9,
            label: 'kFrameConversionFailed',
            category: 'FRAME_CONVERSION_FAILED',
            message: 'RGB buffer dimensions or stride are invalid or exceed 1280x960.',
            retryable: true,
          };
          continue;
        }

        const deltaUs =
          this.lastSentTimestampUs > 0 ? frame.timestampUs - this.lastSentTimestampUs : null;
        this.preSubmitStatus =
          typeof this.sdk.processingStatus === 'number'
            ? this.sdk.processingStatus
            : this.lastProcessingStatus;
        this.submittedToSdkFrames += 1;

        try {
          const accepted = this.sdk.sendFrame(
            frame.frameBuffer,
            frame.width,
            frame.height,
            frame.stride,
            pixelFormat,
            frame.timestampUs
          );
          this.postSubmitStatus =
            typeof this.sdk.processingStatus === 'number'
              ? this.sdk.processingStatus
              : this.lastProcessingStatus;
          this.lastSentTimestampUs = frame.timestampUs;
          if (deltaUs !== null) {
            this.lastTimestampDeltaUs = deltaUs;
            this.minTimestampDeltaUs =
              this.minTimestampDeltaUs === null ? deltaUs : Math.min(this.minTimestampDeltaUs, deltaUs);
            this.maxTimestampDeltaUs =
              this.maxTimestampDeltaUs === null ? deltaUs : Math.max(this.maxTimestampDeltaUs, deltaUs);
          }

          if (accepted) {
            acceptedCount += 1;
            this.sdkAcceptedFrames += 1;
            this.consecutiveTimestampGapCount = 0;
            this.recentSdkFrameTimesMs.push(Date.now());
            this.recordStageTs('SDK_INPUT_ACCEPTED');
            if (
              this.lastSdkError &&
              (this.lastSdkError.code === 9 ||
                this.lastSdkError.code === 10 ||
                this.lastSdkError.code === 11)
            ) {
              this.lastSdkError = null;
            }
          } else {
            droppedCount += 1;
            this.sdkDroppedFrames += 1;
            lastDropMessage =
              'SmartSpectra native sendFrame() returned false (frame dropped by input queue; retryable backpressure).';
          }
        } catch (err: any) {
          this.postSubmitStatus =
            typeof this.sdk?.processingStatus === 'number'
              ? this.sdk.processingStatus
              : this.lastProcessingStatus;
          const code = typeof err?.code === 'number' ? err.code : 8;
          const isFrameLevelOnly = code === 9 || code === 10 || code === 11;
          const label = ERROR_CODE_LABELS[code] || 'kProcessingFailed';
          const rawErrMsg = sanitizeDiagnosticText(
            err?.message || 'Failed to submit frame to SmartSpectra pipeline.',
            apiKey
          );
          this.originalSdkErrorMessage = rawErrMsg;
          const inputFps = this.computeSdkInputFps();
          const enrichedMsg =
            code === 8 && (this.lastValidation?.code === 11 || (this.sdkAcceptedFrames > 0 && inputFps < 20))
              ? `SmartSpectra processing failed (kProcessingFailed, code 8): effective frame rate dropped below 20 FPS (observed ${inputFps} FPS, validation=${this.lastValidation?.label || 'none'}).`
              : rawErrMsg;
          const sdkError = {
            code,
            label,
            category: mapSmartSpectraErrorCategory(code, label),
            message: enrichedMsg,
            retryable: code === 1 ? true : Boolean(err?.retryable),
          };
          this.sdkRejectedFrames += 1;
          rejectedCount += 1;
          lastFrameError = sdkError;

          if (code === 11) {
            const remaining = Math.max(0, params.frames.length - 1 - i);
            this.gapViolations += 1;
            this.consecutiveTimestampGapCount += 1 + remaining;
            this.lastGapDeltaUs = deltaUs;
            this.lastGapOffendingTsUs = frame.timestampUs;
            this.lastGapReason = enrichedMsg;
            this.failureStage =
              this.consecutiveTimestampGapCount >= 2 ? 'timestamp_gap_cascade' : 'sendFrame_timestamp_gap';
            requiresSessionRestart = true;
            if (remaining > 0) {
              this.serverReceivedFrames += remaining;
              serverReceivedInBatch += remaining;
              this.sdkRejectedFrames += remaining;
              rejectedCount += remaining;
            }
          } else {
            this.failureStage = 'sendFrame';
          }

          console.error('[VitalGardenServerService] sendFrame failure:', JSON.stringify({
            sessionId: redactSessionId(this.activeSessionId),
            requestId: requestId || null,
            runtimeMode: this.activeRuntimeMode,
            requestedMetrics: this.activeRequestedMetrics,
            code,
            label,
            category: sdkError.category,
            retryable: sdkError.retryable,
            preSubmitStatus: this.preSubmitStatus,
            postSubmitStatus: this.postSubmitStatus,
            failureStage: this.failureStage,
            lastFrameSpec: this.lastFrameSpec,
            deltaUs,
            consecutiveTimestampGapCount: this.consecutiveTimestampGapCount,
            sdkInputFps: inputFps,
            message: enrichedMsg,
          }));

          // Cleanly terminate wedged sessions on fatal errors OR cascading (>1) timestamp gaps
          if (!isFrameLevelOnly || (code === 11 && this.consecutiveTimestampGapCount >= 2)) {
            this.lastBatchLatencyMs = Math.max(0, Date.now() - batchStartMs);
            const diagnostics = this.buildServerDiagnostics({ metrics: null, isStale: false }, sdkError, false, true);
            const signals = decodeMetricsToVitalGardenSignals(null, {
              processingStatus: this.lastProcessingStatus,
              validation: this.lastValidation,
              sdkError,
              isAcquiring: false,
              diagnostics,
            });
            await this.forceCleanupActiveSessionUnlocked(sdkError);
            return {
              accepted: false,
              acceptedCount,
              droppedCount,
              rejectedCount,
              serverReceivedCount: serverReceivedInBatch,
              ...(requestId ? { requestId } : {}),
              requiresSessionRestart: true,
              status: code === 2 || code === 4 ? 401 : code === 1 || code === 11 ? 409 : 503,
              signals,
              errorMessage: sdkError.message,
            };
          }

          this.lastSdkError = sdkError;
          if (code === 11) {
            break;
          }
        }
      }

      this.lastBatchLatencyMs = Math.max(0, Date.now() - batchStartMs);
      const fresh = this.getFreshDecodedMetrics();
      const effectiveError = lastFrameError || this.lastSdkError;
      const preliminary = decodeMetricsToVitalGardenSignals(fresh.metrics, {
        processingStatus: this.lastProcessingStatus,
        validation: this.lastValidation,
        sdkError: acceptedCount > 0 ? this.lastSdkError : effectiveError,
        isAcquiring: this.isStartingOrRunning && !fresh.isStale,
      });

      const hasVerifiedMetric =
        preliminary.pulseRate.status === 'live_verified' ||
        preliminary.breathingRate.status === 'live_verified' ||
        preliminary.hrv.status === 'live_verified' ||
        preliminary.breathingAmplitude.status === 'live_verified' ||
        preliminary.expression.status === 'live_verified';

      const diagnostics = this.buildServerDiagnostics(
        fresh,
        acceptedCount > 0 ? this.lastSdkError : effectiveError,
        hasVerifiedMetric
      );

      const signals = {
        ...preliminary,
        diagnostics,
      };

      if (fresh.isStale && signals.state === 'SIGNAL_UNAVAILABLE') {
        signals.validation = signals.validation || {
          code: 11,
          label: 'Signal Stale',
          hint: 'No fresh SmartSpectra packet received within 6 seconds; acquiring updated live signal.',
          timestampUs: this.lastSentTimestampUs || Date.now() * 1000,
        };
      }

      const allAccepted = acceptedCount === params.frames.length && acceptedCount > 0;
      const status =
        acceptedCount === 0 && lastFrameError
          ? lastFrameError.code === 9 || lastFrameError.code === 10 || lastFrameError.code === 11
            ? 400
            : 200
          : 200;

      const dropOrErrorMessage =
        acceptedCount === 0
          ? lastFrameError?.message || lastDropMessage || undefined
          : undefined;

      return {
        accepted: allAccepted,
        acceptedCount,
        droppedCount,
        rejectedCount,
        serverReceivedCount: serverReceivedInBatch,
        ...(requestId ? { requestId } : {}),
        ...(requiresSessionRestart ? { requiresSessionRestart: true } : {}),
        status,
        signals,
        ...(dropOrErrorMessage ? { errorMessage: dropOrErrorMessage } : {}),
      };
    });
  }

  private async forceCleanupActiveSessionUnlocked(
    preservedSdkError: VitalGardenLiveSignals['sdkError'] = null
  ): Promise<void> {
    this.clearDeferredErrorCleanupTimer();
    clearNativeSessionOwnerUnlocked('vitalgarden');
    const cleanPreservedErr = enrichSdkError(preservedSdkError, this.getConfiguredApiKey());
    if (cleanPreservedErr) {
      this.lastFailureDiagnostics = this.buildServerDiagnostics(
        { metrics: null, isStale: false },
        cleanPreservedErr,
        false,
        true
      );
    } else {
      this.lastFailureDiagnostics = null;
    }

    const activeSdk = this.sdk;
    this.sdk = null;
    this.activeSessionId = null;
    this.activeSessionToken = null;
    this.activeOwnerScope = null;
    this.sessionStartedAtMs = 0;
    this.sessionLastActivityAtMs = 0;
    this.lastMetricsReceivedAtMs = 0;
    this.isStartingOrRunning = false;
    this.lastSentTimestampUs = 0;
    this.lastDecodedRaw = null;
    this.lastValidation = null;
    this.lastSdkError = cleanPreservedErr;
    this.lastProcessingStatus = null;
    this.authVerifiedInActiveSession = false;
    this.resetSessionDiagnosticsCounters();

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
  }

  public async stopSession(
    sessionId?: string,
    auth?: { sessionToken?: string; ownerScope?: string; consentWithdrawn?: boolean }
  ): Promise<{ stopped: boolean; status?: number; state: VitalGardenSignalState; error?: string }> {
    return withSmartSpectraNativeLock(async () => {
      if (auth?.consentWithdrawn === true && auth?.ownerScope) {
        this.revokedOwnerScopes.add(auth.ownerScope);
      }

      if (!this.sdk && !this.activeSessionId) {
        this.lastSdkError = null;
        return { stopped: true, status: 200, state: 'SESSION_STOPPED' };
      }

      if (sessionId && this.activeSessionId && sessionId !== this.activeSessionId) {
        return { stopped: false, status: 404, state: 'SESSION_STOPPED', error: 'Session ID not active.' };
      }

      if (
        (this.activeOwnerScope && auth?.ownerScope && auth.ownerScope !== this.activeOwnerScope) ||
        !timingSafeTokenMatch(this.activeSessionToken, auth?.sessionToken)
      ) {
        return {
          stopped: false,
          status: 403,
          state: 'ERROR',
          error: 'Session stop rejected: invalid session token or owner scope.',
        };
      }

      await this.forceCleanupActiveSessionUnlocked();
      return {
        stopped: true,
        status: 200,
        state: 'SESSION_STOPPED',
      };
    });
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
