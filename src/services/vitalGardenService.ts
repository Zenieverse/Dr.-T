/**
 * Presage VitalGarden — Client Sensing Bridge & Demo Simulator
 *
 * Truthfulness rules:
 * - Live mode obtains signals EXCLUSIVELY from /api/vitalgarden/* (@smartspectra/node-sdk).
 * - Never substitutes canvas green-channel heuristics or math fakes in live mode.
 * - Camera MediaStream tracks are explicitly stopped on session stop, consent withdrawal, or unmount.
 * - Demo mode generates clearly labeled 'demo_simulated' signals completely separated from live paths.
 */

import {
  VITALGARDEN_APP_VERSION,
  mapSmartSpectraErrorCategory,
  type GardenSeedType,
  type GardenZoneId,
  type VitalGardenLiveSignals,
  type VitalGardenOptInReflection,
  type VitalGardenSdkReadiness,
  type VitalGardenSessionMode,
} from '../types/vitalGarden';

export type CameraAcquisitionResult =
  | { ok: true; stream: MediaStream }
  | {
      ok: false;
      state: 'CAMERA_PERMISSION_REQUIRED' | 'CAMERA_UNAVAILABLE';
      reason: string;
    };

export function createUnavailableLiveSignals(
  state: VitalGardenLiveSignals['state'] = 'NOT_INITIALIZED'
): VitalGardenLiveSignals {
  return {
    state,
    mode: 'live',
    processingStatus: null,
    processingStatusLabel: 'Uninitialized',
    validation: null,
    pulseRate: {
      value: null,
      unit: 'BPM',
      confidence: null,
      stable: null,
      timestampUs: null,
      status: 'unavailable',
      origin: 'unavailable',
    },
    breathingRate: {
      value: null,
      unit: 'RPM',
      confidence: null,
      stable: null,
      timestampUs: null,
      status: 'unavailable',
      origin: 'unavailable',
    },
    breathingAmplitude: {
      value: null,
      unit: 'rel',
      confidence: null,
      stable: null,
      timestampUs: null,
      status: 'unavailable',
      origin: 'unavailable',
    },
    breathingPhaseValue: {
      value: null,
      unit: 'norm',
      confidence: null,
      stable: null,
      timestampUs: null,
      status: 'unavailable',
      origin: 'unavailable',
    },
    hrv: {
      rmssdMs: null,
      sdnnMs: null,
      meanNnMs: null,
      confidence: null,
      stable: null,
      timestampUs: null,
      status: 'unavailable',
      origin: 'unavailable',
    },
    expression: {
      dominantLabel: null,
      confidence: null,
      stable: null,
      timestampUs: null,
      status: 'unavailable',
      origin: 'unavailable',
    },
    signalTypesAvailable: [],
    signalQualityStatus: 'unavailable',
    lastUpdatedIso: new Date().toISOString(),
    sdkError: null,
  };
}

/**
 * Generates explicit, smooth Demo Simulation data flagged as origin: 'demo_simulated'.
 * Cannot produce live_verified metrics or 'live' session evidence.
 */
