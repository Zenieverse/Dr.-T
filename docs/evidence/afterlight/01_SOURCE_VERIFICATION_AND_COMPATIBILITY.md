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

## 2. Five-Tier Verification Classification (Strict Evidence Boundary)

Never conflate static API inspection or Node.js simulation tests with live Meta Horizon Studio or Desktop Editor execution:

| Tier | Scope | Current Status | Notes |
|---|---|---|---|
| **1. Horizon API Patterns Identified in Source** | `horizon/core`, `horizon/ui`, `hz.Component`, `ui.UIComponent`, `initializeUI()`, `PropTypes`, `NetworkEvent`, `LocalEvent`, `CodeBlockEvents`, `persistentStorage`, `AudioGizmo`, `ParticleGizmo` | **`PASS`** | Verified directly in `horizon-worlds/afterlight/*.ts` against Meta Horizon API patterns |
| **2. TypeScript Compile & Mocked Node Harness** | `tsc --noEmit`, `esbuild` CJS bundling of all 5 Horizon `.ts` scripts, mocked `horizon/core` & `horizon/ui` runtime (`test:afterlight:horizon` `13/13`) | **`PASS`** | Proves syntax, type safety, simulation logic, and mocked component wiring only |
| **3. Live Horizon Studio Import & Runtime** | Importing 5 scripts into **Meta Horizon Studio**, Variable Group binding, 3D scene gizmos, Preview execution | **`NOT TESTED`** / **`BLOCKED`** | Horizon Studio access unavailable in headless sandbox; runtime behavior cannot be assumed identical to Desktop Editor |
| **4. Live Horizon Desktop Editor Verification** | Importing 5 scripts into **Meta Horizon Desktop Editor**, assembling `AFTERLIGHT_SCENE_MANIFEST.md`, Preview `11/11` checks | **`NOT TESTED`** / **`BLOCKED`** | Preserved as independent fallback target; requires opening Desktop Editor on user machine |
| **5. Physical Mobile Device Verification** | `MOB-01`–`MOB-12` on real iOS & Android hardware inside Meta Horizon app | **`NOT TESTED`** / **`BLOCKED`** | Visual layout, notch fit, audio halt, and PPV persistence on phones are unverified |

---

## 3. Source API Usage vs. Unverified Runtime Assumptions

| System | Mechanism Used in Code | Classification | Live Verification Status |
|---|---|---|---|
| **TypeScript Script Import** | `5` standalone `.ts` modules intended for Horizon World `Scripts` folder (`1 -> 5` dependency order) | **Source API Pattern** (`tsc` + `esbuild` `PASS`) | **`NOT TESTED`** in Horizon Studio · **`NOT TESTED`** in Desktop Editor |
| **Scene & Visual Progression** | `entity.visible.set(boolean)` across `14` hierarchy groups + `SpawnPoint` | **Source API Pattern** | **`NOT TESTED`** in Horizon Studio · **`NOT TESTED`** in Desktop Editor |
| **Triggers & Stations** | `connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnPlayerEnterTrigger, ...)` | **Source API Pattern** | **`NOT TESTED`** in Horizon Studio · **`NOT TESTED`** in Desktop Editor |
| **Persistent Player State** | `world.persistentStorage.getPlayerVariable` / `setPlayerVariable(player, 'Afterlight:CampaignState', state)` + `350ms` debounce | **Source API Pattern** *(Payload ~2.5 KB)* | **`NOT TESTED`** in Horizon Studio · **`NOT TESTED`** in Desktop Editor *(confirm live Variable Group Object/JSON limits in both)* |
| **Mobile Custom UI & Safe Areas** | `ui.UIComponent` + `Screen Overlay` gizmo + `paddingTop: 28` / `paddingBottom: 22` + `ScrollView` + `minHeight: 44` | **Source API Pattern** | **`NOT TESTED`** on physical iOS/Android screens |
| **Script Execution Mode (Local vs Default)** | `isServerCtx` check (`getLocalPlayer() === getServerPlayer()`) + optional `mobileHudEntity.owner.set(player)` + `AfterlightRequestSyncEvent` | **Defensive Hybrid Pattern** | **`NOT TESTED`** in Horizon Studio · **`NOT TESTED`** in Desktop Editor |
| **Audio & Particle Feedback** | `entity.as(hz.AudioGizmo)?.play()` / `.stop()` and `entity.as(hz.ParticleGizmo)?.play()` | **Source API Pattern** | **`NOT TESTED`** on iOS/Android Horizon audio drivers |
| **Preview & Public Publication** | Preview Mode -> Mobile Preview Link -> Public Release | **External Creator Workflow** | **`BLOCKED`** (Requires creator Meta account login) |

---

## 4. Non-Equivalence Policy: Horizon Studio vs. Desktop Editor
Do **not** assume Meta Horizon Studio and Meta Horizon Desktop Editor execute scripts, `Screen Overlay` ownership, `AudioGizmo.stop()`, or `persistentStorage` Variable Groups identically until **both** environments have been imported and tested separately. Desktop Editor documentation (`docs/AFTERLIGHT_EDITOR_FINAL_ASSEMBLY.md`) remains preserved independently while Horizon Studio access is pending.
