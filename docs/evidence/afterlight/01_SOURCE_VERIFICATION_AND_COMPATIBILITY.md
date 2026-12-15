# 01 — Source Verification & Horizon Studio Compatibility Report

**Audit Timestamp:** `2026-12-14T21:45:00-08:00`  
**Target Package:** `horizon-worlds/afterlight/`  
**Base Remote Commit (`origin/main`):** `eedb6d6ad18a08ad0b1a0a14b5efae6cbd53b591`

---

## 1. Source Audit of All 5 Horizon TypeScript Modules (`PASS`)

| File | Verified Scope | External Imports | Status | Notes |
|---|---|---|---|---|
| `horizon-worlds/afterlight/AfterlightTypes.ts` | Shared state, `seed`, `audioMuted`, crisis, building, worker, tech, and UI snapshot types | None | **`PASS`** | Pure TypeScript interfaces/unions only |
| `horizon-worlds/afterlight/AfterlightSimulation.ts` | Deterministic simulation: `5` raw resources (`9999` cap), `5` recipes, `7` buildings (`L0–L3`), `4` worker roles, `8` techs (`3` Eras), daily objectives, crises, `3` endings (`FLOURISHING`, `FRAGILE`, `COLLAPSE`), `v1->v2` save migration | `./AfterlightTypes` | **`PASS`** | Zero DOM, `window`, `document`, `localStorage`, or Node APIs |
| `horizon-worlds/afterlight/AfterlightWorldManager.ts` | Authoritative `hz.Component`: `26` `propsDefinition` entries, `playerStates` isolation, PPV `Afterlight:CampaignState`, reconnect in-memory fallback, `safePlayerId`, `AfterlightRequestSyncEvent`, `mobileHudEntity.owner.set()`, mute-aware `AudioGizmo` & `ParticleGizmo`, `14` visibility toggles | `horizon/core`, `./AfterlightSimulation`, `./AfterlightTypes` | **`PASS`** | Validated primitive `PropTypes` (`Boolean`, `String`, `Entity`); zero wrapper classes |
| `horizon-worlds/afterlight/AfterlightInteractables.ts` | `AfterlightResourceNodeTrigger` (`5` nodes), `AfterlightBuildingPadTrigger` (`7` pads, `inspectOnly`), `AfterlightStationTrigger` (`tech` / `camp` tabs) | `horizon/core`, `./AfterlightSimulation`, `./AfterlightWorldManager`, `./AfterlightTypes` | **`PASS`** | Validates inspector strings against `HORIZON_NODE_YIELDS` / `HORIZON_BUILDINGS` safely |
| `horizon-worlds/afterlight/AfterlightMobileUI.ts` | `ui.UIComponent` (`Screen Overlay`): safe-area container padding (`paddingTop: 28`, `paddingBottom: 22`), active `[Camp]`/`[Craft]`/`[Build]`/`[Tech]` tab bindings, `54` `>=44px` `Pressable` buttons, `ScrollView` tab bodies, `isServerCtx` (`getServerPlayer()`) guard, `AfterlightRequestSyncEvent`, `UINode.if` modals | `horizon/core`, `horizon/ui`, `./AfterlightSimulation`, `./AfterlightWorldManager`, `./AfterlightTypes` | **`PASS`** | `initializeUI()` US spelling verified against Meta docs; zero per-tick tree rebuilds |

---

## 2. Confirmed Horizon Studio / Desktop Editor APIs vs. Unverified Runtime Assumptions

| System | Mechanism Used in Code | Classification | Honest Verification Status |
|---|---|---|---|
| **TypeScript Script Import** | `5` standalone `.ts` modules copied into Horizon World `Scripts` folder (`1 -> 5` dependency order) | **Confirmed Official Workflow** *(Import mechanics)* | **`NOT TESTED`** in live Studio GUI (compiled cleanly via `tsc --noEmit` + `esbuild` CJS locally) |
| **Scene & Visual Progression** | `entity.visible.set(boolean)` across `14` hierarchy groups + `SpawnPoint` | **Confirmed `horizon/core` Pattern** | **`NOT TESTED`** in Studio viewport (3D assets must be built manually in Studio / Desktop Editor) |
| **Triggers & Stations** | `connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnPlayerEnterTrigger, ...)` | **Confirmed `horizon/core` API** | **`NOT TESTED`** with live avatar capsules in Studio Preview |
| **Persistent Player State** | `world.persistentStorage.getPlayerVariable` / `setPlayerVariable(player, 'Afterlight:CampaignState', state)` + `350ms` debounce | **Confirmed `horizon/core` API** | **`NOT TESTED`** against live Horizon Variable Group `Afterlight` -> `CampaignState` *(object size ~2.5 KB tested < 10 KB bound; confirm Editor PPV Object/JSON limit in Preview)* |
| **Mobile Custom UI & Safe Areas** | `ui.UIComponent` + `Screen Overlay` gizmo + `paddingTop: 28` / `paddingBottom: 22` + `ScrollView` + `minHeight: 44` | **Confirmed `horizon/ui` API** *(Layout ergonomics unverified visually)* | **`NOT TESTED`** on physical iOS/Android screens (`ScrollView` wrapping & notch fit require physical capture) |
| **Script Execution Mode (Local vs Default)** | `isServerCtx` check (`getLocalPlayer() === getServerPlayer()`) + optional `mobileHudEntity.owner.set(player)` + `AfterlightRequestSyncEvent` | **Hybrid Defensive Pattern** | **`NOT TESTED`** in live Studio Preview (guards both Local and Default `Screen Overlay` assignments cleanly) |
| **Audio & Particle Feedback** | `entity.as(hz.AudioGizmo)?.play()` / `.stop()` and `entity.as(hz.ParticleGizmo)?.play()` | **Confirmed `horizon/core` API** | **`NOT TESTED`** on iOS/Android Horizon audio drivers (`AudioGizmo.stop()` looping/halt must be checked by ear) |
| **Preview & Public Publication** | Horizon Studio / Desktop Editor Preview Mode -> Mobile Preview Link -> Public Release | **Confirmed Creator Workflow** | **`BLOCKED`** (Requires creator Meta account & Horizon Studio login) |

---

## 3. Desktop Editor Fallback Policy
Meta **Horizon Studio** builds on and expands **Meta Horizon Desktop Editor** with the same `horizon/core` and `horizon/ui` TypeScript component model. Both workflows use the identical `horizon-worlds/afterlight/` package (`1 -> 5` script import order + `docs/AFTERLIGHT_SCENE_MANIFEST.md`). While direct Studio access is pending, the Desktop Editor assembly workflow in `docs/AFTERLIGHT_EDITOR_FINAL_ASSEMBLY.md` remains 100% preserved and ready.