export function buildDemoSimulationSignals(elapsedSeconds: number): VitalGardenLiveSignals {
  const breathingWave = Math.sin(elapsedSeconds * ((2 * Math.PI) / 4.5)); // gentle ~13.3 RPM cadence
  const simulatedRpm = Math.round((12.8 + Math.sin(elapsedSeconds * 0.12) * 0.8) * 10) / 10;
  const simulatedBpm = Math.round((68 + Math.sin(elapsedSeconds * 0.18) * 2.4) * 10) / 10;
  const simulatedHrv = Math.round((54 + Math.cos(elapsedSeconds * 0.14) * 3.5) * 10) / 10;
  const nowUs = Math.round(elapsedSeconds * 1_000_000);

  return {
    state: 'DEMO_MODE',
    mode: 'demo',
    processingStatus: 3,
    processingStatusLabel: 'Demo Simulation (No Camera / No SDK)',
    validation: {
      code: 0,
      label: 'DEMO_SIMULATED',
      hint: 'Simulated walkthrough signal. Not live SmartSpectra measurements.',
      timestampUs: nowUs,
    },
    pulseRate: {
      value: simulatedBpm,
      unit: 'BPM',
      confidence: null,
      stable: null,
      timestampUs: nowUs,
      status: 'demo_simulated',
      origin: 'demo_simulated',
    },
    breathingRate: {
      value: simulatedRpm,
      unit: 'RPM',
      confidence: null,
      stable: null,
      timestampUs: nowUs,
      status: 'demo_simulated',
      origin: 'demo_simulated',
    },
    breathingAmplitude: {
      value: Math.round((0.58 + 0.15 * Math.sin(elapsedSeconds * 0.25)) * 100) / 100,
      unit: 'rel',
      confidence: null,
      stable: null,
      timestampUs: nowUs,
      status: 'demo_simulated',
      origin: 'demo_simulated',
    },
    breathingPhaseValue: {
      value: Math.round(((breathingWave + 1) / 2) * 1000) / 1000,
      unit: 'norm',
      confidence: null,
      stable: null,
      timestampUs: nowUs,
      status: 'demo_simulated',
      origin: 'demo_simulated',
    },
    hrv: {
      rmssdMs: simulatedHrv,
      sdnnMs: Math.round((simulatedHrv + 8.2) * 10) / 10,
      meanNnMs: Math.round((60000 / simulatedBpm) * 10) / 10,
      confidence: null,
      stable: null,
      timestampUs: nowUs,
      status: 'demo_simulated',
      origin: 'demo_simulated',
    },
    expression: {
      dominantLabel: 'Calm (Simulated)',
      confidence: null,
      stable: null,
      timestampUs: nowUs,
      status: 'demo_simulated',
      origin: 'demo_simulated',
    },
    signalTypesAvailable: ['pulseRate', 'breathingRate', 'breathingAmplitude', 'hrv', 'expression'],
    signalQualityStatus: 'demo_simulated',
    lastUpdatedIso: new Date().toISOString(),
    sdkError: null,
  };
}

let cachedTokenProvider: (() => Promise<string | null>) | null = null;

async function buildVitalGardenHeaders(
  sessionToken?: string | null,
  contentType = 'application/json'
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': contentType };
  if (sessionToken) {
    headers['X-VitalGarden-Session-Token'] = sessionToken;
  }
  if (typeof window === 'undefined') return headers;
  try {
    if (!cachedTokenProvider) {
      const mod = await import('./firebase');
      cachedTokenProvider = mod.getFirebaseIdToken;
    }
    const token = await cachedTokenProvider();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Guest sandbox mode (no Firebase user signed in)
  }
  return headers;
}

export class VitalGardenClientService {
  public static async getSdkReadiness(): Promise<VitalGardenSdkReadiness> {
    try {
      const res = await fetch('/api/vitalgarden/status');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as VitalGardenSdkReadiness;
    } catch (err: any) {
      return {
        appVersion: VITALGARDEN_APP_VERSION,
        sdkInstalled: false,
        sdkVersion: 'unknown',
        nativePlatform: 'unknown',
        nodeVersion: 'unknown',
        runtimeSupported: false,
        hasApiKey: false,
        credentialVarName: 'PRESAGE_API_KEY',
        authVerified: false,
        sdkReadyForLive: false,
        state: 'SDK_UNAVAILABLE',
        telemetryOptOutSupported: true,
        activeSessionId: null,
        requestedMetrics: [],
        aiReflectionConfigured: false,
        diagnosticMessage: err?.message || 'Unable to reach VitalGarden backend status endpoint.',
      };
    }
  }

  public static async startLiveSdkSession(options: {
    telemetryEnabled: boolean;
    consentGranted: boolean;
    consentVersion: string;
  }): Promise<{
    ok: boolean;
    sessionId?: string;
    sessionToken?: string;
    state: VitalGardenLiveSignals['state'];
    diagnosticMessage: string;
  }> {
    try {
      const res = await fetch('/api/vitalgarden/session/start', {
        method: 'POST',
        headers: await buildVitalGardenHeaders(),
        body: JSON.stringify({
          telemetryEnabled: options.telemetryEnabled,
          consentGranted: options.consentGranted,
          consentVersion: options.consentVersion,
        }),
      });
      const json = await res.json();
      return {
        ok: Boolean(json?.ok),
        sessionId: json?.sessionId,
        sessionToken: json?.sessionToken,
        state: json?.state || (res.ok ? 'SIGNAL_ACQUIRING' : 'SDK_UNAVAILABLE'),
        diagnosticMessage: json?.diagnosticMessage || json?.error || 'Unable to start SmartSpectra session.',
      };
    } catch (err: any) {
      return {
        ok: false,
        state: 'ERROR',
        diagnosticMessage: err?.message || 'Network error starting SmartSpectra session.',
      };
    }
  }

