# AFTERLIGHT Phase 2 — Baseline & Preservation Audit

**Date:** December 13, 2026  
**Baseline `origin/main` SHA:** `b6a16cd745c8169a10a7f46f43bf78c6190302b9`  
**Routes Preserved:** `/?tab=afterlight`, `#afterlight`, `/afterlight` (standalone viewport)  
**Unrelated Dr. T Modules Status:** Untouched and isolated

---

## 1. Existing Completed Features (Verified at Baseline)

- **Core Simulation (`src/afterlight/engine/types.ts`, `gameData.ts`, `gameEngine.ts`):**
  - Difficulty presets: `relaxed` (*Solarpunk*), `standard` (*Frontier*, 30-day campaign), `hardship` (*Hardship*).
  - 5 Raw Resources: `food`, `water`, `wood`, `stone`, `metal` collected via 5 valley nodes (`orchard`, `river`, `timber`, `quarry`, `ruins`) and passive worker/building production.
  - 5 Crafting Conversions: `Purified Water`, `Kiln Charcoal`, `Forged Tools`, `Herbal Medicine`, `Solar Glass` with input/tech/building validation.
  - 7 Multi-Tier Buildings (Levels 0–3): `Shelter Quarter`, `Waterworks`, `Solar Greenhouse`, `Timber Mill`, `Salvage Forge`, `Field Clinic`, `Great Solar Beacon`.
  - 4 Workforce Roles: `forager`, `lumberjack`, `crafter`, `medic` capped by population (`6` starting, expanded by Shelter levels).
  - 8 Technologies across 3 Eras (`Slow-Sand Filtration`, `Compost & Crop Rotation`, `Charcoal Metallurgy`, `Reinforced Timber Framing`, `Botanical Tinctures`, `Hydro-Mechanical Wheel`, `Photovoltaic Glass`, `Horizon Beacon Optics`).
  - 8 Escalating Crises (`silted_wellspring`, `stranded_travelers`, `ash_squall`, `crop_blight`, `fever_outbreak`, `collapsed_overpass`, `winter_cold_snap`, `council_dispute`) with consequence-driven decision choices.
  - Local persistence via `localStorage` (`afterlight_civilization_save_v1`) and instant restart/replay.
- **Interactive UI & Audio (`src/afterlight/ui/AfterlightGame.tsx`, `SettlementCanvas.tsx`, `AfterlightHorizonModal.tsx`, `src/afterlight/audio/soundEngine.ts`):**
  - Title screen, 4-step Day 1 guided tutorial, interactive valley SVG map with generated dawn/storm/victory/portrait art, mobile thumb-zone bottom tabs (`Camp`, `Craft`, `Build`, `Tech`), pause menu, ending scorecard, and Web Audio procedural SFX.

---

## 2. Existing Horizon Export Architecture (Pre-Phase 2 Baseline)

Found under `horizon-worlds/afterlight/`:
- `AfterlightTypes.ts` — Snapshot payload types.
- `AfterlightWorldManager.ts` — Starter manager (only implemented 3 crafting recipes and `beacon` upgrades; lacked full 7 buildings, 8 techs, 4 worker roles, 8 crises, daily objectives, and Horizon `persistentStorage` integration).
- `AfterlightInteractables.ts` — Basic `OnPlayerEnterTrigger` node component.
- `AfterlightMobileUI.ts` — Minimal 4-button Custom UI strip (lacked Build/Craft/Tech/Crew/Crisis/Tutorial/Victory views).

---

## 3. Phase 2 Scope: Files Modified vs. Untouched

- **Files Enhanced / Added:**
  - `src/afterlight/engine/types.ts`, `gameEngine.ts`, `src/afterlight/ui/AfterlightGame.tsx` — Add progressive daily objectives and explicit `FLOURISHING` / `FRAGILE` / `COLLAPSE` campaign ending classification while keeping existing mechanics & tests 100% compatible.
  - `horizon-worlds/afterlight/AfterlightSimulation.ts` *(New)* — Complete zero-DOM Horizon-ready TypeScript simulation core porting 100% of resource gathering, crafting, construction, worker allocation, 8-tech 3-era progression, daily objectives, seeded crisis engine, and 3-tier endings.
  - `horizon-worlds/afterlight/AfterlightTypes.ts`, `AfterlightWorldManager.ts`, `AfterlightInteractables.ts`, `AfterlightMobileUI.ts` — Full Meta Horizon Worlds v2 (`horizon/core`, `horizon/ui`, `persistentStorage`, `AudioGizmo`, `ParticleGizmo`) implementation with scene progression entity props and complete mobile Custom UI.
  - `scripts/test-afterlight-horizon.ts` *(New)* — 12-group Horizon parity & mock-runtime integration suite (`npm run test:afterlight:horizon`).
  - `docs/AFTERLIGHT_*.md` — Phase 0–12 engineering, compatibility, QA, publishing, Devpost, and delivery documentation.
- **Files Untouched:**
  - All non-Afterlight Dr. T modules (`VitalGarden`, `PresageSense`, `HealthAlert`, `ZenTown`, `CareBridge`, `HatBridge`, `CMC`, `BuildArena`, `SolarFilament`, etc.), `server.ts`, `firestore.rules`.

---

## 4. Known Limitations at Baseline

1. **Runtime Environment Boundary:** This workspace runs Node.js/Web tooling and does **not** include the Meta Horizon Desktop Editor runtime, `horizon/core` compiler, or Meta account publishing credentials.
2. **Persistence Limitation:** Existing `localStorage` is browser-only and must be replaced inside Horizon Worlds by `this.world.persistentStorage.getPlayerVariable` / `setPlayerVariable` backed by a configured Horizon Variable Group.

---

## 5. Baseline Verification Output

- `npm run test:afterlight`: **PASSED (8/8 test groups)**
- `compile_applet` (`npm run build`): **PASSED**
- `lint_applet` (`tsc --noEmit`): **PASSED (0 errors)**
