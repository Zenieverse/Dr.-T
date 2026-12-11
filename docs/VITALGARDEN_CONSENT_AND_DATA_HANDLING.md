# Presage VitalGarden — Privacy, Consent, Retention & Security Review

**Consent Version:** `vg-consent-2026-r2-v2`  
**App Version:** `2.0.0-r2`  
**Regulatory Scope Notice:** Presage VitalGarden is a non-medical, non-diagnostic wellness sanctuary. It has NOT undergone FDA/CE/HIPAA medical device certification and makes zero diagnostic or clinical efficacy claims.

---

## 1. Explicit Camera Consent Gate & Disclosures

Before `navigator.mediaDevices.getUserMedia` is ever called:

1. `VitalGardenSession` verifies `consent.cameraConsentGranted === true`.
2. If not granted, live capture fails closed (`CONSENT_REQUIRED`) and `VitalGardenConsent` presents six plain-language disclosures covering:
   - Purpose of camera sensing + camera-free Mindfulness Studio alternative.
   - Exact physiological measurements that may be produced (`pulseRate`, `breathingRate`, `breathingAmplitude`, `hrv`, `expression`) with timestamps and confidence indicators.
   - In-memory frame processing and zero disk/database frame storage.
   - Zero unauthorized sharing and default-OFF opt-in AI reflections.
   - Configurable data retention schedule (`7`, `30`, `90` days, or `Manual Only`) and single/bulk deletion.
   - Non-diagnostic wellness disclaimer.
3. Live camera activation proceeds only after explicit user acknowledgment (`Grant Camera Consent`).

---

## 2. Granular Privacy Controls & Defaults

| Control | Default | Behavior |
| --- | --- | --- |
| Camera Sensing (`cameraConsentGranted`) | `false` | Required before any browser camera request or live SDK session start. |
| SmartSpectra Aggregate Telemetry (`telemetryEnabled`) | `true` (user-toggleable OFF) | Passed directly as `enableTelemetry` to `new SmartSpectraSDK({ ... })`. |
| Optional AI Journal Reflection (`aiReflectionOptIn`) | `false` (strictly OFF by default) | Server route `POST /api/vitalgarden/reflection` enforces HTTP `403` whenever `aiReflectionOptIn !== true` and attaches an explicit AI-generated notice. |
| History Retention Window (`retentionDays`) | `30` days (`0 | 7 | 30 | 90`) | `VitalGardenSessionService.applyRetentionPolicy` automatically deletes expired summaries on load and retention updates. |

---

## 3. Zero Raw Video Persistence & Frame Lifecycle

- **Browser:** Sampled 320×240 frames are packed into RGB bytes in memory, base64-encoded for `POST /api/vitalgarden/session/frame`, and discarded immediately after dispatch. Zero frames are written to `localStorage`, IndexedDB, or Blob storage.
- **Server (`VitalGardenServerService`):** Decodes `Buffer.from(frameBase64, 'base64')` in RAM, validates monotonic `timestampUs` and `stride >= width * 3` (`width <= 1280`, `height <= 960`), passes the buffer to `sdk.sendFrame(...)`, and keeps no copy.
- **Immediate Cleanup:** Clicking **Pause**, **Stop Session**, navigating away (component unmount), or **Withdraw Consent** halts timers, stops all `MediaStreamTrack` objects, resets `video.srcObject = null`, and invokes `sdk.stopAsync()` + `sdk.destroy()`.

---

## 4. Endpoint Security, Input Validation & Secret Redaction

- **Rate Limiting (`server.impl.ts`):** Every `/api/vitalgarden/*` endpoint enforces per-IP sliding-window rate limits via `checkRateLimit` (`120/min` status, `30/min` start, `600/min` frame, `60/min` stop, `20/min` reflection), returning HTTP `429` cleanly when exceeded.
- **Payload Bounds:** Frame requests enforce string length (`<= 6,000,000` chars), integer dimensions (`1..1280 x 1..960`), valid stride (`>= width * 3`), and finite positive `timestampUs`.
- **Secret Hygiene:** `PRESAGE_API_KEY` is read exclusively from `process.env` on the server, never serialized to responses, and `sanitizeDiagnosticText()` scrubs any API key fragments or `Bearer` tokens from SDK error strings before returning JSON or logging.
- **Firestore Rules (`firestore.rules`):** Owner-only reads/writes (`request.auth.uid == resource.data.userId`), strict allowed keys (`isValidVitalGardenSessionDoc`, `isValidVitalGardenConsentDoc`), `sessionMode in ['live', 'demo', 'mindfulness']`, and `retentionDays in [0, 7, 30, 90]`.

---

## 5. Strict Separation of Live, Mindfulness & Demo Data

- `live` sessions use real SmartSpectra packets (`origin: 'live_sdk'`) and are required for `Live Signal Witness`.
- `mindfulness` sessions run completely camera-free without optical signals or API keys.
- `demo` sessions use `DEMO_MODE` synthetic curves (`origin: 'demo_simulated'`) and display a permanent amber banner: `DEMO MODE — SIMULATED DATA — NOT LIVE PRESAGE MEASUREMENTS`.