  public static extractRgbBytesFromVideo(
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
    targetWidth = 192,
    explicitHeight?: number
  ): { rgb: Uint8Array; width: number; height: number; stride: number } | null {
    if (
      video.readyState < 2 ||
      video.paused ||
      video.ended ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return null;
    }

    const rawHeight =
      explicitHeight ||
      Math.round((video.videoHeight / Math.max(1, video.videoWidth)) * targetWidth);
    // Keep even integer dimensions bounded to safe SmartSpectra frame ceiling
    const width = Math.max(160, Math.min(640, targetWidth - (targetWidth % 2)));
    const height = Math.max(120, Math.min(480, rawHeight - (rawHeight % 2)));

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    const rgba = imgData.data;
    const rgb = new Uint8Array(width * height * 3);
    let j = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      rgb[j++] = rgba[i];
      rgb[j++] = rgba[i + 1];
      rgb[j++] = rgba[i + 2];
    }

    return {
      rgb,
      width,
      height,
      stride: width * 3,
    };
  }

  public static extractRgbBase64FromVideo(
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
    targetWidth = 320,
    explicitHeight?: number
  ): { frameBase64: string; width: number; height: number; stride: number } | null {
    const raw = VitalGardenClientService.extractRgbBytesFromVideo(
      video,
      canvas,
      targetWidth,
      explicitHeight
    );
    if (!raw) return null;
    const { rgb, width, height, stride } = raw;

    // Encode in chunks to prevent stack overflow on larger frames
    let binary = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < rgb.length; offset += chunkSize) {
      binary += String.fromCharCode(...rgb.subarray(offset, offset + chunkSize));
    }

    return {
      frameBase64: btoa(binary),
      width,
      height,
      stride,
    };
  }

  public static async sendLiveFrame(params: {
    sessionId: string;
    sessionToken?: string | null;
    frameBase64: string;
    width: number;
    height: number;
    stride: number;
    timestampUs: number;
  }): Promise<{ accepted: boolean; signals: VitalGardenLiveSignals; errorMessage?: string }> {
    try {
      const res = await fetch('/api/vitalgarden/session/frame', {
        method: 'POST',
        headers: await buildVitalGardenHeaders(params.sessionToken),
        body: JSON.stringify({
          sessionId: params.sessionId,
          frameBase64: params.frameBase64,
          width: params.width,
          height: params.height,
          stride: params.stride,
          timestampUs: params.timestampUs,
        }),
      });
      const json = await res.json();
      if (json?.signals) {
        return json;
      }
      const errSignals = createUnavailableLiveSignals('ERROR');
      errSignals.sdkError = {
        code: -1,
        label: 'HTTP_ERROR',
        category: mapSmartSpectraErrorCategory(null, res.status >= 500 ? 'kServerError' : 'NETWORK_ERROR'),
        message: json?.errorMessage || json?.error || `HTTP ${res.status}`,
        retryable: res.status >= 500 || res.status === 429,
      };
      return { accepted: false, signals: errSignals, errorMessage: errSignals.sdkError.message };
    } catch (err: any) {
      const errSignals = createUnavailableLiveSignals('ERROR');
      errSignals.sdkError = {
        code: 5,
        label: 'NETWORK_ERROR',
        category: 'NETWORK_ERROR',
        message: err?.message || 'Failed to send frame to VitalGarden server.',
        retryable: true,
      };
      return { accepted: false, signals: errSignals, errorMessage: errSignals.sdkError.message };
    }
  }

  public static async sendLiveFrameBatch(params: {
    sessionId: string;
    sessionToken?: string | null;
    frames: Array<{
      frameBase64: string;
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
    httpStatus: number;
    signals: VitalGardenLiveSignals;
    errorMessage?: string;
  }> {
    try {
      const res = await fetch('/api/vitalgarden/session/frames', {
        method: 'POST',
        headers: await buildVitalGardenHeaders(params.sessionToken),
        body: JSON.stringify({
          sessionId: params.sessionId,
          frames: params.frames,
        }),
      });
      const json = await res.json();
      if (json?.signals) {
        return {
          accepted: Boolean(json.accepted),
          acceptedCount: Number(json.acceptedCount ?? (json.accepted ? params.frames.length : 0)),
          droppedCount: Number(json.droppedCount ?? 0),
          rejectedCount: Number(json.rejectedCount ?? 0),
          httpStatus: res.status,
          signals: json.signals as VitalGardenLiveSignals,
          ...(json.errorMessage ? { errorMessage: String(json.errorMessage) } : {}),
        };
      }
      const errSignals = createUnavailableLiveSignals(res.status === 401 ? 'AUTHENTICATION_FAILED' : 'ERROR');
      errSignals.sdkError = {
        code: res.status === 429 || res.status >= 500 ? 5 : -1,
        label: res.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR',
        category: 'NETWORK_ERROR',
        message: json?.errorMessage || json?.error || `HTTP ${res.status}`,
        retryable: res.status >= 500 || res.status === 429,
      };
      return {
        accepted: false,
        acceptedCount: 0,
        droppedCount: 0,
        rejectedCount: params.frames.length,
        httpStatus: res.status,
        signals: errSignals,
        errorMessage: errSignals.sdkError.message,
      };
    } catch (err: any) {
      const errSignals = createUnavailableLiveSignals('ERROR');
      errSignals.sdkError = {
        code: 5,
        label: 'NETWORK_ERROR',
        category: 'NETWORK_ERROR',
        message: err?.message || 'Failed to upload frame batch to VitalGarden server.',
        retryable: true,
      };
      return {
        accepted: false,
        acceptedCount: 0,
        droppedCount: 0,
        rejectedCount: params.frames.length,
        httpStatus: 0,
        signals: errSignals,
        errorMessage: errSignals.sdkError.message,
      };
    }
  }

  public static encodeBinaryFrameBatch(
    frames: Array<{
      rgb: Uint8Array;
      width: number;
      height: number;
      stride: number;
      timestampUs: number;
    }>
  ): ArrayBuffer {
    let totalBytes = 8;
    for (const f of frames) {
      totalBytes += 20 + f.rgb.byteLength;
    }
    const buf = new ArrayBuffer(totalBytes);
    const view = new DataView(buf);
    const u8 = new Uint8Array(buf);
    // Magic 'VGF1'
    u8[0] = 0x56;
    u8[1] = 0x47;
    u8[2] = 0x46;
    u8[3] = 0x31;
    view.setUint16(4, frames.length, true);
    view.setUint16(6, 0, true);

    let offset = 8;
    for (const f of frames) {
      view.setUint16(offset, f.width, true);
      view.setUint16(offset + 2, f.height, true);
      view.setUint32(offset + 4, f.stride, true);
      view.setFloat64(offset + 8, f.timestampUs, true);
      view.setUint32(offset + 16, f.rgb.byteLength, true);
      offset += 20;
      u8.set(f.rgb, offset);
      offset += f.rgb.byteLength;
    }
    return buf;
  }

  public static async sendLiveFrameBinaryBatch(params: {
    sessionId: string;
    sessionToken?: string | null;
    frames: Array<{
      rgb: Uint8Array;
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
    httpStatus: number;
    signals: VitalGardenLiveSignals;
    errorMessage?: string;
  }> {
    try {
      const headers = await buildVitalGardenHeaders(
        params.sessionToken,
        'application/octet-stream'
      );
      headers['X-VitalGarden-Session-Id'] = params.sessionId;
      const body = VitalGardenClientService.encodeBinaryFrameBatch(params.frames);
      const res = await fetch('/api/vitalgarden/session/frames-bin', {
        method: 'POST',
        headers,
        body,
      });
      const json = await res.json();
      if (json?.signals) {
        return {
          accepted: Boolean(json.accepted),
          acceptedCount: Number(json.acceptedCount ?? (json.accepted ? params.frames.length : 0)),
          droppedCount: Number(json.droppedCount ?? 0),
          rejectedCount: Number(json.rejectedCount ?? 0),
          httpStatus: res.status,
          signals: json.signals as VitalGardenLiveSignals,
          ...(json.errorMessage ? { errorMessage: String(json.errorMessage) } : {}),
        };
      }
      const errSignals = createUnavailableLiveSignals(res.status === 401 ? 'AUTHENTICATION_FAILED' : 'ERROR');
      errSignals.sdkError = {
        code: res.status === 429 || res.status >= 500 ? 5 : -1,
        label: res.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR',
        category: 'NETWORK_ERROR',
        message: json?.errorMessage || json?.error || `HTTP ${res.status}`,
        retryable: res.status >= 500 || res.status === 429,
      };
      return {
        accepted: false,
        acceptedCount: 0,
        droppedCount: 0,
        rejectedCount: params.frames.length,
        httpStatus: res.status,
        signals: errSignals,
        errorMessage: errSignals.sdkError.message,
      };
    } catch (err: any) {
      const errSignals = createUnavailableLiveSignals('ERROR');
      errSignals.sdkError = {
        code: 5,
        label: 'NETWORK_ERROR',
        category: 'NETWORK_ERROR',
        message: err?.message || 'Failed to upload binary frame batch to VitalGarden server.',
        retryable: true,
      };
      return {
        accepted: false,
        acceptedCount: 0,
        droppedCount: 0,
        rejectedCount: params.frames.length,
        httpStatus: 0,
        signals: errSignals,
        errorMessage: errSignals.sdkError.message,
      };
    }
  }

  public static async stopLiveSdkSession(
    sessionId?: string | null,
    sessionToken?: string | null,
    consentWithdrawn = false
  ): Promise<void> {
    try {
      await fetch('/api/vitalgarden/session/stop', {
        method: 'POST',
        headers: await buildVitalGardenHeaders(sessionToken),
        body: JSON.stringify({
          sessionId: sessionId || undefined,
          consentWithdrawn,
        }),
      });
    } catch {
      // Best-effort cleanup
    }
  }

  public static async revokeConsentOnServer(): Promise<void> {
    try {
      await fetch('/api/vitalgarden/consent/revoke', {
        method: 'POST',
        headers: await buildVitalGardenHeaders(),
        body: JSON.stringify({ consentWithdrawn: true }),
      });
    } catch {
      // Best-effort server-side session termination
    }
  }

  public static async requestCameraStream(): Promise<CameraAcquisitionResult> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      return {
        ok: false,
        state: 'CAMERA_UNAVAILABLE',
        reason: 'Browser camera API (navigator.mediaDevices.getUserMedia) is unavailable.',
      };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      });
      return { ok: true, stream };
    } catch (err: any) {
      const name = String(err?.name || '');
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        return {
          ok: false,
          state: 'CAMERA_PERMISSION_REQUIRED',
          reason:
            'Camera permission was denied or blocked by the browser. Allow camera access in site permissions to start live sensing, or use the Camera-Free Mindfulness Studio.',
        };
      }
      if (name === 'NotReadableError' || name === 'AbortError' || name === 'TrackStartError') {
        return {
          ok: false,
          state: 'CAMERA_UNAVAILABLE',
          reason:
            'Camera hardware is currently busy or in use by another application or browser tab. Close the other camera stream and retry, or switch to Camera-Free Mindfulness Studio.',
        };
      }
      if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        return {
          ok: false,
          state: 'CAMERA_UNAVAILABLE',
          reason:
            'No accessible camera device matching video capture requirements was detected.',
        };
      }
      return {
        ok: false,
        state: 'CAMERA_UNAVAILABLE',
        reason: err?.message || 'No accessible camera device was detected.',
      };
    }
  }

  public static stopMediaStream(
    stream: MediaStream | null | undefined,
    videoEl?: HTMLVideoElement | null
  ): void {
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
    }
    if (videoEl) {
      try {
        videoEl.pause();
        videoEl.srcObject = null;
      } catch {
        // ignore
      }
    }
  }

  public static async requestOptInReflection(params: {
    aiReflectionOptIn: boolean;
    sessionMode: VitalGardenSessionMode;
    durationSeconds: number;
    seedLabel: string;
    zoneLabel: string;
    userReflectionNote?: string;
  }): Promise<{ ok: boolean; data?: VitalGardenOptInReflection; error?: string }> {
    if (params.aiReflectionOptIn !== true) {
      return {
        ok: false,
        error: 'Optional AI reflection is disabled in your privacy settings.',
      };
    }
    try {
      const res = await fetch('/api/vitalgarden/reflection', {
        method: 'POST',
        headers: await buildVitalGardenHeaders(),
        body: JSON.stringify(params),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json?.error || `HTTP ${res.status}` };
      }
      return { ok: true, data: json as VitalGardenOptInReflection };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to generate reflection.' };
    }
  }
}

export function getSeedDisplayName(seedId: GardenSeedType): string {
  switch (seedId) {
    case 'sage_sapling':
      return 'Silver Sage Sapling';
    case 'moon_lotus':
      return 'Moonlight Pond Lotus';
    case 'sun_fern':
      return 'Golden Maidenhair Fern';
    case 'starlight_orchid':
      return 'Starlight Cloud Orchid';
    case 'cedar_ancient':
      return 'Elder Sanctuary Cedar';
  }
}

export function getZoneDisplayName(zoneId: GardenZoneId): string {
  switch (zoneId) {
    case 'dewdrop_clearing':
      return 'Dewdrop Clearing';
    case 'whispering_stream':
      return 'Whispering Stream';
    case 'lantern_meadow':
      return 'Lantern Meadow';
    case 'canopy_sanctuary':
      return 'Canopy Sanctuary';
  }
}
