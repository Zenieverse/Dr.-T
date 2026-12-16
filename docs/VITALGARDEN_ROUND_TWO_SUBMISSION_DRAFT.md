# VitalGarden — A Living Garden Powered by Human Breathing

> **DEV Community Submission Draft — Presage SmartSpectra SDK Challenge (Round Two)**  
> **Official Challenge Page:** `https://dev.to/challenges/presage-2026-12-09/` · **Rules:** `https://dev.to/page/presage-2026-12-09-contest-rules`  
> **Official Deadline:** **December 27, 2026, 11:59 PM PST** (`December 28, 2026, 2:59 PM UTC+7`)  
> **Target Categories:** *Best Overall Human-Sensing App* · *Best Accessibility or Wellbeing Use* · *Best Game or Interactive Experience* *(Include interactive game track only if the final recorded live-camera demo genuinely drives botanical canopy motion from decoded breathing signals; a single entry may win at most one prize)*  
> **Tags:** `#presagechallenge` `#smartspectra` `#wellbeing` `#typescript`  
> **Publication Gate:** **HOLD (NO-GO)** — preparation draft only; do not publish until real physical webcam evidence (`LIVE_RUNNING`, `authVerified: true`), 2–3 min demo video, 6 screenshots, and the reconciled release branch commit SHA are verified below.

---

## *Project Introduction & Problem*

Many health-sensing apps feel clinical, stressful, or exclusionary—surrounding raw numbers with diagnostic jargon while leaving people without high-end GPUs or webcams behind.

**VitalGarden — A Living Garden Powered by Human Breathing** (`v2.0.0-r2`, inside Dr. T by Zenieverse) explores a calmer alternative: turning contactless respiratory sensing into an unhurried botanical sanctuary where **showing up** grows your garden and every unavailable metric is reported honestly.

### Round Two Distinction & Attribution Boundary
- VitalGarden is a **new Round Two project**, not a resubmission of a prior November Round One entry.
- Its Round Two work comprises the consent-led living-garden experience, botanical growth progression, CPU-runtime Vulkan capability adaptation (`hasVulkanIcdSupport` / `resolveVitalGardenMetricsConfig`), 24–30 FPS RGB24 micro-batching, and camera-free Mindfulness Studio.
- Pre-existing **Dr. T** platform infrastructure, Round One Presage Sense modules (`test:presage`), third-party libraries (`@smartspectra/node-sdk`, React, Tailwind CSS, Express, Firebase), and non-generic open-source components are explicitly credited separately from Round Two work.

---

## *What VitalGarden Solves*

1. **Non-Clinical Wellbeing Connection:** Real decoded breathing cadence and chest expansion (`@smartspectra/node-sdk` v3.4.0) gently animate the living canopy without judging "good" or "bad" vital scores.
2. **Participation-Only Growth:** Five botanical seeds, five tree stages (*First Sprout* to *Ancient Sanctuary*), and self-selected daily/weekly minute targets reward consistency rather than physiological metrics.
3. **Accessible Camera-Free Fallback:** Users without webcams, camera permissions, or GPU-accelerated runtimes still experience a complete **Mindfulness Studio** with 1-minute, 3-minute, and 5-minute guided breathing pauses.
4. **Honest Telemetry & Graceful Degradation:** Surfaces explicit runtime readiness, consent controls, 12-stage optical diagnostics, and clear unavailable states—never displaying missing measurements as zero or fabricating vitals.

---

## *Presage SmartSpectra Integration (`@smartspectra/node-sdk` v3.4.0)*

