# Presage VitalGarden v2.0.0-r2 — Release Gates & Verification Status

**Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Target Release Branch:** `feat/presage-vitalgarden-round2` *(never merge directly to `main` without explicit authorization)*  
**Current Workspace Origin Note:** The AI Studio container does not include `.git` metadata or GitHub credentials; branch push/PR creation must be performed via a local Git clone / AI Studio GitHub Sync panel before final DEV submission.

---

## Gate Summary

| Release Gate | Status | Verified Evidence / Blocker |
| --- | :---: | --- |
| **G1. Platform Preservation (Dr. T, R1, Health Alert, Firestore Rules)** | **PASS** | `test:presage` (`5/5`), `test-health-alert.ts` (`46/46`), `test-firestore-security-rules.ts` (`36/36`) all pass. |
| **G2. Vulkan-Free CPU Metric Resolver (`hasVulkanIcdSupport` / `resolveVitalGardenMetricsConfig`)** | **PASS** | On headless Linux without a Vulkan ICD, selects `[BREATHING_RATE, BREATHING_AMPLITUDE, CHEST_BREATHING]`; `SMARTSPECTRA_FORCE_VULKAN_METRICS=1` retains explicit GPU override. |
| **G3. 24–30 FPS RGB24 Micro-Batch Capture & Security** | **PASS** | Visible mirrored `<video>`, ~30 FPS `rAF` (`< 32ms`, `42ms` / `>= 23.8 FPS` floor), `240x180` RGB24, `POST /api/vitalgarden/session/frames` (`1..12` frames, `8MB` cap, `600 req/60s`, owner/token/consent checks). |
| **G4. Native Lifecycle Lock, Auth Truthfulness, Privacy & Honesty** | **PASS** | Shared `withSmartSpectraNativeLock`, `kProcessingFailed` / `kInvalidState` cleanup, stale callback guard, `6s` freshness expiry, decoded-metrics-only `authVerified: true`, `enableTelemetry: false` default (opt-in), redaction verified. |
| **G5. Automated Test & Development Build Verification** | **PASS** | `npm run test:vitalgarden` (`12/12`), `npx tsc --noEmit`, `lint_applet`, `compile_applet`, and `npm run build:dev` pass (`exit 0`). |
| **G6. Running Preview Server Verification (`localhost:3000`)** | **PASS** | Restarted server serves updated `/api/vitalgarden/status` (`requestedMetrics: ["breathing.rate", "breathing.amplitude", "breathing.upperTrace"]`), `/api/presage/status`, and UI capability notice. |
| **G7. Production Build (`npm run build`)** | **ENV-GATED** | Intentionally fails closed without `VITE_RUNTIME_ENV=production` + explicit production `VITE_FIREBASE_*` env vars (expected Dr. T isolation guard). |
| **G8. GitHub Branch Sync (`feat/presage-vitalgarden-round2`)** | **ACTION REQUIRED** | `.git` and GitHub credentials unavailable inside headless container; sync via AI Studio GitHub Sync panel before submission. |
| **G9. Physical Human Webcam Sensing (`LIVE_RUNNING`, `authVerified: true`)** | **NOT YET TESTED** | No `/dev/video*` inside Cloud Run container; requires real browser + webcam acceptance on Development URL. |
| **G10. Shared Preview Publish & DEV Submission (`GO` / `NO-GO`)** | **NO-GO (Hold)** | Hold Shared Preview unpublished & hold DEV submission until G8 + G9 complete with authentic live screenshots and demo video. |

---

## Mandatory Steps Before Flipping to `GO`
1. Run physical human camera acceptance on the Development URL (`/?tab=vitalgarden`), confirming `STATE: LIVE_RUNNING`, `authVerified: true`, and genuine Breathing Rate/Amplitude/Trace updates.
2. Record the 2–3 minute demo video and capture the 6 genuine screenshots listed in `docs/VITALGARDEN_DEMO_SCRIPT.md`.
3. Sync all workspace changes to branch `feat/presage-vitalgarden-round2` on `https://github.com/Zenieverse/Dr.-T`.
4. Update `docs/VITALGARDEN_SUBMISSION.md` & `docs/VITALGARDEN_ROUND_TWO_SUBMISSION_DRAFT.md` with the verified commit SHA, real video URL, and screenshots, then publish Shared Preview.
