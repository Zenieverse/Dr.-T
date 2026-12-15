# AFTERLIGHT — Competition Evidence Index & Verification Registry

All evidence for **AFTERLIGHT — Rebuild the Last Civilization** uses strictly separated Phase 8 verification statuses so source-code or mocked passes are never confused with live Meta Horizon Studio, Desktop Editor, or physical device acceptance:

- **`VERIFIED`** — Directly confirmed against repository files, hashes, or remote Git state (`PASS` audit).
- **`PASS — LOCAL`** — Executed and passed locally in Node.js / Vite / TypeScript (`tsc --noEmit`, `npm run build`, `npm run test:afterlight`, local HTTP `200` check). Does **not** prove Meta Horizon runtime behavior.
- **`PASS — MOCKED`** — Executed and passed against an `esbuild`-compiled Node.js harness simulating `horizon/core` & `horizon/ui` (`npm run test:afterlight:horizon`). Does **not** prove live Horizon Studio or Desktop Editor runtime behavior.
- **`NOT TESTED`** — Not yet executed in live Meta Horizon Studio, live Desktop Editor, or on physical iOS/Android phones.
- **`BLOCKED`** — Cannot execute inside headless Google AI Studio because it requires creator Meta account login, Horizon Studio/Editor GUI, physical smartphone hardware, or Devpost login.
- **`PENDING PUBLICATION`** — World has not been published publicly on Meta Horizon yet (`Horizon Public URL: PENDING — NOT YET PUBLISHED`).

---

## 1. Evidence Registry

| ID | Artifact / Check | Status | Location / Command | Recorded Details |
|---|---|---|---|---|
| **EV-01** | **Source & Wiring Integrity Audit (`26` WM props, `14` triggers, `1` Screen Overlay)** | **`VERIFIED`** | `horizon-worlds/afterlight/*.ts` vs `docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md` & `docs/AFTERLIGHT_SCENE_MANIFEST.md` | `0` missing/extra/duplicate bindings, `0` type mismatches, `0` unresolved scene entities; `OpenTab` scoped by `targetPlayerId` & exit-save guarded |
| **EV-02** | **TypeScript Typecheck (`tsc --noEmit`)** | **`PASS — LOCAL`** | `npm run lint` | `0` TypeScript errors across `src/`, `horizon-worlds/afterlight/`, and `scripts/` |
| **EV-03** | **Production Build (`vite build` + `server.cjs`)** | **`PASS — LOCAL`** | `npm run build` | Clean Vite frontend & Node server production bundle (`dist/`) |
| **EV-04** | **Web Survival Engine & Edge-Case Suite (`9/9` groups)** | **`PASS — LOCAL`** | `npm run test:afterlight` | Verified initial state, 5 nodes, crafting, buildings, workers, tech/eras, crises, endings, cap `9999`, corrupt/`v1` save migration |
| **EV-05** | **Horizon Runtime Parity & Mocked Integration Suite (`13/13` groups)** | **`PASS — MOCKED`** | `npm run test:afterlight:horizon` | Compiles all 5 Horizon `.ts` files via `esbuild` CJS; tests mocked `NetworkEvent`/`LocalEvent`, PPV `v1->v2` migration, mute+`stop()`, tutorial skip/replay, `AfterlightStationTrigger` + `OpenTab` scoping, `getServerPlayer()` guard, `AfterlightRequestSyncEvent`, `mobileHudEntity.owner.set()`, exit-save guard, `26` props & `>=44px` tap targets |
| **EV-06** | **Official Horizon API Pattern Notes** | **`VERIFIED`** *(Patterns)* / **`NOT TESTED`** *(Live)* | `docs/AFTERLIGHT_HORIZON_COMPATIBILITY_MATRIX.md` | Distinguishes source API patterns from unverified Horizon Studio & Desktop Editor runtime behaviors |
| **EV-07** | **Live Horizon Studio Import & Runtime** | **`NOT TESTED`** / **`BLOCKED`** | Meta Horizon Studio GUI + Preview | Requires creator Meta account login & live Studio import; do not assume identical behavior to Desktop Editor |
| **EV-08** | **Live Desktop Editor World Save, Console & Acceptance (`11/11`)** | **`NOT TESTED`** / **`BLOCKED`** | `docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md` (Part A) · Target captures: `editor_world_overview.png`, `editor_preview_console.png` | Requires blank world assembly per `docs/AFTERLIGHT_SCENE_MANIFEST.md` & Preview verification |
| **EV-09** | **Physical Mobile Screenshots (`MOB-01`–`MOB-11`)** | **`NOT TESTED`** / **`BLOCKED`** | `docs/AFTERLIGHT_MOBILE_QA.md` · Target captures: `docs/evidence/afterlight/mob01_launch.png` .. `mob11_ending_restart.png` | Unedited screenshots from physical iOS/Android Meta Horizon mobile app |
| **EV-10** | **Continuous Physical Mobile Gameplay Video (`MOB-12`)** | **`NOT TESTED`** / **`BLOCKED`** | Target capture: `docs/evidence/afterlight/afterlight_mobile_playtest.mp4` | Single continuous unedited smartphone recording (`launch -> play -> crisis -> restart`) |
| **EV-11** | **Public Horizon World Publication & URL** | **`PENDING PUBLICATION`** | `docs/AFTERLIGHT_DEVPOST_SUBMISSION.md` (`PENDING — NOT YET PUBLISHED`) · Target capture: `horizon_public_listing.png` | Publish **Public** before **Dec 18, 2026 1:00 PM PT** & verify non-owner access on a second device |
| **EV-12** | **Devpost Competition Submission & Receipt** | **`BLOCKED`** | `https://mhcp-game-build.devpost.com/` · Target capture: `docs/evidence/afterlight/devpost_submission_receipt.png` | Manual Devpost submission by Zenieverse after EV-07 through EV-11 pass |