### Real-Time Browser-to-Native Architecture
- **Consent Gate First (`vg-consent-2026-r2-v2`):** Browser `getUserMedia` and server SDK startup fail closed (`403 CONSENT_REQUIRED`) until explicit user consent is granted. VitalGarden explicitly sets `enableTelemetry: false` (OFF by default, overriding the upstream SDK default) unless opted in, and supports immediate mid-session consent withdrawal (`POST /api/vitalgarden/consent/revoke`) that stops camera capture and releases the hardware indicator.
- **Visible Mirrored Self-View & 24–30 FPS Capture (`VitalGardenSession.tsx` / `VitalGardenScene.tsx`):** Displays a visible mirrored `<video>` guide with face + upper-chest framing overlay (never hidden with `display: none`). Captures `240×180` frames via `requestAnimationFrame` (`< 32ms` gate, `42ms` / `>= 23.8 FPS` duplicate-frame protection), packs tight `RGB24` buffers (`stride = width * 3`, monotonic microsecond `timestampUs`), and sends bounded batches (`1..12` frames, `8MB` cap) to `POST /api/vitalgarden/session/frames`.
- **Headless Linux CPU Compatibility (`hasVulkanIcdSupport` / `resolveVitalGardenMetricsConfig`):** Investigation of `@smartspectra/node-sdk-linux-x64` v3.4.0 revealed that `phasic-bp-inference` and `expressions-inference` fail with `vkCreateInstance failed with ErrorIncompatibleDriver` (`kProcessingFailed`, code `8`) on Linux containers without a Vulkan ICD—even when `PRESAGE_FORCE_CPU_INFERENCE=1` is set. VitalGarden checks `hasVulkanIcdSupport()` on the server and requests SmartSpectra's verified CPU respiratory suite (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) on CPU-only Linux, while unlocking full 6-metric sensing (`pulseRate`, `hrv`, `expression` + breathing) automatically on Vulkan-enabled deployments.
- **Process-Global Lifecycle Lock & Auth Truthfulness (`smartSpectraNativeLock.ts` / `vitalGardenServerService.ts`):** Coordinates serialized `startSession`, `processFrameBatch`, `stopSession`, and Round One <-> Round Two switching cleanly under FIFO locking, tearing down broken native handles on errors, marking `authVerified: true` & `LIVE_RUNNING` **only** once non-empty SDK-decoded measurement payloads arrive, and enforcing a strict `6000 ms` freshness timeout before clearing `LIVE_RUNNING`.

---

## *Demo Video & Screenshots*

- **Demo Video URL:** `[INSERT RECORDED 2–3 MIN DEMO VIDEO URL AFTER PHYSICAL ACCEPTANCE]`
  - Must be unedited or clearly edited with all edits disclosed; never splice, synthesize, or overlay readings.
- **Demo Outline (Record Only After Physical Acceptance):**
  1. Introduce VitalGarden and its non-medical wellbeing purpose.
  2. Show the consent gate (`vg-consent-2026-r2-v2`) and explain camera/privacy choices.
  3. Show the visible mirrored camera self-view and framing guide.
  4. Demonstrate genuine SmartSpectra breathing signals arriving (`STATE: LIVE_RUNNING`) and the garden responding.
  5. Show optical signal-quality guidance and the honest supported/unavailable metric list.
  6. Pause/stop the session, revoke consent mid-session, and show immediate camera capture & indicator release.
  7. Demonstrate the camera-free Mindfulness Studio.
  8. Explain privacy disclosures, runtime limitations, and reproducible setup.
- **Screenshots:**
  - `01-home.png` — `[INSERT AFTER PHYSICAL ACCEPTANCE]`
  - `02-consent.png` — `[INSERT AFTER PHYSICAL ACCEPTANCE]`
  - `03-live-camera.png` — `[INSERT AFTER PHYSICAL ACCEPTANCE]`
  - `04-live-measurements.png` — `[INSERT REAL LIVE_RUNNING BREATHING SCREENSHOT]`
  - `05-mindfulness-studio.png` — `[INSERT SCREENSHOT]`
  - `06-privacy-and-consent-withdrawal.png` — `[INSERT SCREENSHOT]`

---

## *Consent, Data Handling & Runtime Limitations*

