# Presage VitalGarden v2.0.0-r2 — Release & Submission Gates

**Last reviewed:** 2026-12-16  
**Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Target Release Branch:** `feat/presage-vitalgarden-round2` *(never merge directly into `main` or publish Shared Preview without passing all gates)*  
**GitHub Reconciliation Context:**  
- `main` (`c39242b8d8b6f79892f4087b20c2ec4b2a3f13eb`) already holds the v2.0.0-r2 codebase prior to this doc reconciliation, while `feat/presage-vitalgarden-round2` (`ac91690c106f91ae02a11ba3ba44ab22185dd562`) only carried two older draft doc commits from common ancestor `747f85d420226b5a32c67895281957ec000b5588`, causing add/add conflicts on PR #26 (`dirty`).
- The AI Studio container does not include `.git` metadata or GitHub credentials; push/reconcile to a recovery/release branch via the AI Studio GitHub Sync panel or a local Git clone before final DEV submission.

---

## Executive Decision

**HOLD (`NO-GO` for DEV submission & Shared Preview publish)** until a consented physical-browser session produces at least one genuine, fresh SmartSpectra measurement (`STATE: LIVE_RUNNING`, `authVerified: true`) and the reconciled release branch is pushed and verified on GitHub. API-key presence, SDK initialization, HTTP 200, frame transport, and `LIVE_READY` do not prove live human sensing.

---

## Automated & Local Verification Summary