---

## 2. Organized Evidence Package & Planned Real Captures (`docs/evidence/afterlight/`)

Engineering & QA readiness documentation stored in `docs/evidence/afterlight/`:
- `docs/evidence/afterlight/README.md` — Master 10-point index using Phase 8 evidence statuses
- `docs/evidence/afterlight/01_SOURCE_VERIFICATION_AND_COMPATIBILITY.md` — Source verification & 5-tier Horizon Studio vs Desktop Editor boundary
- `docs/evidence/afterlight/02_BUILD_AND_TEST_LOGS.md` — Local build, lint, test, and mocked harness logs
- `docs/evidence/afterlight/03_MOBILE_READINESS_AND_DEVICE_MATRIX.md` — Code-level mobile HUD audit (`PASS — LOCAL`) & iOS/Android physical test matrix (`NOT TESTED`)
- `docs/evidence/afterlight/04_CAPTURE_AND_VIDEO_PLAN.md` — Capture schedule, exact filenames, and Devpost link register
- `docs/evidence/afterlight/05_WEB_DEPLOYMENT_PLAN.md` — Separate web deployment plan for `/afterlight` & `/?tab=afterlight`

During manual Editor, physical-device, public-publish, and Devpost steps, save **real, unedited** captures into `docs/evidence/afterlight/` using these exact filenames (do **not** commit placeholder/mocked images):
1. `editor_world_overview.png` — Assembled valley overview inside Horizon Studio / Desktop Editor
2. `editor_preview_console.png` — Preview Console showing `0` TypeScript/runtime errors
3. `mob01_launch.png`, `mob02_tutorial.png`, `mob03_hud_layout.png`, `mob04_legibility.png`, `mob05_gather_craft.png`, `mob06_build_era2.png`, `mob07_workers.png`, `mob08_crisis.png`, `mob09_muted.png`, `mob10_ppv_reload.png`, `mob11_ending_restart.png` — Unedited smartphone screenshots (`MOB-01`–`MOB-11`)
4. `afterlight_mobile_playtest.mp4` — Unedited continuous mobile gameplay recording (`MOB-12`)
5. `horizon_public_listing.png` — Live Public Horizon listing screenshot (`Survival & Resource Management`, `English`)
6. `devpost_submission_receipt.png` — Final confirmation receipt from `https://mhcp-game-build.devpost.com/`
