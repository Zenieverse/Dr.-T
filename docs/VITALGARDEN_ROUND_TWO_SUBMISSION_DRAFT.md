# VitalGarden — A Living Garden Powered by Human Breathing

> **DEV Community Submission Draft — Presage SmartSpectra SDK Challenge (Round Two)**  
> **Target Categories:** *Best Overall Human-Sensing App* · *Best Accessibility or Wellbeing Use* · *Best Game or Interactive Experience* *(Include interactive game track only once genuine live-camera acceptance confirms visible botanical motion driven by decoded breathing metrics)*  
> **Tags:** `#presagechallenge` `#smartspectra` `#wellbeing` `#typescript`  
> **Publication Gate:** **HOLD (NO-GO)** until real physical webcam evidence, demo video link, 6 screenshots, and `feat/presage-vitalgarden-round2` branch commit are verified below.

---

## *Project Introduction & Problem*

Many health-sensing apps feel clinical, stressful, or exclusionary—surrounding raw numbers with diagnostic jargon while leaving people without high-end GPUs or webcams behind.

**VitalGarden — A Living Garden Powered by Human Breathing** (`v2.0.0-r2`, inside Dr. T by Zenieverse) explores a calmer alternative: turning contactless respiratory sensing into an unhurried botanical sanctuary where **showing up** grows your garden and every unavailable metric is reported honestly.

---

## *What VitalGarden Solves*

1. **Non-Clinical Wellbeing Connection:** Real decoded breathing cadence and chest expansion (`@smartspectra/node-sdk`) gently animate the living canopy without judging "good" or "bad" vital scores.
2. **Participation-Only Growth:** Five botanical seeds, five tree stages (*First Sprout* to *Ancient Sanctuary*), and self-selected daily/weekly minute targets reward consistency rather than physiological metrics.
3. **Accessible Camera-Free Fallback:** Users without webcams, camera permissions, or GPU-accelerated runtimes still experience a complete **Mindfulness Studio** with 1-minute, 3-minute, and 5-minute guided breathing pauses.
4. **Honest Telemetry & Graceful Degradation:** Surfaces explicit runtime readiness, consent controls, 12-stage optical diagnostics, and clear unavailable states—never fabricating vitals.

---

## *Presage SmartSpectra Integration (`@smartspectra/node-sdk` v3.4.0)*

### Real-Time Browser-to-Native Architecture
- **Consent Gate First (`vg-consent-2026-r2-v2`):** Browser `getUserMedia` and server SDK startup fail closed (`403 CONSENT_REQUIRED`) until explicit user consent is granted. VitalGarden explicitly sets `enableTelemetry: false` (OFF by default, overriding the upstream SDK default) unless opted in, and supports immediate mid-session consent withdrawal (`POST /api/vitalgarden/consent/revoke`).
- **Visible Mirrored Self-View & 24–30 FPS Capture (`VitalGardenSession.tsx` / `VitalGardenScene.tsx`):** Displays a visible mirrored `<video>` guide with face + upper-chest framing overlay (never hidden with `display: none`). Captures `240×180` frames via `requestAnimationFrame` (`< 32ms` gate, `42ms` / `>= 23.8 FPS` duplicate-frame protection), packs tight `RGB24` buffers (`stride = width * 3`, monotonic microsecond `timestampUs`), and sends bounded batches (`<= 10` frames / `150ms`) to `POST /api/vitalgarden/session/frames`.
- **Headless Linux CPU Compatibility (`hasVulkanIcdSupport` / `resolveVitalGardenMetricsConfig`):** Investigation of `@smartspectra/node-sdk-linux-x64` v3.4.0 revealed that `phasic-bp-inference` and `expressions-inference` fail with `vkCreateInstance failed with ErrorIncompatibleDriver` (`kProcessingFailed`, code `8`) on Linux containers without a Vulkan ICD—even when `PRESAGE_FORCE_CPU_INFERENCE=1` is set. VitalGarden checks `hasVulkanIcdSupport()` on the server and requests SmartSpectra's verified CPU respiratory suite (`BREATHING_RATE`, `BREATHING_AMPLITUDE`, `CHEST_BREATHING`) on CPU-only Linux, while unlocking full 6-metric sensing (`pulseRate`, `hrv`, `expression` + breathing) automatically on Vulkan-enabled deployments.
- **Process-Global Lifecycle Lock (`smartSpectraNativeLock.ts`):** Coordinates serialized `startSession`, `processFrameBatch`, `stopSession`, and Round One <-> Round Two switching cleanly under FIFO locking, tearing down broken native handles on errors and enforcing a strict 6-second freshness timeout before clearing `LIVE_RUNNING`.

