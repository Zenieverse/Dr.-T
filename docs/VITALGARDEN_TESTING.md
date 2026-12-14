# Presage VitalGarden — Testing & Live Verification Guide (`v2.0.0-r2`)

## 1. Automated Verification Suites (Sandbox / CI)

Run these suites sequentially from the repository root:

1. **`npm run test:vitalgarden`** (`scripts/test-vitalgarden.ts`)
   - **Category A (Isolation & Progression):** Dr. T `vitalgarden` tab/route integration alongside intact Round One `presagesense` tab, Mindfulness Studio 1m/3m/5m catalog, strict Demo isolation (`demo` runs never increment `completedSessionsCount`, `todaySeconds`, or streaks), daily streak calculation, and participation-only unlocks.
   - **Category B (Privacy, Retention, Export & Goals):** Consent defaults (`cameraConsentGranted: false`, `aiReflectionOptIn: false`, `retentionDays: 30`), telemetry opt-out, consent withdrawal, hard rejection of `sessionMode: 'demo'` writes, JSON archive export (`exportUserData` excluding Demo runs), configurable retention pruning (`applyRetentionPolicy`), personal goals persistence (`loadUserGoals`/`saveUserGoals`), HTTP `403` AI reflection opt-out guard, and single + bulk deletion.
   - **Category C (SDK v3.4.0 & Granular Error States):** Native module loading, runtime compatibility check, `CREDENTIAL_NOT_CONFIGURED` fail-closed readiness & `startSession()` rejection when `PRESAGE_API_KEY` is unset, outer quote normalization on `PRESAGE_API_KEY`, `AUTHENTICATION_FAILED` handling for codes `2` / `4`, API key redaction (`sanitizeDiagnosticText`), protobuf decoding (`LIVE_RUNNING`, `SIGNAL_QUALITY_INSUFFICIENT`, `SIGNAL_UNAVAILABLE`), monotonic `timestampUs` & frame bounds (`<= 1280x960`), stale metric expiry (`> 6s`), `revokeConsentForOwner` active-session termination, and `stopAsync()` / `destroy()` cleanup.
   - **Category D (Production UI & Safety Hardening):** Excludes simulator/demo triggers from production UI components (`VitalGardenHome`, `VitalGardenConsent`, `VitalGardenControls`, `VitalGardenSession`), verifies `visibilitychange` background pause, `LIVE_READY !== isLiveRunning`, `/api/vitalgarden/consent/revoke`, Mindfulness Studio camera-free UX, Pause/Resume & Help views, and rate-limited routes.
2. **`npx tsx scripts/test-firestore-security-rules.ts`**
   - Verifies `TEST 20` on `vitalgarden_sessions` and `vitalgarden_consents` (owner isolation, schema validation, and `retentionDays in [0, 7, 30, 90]`).
3. **`npm run test:presage`** (`scripts/test-presage-sense.ts`)
   - Confirms zero regressions in Round One Presage Sense backend & SDK bindings.
4. **`npx tsx scripts/test-health-alert.ts`**
   - Confirms zero regressions in Health Alert Mini.
5. **`npm run lint` & `npm run build`**
   - Full TypeScript verification (`tsc --noEmit`), Vite frontend bundle, and esbuild server bundle.

---

## 2. Live Server & SmartSpectra Hardware Verification Findings

> **Updated Server Diagnostic Status (`http://localhost:3000`, verified on active restarted server):**
> - `GET /api/vitalgarden/status` confirmed `"sdkInstalled": true`, `"sdkVersion": "3.4.0"`, `"nativePlatform": "linux-x64"`, `"runtimeSupported": true`, `"hasApiKey": true`.
> - Live HTTP route verification on `http://localhost:3000` passed across all hardened endpoints: consented `session/start` (`200` + capability token), unconsented `session/start` (`403 CONSENT_REQUIRED`), missing/mismatched token `session/frame` (`403`), invalid dimensions / >4MB frame (`400`), valid frame submission (`200`), non-monotonic timestamp rejection, `consent/revoke` (`200 stoppedActiveSession: true` + immediate rejection of subsequent frames), clean `session/stop` (`200`), `reflection` opt-out & `demo` mode (`403`), and sequential Round One `POST /api/presage/process-frame` (`200 accepted: true`).
> - **Remaining Hardware Verification:** Real-person webcam capture (`LIVE_RUNNING` decoded telemetry from a physical human face) still requires an interactive webcam-equipped browser session on the Development or Shared Preview URL.

### Prerequisites
- Node.js `>= 20` on `linux-x64`, `linux-arm64`, `darwin-arm64`, or `win32-x64`.
- Active `PRESAGE_API_KEY` configured in server environment secrets (never committed or logged).
- Physical webcam with even, front-facing illumination.

### Live Verification Steps
1. Open `http://localhost:3000/?tab=vitalgarden` (or deployed Cloud Run URL).
2. Confirm `GET /api/vitalgarden/status` returns `"hasApiKey": true`, `"sdkReadyForLive": true`, `"state": "LIVE_READY"`, `"authVerified": false` (until first live metric arrives).
3. Click **Enter Live Camera Garden** -> confirm **Explicit Consent Gate** (`vg-consent-2026-r2-v2`) blocks `getUserMedia` until granted -> pick retention window -> click **Grant Camera Consent**.
4. Approve browser camera access and sit comfortably lit for 15–30 seconds:
   - Confirm transitions: `SIGNAL_INITIALIZING` -> `SIGNAL_ACQUIRING` -> `LIVE_RUNNING`.
   - Confirm `authVerified: true` and real timestamped `live_sdk` pulse BPM, breathing RPM, breathing amplitude/upperTrace, HRV, and expression readings animate the tree, blooms, & pond.
5. Test **Pause** -> confirm clock and frame capture pause (`PAUSED`), then **Resume**.
6. Cover camera briefly to confirm degradation to `SIGNAL_QUALITY_INSUFFICIENT` with validation hint instead of fabricated data.
7. Click **Stop Session** -> verify webcam light turns off immediately (`SESSION_STOPPED`) -> save summary -> verify `sessionMode: "live"` in **History** and verify **Export JSON** downloads sanitized data without any `demo` entries.
