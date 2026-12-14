# Presage VitalGarden — Round Two DEV Community Submission Draft

> **Submission Readiness Status:** Application code (`v2.0.0-r2`), backend security hardening, Firestore rules (`DeployRules`), stale-signal expiry (`> 6s`), live consent revocation (`POST /api/vitalgarden/consent/revoke`), automated test suites (`9/9` VitalGarden, `36/36` Firestore Rules, `5/5` Presage Sense, `46/46` Health Alert), and documentation are implemented and verified against the running `http://localhost:3000` server (all hardened routes active, `@smartspectra/node-sdk v3.4.0` initialized with `PRESAGE_API_KEY`, Round One `/api/presage/process-frame` unaffected). Before publishing on DEV (`#presagechallenge`) prior to **December 27, 2026 at 11:59 PM PT**, run a physical webcam session (`LIVE_RUNNING`) on the Development URL, sync `feat/presage-vitalgarden-round2` via AI Studio GitHub integration, publish the Shared Preview, and insert live hardware screenshots + recorded demo video URL below.

---

- **Published By:** Individual entrant (18+, Presage SmartSpectra SDK Challenge Round Two: Dec 9 – Dec 27, 2026).
- **Target Categories:**
  - *Best Game or Interactive Experience*
  - *Best Accessibility or Wellbeing Use*
- **Tags:** `#presagechallenge`, `#smartspectra`, `#wellbeing`, `#typescript`

---

## *What I Built*

**Presage VitalGarden** (*Grow Your Living Garden*) is an interactive, privacy-first botanical wellbeing sanctuary built inside Dr. T by Zenieverse (`https://github.com/Zenieverse/Dr.-T`) and powered by **`@smartspectra/node-sdk` (v3.4.0)**.

Rather than framing biometric vitals as a clinical dashboard, VitalGarden connects real-time SmartSpectra contactless sensing—**pulse rate, breathing rate, breathing amplitude/upperTrace, HRV (RMSSD/SDNN), and facial expressions**—with calm environmental animation and accessible camera-free mindfulness:

1. **Living Responsive Sanctuary (`VitalGardenScene`):** Canopy expansion responds to live breathing trace/cadence, pond ripples pulse with verified heart cadence, and users switch across 4 zones, 4 atmospheric layers, Pause/Resume controls, and an optional 4–6 visual breathing pacer.
2. **Camera-Free Mindfulness Studio (`VitalGardenMindfulness`):** Includes 1-minute, 3-minute, and 5-minute guided breathing sessions for users without webcam hardware or when resting camera-free.
3. **Participation-Only Progression & Personal Goals:** Five botanical seeds, five tree stages (`First Sprout` to `Ancient Sanctuary`), wildflowers, daily streaks, and self-chosen daily/weekly minute targets reward showing up—never biometric values.
4. **Honest 19-State SDK & Readiness Diagnostics:** Separates runtime compatibility (`RUNTIME_UNSUPPORTED`), package loading (`SDK_NOT_INSTALLED`), credential status (`CREDENTIAL_NOT_CONFIGURED`), server auth verification (`AUTHENTICATION_FAILED` / `LIVE_READY` / `LIVE_RUNNING`), signal quality (`SIGNAL_QUALITY_INSUFFICIENT`), and `DEMO_MODE`.

---

## *Evolution From Round One*

Dr. T participated in Round One with **Presage Sense** (`PresageSenseModule`) and **Health Alert Mini**. For Round Two, VitalGarden was architected from scratch as an independent product (`?tab=vitalgarden`, `/api/vitalgarden/*`, `vitalgarden_sessions`, `vitalgarden_consents`) while preserving all Round One functionality intact. Round Two upgrades sensor readings into ambient botanical feedback, adds an explicit Consent Gate with configurable retention windows, and introduces the camera-free Mindfulness Studio.

---

## *Links, Repository & Deployment*

- **Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Verified Main Baseline:** `0e268b2520d1eec4828f3056d7e50f3aa93ca65c`
- **Release Branch:** `feat/presage-vitalgarden-round2` *(Pending push via AI Studio GitHub Sync / local git client)*
- **Development URL:** `https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=vitalgarden`
- **Shared Preview URL:** `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=vitalgarden` *(Publish after physical-camera acceptance)*

---

## *Demo Video & Screenshots*

