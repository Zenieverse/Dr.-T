# Presage VitalGarden — Privacy, Consent, Retention & Security Review (`v2.0.0-r2`)

**Consent Version:** `vg-consent-2026-r2-v2`  
**App Version:** `2.0.0-r2`  
**Regulatory Scope Notice:** Presage VitalGarden is a non-medical, non-diagnostic wellness sanctuary. It is not a medical device and makes zero clinical or diagnostic claims.

---

## 1. Explicit Camera Consent Gate & Mandatory Disclosures

Before `navigator.mediaDevices.getUserMedia` or `/api/vitalgarden/session/start` is ever called:

1. `VitalGardenSession` verifies `consent.cameraConsentGranted === true`.
2. Server `startSession` independently enforces `consentGranted === true` (`HTTP 403 CONSENT_REQUIRED`).
3. `VitalGardenConsent` presents plain-language disclosures covering all eight privacy boundaries:
   - **SDK Telemetry Default vs. App Override:** Although upstream `@smartspectra/node-sdk` v3.4.0 defaults `enableTelemetry` to `true` (`disable_telemetry = 0`) if omitted, **VitalGarden explicitly sets `enableTelemetry: false` (OFF by default)** in client defaults, `/api/vitalgarden/session/start`, and `VitalGardenServerService.startSession()`.
   - **Explicit User Opt-In / Opt-Out:** Users can toggle `SmartSpectra Aggregate SDK Telemetry` (`enableTelemetry`) ON or back OFF in both **Consent Gate** and **Privacy & Access Settings** before starting live sessions.
   - **Camera Frame Format & Metrics Processed:** Browser `<video>` frames are downsampled in volatile RAM to `240×180` packed `RGB24` frames (server hard cap `<= 1280×960`). On Linux hosts without a Vulkan ICD, only CPU breathing metrics (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) are requested; pulse, HRV, and expressions run only on Vulkan-capable GPU/macOS/Windows runtimes and expire after 6 seconds without fresh packets.
   - **Local vs. Firestore Storage & Retention:** Zero raw video frames are ever saved anywhere. Only minimal participation summaries (session ID, timestamps, duration, mode, signal availability, garden unlocks) and consent/goal preferences are saved in browser `localStorage` (guest mode) or private UID-scoped Firestore (`/vitalgarden_consents/{userId}`, `/vitalgarden_sessions/{sessionId}`) and automatically pruned after `7`, `30` (default), or `90` days (or `Manual Only`).
   - **Presage Upstream API & Third-Party Log Limits:** Live sensing authenticates server-side via `PRESAGE_API_KEY` and communicates with Presage Technologies APIs during active processing. Any upstream server logs or opted-in SDK telemetry are governed by Presage Technologies policies and **cannot be remotely deleted by VitalGarden**.
   - **Immediate Consent Withdrawal:** Clicking **Withdraw Consent** immediately halts capture, stops all browser `MediaStreamTrack`s (camera indicator light turns off), tears down the native server SDK via `POST /api/vitalgarden/consent/revoke` (`stopAsync()` + `destroy()`), blocks subsequent frames (`HTTP 403 CONSENT_REQUIRED`), and disables AI opt-in.
   - **Local & Cloud Deletion Controls:** Individual session deletion, full **Delete All VitalGarden Sessions** (`localStorage` + Firestore), and JSON export are available in **History** and **Privacy & Access Settings**.
   - **AI Reflection Default OFF:** Optional post-session Gemini reflections (`gemini-4-hydrogen`) default to `aiReflectionOptIn: false`, are gated by `HTTP 403` on `/api/vitalgarden/reflection`, and never receive raw frames or physiological numbers.

---

## 2. Granular Privacy Controls & Defaults

| Control | Default | Behavior |
| --- | --- | --- |
| Camera Sensing (`cameraConsentGranted`) | `false` | Required client- and server-side before camera capture or SDK start. |
| SmartSpectra Aggregate Telemetry (`telemetryEnabled`) | `false` (OFF by default; explicit opt-in) | Explicitly passes `enableTelemetry: false` to `new SmartSpectraSDK({ ... })` unless user opts in (`true`), overriding the SDK constructor's built-in `true` default. |
| Optional AI Journal Reflection (`aiReflectionOptIn`) | `false` (strictly OFF) | `POST /api/vitalgarden/reflection` enforces `HTTP 403` unless opted in; summary context only. |
| History Retention Window (`retentionDays`) | `30` days (`0 \| 7 \| 30 \| 90`) | `applyRetentionPolicy` prunes expired summaries on load and update; `0` preserves until manual deletion. |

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
