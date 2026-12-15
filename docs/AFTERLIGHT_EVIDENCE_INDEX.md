# AFTERLIGHT — Competition Evidence Index & Verification Registry

All evidence for **AFTERLIGHT — Rebuild the Last Civilization** is strictly tagged with one of the five canonical verification states:
- **`automated`** — Verified cleanly via Node.js/TypeScript/Vite/mocked Horizon harness in this environment.
- **`editor-verified`** — Requires human execution inside **Meta Horizon Desktop Editor** (`docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md` Part A).
- **`physical-device-verified`** — Requires human execution on a **physical smartphone** inside the Meta Horizon app (`docs/AFTERLIGHT_MOBILE_QA.md`).
- **`published-live`** — Requires public publication from the user's MHCP Meta account before **Dec 18, 2026 at 1:00 PM PT**.
- **`submission-confirmed`** — Requires final Devpost submit & receipt confirmation by the user on `https://mhcp-game-build.devpost.com/`.

---

## 1. Evidence Registry

| ID | Artifact / Check | Status Tag | Location / Command | Recorded Details |
|---|---|---|---|---|
| **EV-01** | TypeScript Typecheck (`tsc --noEmit`) | **automated** | `npm run lint` | Verified zero TypeScript errors across `src/` and `scripts/` |
| **EV-02** | Production Bundle (`vite build` + server bundle) | **automated** | `npm run build` | Verified clean Vite & esbuild production bundle |
| **EV-03** | Web Survival Engine & Edge-Case Tests (`9/9`) | **automated** | `npm run test:afterlight` | Verified initial state, 5 nodes, crafting, buildings, workers, tech/eras, crises, endings, cap `9999`, corrupt/old save recovery |
| **EV-04** | Horizon Runtime Parity & Edge-Case Harness (`13/13`) | **automated** | `npm run test:afterlight:horizon` | Compiles all 5 `.ts` files in `horizon-worlds/afterlight/` via `esbuild` CJS; tests `NetworkEvent`/`LocalEvent`, PPV `v1->v2` migration, mute, replay tutorial, `AfterlightStationTrigger`, Crisis restart, seeded replay & `>=44px` tap targets |
| **EV-05** | Horizon Official Docs Audit Notes | **automated** | `docs/AFTERLIGHT_HORIZON_COMPATIBILITY_MATRIX.md` | Cross-checked `horizon/core`, `horizon/ui`, `UINode.if`, `NetworkEvent`, and `persistentStorage` patterns |
| **EV-06** | Horizon Desktop Editor World Save & Console Log | **editor-verified** *(Pending)* | `docs/evidence/afterlight/editor_preview_console.png` | Open after assembling `docs/AFTERLIGHT_SCENE_MANIFEST.md` in Desktop Editor |
| **EV-07** | Editor Full Playthrough & Restart Verification | **editor-verified** *(Pending)* | `docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md` (Part A, `11/11`) | Record Horizon Desktop Editor version, World ID, and date |
| **EV-08** | Physical Mobile Screenshots (`MOB-01`..`MOB-11`) | **physical-device-verified** *(Pending)* | `docs/evidence/afterlight/mob01_launch.png` .. `mob11_ending_restart.png` | Unedited screenshots from physical iOS/Android Meta Horizon app |
| **EV-09** | Continuous Mobile Gameplay Recording | **physical-device-verified** *(Pending)* | `docs/evidence/afterlight/afterlight_mobile_playtest.mp4` | Unedited single continuous phone playtest recording |
| **EV-10** | Live Public Horizon World URL & Non-Owner Check | **published-live** *(Pending)* | `docs/AFTERLIGHT_DEVPOST_SUBMISSION.md` | Public Horizon game URL opened & verified from tester account |
| **EV-11** | Devpost Competition Receipt Screenshot & Entry URL | **submission-confirmed** *(Pending)* | `docs/evidence/afterlight/devpost_submission_receipt.png` | Saved after submitting on `https://mhcp-game-build.devpost.com/` prior to **Dec 18, 2026 1:00 PM PT** |

---

## 2. Organized Evidence Package & Capture Directory (`docs/evidence/afterlight/`)

Pre-submission engineering & QA reports created in `docs/evidence/afterlight/`:
- `docs/evidence/afterlight/README.md` — Master 10-point index (`PASS` / `FAIL` / `BLOCKED` / `NOT TESTED`)
- `docs/evidence/afterlight/01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md` — Phase 1 audit & Horizon Studio / Desktop Editor matrix
- `docs/evidence/afterlight/02_BUILD_AND_TEST_LOGS.md` — Verified build, lint, parity & HTTP smoke test logs
- `docs/evidence/afterlight/03_MOBILE_READINESS_AND_DEVICE_MATRIX.md` — Mobile safe-area audit & iOS/Android physical QA matrix
- `docs/evidence/afterlight/04_CAPTURE_AND_VIDEO_PLAN.md` — Screenshot plan, continuous gameplay video plan & Devpost link register
- `docs/evidence/afterlight/05_WEB_DEPLOYMENT_PLAN.md` — Separate web deployment plan for `/afterlight` & `/?tab=afterlight`

Place all real captures gathered during manual steps under `docs/evidence/afterlight/` using exact lowercase filenames:
- `editor_world_overview.png` — Assembled valley overview inside Meta Horizon Desktop Editor
- `editor_preview_console.png` — Script Console showing `0` TypeScript/runtime errors
- `mob01_launch.png` .. `mob11_ending_restart.png` — Unedited phone captures matching `docs/AFTERLIGHT_MOBILE_QA.md`
- `afterlight_mobile_playtest.mp4` — Unedited continuous mobile gameplay video
- `horizon_public_listing.png` — Public Horizon storefront listing screenshot with `Public` visibility
- `devpost_submission_receipt.png` — Final confirmation page from `https://mhcp-game-build.devpost.com/`