---

## *Demo Video & Screenshots*

- **Demo Video URL:** `[INSERT RECORDED 2–3 MIN DEMO VIDEO URL AFTER PHYSICAL ACCEPTANCE]`
- **Screenshots:**
  - `01-home.png` — `[INSERT AFTER PHYSICAL ACCEPTANCE]`
  - `02-consent.png` — `[INSERT AFTER PHYSICAL ACCEPTANCE]`
  - `03-live-camera.png` — `[INSERT AFTER PHYSICAL ACCEPTANCE]`
  - `04-live-measurements.png` — `[INSERT REAL LIVE_RUNNING BREATHING SCREENSHOT]`
  - `05-mindfulness-studio.png` — `[INSERT SCREENSHOT]`
  - `06-privacy-and-consent-withdrawal.png` — `[INSERT SCREENSHOT]`

---

## *Consent, Data Handling & Runtime Limitations*

- **In-Memory Frames Only:** RGB buffers exist strictly in RAM for `sdk.sendFrame(...)` and are never written to browser storage, disk, or Firestore.
- **Upstream Processing & Telemetry Default OFF:** SmartSpectra API key verification happens server-side (`PRESAGE_API_KEY`) communicating with Presage Technologies APIs; VitalGarden defaults SDK aggregate telemetry to **OFF (`enableTelemetry: false`)** unless opted in, and discloses that upstream Presage server logs cannot be remotely deleted by VitalGarden.
- **AI Reflections Default OFF:** Optional Gemini wellbeing journaling (`POST /api/vitalgarden/reflection`) is strictly opt-in (`HTTP 403` when disabled).
- **Known Limitations:**
  - *Breathing sensing is available in CPU mode. Pulse, HRV and facial expression measurements require a compatible inference runtime (Linux Vulkan ICD or GPU-capable environment).*
  - Optical extraction requires steady front lighting and clear visibility of face and upper chest (`ValidationCode == 0`).
- **Non-Medical Disclaimer:** Presage VitalGarden is a non-diagnostic wellness experience and is not intended for medical diagnosis, treatment, or clinical monitoring.

---

## *Reproducible Setup & Judge Testing Instructions*

- **Repository:** `https://github.com/Zenieverse/Dr.-T` (Branch: `feat/presage-vitalgarden-round2`, Deep Link: `/?tab=vitalgarden`)
- **Run Locally:**
  ```bash
  git clone -b feat/presage-vitalgarden-round2 https://github.com/Zenieverse/Dr.-T.git
  cd Dr.-T
  npm install
  PRESAGE_API_KEY="<your-smartspectra-key>" npm run dev
  ```
- **Verify Checks:**
  ```bash
  npm run test:vitalgarden
  npm run test:presage
  npx tsx scripts/test-firestore-security-rules.ts
  npx tsx scripts/test-health-alert.ts
  npx tsc --noEmit
  npm run build:dev
  ```
- **Attributions:** Built by solo developer Zenieverse on the Dr. T platform using `@smartspectra/node-sdk` (Presage Technologies), React, TypeScript, Tailwind CSS, Express, and Firebase.