| Release Gate | Status | Verified Evidence / Blocker |
| --- | :---: | --- |
| **G1. Platform Preservation (Dr. T, R1, Health Alert, Firestore Rules)** | **PASS** | `test:presage` (`5/5`), `test-health-alert.ts` (`46/46`), `test-firestore-security-rules.ts` (`36/36`) all pass. |
| **G2. Vulkan-Free CPU Metric Resolver (`hasVulkanIcdSupport` / `resolveVitalGardenMetricsConfig`)** | **PASS** | On headless Linux without a Vulkan ICD, selects `[BREATHING_RATE, BREATHING_AMPLITUDE, CHEST_BREATHING]`; `SMARTSPECTRA_FORCE_VULKAN_METRICS=1` retains explicit GPU override. |
| **G3. 24–30 FPS RGB24 Micro-Batch Capture & Security** | **PASS** | Visible mirrored `<video>`, ~30 FPS `rAF` (`< 32ms`, `42ms` / `>= 23.8 FPS` floor), `240x180` RGB24, `POST /api/vitalgarden/session/frames` (`1..12` frames, `8MB` cap, `600 req/60s`, owner/token/consent checks). |
| **G4. Native Lifecycle Lock, Auth Truthfulness, Privacy & Honesty** | **PASS** | Shared `withSmartSpectraNativeLock`, `kProcessingFailed` / `kInvalidState` cleanup, stale callback guard, `6s` freshness expiry, decoded-metrics-only `authVerified: true`, `enableTelemetry: false` default (opt-in), redaction verified. |
| **G5. Automated Test & Development Build Verification** | **PASS** | `npm run test:vitalgarden` (`12/12`), `npx tsc --noEmit`, `lint_applet`, `compile_applet`, and `npm run build:dev` pass (`exit 0`). |
| **G6. Running Preview Server Verification (`localhost:3000`)** | **PASS** | Local server serves updated `/api/vitalgarden/status` (`requestedMetrics: ["breathing.rate", "breathing.amplitude", "breathing.upperTrace"]`), `/api/presage/status`, and UI capability notice. |
| **G7. Production Build (`npm run build`)** | **ENV-GATED** | Intentionally fails closed without `VITE_RUNTIME_ENV=production` + explicit production `VITE_FIREBASE_*` env vars (expected Dr. T isolation guard). |
| **G8. GitHub Branch Reconciliation (`feat/presage-vitalgarden-round2` / PR #26)** | **ACTION REQUIRED** | Push reconciled changes via AI Studio GitHub Sync (onto a clean recovery branch from `main` or merge-resolved `feat/presage-vitalgarden-round2`) and confirm remote SHA via `git ls-remote`. |
| **G9. Physical Human Webcam Sensing (`LIVE_RUNNING`, `authVerified: true`)** | **NOT YET TESTED** | No `/dev/video*` inside Cloud Run container; requires real browser + webcam acceptance on Development URL. |
| **G10. Shared Preview Publish & DEV Submission (`GO` / `NO-GO`)** | **NO-GO (Hold)** | Hold Shared Preview unpublished & hold DEV submission until G8 + G9 complete with authentic live screenshots and demo video. |

---

## Detailed Release & Submission Checklists

### Gate 1 — Source Synchronization & Branch Reconciliation
- [x] Implement and verify CPU-mode metric resolver (`hasVulkanIcdSupport()`, `resolveVitalGardenMetricsConfig()`), `processFrameBatch()`, auth truthfulness, and `enableTelemetry: false` default in workspace.
- [x] Confirm no API keys, tokens, raw frames, personal data, or local runtime artifacts are staged.
- [x] Preserve Presage Sense Round One and unrelated Dr. T modules.
- [ ] Reconcile PR #26 add/add doc conflict and verify the target release branch commit SHA on GitHub (`git ls-remote`).

### Gate 2 — Linux CPU-Mode Correctness
- [x] Detect Vulkan ICD availability safely and deterministically (`hasVulkanIcdSupport()`).
- [x] Request only SDK metrics proven to work without Vulkan on CPU-only Linux: `breathing.rate`, `breathing.amplitude`, and `breathing.upperTrace`.
- [x] Do not request pulse, HRV, or facial expression metrics unless a compatible Vulkan/GPU inference runtime is positively available.
- [x] Surface omitted metrics honestly as unavailable, never as zero or fabricated progress.
- [x] Preserve real SDK errors (`kProcessingFailed` / `kInvalidState`) and deterministic handle teardown.

### Gate 3 — Transport, Privacy & Runtime
- [x] Browser-owned camera capture behind explicit consent (`vg-consent-2026-r2-v2`) with visible self-view (`<video>`).
- [x] Strict RGB24 dimensions (`240×180`), `stride = width * 3`, monotonic microsecond timestamps, bounded batch size (`1..12`), and session/owner/token validation.
- [x] SDK aggregate telemetry forced OFF by default (`enableTelemetry: false`) unless explicitly opted in.
- [x] Stale readings expire within `6000 ms`, clearing `LIVE_RUNNING` cleanly.
- [x] Stop and mid-session consent withdrawal (`POST /api/vitalgarden/consent/revoke`) terminate capture and tear down the server session.
- [ ] Verify actual capture FPS and transport FPS in a real physical browser session.

### Gate 4 — Physical Human-Sensing Acceptance (`NOT YET TESTED`)
Using a real camera, an informed consenting adult, and an authenticated browser on the Development URL (`/?tab=vitalgarden`):
- [ ] Confirm the user sees the live camera preview and grants explicit consent.
- [ ] Confirm genuine frames reach the SDK and processing succeeds without Vulkan model-load errors.
- [ ] Capture genuine decoded breathing output and timestamps, confirming `STATE: LIVE_RUNNING` and `authVerified: true` activate only while decoded measurements remain fresh.
- [ ] Test poor lighting, chest-not-visible, no-face, retry, pause/resume, stop, and consent withdrawal (confirming camera indicator release).
- [ ] Capture the 6 unedited screenshots (`docs/VITALGARDEN_DEMO_SCRIPT.md`) and 2–3 minute demo video with timestamps and no sensitive identifiers.

*(No synthetic frames, prerecorded clips, fabricated values, or mocked SDK callbacks may be used as proof.)*

### Gate 5 — Competition Packaging & Official Rules
**Official deadline:** **December 27, 2026 at 11:59 PM Pacific Time** (`December 28, 2026 at 2:59 PM UTC+7`). Verify the DEV challenge page (`https://dev.to/challenges/presage-2026-12-09/`) and rules (`https://dev.to/page/presage-2026-12-09-contest-rules`) again immediately before submission.

Official Round Two requirements:
1. One published DEV submission post using the official template and `#presagechallenge`.
2. A functional app integrating SmartSpectra and using at least one live Presage signal.
3. A public code repository with reproducible setup instructions.
4. A 2–3 minute demo video showing the SDK integration and live Presage signal in action.
5. A Consent and Data Handling section disclosing camera consent, storage, sharing, retention, deletion limitations (upstream Presage logs cannot be deleted remotely), SDK telemetry (`OFF` by default), and optional AI use.
6. Judge testing instructions or credentials if login is required.
7. Eligibility: **18+**, **individual entries only (no team submissions)**, one entry per participant, English submission, DEV/MLH country rules, and strictly a **new Round Two project** (must not resubmit the November Round One entry; credit Dr. T and Round One reusable components clearly).

#### Submission Positioning
- **Best Accessibility or Wellbeing Use:** strong primary fit combining the consent-led breathing experience, honest unavailable telemetry, and camera-free Mindfulness Studio.
- **Best Game or Interactive Experience:** select only if genuine live human breathing signals visibly and meaningfully drive the interactive garden canopy in the final recorded demo.
- Note: An entry may be considered for the overall prize and both categories, but can win at most one prize.

---

## Required Evidence Package Before Flipping to `GO`
- [ ] Verified public repository URL and reconciled release branch commit SHA.
- [ ] Physical browser camera capture showing consent, live preview, `STATE: LIVE_RUNNING`, and `authVerified: true`.
- [ ] Genuine live breathing metrics visible in the app and demonstrated in the 2–3 minute demo video.
- [ ] Stop and consent-revocation evidence confirming camera hardware release.
- [ ] Final Consent and Data Handling disclosure verified against code and Presage API documentation.
- [ ] Updated `docs/VITALGARDEN_SUBMISSION.md` & `docs/VITALGARDEN_ROUND_TWO_SUBMISSION_DRAFT.md` with commit SHA, video URL, and screenshots, followed by Shared Preview publish and DEV submission.

