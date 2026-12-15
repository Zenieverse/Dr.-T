# AFTERLIGHT — Evidence Package Master Index
## Competition: Meta Horizon Creator Competition: Game Build 2026

**Project:** AFTERLIGHT — Rebuild the Last Civilization  
**Creator:** Zenieverse  
**GitHub Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Verified Base Commit (`origin/main`):** `eedb6d6ad18a08ad0b1a0a14b5efae6cbd53b591` *(plus local Horizon reconnect/safe-area hardening in working tree awaiting sync)*  
**Submission Deadline:** December 18, 2026 at 1:00 PM PT  

---

## Status Legend (Strict Truthfulness)
- **`PASS`** — Verified directly in this environment with reproducible command/file evidence.
- **`FAIL`** — Tested and found broken.
- **`BLOCKED`** — Cannot execute inside headless AI Studio because it requires user Meta account, Horizon Studio / Desktop Editor GUI, physical iOS/Android hardware, or Devpost login.
- **`NOT TESTED`** — Real-world runtime behavior awaiting Editor / Phone execution once unblocked.

---

## 10-Point Evidence Registry

| # | Required Evidence Artifact | Location / Link | Current Status | Notes |
|---|---|---|---|---|
| **1** | **Source Verification Report** | [`docs/evidence/afterlight/01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md`](./01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md) | **`PASS`** | Audited all 5 TS modules (`AfterlightTypes.ts`, `AfterlightSimulation.ts`, `AfterlightWorldManager.ts`, `AfterlightInteractables.ts`, `AfterlightMobileUI.ts`) + `IMPORT_MANIFEST.md` |
| **2** | **Horizon Studio Compatibility Matrix** | [`docs/AFTERLIGHT_HORIZON_COMPATIBILITY_MATRIX.md`](../../AFTERLIGHT_HORIZON_COMPATIBILITY_MATRIX.md) & [`01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md`](./01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md) | **`PASS`** *(Code Audit)* / **`NOT TESTED`** *(Live Studio)* | Confirmed `horizon/core` & `horizon/ui` APIs separated cleanly from Studio runtime assumptions; Desktop Editor fallback preserved |
| **3** | **Build & Automated Test Logs** | [`docs/evidence/afterlight/02_BUILD_AND_TEST_LOGS.md`](./02_BUILD_AND_TEST_LOGS.md) | **`PASS`** | `test:afterlight` (`9/9`), `test:afterlight:horizon` (`13/13`), `tsc --noEmit` (`0` errors), `npm run build` (`dist/`), HTTP `200` routes |
| **4** | **Scene Assembly Guide & Wiring Matrix** | [`docs/AFTERLIGHT_SCENE_MANIFEST.md`](../../AFTERLIGHT_SCENE_MANIFEST.md), [`docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md`](../../AFTERLIGHT_EDITOR_WIRING_MATRIX.md), [`docs/AFTERLIGHT_EDITOR_FINAL_ASSEMBLY.md`](../../AFTERLIGHT_EDITOR_FINAL_ASSEMBLY.md) | **`PASS`** *(Docs Ready)* / **`NOT TESTED`** *(Scene Build)* | Hierarchy, transforms, `26` `AfterlightWorldManager` props, `14` triggers, `1` Screen Overlay, PPV `Afterlight:CampaignState` |
| **5** | **Editor Acceptance Checklist (`11/11`)** | [`docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md`](../../AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md) (Part A) | **`BLOCKED`** / **`NOT TESTED`** | Requires opening Meta Horizon Desktop Editor / Horizon Studio under creator account |
| **6** | **Mobile QA Checklist & Device Matrix (`MOB-01`–`MOB-12`)** | [`docs/AFTERLIGHT_MOBILE_QA.md`](../../AFTERLIGHT_MOBILE_QA.md) & [`03_MOBILE_READINESS_AND_DEVICE_MATRIX.md`](./03_MOBILE_READINESS_AND_DEVICE_MATRIX.md) | **`PASS`** *(HUD Layout Code Audit)* / **`NOT TESTED`** *(Physical Phones)* | `54` Pressables `>=44px` + safe-area insets verified in code; physical iOS & Android tests remain `NOT TESTED` |
| **7** | **Screenshot Capture Plan** | [`docs/evidence/afterlight/04_CAPTURE_AND_VIDEO_PLAN.md`](./04_CAPTURE_AND_VIDEO_PLAN.md) | **`BLOCKED`** / **`NOT TESTED`** | Planned captures (`editor_*.png`, `mob01..mob11.png`, `horizon_public_listing.png`, `devpost_submission_receipt.png`) awaiting physical runs |
| **8** | **Gameplay Video Recording Plan** | [`docs/evidence/afterlight/04_CAPTURE_AND_VIDEO_PLAN.md`](./04_CAPTURE_AND_VIDEO_PLAN.md) | **`BLOCKED`** / **`NOT TESTED`** | Planned continuous unedited phone recording (`afterlight_mobile_playtest.mp4`) awaiting physical device capture |
| **9** | **Public Publishing Checklist** | [`docs/AFTERLIGHT_PUBLISHING_CHECKLIST.md`](../../AFTERLIGHT_PUBLISHING_CHECKLIST.md) | **`BLOCKED`** / **`NOT TESTED`** | Automated gate `PASS`; Editor/Mobile/Public Publish/Freeze gates `BLOCKED` until Studio & phone QA complete |
| **10** | **Devpost Link Register & Web Deploy Plan** | [`04_CAPTURE_AND_VIDEO_PLAN.md`](./04_CAPTURE_AND_VIDEO_PLAN.md), [`05_WEB_DEPLOYMENT_PLAN.md`](./05_WEB_DEPLOYMENT_PLAN.md), [`docs/AFTERLIGHT_DEVPOST_SUBMISSION.md`](../../AFTERLIGHT_DEVPOST_SUBMISSION.md) | **`PASS`** *(GitHub)* / **`BLOCKED`** *(Horizon URL & Public Web Deploy)* | GitHub `main` synced at `eedb6d6ad...`; Horizon URL `NOT YET PUBLISHED`; public unauthenticated Dr. T URL `NOT DEPLOYED` |
