# AFTERLIGHT — Meta Horizon QA & Integration Test Report

**Date:** December 13, 2026  
**Automated Suites Executed:**
- `npm run test:afterlight` (**8/8 PASSED** — Web simulation & campaign verification)
- `npm run test:afterlight:horizon` (**12/12 PASSED** — Horizon TS compilation via `esbuild` + Simulated Horizon Core/UI Runtime Harness)
- `compile_applet` (`npm run build`) & `lint_applet` (`tsc --noEmit`) (**PASSED — 0 errors**)

> **Honesty Boundary Notice:** Groups 1–12 below were verified inside Node.js using an `esbuild` CJS transform + mock `horizon/core` & `horizon/ui` runtime shim (`scripts/test-afterlight-horizon.ts`). Live execution inside **Meta Horizon Desktop Editor** and on an **actual mobile phone running the Meta Horizon app** cannot run inside this AI Studio container and remains marked **PENDING LIVE DEVICE TEST**.

---

## Automated Horizon Parity Matrix (12/12 Passed in Simulated Runtime)

| # | Test Group | Test Procedure | Expected Result | Actual Result | Automated Status | Real Horizon Device Status |
|---|---|---|---|---|---|---|
| 1 | World initialization & loading | Instantiate `AfterlightWorldManager`, `AfterlightMobileUI`, fire `OnPlayerEnterWorld` | Day 1 PLAYING, Era 1 props visible (`ruinsGroup: true`), `era2Turbines: false` | Day 1 PLAYING, `era2Turbines === false`, UI `View` rendered | **PASS (Simulated)** | **PENDING** |
| 2 | Resource gathering | Fire `AfterlightResourceNodeTrigger` (`orchard`) + 3 `AfterlightGatherEvent` calls | Raw resources increase, AudioGizmo + ParticleGizmo fire, 4 AP cap enforced | Food increased (`> 18`), `nodeAudio` & `nodeVfx` = 1, AP = 0 | **PASS (Simulated)** | **PENDING** |
| 3 | Crafting | Run all 5 recipes (`purify_water`, `kiln_charcoal`, `forge_tools`, `herbal_medicine`, `solar_glass`) | Inputs consumed, outputs granted, tech/Forge gates enforced | All 5 recipes produced exact yields & gated properly | **PASS (Simulated)** | **PENDING** |
| 4 | Construction & upgrades | Build `shelter` via `AfterlightBuildEvent`, inspect `waterFilter` via pad trigger | Shelter Level 1, capacity 6→10, `shelterL1` visible, inspector updates | `shelter = 1`, `capacity = 10`, `shelterL1 === true`, `activeBuilding = waterFilter` | **PASS (Simulated)** | **PENDING** |
| 5 | Worker allocation | Adjust `forager` (-1) and `medic` (+1) via `AfterlightAssignWorkerEvent` | Workers obey population cap & update daily projection | `workers.medic === 1` | **PASS (Simulated)** | **PENDING** |
| 6 | Technology progression | Research all 8 technologies sequentially across Eras 1–3 | Prerequisites enforced, Era shifts 1 → 2 → 3 | `unlockedTechs.length === 8`, `era === 3` | **PASS (Simulated)** | **PENDING** |
| 7 | Crisis & consequence engine | Advance Day 2 → Day 3 (`advanceDay`), inspect `activeCrisis`, resolve choice | Day 3 triggers `CRISIS`, plays `crisisAudio`, applies consequence | `phase = CRISIS`, `crisisAudio >= 1`, resolved cleanly to `PLAYING` | **PASS (Simulated)** | **PENDING** |
| 8 | Victory, failure & replay | Trigger `FLOURISHING` (Beacon L3 high morale), `FRAGILE` (low morale), `COLLAPSE` (starvation), and `Restart` | All 3 ending tiers reached accurately; Restart resets Day 1 | `FLOURISHING`, `FRAGILE`, `COLLAPSE` matched; Restart reset Day 1 | **PASS (Simulated)** | **PENDING** |
| 9 | Mobile controls & HUD | Inspect `AfterlightMobileUI` bindings & `objectiveText` | Compact HUD, Camp/Craft/Build/Tech panels, >= 44 touch height | `hud.tabTitleText` & `objectiveText` populated cleanly | **PASS (Simulated)** | **PENDING** |
| 10 | Saving & recovery | Gather food, fire `OnPlayerExitWorld`, instantiate fresh manager, fire `OnPlayerEnterWorld` | PPV `Afterlight:CampaignState` saves under 10KB & restores state | Saved payload < 10,240 bytes; fresh manager restored food count | **PASS (Simulated)** | **PENDING** |
| 11 | Audio & visual feedback | Check `AudioGizmo` & `ParticleGizmo` invocation counters | Ambient, gather, craft, build, crisis audio & build VFX triggered | All counters `>= 1` | **PASS (Simulated)** | **PENDING** |
| 12 | Performance & stability | Execute 30-day multi-action simulation soak loop | Zero NaNs, bounded runtime (< 200ms) | Completed 30-day soak in **2.14ms** with zero NaNs | **PASS (Simulated)** | **PENDING** |

---

## Required Human QA Before Public Competition Submission

1. Import `horizon-worlds/afterlight/*.ts` into Meta Horizon Desktop Editor and link scene entities & AudioGizmos.
2. Run a complete mobile playthrough on an Android or iOS device via the Meta Horizon app:
   - Verify no HUD clipping on a 375–430px phone screen.
   - Verify touch tap targets on Camp/Craft/Build/Tech tabs and Crisis choice buttons.
   - Close and reopen the world to verify live Horizon `persistentStorage` PPV recovery.
   - Complete at least one Victory ending and one Restart cycle cleanly.