- **In-Memory Frames Only:** RGB buffers exist strictly in RAM for `sdk.sendFrame(...)` and are never written to browser storage, disk, logs, or Firestore.
- **Upstream Processing & Telemetry Default OFF:** SmartSpectra API key verification happens server-side (`PRESAGE_API_KEY`—never exposed in `VITE_*` variables) communicating with Presage Technologies APIs; VitalGarden defaults SDK aggregate telemetry to **OFF (`enableTelemetry: false`)** unless opted in, and explicitly discloses that upstream Presage server logs cannot be remotely deleted by VitalGarden.
- **AI Reflections Default OFF:** Optional Gemini wellbeing journaling (`POST /api/vitalgarden/reflection`) is strictly opt-in (`HTTP 403` when disabled).
- **Known Limitations:**
  - *Breathing sensing (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) is available in CPU mode. Pulse, HRV, and facial expression measurements require a compatible inference runtime (Linux Vulkan ICD or GPU-capable environment).*
  - Optical extraction is not guaranteed and may be unavailable due to lighting, motion, camera quality, or chest visibility (`ValidationCode == 0`).
- **Non-Medical Disclaimer:** Presage VitalGarden is an everyday wellbeing and mindfulness experience, not a medical device; it does not diagnose, treat, monitor clinically, or make medical decisions, and performs zero covert monitoring.

---

## *Official Entry Requirements & Acceptance Checklist*

### Eligibility & Contest Rules (Check Rules Page Before Publishing)
- **Entrant:** **18+**, **individual entries only (no team submissions)**, one entry per participant, English submission, compliant with DEV/MLH contest rules and country restrictions.
- **Project Originality:** New Round Two project (must not resubmit November Round One entry).
- **Required Deliverables:** One published DEV post using the official template + `#presagechallenge`, public GitHub repository with setup instructions, 2–3 min demo video showing at least one live Presage signal, Consent & Data Handling disclosures, and judge testing instructions/credentials (if auth-protected—never store credentials in this public file).

### Required Acceptance Evidence Before Publication
- [ ] Reconciled public release branch commit SHA verified on `https://github.com/Zenieverse/Dr.-T`.
- [ ] Branch-level automated tests rerun against that exact commit (`test:vitalgarden`, `test:presage`, `tsc --noEmit`, `build:dev`).
- [x] Runtime `/api/vitalgarden/status` confirms CPU respiratory metric configuration (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) and `enableTelemetry: false` default in local preview.
- [ ] Physical browser camera permission, visible self-view, and real capture/transport FPS verified (`NOT YET TESTED` in headless container).
- [ ] Real SmartSpectra frame acceptance (`LIVE_RUNNING`, `authVerified: true`) with timestamped decoded breathing signal and 6s stale expiry confirmed on physical hardware.
- [ ] Stop and mid-session consent withdrawal verified, including browser camera hardware indicator release.
- [ ] No raw frames or secrets in logs, artifacts, screenshots, or repository.
- [ ] Public 2–3 minute demo video and 6 unedited screenshots captured after physical acceptance.
- [ ] Entrant confirms 18+, individual-entry status, country eligibility, attribution list, English `#presagechallenge` DEV post, and recorded post URL.

---

## *Reproducible Setup & Judge Testing Instructions*

- **Repository:** `https://github.com/Zenieverse/Dr.-T` (Target release branch: `feat/presage-vitalgarden-round2`, Deep Link: `/?tab=vitalgarden`)
- **Prerequisites:** Node.js 20.x or 22.x and npm 10.x+.
- **Run Locally:**
  ```bash
  git clone -b feat/presage-vitalgarden-round2 https://github.com/Zenieverse/Dr.-T.git
  cd Dr.-T
  npm install
  # Configure PRESAGE_API_KEY on the server only; never put it in VITE_* or commit it.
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
- **Attributions:** Built by solo developer **Zenieverse** on the **Dr. T** platform using `@smartspectra/node-sdk` (Presage Technologies), React, TypeScript, Tailwind CSS, Express, and Firebase.

