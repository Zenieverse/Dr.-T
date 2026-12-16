# Presage VitalGarden — Privacy, Consent, Retention & Security Review (`v2.0.0-r2`)

**Consent Version:** `vg-consent-2026-r2-v2`  
**App Version:** `2.0.0-r2`  
**Regulatory Scope Notice:** Presage VitalGarden is a non-medical, non-diagnostic wellness sanctuary. It is not a medical device and makes zero clinical or diagnostic claims.

---

## 1. Explicit Camera Consent Gate & Disclosures

Before `navigator.mediaDevices.getUserMedia` or `/api/vitalgarden/session/start` is ever called:

1. `VitalGardenSession` verifies `consent.cameraConsentGranted === true`.
2. Server `startSession` independently enforces `consentGranted === true` (`HTTP 403 CONSENT_REQUIRED`).
3. `VitalGardenConsent` presents plain-language disclosures covering:
   - Purpose of contactless optical sensing + camera-free Mindfulness Studio alternative.
   - Exact metrics supported on the active runtime (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace` on CPU Linux; plus Pulse/HRV/Expressions on Vulkan-enabled hosts) with automatic 6-second stale expiry.
   - In-memory frame processing and third-party Presage cloud API authorization behavior (`telemetryEnabled` toggleable OFF prior to session start).
   - Default-OFF opt-in AI reflections (`HTTP 403` enforced server-side).
   - Configurable data retention (`7`, `30`, `90` days, or `Manual Only`) and single/bulk session deletion.
   - Non-diagnostic wellness disclaimer.

---

## 2. Granular Privacy Controls & Defaults

| Control | Default | Behavior |
| --- | --- | --- |
| Camera Sensing (`cameraConsentGranted`) | `false` | Required client- and server-side before camera capture or SDK start. |
| SmartSpectra Aggregate Telemetry (`telemetryEnabled`) | `true` (user-toggleable OFF) | Passed directly as `enableTelemetry` to `new SmartSpectraSDK({ ... })`. |
| Optional AI Journal Reflection (`aiReflectionOptIn`) | `false` (strictly OFF) | `POST /api/vitalgarden/reflection` enforces `HTTP 403` unless opted in. |
| History Retention Window (`retentionDays`) | `30` days (`0 \| 7 \| 30 \| 90`) | `applyRetentionPolicy` prunes expired summaries on load and update. |

---

## 3. Zero Raw Video Persistence & Frame Lifecycle

- **Browser:** Captures `240×180` frames from a visible mirrored `<video>` element into packed `RGB24` bytes in RAM, sends bounded micro-batches (`<= 10` frames every `150ms`) to `POST /api/vitalgarden/session/frames`, and discards buffers immediately. Zero frames touch `localStorage`, IndexedDB, or Blob storage.
- **Server (`VitalGardenServerService`):** Validates actor ownership, timing-safe session capability token, consent revocation set, monotonic `timestampUs`, integer dimensions (`<= 1280×960`), and `stride >= width * 3`, passes each `Buffer` to `sdk.sendFrame(...)`, and stores zero copies.
- **Immediate Cleanup:** Clicking **Pause**, **Stop Session**, backgrounding the tab (`visibilitychange`), losing the camera track (`ended`), unmounting, or clicking **Withdraw Consent** (`POST /api/vitalgarden/consent/revoke`) stops all browser `MediaStreamTrack` objects, clears timers, and runs `sdk.stopAsync()` + `sdk.destroy()` under the process-global native lock.

---

## 4. Endpoint Security, Input Validation & Secret Redaction

- **Actor & Session Ownership (`server.impl.ts` & `VitalGardenServerService`):** Verifies Firebase `Authorization: Bearer <idToken>` (`RS256`) when authenticated, enforces `X-VitalGarden-Session-Token` via `crypto.timingSafeEqual`, binds sessions to `ownerScope`, enforces 15-minute max lifetime / 3-minute idle expiry / 6-second stale metric expiry, and terminates active sessions immediately on `POST /api/vitalgarden/consent/revoke`.
- **Rate Limits & Byte Caps:** `/api/vitalgarden/session/frames` enforces `8 MB` body cap, `1..12` frames per batch, `<= 4,000,000` chars per base64 frame, and `600 req/60s` sliding-window rate limit per actor.
- **Secret Hygiene:** `PRESAGE_API_KEY` stays strictly server-side; `sanitizeDiagnosticText()` scrubs any key fragments or `Bearer` tokens, and `redactSessionId()` truncates session identifiers in diagnostics and warning logs.
- **Firestore Rules (`firestore.rules`):** Owner-only reads/writes (`request.auth.uid == resource.data.userId`), strict field whitelists, `sessionMode in ['live', 'mindfulness']` (blocking `'demo'`), and `retentionDays in [0, 7, 30, 90]`.