- **Demo Video (2–3 minutes):** `[PENDING PHYSICAL WEBCAM RECORDING — INSERT UNLISTED/PUBLIC DEMO URL]` *(Follow [`docs/VITALGARDEN_DEMO_SCRIPT.md`](./VITALGARDEN_DEMO_SCRIPT.md))*
- **Genuine Live Screenshots (Pending Capture on Authenticated Webcam Browser):**
  1. `01-home.png` — Sanctuary Home & live SDK readiness
  2. `02-consent.png` — Explicit Consent Gate (`vg-consent-2026-r2-v2`) & retention selector
  3. `03-live-camera.png` — Live camera capture (`SIGNAL_ACQUIRING`) & controls
  4. `04-live-measurements.png` — Genuine decoded `LIVE_RUNNING` SmartSpectra metrics
  5. `05-mindfulness-studio.png` — Camera-Free Mindfulness Studio (1m / 3m / 5m)
  6. `06-privacy-and-consent-withdrawal.png` — Privacy Settings & live consent revocation
- **Genuine Live Sensing Evidence:** `[PENDING PHYSICAL HUMAN-CAMERA ACCEPTANCE ON DEVELOPMENT URL — authVerified: true & LIVE_RUNNING TELEMETRY NOT YET CAPTURED]`

---

## *How It Works (SmartSpectra Integration)*

1. **Client Frame Packing (`VitalGardenClientService`):** After explicit camera consent (`vg-consent-2026-r2-v2`), `getUserMedia` samples 320×240 RGB frames in memory (zero client-side PPG math) and sends them to rate-limited `POST /api/vitalgarden/session/frame` with monotonic `timestampUs`.
2. **Server Native FFI Adapter (`VitalGardenServerService`):** Initializes `@smartspectra/node-sdk` (`useCustomInput(FrameTransform.kNone)` + `sendFrame(..., PixelFormat.kRGB, timestampUs)`) using server-side `PRESAGE_API_KEY`, redacting any key fragments in diagnostics.
3. **Protobuf Decoding:** `decodeMetricsToVitalGardenSignals` extracts `cardio.pulseRate`, `cardio.hrv`, `breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`, and `face.expression` with timestamps (`timestampUs`) and strict confidence thresholds.
4. **Camera-Free Mindfulness & Honest Unavailable Recovery:** Whenever no webcam is attached, consent is withdrawn, or metrics expire (`> 6s`), VitalGarden clears live metrics (`—`) and offers **Mindfulness Studio** (`CAMERA-FREE MINDFULNESS STUDIO`) without ever substituting synthetic data in Live Mode.

---

## *Camera Consent, Retention & Data Handling*

- **Consent Before Hardware:** Live camera capture stays blocked (`CONSENT_REQUIRED`) until consent is explicitly granted.
- **Zero Video Frame Storage:** Frames live strictly in RAM for the FFI call.
- **Privacy Defaults & Retention:** `telemetryEnabled` can be opted out prior to session start; `aiReflectionOptIn` is strictly **OFF by default** (HTTP `403` enforced server-side); saved participation metadata obeys user-selected retention (`7`, `30`, `90` days, or `Manual Only`).

---

## *Known Limitations*

- Requires `PRESAGE_API_KEY` configured in server environment variables/secrets for live SmartSpectra measurements.
- Requires Node.js `>= 20` on supported native OS/arch platforms (`linux-x64`, `linux-arm64`, `darwin-arm64`, `win32-x64`).
- Optical quality degrades in severe backlighting or heavy motion (`SIGNAL_QUALITY_INSUFFICIENT`).

---

## *Release Notes (`v2.0.0-r2`) & Rollback Plan*

- **Release Highlights:** Added 19-state diagnostic taxonomy, Camera-Free Mindfulness Studio (1m/3m/5m), Pause/Resume session controls, configurable retention window (`7/30/90/Manual`), personal daily/weekly goals & streaks, per-IP rate limiting on `/api/vitalgarden/*`, and `Help & Scope` tab.
- **Rollback Plan:** All changes are isolated inside `vitalgarden` UI components, `/api/vitalgarden/*` routes, `vitalGarden*` services, and `vitalgarden_*` Firestore collections; reverting the VitalGarden module or disabling `PRESAGE_API_KEY` cleanly falls back without impacting Round One `PresageSenseModule` or other Dr. T modules.

---

## *Repository & Local Setup*

- **Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Setup:**
  1. `npm install`
  2. Configure `PRESAGE_API_KEY=<your-smartspectra-key>` in server environment / Cloud Run secret manager (never commit secrets).
  3. Run `npm run dev` and open `http://localhost:3000/?tab=vitalgarden`.
  4. Verify tests & build: `npm run test:vitalgarden && npm run test:presage && npm run lint && npm run build`.
