# AFTERLIGHT — Evidence Package Master Index
## Competition: Meta Horizon Creator Competition: Game Build 2026

**Project:** AFTERLIGHT — Rebuild the Last Civilization  
**Creator:** Zenieverse  
**GitHub Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Last Verified `origin/main` SHA:** `a519dc1179cba6d2052b6314401e357421a4fbdc` *(Phase 8 updates staged locally for GitHub Sync)*  
**Submission Deadline:** December 18, 2026 at 1:00 PM PT

---

## Status Legend (Strict Phase 8 Release Integrity)
- **`VERIFIED`** — Directly confirmed in repository source, wiring definitions, or Git state.
- **`PASS — LOCAL`** — Executed and passed in local TypeScript/Node/Vite environment (`npm run lint`, `npm run build`, `npm run test:afterlight`). Does **not** prove Meta Horizon runtime behavior.
- **`PASS — MOCKED`** — Executed and passed against mocked `horizon/core` & `horizon/ui` APIs in Node.js (`npm run test:afterlight:horizon`). Does **not** prove live Horizon Studio or Desktop Editor acceptance.
- **`NOT TESTED`** — Real-world Studio, Desktop Editor, or physical device runtime behavior not yet executed.
- **`BLOCKED`** — Cannot execute inside headless AI Studio without creator Meta account login, Horizon Studio/Editor GUI, physical smartphone, or Devpost login.
- **`PENDING PUBLICATION`** — Horizon world is not publicly published (`Horizon Public URL: PENDING — NOT YET PUBLISHED`).

---

## 10-Point Evidence Registry

| # | Required Evidence Artifact | Location / Link | Current Status | Notes |
|---|---|---|---|---|
| **1** | **Source & Wiring Verification Report** | [`docs/evidence/afterlight/01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md`](./01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md) | **`VERIFIED`** *(Source)* · **`PASS — MOCKED`** *(Harness)* | Audited all 5 TS modules + `IMPORT_MANIFEST.md`; verified `26` WM props, `14` triggers, `1` Screen Overlay, `0` unresolved/duplicate refs |
| **2** | **Horizon Studio vs. Desktop Editor Compatibility Matrix** | [`docs/AFTERLIGHT_HORIZON_COMPATIBILITY_MATRIX.md`](../../AFTERLIGHT_HORIZON_COMPATIBILITY_MATRIX.md) & [`01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md`](./01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md) | **`VERIFIED`** *(Patterns)* · **`NOT TESTED`** *(Live Studio & Editor)* | Studio and Desktop Editor tracked separately under strict non-equivalence policy |
| **3** | **Build, Lint & Automated Test Logs** | [`docs/evidence/afterlight/02_BUILD_AND_TEST_LOGS.md`](./02_BUILD_AND_TEST_LOGS.md) | **`PASS — LOCAL`** & **`PASS — MOCKED`** | `lint` (`0` errors), `build`, `test:afterlight` (`9/9` local), `test:afterlight:horizon` (`13/13` mocked) |
| **4** | **Scene Assembly Guide & Wiring Matrix** | [`docs/AFTERLIGHT_SCENE_MANIFEST.md`](../../AFTERLIGHT_SCENE_MANIFEST.md), [`docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md`](../../AFTERLIGHT_EDITOR_WIRING_MATRIX.md), [`docs/AFTERLIGHT_EDITOR_FINAL_ASSEMBLY.md`](../../AFTERLIGHT_EDITOR_FINAL_ASSEMBLY.md) | **`VERIFIED`** *(Docs Ready)* · **`NOT TESTED`** *(Scene Build)* | Hierarchy, transforms, `26` `AfterlightWorldManager` props, `14` triggers, `1` Screen Overlay, PPV `Afterlight:CampaignState` |
| **5** | **Editor Acceptance Checklist (`11/11`)** | [`docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md`](../../AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md) (Part A) | **`NOT TESTED`** / **`BLOCKED`** | Requires opening Meta Horizon Desktop Editor / Horizon Studio under creator account |
| **6** | **Mobile QA Checklist & Device Matrix (`MOB-01`–`MOB-12`)** | [`docs/AFTERLIGHT_MOBILE_QA.md`](../../AFTERLIGHT_MOBILE_QA.md) & [`03_MOBILE_READINESS_AND_DEVICE_MATRIX.md`](./03_MOBILE_READINESS_AND_DEVICE_MATRIX.md) | **`PASS — LOCAL`** *(UI Code Audit)* · **`NOT TESTED`** *(Physical Phones)* | `54` Pressables `>=44px` & safe-area padding verified in source; physical iOS & Android tests remain `NOT TESTED` |
| **7** | **Screenshot Capture Plan** | [`docs/evidence/afterlight/04_CAPTURE_AND_VIDEO_PLAN.md`](./04_CAPTURE_AND_VIDEO_PLAN.md) | **`NOT TESTED`** / **`BLOCKED`** | Planned captures (`editor_*.png`, `mob01..mob11.png`, `horizon_public_listing.png`, `devpost_submission_receipt.png`) awaiting physical runs |
| **8** | **Gameplay Video Recording Plan** | [`docs/evidence/afterlight/04_CAPTURE_AND_VIDEO_PLAN.md`](./04_CAPTURE_AND_VIDEO_PLAN.md) | **`NOT TESTED`** / **`BLOCKED`** | Planned continuous unedited phone recording (`afterlight_mobile_playtest.mp4`) awaiting physical device capture |
| **9** | **Public Publishing Checklist** | [`docs/AFTERLIGHT_PUBLISHING_CHECKLIST.md`](../../AFTERLIGHT_PUBLISHING_CHECKLIST.md) | **`PENDING PUBLICATION`** / **`BLOCKED`** | Local & mocked checks ready; Editor, Mobile, Public Publish & Freeze gates blocked until Studio & phone QA complete |
| **10** | **Devpost Submission & Link Register** | [`04_CAPTURE_AND_VIDEO_PLAN.md`](./04_CAPTURE_AND_VIDEO_PLAN.md), [`05_WEB_DEPLOYMENT_PLAN.md`](./05_WEB_DEPLOYMENT_PLAN.md), [`docs/AFTERLIGHT_DEVPOST_SUBMISSION.md`](../../AFTERLIGHT_DEVPOST_SUBMISSION.md) | **`VERIFIED`** *(Draft Ready)* · **`PENDING PUBLICATION`** *(Horizon URL)* | GitHub `main` verified @ `a519dc11...`; Horizon URL `PENDING — NOT YET PUBLISHED`; public unauthenticated Dr. T URL `NOT DEPLOYED` |
