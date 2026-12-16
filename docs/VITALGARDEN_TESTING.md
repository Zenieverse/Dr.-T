# Presage VitalGarden — Testing & Live Verification Guide (`v2.0.0-r2`)

## 1. Automated Verification Suites

Run from the workspace root:

1. **`npm run test:vitalgarden`** (`scripts/test-vitalgarden.ts` — `12/12` groups):
   - **Category A:** App tab isolation (`?tab=vitalgarden` alongside Round One `presagesense`), Mindfulness Studio 1m/3m/5m catalog, UTC streaks, and participation-only unlocks.
   - **Category B:** Consent defaults (`cameraConsentGranted: false`, `telemetryEnabled: false` overriding SDK default `true`, `aiReflectionOptIn: false`, `retentionDays: 30`), Demo write rejection, JSON export, retention pruning, personal goals, and HTTP `403` AI opt-out guard.
   - **Category C:** `@smartspectra/node-sdk` v3.4.0 bindings, Linux/Node compatibility, `CREDENTIAL_NOT_CONFIGURED`, quote trimming, `LIVE_READY`, `AUTHENTICATION_FAILED`, secret redaction, protobuf decoding, 6-second stale expiry, consent revocation, and `stopAsync`/`destroy` cleanup.
   - **Category D:** Production UI simulator exclusion, CPU capability notices (`Breathing sensing is available in CPU mode...`), visibility auto-pause, rate limiting, and Help/Scope transparency.
   - **Category E:** `kInvalidState` recovery, `kStopping`/`kError` guards, serialized Retry, bidirectional Round One / Round Two native-lock isolation, and consent teardown.
   - **Category F:** 13-case end-to-end pipeline diagnostics, ~24–30 FPS `rAF` capture + 10-frame batch checks, `/api/vitalgarden/session/frames` (`1..12` frames) checks, `hasVulkanIcdSupport()` / `resolveVitalGardenMetricsConfig()`, `kProcessingFailed` (`code=8`) teardown, stale callback protection (`this.sdk !== sdk`), and invalid SDK configuration rejection (`kConfigurationFailed`, code `3`).
   - **Category G:** Auth truthfulness across all 4 states (`LIVE_READY`, `SIGNAL_ACQUIRING`, `LIVE_RUNNING` / `SIGNAL_QUALITY_INSUFFICIENT`, `AUTHENTICATION_FAILED`), `hasDecodedMeasurementPayload` gating, non-mutating `peekFreshDecodedMetrics()` stale expiry parity between `/api/vitalgarden/status` and frame batches, `enableTelemetry: false` default + opt-in verification, and recoverable native queue backpressure (`sendFrame() === false`).
2. **`npm run test:presage`** (`scripts/test-presage-sense.ts` — `5/5` tests): Confirms zero Round One regressions.
3. **`npx tsx scripts/test-firestore-security-rules.ts`** (`36/36` rules checks): Verifies owner isolation, schema whitelists, Demo exclusion, and `retentionDays in [0, 7, 30, 90]`.
4. **`npx tsx scripts/test-health-alert.ts`** (`46/46` assertions): Confirms zero Health Alert regressions.
5. **`npx tsc --noEmit` & `npm run build:dev`**: Verifies strict TypeScript compilation and synced Vite (`dist/`) + esbuild (`dist/server.cjs`) + `.next` artifacts. *(Production `npm run build` requires `VITE_RUNTIME_ENV=production` and production `VITE_FIREBASE_*` environment variables.)*

---

## 2. Live Runtime & Physical Hardware Verification

- **Server Status Check:** `GET /api/vitalgarden/status` on port `3000` confirms `sdkInstalled: true`, `sdkVersion: "3.4.0"`, `nativePlatform: "linux-x64"`, `hasApiKey: true`, `state: "LIVE_READY"`, `authVerified: false`, and `requestedMetrics: ["breathing.rate", "breathing.amplitude", "breathing.upperTrace"]` when Linux lacks a Vulkan ICD.
- **Hardware Gate (`NOT YET TESTED`):** Headless Cloud Run / AI Studio containers lack `/dev/video*`, so physical camera capture (`LIVE_RUNNING` with decoded breathing telemetry and `authVerified: true`) **is NOT YET TESTED and must be executed by a human tester on an authenticated browser with a webcam**.

### Physical Browser Acceptance Steps (Development URL)
1. Open Development URL at `/?tab=vitalgarden`.
2. Confirm **Live SmartSpectra SDK Status** shows `LIVE_READY`, `Metrics: breathing.rate, breathing.amplitude, breathing.upperTrace`, and the CPU capability notice.
3. Click **Enter Live Camera Garden** -> confirm **Explicit Consent Gate** blocks camera access until granted -> select retention -> click **Grant Camera Consent**.
4. Approve browser webcam access; center your face and upper chest inside the mirrored preview guide under even front lighting and hold comfortably still for **15–20 seconds**.
5. Confirm:
   - Measured Capture & Transport FPS stabilize around ~24–30 FPS.
   - 12-stage diagnostics advance through `SDK_INPUT_ACCEPTED` -> `SDK_PROCESSING` -> `MEASUREMENT_DECODED` -> `LIVE_RUNNING` (`authVerified: true`).
   - Breathing Rate (RPM) & Amplitude update from real decoded SmartSpectra packets and visibly animate canopy breathing; Pulse Rate, HRV, and Expression stay `—` (`UNAVAILABLE`).
6. Exercise **Pause** / **Resume**, **Withdraw Consent & Revoke Camera** (confirm webcam indicator light turns off immediately), **Stop Session**, **Retry**, Round One <-> Round Two tab switching, and **Mindfulness Studio**.
