# Presage VitalGarden — Round Two DEV Community Submission (`v2.0.0-r2`)

> **Release & Physical Acceptance Gate:** Backend/SDK CPU breathing architecture (`@smartspectra/node-sdk` v3.4.0), Vulkan ICD runtime resolver (`hasVulkanIcdSupport()` / `resolveVitalGardenMetricsConfig()`), ~24–30 FPS micro-batch capture (`/api/vitalgarden/session/frames`), process-global FIFO lock (`smartSpectraNativeLock`), 12-stage live diagnostics, decoded-metrics auth verification, default-OFF SDK telemetry override (`enableTelemetry: false`), stale-signal expiry (`> 6s`), live consent revocation, automated tests (`12/12` VitalGarden groups, `36/36` Firestore rules, `5/5` Presage Round One, `46/46` Health Alert), and builds are implemented and verified. **NO-GO for DEV publishing until a real human webcam session on the Development URL completes (`NOT YET TESTED`) with genuine `LIVE_RUNNING` decoded breathing metrics, six live screenshots, and an authentic demo video URL.**

---

- **Project Positioning:** **VitalGarden — A Living Garden Powered by Human Breathing**
- **Published By:** Zenieverse (Individual entrant, 18+, Presage SmartSpectra SDK Challenge Round Two: Dec 9 – Dec 27, 2026)
- **Target Prize Tracks:**
  - **Best Overall Human-Sensing App**
  - **Best Accessibility or Wellbeing Use**
  - **Best Game or Interactive Experience** *(Targeted only once live webcam testing confirms the garden canopy/atmosphere visibly responds to genuine decoded breathing signals)*
- **Tags:** `#presagechallenge`, `#smartspectra`, `#wellbeing`, `#typescript`

---

## *What I Built*

**Presage VitalGarden** (*A Living Garden Powered by Human Breathing*) is an interactive, privacy-first botanical wellbeing sanctuary built inside Dr. T by Zenieverse (`https://github.com/Zenieverse/Dr.-T`) and powered by **`@smartspectra/node-sdk` (v3.4.0)**.

Rather than presenting biometric output as an intimidating clinical monitor, VitalGarden connects real-time contactless breathing sensing with tranquil visual feedback and accessible camera-free mindfulness:

1. **Living Responsive Sanctuary (`VitalGardenScene`):** Canopy expansion responds directly to verified live `@smartspectra/node-sdk` breathing waveforms (`breathing.upperTrace`) and breathing rate (`breathing.rate`, RPM) when present and fresh (`< 6s`), paired with 4 calm zones, 4 atmospheric layers, Pause/Resume controls, and an optional 4–6 visual pacer.
2. **Runtime-Aware Capability Resolution (`hasVulkanIcdSupport` / `resolveVitalGardenMetricsConfig`):**
   - **On headless Linux CPU runtimes (e.g., AI Studio / Cloud Run without a Vulkan ICD):** Explicitly selects CPU-compatible SmartSpectra respiratory metrics (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) and renders `cardio.pulseRate`, `cardio.hrv`, and `face.expression` honestly as `UNAVAILABLE` (`—`) with the explicit notice: *"Breathing sensing is available in CPU mode. Pulse, HRV and facial expression measurements require a compatible inference runtime."*
   - **On Vulkan-capable GPU Linux / macOS runtimes (or when verified Vulkan ICD is installed):** Enables all 6 metrics (`cardio.pulseRate`, `cardio.hrv`, `breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`, `face.expression`).
3. **Camera-Free Mindfulness Studio (`VitalGardenMindfulness`):** Provides 1-minute, 3-minute, and 5-minute guided breathing sessions so users without webcam hardware or camera permission can participate fully without biometrics.
4. **Participation-Only Progression & Personal Goals:** Five botanical seeds, five tree growth stages (`First Sprout` to `Ancient Sanctuary`), wildflowers, daily UTC streaks, and user-chosen minute targets reward showing up—never physiological performance targets.
5. **19-State SDK & 12-Stage Pipeline Diagnostics:** Separates `LIVE_READY`, `SIGNAL_ACQUIRING`, `LIVE_RUNNING`, `SIGNAL_QUALITY_INSUFFICIENT`, `CREDENTIAL_NOT_CONFIGURED`, `AUTHENTICATION_FAILED`, and `ERROR`, surfacing measured capture/transport FPS, SDK input FPS, accepted/dropped/rejected frame counts, and actionable positioning coaching.

