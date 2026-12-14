# Presage VitalGarden — System Architecture (`v2.0.0-r2`)

## 1. End-to-End Architecture

```
Browser (React 18 + Tailwind + Vite)
 ├── VitalGardenApp (sub-views: home | session | mindfulness | achievements | history | consent | settings | help)
 ├── VitalGardenConsent (explicit camera consent gate v2, enableTelemetry opt-out, aiReflectionOptIn OFF, retentionDays)
 ├── VitalGardenSession (camera lifecycle, visibilitychange auto-pause, Pause/Resume, Withdraw Consent, Stop cleanup)
 │     ├── navigator.mediaDevices.getUserMedia({ video: 640x480@30fps, audio: false }) [Live Mode only]
 │     └── Offscreen canvas 320x240 RGBA -> packed RGB Uint8Array -> base64 -> POST /api/vitalgarden/session/frame
 ├── VitalGardenMindfulness (camera-free 1m/3m/5m guided breathing programs + 4-6 pacer)
 ├── VitalGardenScene (living SVG tree, canopy breathing, pond ripples, 4 zones, 4 weather layers, Pause & Stop HUD)
 └── VitalGardenClientService / VitalGardenPrivacyService / VitalGardenSessionService
       │
       ▼ HTTPS / REST (isolated /api/vitalgarden/*, Bearer + X-VitalGarden-Session-Token, rate limiting + payload bounds)
Express 5 Backend (server.impl.ts)
 ├── GET  /api/vitalgarden/status         -> VitalGardenServerService.getReadinessStatus()
 ├── POST /api/vitalgarden/session/start  -> VitalGardenServerService.startSession({ telemetryEnabled, consentGranted, ownerScope })
 ├── POST /api/vitalgarden/session/frame  -> VitalGardenServerService.processFrame(...) [<=1280x960, <=4MB b64, 6s stale expiry]
 ├── POST /api/vitalgarden/session/stop   -> VitalGardenServerService.stopSession(sessionId, auth)
 ├── POST /api/vitalgarden/consent/revoke -> VitalGardenServerService.revokeConsentForOwner(ownerScope)
 └── POST /api/vitalgarden/reflection     -> VitalGardenServerService.generateOptInReflection(...) [HTTP 403 if opted out]
       │
       ▼ Pure-FFI C ABI (koffi)
@smartspectra/node-sdk v3.4.0
 ├── SmartSpectraSDK({ apiKey, requestedMetrics, enableAccumulatedOutput: false, enableTelemetry, logLevel })
 ├── useCustomInput(FrameTransform.kNone) + sendFrame(rgbBuffer, 320, 240, 960, PixelFormat.kRGB, timestampUs)
 ├── Events: processingStatus, validationStatus, metrics (Buffer -> decodeMetrics), error (with key redaction)
 └── Cleanup: stopAsync() + destroy()
       │
       ▼ Minimal Persistence (metadata only, zero video frames, configurable retentionDays)
Firebase Firestore (firestore.rules + firebase-blueprint.json) / Guest localStorage fallback
 ├── /vitalgarden_sessions/{sessionId}  (owner-isolated, immutable userId / createdAt / sessionMode)
 └── /vitalgarden_consents/{userId}     (owner-isolated consent, retentionDays, & opt-in governance)
```

---

## 2. Granular 19-State Signal & Readiness Model (`VitalGardenSignalState`)

Defined in `src/types/vitalGarden.ts` and surfaced in `VitalGardenLiveSignalsPanel`:

| State | Meaning & UI Behavior |
| --- | --- |
| `NOT_INITIALIZED` | Initial standby state before a session starts. |
| `SDK_NOT_INSTALLED` | `@smartspectra/node-sdk` could not be resolved on server (`MODULE_NOT_FOUND`). |
| `RUNTIME_UNSUPPORTED` | Server Node.js `< 20` or unsupported OS/CPU platform for prebuilt binaries. |
| `CREDENTIAL_NOT_CONFIGURED` | Native runtime loads cleanly, but `PRESAGE_API_KEY` env/secret is unset on server; fails closed without fabricating metrics. |
| `AUTHENTICATION_FAILED` | SmartSpectra reported `kAuthenticationFailed` (`code=2`) or `kCreditExhausted` (`code=4`). |
| `SDK_UNAVAILABLE` | Native FFI library or SDK configuration failed (`kConfigurationFailed`). |
| `CONSENT_REQUIRED` | User selected Live Mode without active `cameraConsentGranted`; blocks `getUserMedia`. |
| `CAMERA_PERMISSION_REQUIRED` | Browser denied/blocked camera permission; offers Retry or Camera-Free Mindfulness Studio. |
| `CAMERA_UNAVAILABLE` | No webcam hardware, track ended mid-session, or camera busy in another app (`NotReadableError`). |
| `SIGNAL_INITIALIZING` | Camera stream acquired and server SmartSpectra session initializing. |
| `SIGNAL_ACQUIRING` | Live RGB frames streaming cleanly; waiting for stable optical signal from SDK. |
| `SIGNAL_QUALITY_INSUFFICIENT` | Framing/lighting validation warning or unstable/low-confidence metric; surfaced honestly with hint. |
| `LIVE_READY` | Native SDK runtime + `PRESAGE_API_KEY` present on server; awaiting live consented session (`authVerified` remains `false` until live metrics arrive). |
| `LIVE_RUNNING` | Active session receiving fresh verified live decoded SmartSpectra metrics within the last 6s (`authVerified: true`). |
| `PAUSED` | User paused active session (or backgrounded tab); frame capture timer & elapsed clock halted. |
| `SIGNAL_UNAVAILABLE` | Session queried without fresh decoded packet values (including stale packets > 6s old). |
| `SESSION_STOPPED` | Stream tracks stopped, interval timers cleared, and `stopAsync()` / `destroy()` invoked on SDK. |
| `DEMO_MODE` | Legacy state reserved for isolated automated unit verification only (excluded from production UI). |
| `ERROR` | Real SDK/FFI error (`kNonMonotonicTimestamp`, `kFrameConversionFailed`, etc.) or network error. |

---

## 3. Protobuf Metrics Mapping (`decodeMetricsToVitalGardenSignals`)

Verified against `@smartspectra/node-sdk/js/messages/generated.d.ts`:

- **`cardio.pulseRate` (`IMeasurementWithConfidence[]`)**: Extracts `value`, `confidence`, `stable`, `timestamp` (`timestampUs`). Marked `live_verified` when `stable === true || confidence >= 40`, else `low_quality`.
- **`cardio.hrv` (`IHrv[]`)**: Extracts `rmssd`, `sdnn`, `meanNn`, `confidence`, `stable`, `timestamp`. Marked `live_verified` when `stable === true || confidence >= 50`, else `low_quality`.
- **`breathing.rate` (`IMeasurementWithConfidence[]`)**: Extracts `value`, `confidence`, `stable`, `timestamp`. Marked `live_verified` when `stable === true || confidence >= 45`, else `low_quality`.
- **`breathing.amplitude` & `breathing.upperTrace` (`IMeasurement[]`)**: Extracts `value`, `stable`, `timestamp`. Because `IMeasurement` has no confidence field in the SDK protobuf schema, `confidence` stays `null`.
- **`face.expression` (`IExpression[]`)**: Selects highest non-unspecified `ExpressionType` score (`1..8`) and records label + `confidence` + `stable` + `timestamp`.

---

## 4. Participation-Only Progression & Personal Goals

Implemented in `evaluateGardenProgression` (`src/services/vitalGardenSessionService.ts`) and `VitalGardenPrivacyService` (`loadUserGoals` / `saveUserGoals`):

- **5 Tree Stages (cumulative seconds tended across `live` and `mindfulness` sessions; demo fixtures strictly excluded):** `First Sprout` (0s), `Young Sapling` (60s), `Grove Crown` (180s), `Blossom Canopy` (360s), `Ancient Sanctuary` (600s).
- **5 Botanical Seeds & 4 Garden Zones:** Unlock strictly by completed session count.
- **Daily Streak & Personal Goals:** Computes UTC `dailyStreakDays` and `todaySeconds`, paired with self-selected `dailyMinutesGoal` and `weeklySessionsGoal`.
- **7 Participation Achievements:** Includes dedicated `Quiet Sanctuary Keeper` (first Mindfulness Studio session) and `Live Signal Witness` (strictly requires at least 1 `live` camera session).
