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
   - Exact physiological measurements that may be produced (`pulseRate`, `breathingRate`, `breathingAmplitude`, `hrv`, `expression`) with timestamps and confidence indicators (expired automatically after 6 seconds if packets stop arriving).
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
- **Immediate Cleanup:** Clicking **Pause**, **Stop Session**, backgrounding the tab (`visibilitychange`), losing the camera track (`ended`), navigating away (component unmount), or **Withdraw Consent** (`POST /api/vitalgarden/consent/revoke`) halts timers, stops all `MediaStreamTrack` objects, resets `video.srcObject = null`, and invokes `sdk.stopAsync()` + `sdk.destroy()`.

---

## 4. Endpoint Security, Input Validation & Secret Redaction

- **Actor & Session Ownership (`server.impl.ts` & `VitalGardenServerService`):** When signed in with Firebase Auth, client requests include `Authorization: Bearer <idToken>`, verified via `verifyFirebaseIdToken` (`RS256`). Consented session start enforces `consentGranted === true` (`403 CONSENT_REQUIRED`), issues a CSPRNG `sessionToken` (`X-VitalGarden-Session-Token`), binds the session to `ownerScope`, enforces automatic 15-minute max lifetime / 3-minute idle expiry + 6-second stale metric expiry, supports instant server-side revocation via `POST /api/vitalgarden/consent/revoke`, and rejects mismatched tokens/owners on `/frame` and `/stop` with HTTP `403`.
- **Rate Limiting & Payload Bounds (`server.impl.ts`):** Every `/api/vitalgarden/*` endpoint enforces sliding-window rate limits per actor/IP (`120/min` status, `30/min` start, `600/min` frame, `60/min` stop, `30/min` revoke, `20/min` reflection), body byte caps (`16 KB` start/reflection, `8 KB` stop/revoke, `5 MB` frame), base64 length (`<= 4,000,000` chars), integer dimensions (`1..1280 x 1..960`), valid stride (`>= width * 3`), and finite positive monotonic `timestampUs`.
- **Secret Hygiene:** `PRESAGE_API_KEY` is read exclusively from `process.env` on the server (with matching quote trimming), never serialized to responses, and `sanitizeDiagnosticText()` scrubs any API key fragments or `Bearer` tokens from SDK error strings before returning JSON or logging.
- **Firestore Rules (`firestore.rules`):** Owner-only reads/writes (`request.auth.uid == resource.data.userId`), strict allowed keys (`isValidVitalGardenSessionDoc`, `isValidVitalGardenConsentDoc`), `sessionMode in ['live', 'mindfulness']` (blocking `'demo'` at the database rules layer), and `retentionDays in [0, 7, 30, 90]`.

---

## 5. Strict Separation of Live & Mindfulness Modes

- `live` sessions use real SmartSpectra packets (`origin: 'live_sdk'`) and never substitute synthetic or stale values if acquisition fails or expires (`> 6s`).
- `mindfulness` sessions run completely camera-free without optical signals or API keys.
- Production UI exposes zero simulator/demo buttons; internal synthetic fixtures exist solely inside isolated automated tests and are blocked from saving, progression, exports, or AI reflections.