---

## *Evolution From Round One*

Dr. T participated in Round One with **Presage Sense** (`PresageSenseModule`) and **Health Alert Mini**. For Round Two, VitalGarden was built as an independent product (`?tab=vitalgarden`, `/api/vitalgarden/*`, `vitalgarden_sessions`, `vitalgarden_consents`) sharing a process-global native lifecycle lock (`src/server/smartSpectraNativeLock.ts`) so Round One and Round Two never collide inside `@smartspectra/node-sdk`, while leaving Round One intact.

---

## *Links, Repository & Deployment*

- **Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Target Release Branch:** `feat/presage-vitalgarden-round2` *(AI Studio sandbox lacks `.git` / GitHub token; push from local workstation or AI Studio GitHub Sync panel before submission; never merge directly to `main` without authorization)*
- **Development URL:** `https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=vitalgarden`
- **Shared Preview URL:** `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=vitalgarden` *(Keep unpublished until physical-camera acceptance passes)*

---

## *Demo Video & Screenshots*

- **Demo Video (2–3 minutes):** `[PENDING PHYSICAL WEBCAM RECORDING — INSERT UNLISTED/PUBLIC DEMO URL]` *(See [`docs/VITALGARDEN_DEMO_SCRIPT.md`](./VITALGARDEN_DEMO_SCRIPT.md))*
- **Genuine Live Screenshots (Pending Capture on Authenticated Webcam Browser):**
  1. `01-home.png` — Sanctuary Home showing `LIVE_READY`, effective CPU metrics (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`), and CPU capability notice
  2. `02-consent.png` — Explicit Consent Gate (`vg-consent-2026-r2-v2`) & retention selector
  3. `03-live-camera.png` — Visible mirrored self-view with face/chest framing guide (`SIGNAL_ACQUIRING`) & measured FPS
  4. `04-live-measurements.png` — Genuine decoded `LIVE_RUNNING` SmartSpectra breathing rate/amplitude/trace (`authVerified: true`) and honest `UNAVAILABLE` Pulse/HRV/Expression cards
  5. `05-mindfulness-studio.png` — Camera-Free Mindfulness Studio (1m / 3m / 5m)
  6. `06-privacy-and-consent-withdrawal.png` — Privacy Settings & live consent revocation stopping camera tracks + SDK session
- **Physical Camera Acceptance Evidence:** `[BLOCKED ON HEADLESS CONTAINER — PENDING PHYSICAL BROWSER ACCEPTANCE ON DEVELOPMENT URL]`

---

## *How It Works (SmartSpectra Integration)*

1. **Consent & Visible Self-View (`VitalGardenSession` & `VitalGardenScene`):** Requires explicit consent (`vg-consent-2026-r2-v2`) before `navigator.mediaDevices.getUserMedia`. Renders a visible mirrored `<video>` element with a face & upper-chest framing overlay (never `display: none`).
2. **24–30 FPS RGB24 Micro-Batch Transport (`VitalGardenClientService` & `/api/vitalgarden/session/frames`):** Samples real video frames via `requestAnimationFrame` (`< 32ms` capture gate, `42ms` / `>= 23.8 FPS` duplicate-frame floor to satisfy native `FPS_NR_EFF = 20.0 FPS`), converts `240×180` RGBA into tightly packed `RGB24` bytes (`stride = width * 3`) with monotonic microsecond timestamps (`timestampUs`), queues up to 24 frames, and flushes micro-batches of up to 10 frames every `150ms` (server enforces `1..12` frames, `<= 8 MB`, rate limit `600 req/60s`, owner scope, and timing-safe capability token check). Legacy `POST /api/vitalgarden/session/frame` remains preserved.
3. **Server Native FFI Adapter (`VitalGardenServerService`):** Initializes `@smartspectra/node-sdk` with `useCustomInput(FrameTransform.kNone)` and resolved CPU-compatible breathing metrics on Linux without Vulkan (`CHEST_BREATHING`, `BREATHING_RATE`, `BREATHING_AMPLITUDE`), serializes every lifecycle call via `withSmartSpectraNativeLock`, and immediately tears down poisoned handles on fatal errors (`kInvalidState`, `kProcessingFailed`, auth failures).
4. **Protobuf Decoding & Freshness Gate:** `decodeMetricsToVitalGardenSignals` parses decoded SmartSpectra packets with a strict **6-second** freshness window. Expired packets or poor validation codes automatically transition out of `LIVE_RUNNING`—zero fake metrics are ever emitted in live mode.

---

## *Camera Consent, Retention & Data Handling*

- **Consent Before Camera:** Hardware capture is blocked (`CONSENT_REQUIRED`) until consent is granted.
- **Zero Video Storage:** RGB buffers exist strictly in RAM for the FFI call and are immediately discarded.
- **SDK Telemetry OFF by Default & AI Opt-In:** Although `@smartspectra/node-sdk` v3.4.0 defaults `enableTelemetry` to `true` when omitted, VitalGarden explicitly sets `enableTelemetry: false` (OFF) unless the user opts in via Consent Gate or Privacy Settings. Live sessions communicate with Presage Technologies APIs via `PRESAGE_API_KEY`, and any upstream server logs are governed by Presage policies (VitalGarden cannot remotely delete upstream logs). Optional Gemini reflections (`gemini-4-hydrogen`) default OFF and return `HTTP 403` when disabled; history retention obeys user selection (`7`, `30`, `90` days, or `Manual Only`).

---

## *Known Limitations*

- **Headless Linux Without Vulkan ICD:** `@smartspectra/node-sdk` v3.4.0 loads `phasic-bp-inference` and `expressions-inference` through Vulkan before checking `PRESAGE_FORCE_CPU_INFERENCE`, failing with `ErrorIncompatibleDriver` (`kProcessingFailed`, code `8`) when no Vulkan ICD exists. On those hosts (such as Cloud Run CPU containers), VitalGarden runs CPU-native breathing sensing (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) and requires a Vulkan GPU/ICD Linux runtime (or macOS/Windows native Vulkan environment) for Pulse, HRV, and Facial Expression extraction.
- **Server Secret & Runtime Requirements:** Requires `PRESAGE_API_KEY` set as a server secret and Node.js `>= 20` on `linux-x64`, `linux-arm64`, `darwin-arm64`, or `win32-x64`.
- **Framing & Lighting Sensitivity:** Severe backlighting, partial face/upper-chest obstruction, or excessive motion degrades optical accuracy (`SIGNAL_QUALITY_INSUFFICIENT`).

---

## *Non-Medical Disclaimer*

Presage VitalGarden is a non-diagnostic interactive wellbeing and mindfulness experience. It is not a medical device, does not provide clinical screening, and must not be used to diagnose, treat, cure, or prevent any disease or health condition.

---

## *Repository & Local Setup*

- **Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Setup:**
  1. `npm install`
  2. Configure `PRESAGE_API_KEY=<your-smartspectra-key>` in server environment / Secret Manager (never commit `.env`).
  3. Start dev server: `npm run dev` and open `http://localhost:3000/?tab=vitalgarden`.
  4. Verify automated checks:
     - `npm run test:vitalgarden`
     - `npm run test:presage`
     - `npx tsx scripts/test-firestore-security-rules.ts`
     - `npx tsx scripts/test-health-alert.ts`
     - `npx tsc --noEmit`
     - `npm run build:dev` *(or `VITE_RUNTIME_ENV=production` with production `VITE_FIREBASE_*` env vars for `npm run build`)*
