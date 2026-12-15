# AFTERLIGHT — Official Meta Horizon Compatibility Matrix

**Verified Against:**
- Meta Horizon Worlds TypeScript API Documentation (`https://developers.meta.com/horizon/`)
- Scripting Your World Reference (`https://developers.meta.com/horizon/learn/videos/scripting-your-world/`)
- Meta Horizon Creator Competition: Game Build 2026 Official Rules (`https://mhcp-game-build.devpost.com/rules`)

**Audit Date:** December 14, 2026 *(Phase 7 Release Integrity Audit)*

> **Verification Boundary Notice:** This matrix strictly distinguishes five separate verification states: (1) **Horizon API patterns identified in source** (`PASS`), (2) **TypeScript compilation & mocked Node.js harness** (`PASS`), (3) **Live Meta Horizon Studio import & runtime** (`NOT TESTED`), (4) **Live Meta Horizon Desktop Editor verification** (`NOT TESTED`), and (5) **Physical iOS/Android mobile device verification** (`NOT TESTED`). Live Studio and Desktop Editor behavior must **not** be assumed identical until both have been tested separately.

---

## 1. TypeScript Modules & Simulation Logic

| Feature / File | Target Horizon Mechanism | Verification Classification | Notes & Required Adaptation |
|---|---|---|---|
| Pure Simulation Core (`AfterlightSimulation.ts`) | Standard ES2020 TypeScript module inside Horizon `Scripts` | **Source API Pattern (`PASS`) + TS/Harness (`PASS`)** · **Live Studio/Editor (`NOT TESTED`)** | Zero `window`, `document`, DOM, or Node-only imports. |
| 5 Raw Resources, 5 Crafting Recipes, 7 Buildings, 8 Techs, 3 Eras | Pure TypeScript state machine (`AfterlightSimulation.ts`) | **Source API Pattern (`PASS`) + TS/Harness (`PASS`)** · **Live Studio/Editor (`NOT TESTED`)** | Full mechanics ported with deterministic math and seeded crisis selection (`seed` derived from `day` + `expeditionsCompleted`). |
| Progressive Daily Objectives & 3 Endings (`FLOURISHING`, `FRAGILE`, `COLLAPSE`) | Pure state evaluation + UI bindings | **Source API Pattern (`PASS`) + TS/Harness (`PASS`)** · **Live Studio/Editor (`NOT TESTED`)** | Evaluated after every build, day advance, or crisis resolution. |

---

## 2. Meta Horizon World & Component APIs (`horizon/core`)

| Feature / System | Identified Horizon API Pattern | Verification Classification | Notes |
|---|---|---|---|
| World Controller Component | `hz.Component` + `static propsDefinition` (`26` props) + `hz.Component.register(...)` | **Source API Pattern (`PASS`) + TS/Harness (`PASS`)** · **Live Studio/Editor (`NOT TESTED`)** | Uses `PropTypes.Entity`, `PropTypes.String`, `PropTypes.Boolean`. Avoids capitalized `Number`/`String` TS wrappers. |
| Resource Node & Building Interaction | `this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnPlayerEnterTrigger, ...)` & UI `Pressable` | **Requires scene assembly** · **Live Studio/Editor (`NOT TESTED`)** | Trigger Gizmos (`14`) + visual 3D/2.5D props in the Horizon valley scene must be linked in the Inspector. |
| Visual Valley Progression (Ruins → Solar Sanctuary) | `entity.visible.set(boolean)` on grouped props (`shelterL1..L3`, `beaconPlinth`, `beaconArray`, `beaconFlame`, etc.) | **Requires scene assembly** · **Live Studio/Editor (`NOT TESTED`)** | Script toggles visibility per building level and era; 3D scene props must be assembled in Studio / Desktop Editor. |
| Audio Feedback (Gather, Craft, Build, Crisis, Victory, Ambient) | `entity.as(hz.AudioGizmo)?.play()` / `.stop()` | **Source API Pattern (`PASS`)** · **Physical Device Audio (`NOT TESTED`)** | Browser Web Audio API (`soundEngine.ts`) is **Unsupported** in Horizon runtime. Replaced with `AudioGizmo` references on `AfterlightWorldManager`. |
| Particle Burst Feedback | `entity.as(hz.ParticleGizmo)?.play()` | **Source API Pattern (`PASS`)** · **Live Studio/Editor (`NOT TESTED`)** | Optional VFX gizmo reference attached to beacon/camp build burst. |
| Player Entry / Exit Lifecycle | `hz.CodeBlockEvents.OnPlayerEnterWorld` / `OnPlayerExitWorld` | **Source API Pattern (`PASS`) + TS/Harness (`PASS`)** · **Live Studio/Editor (`NOT TESTED`)** | Restores PPV or active in-memory session on join and flushes state on exit. |

---

## 3. Mobile Custom UI (`horizon/ui`)

| Feature / System | Verified Horizon API | Compatibility Status | Notes |
|---|---|---|---|
| Web React UI (`AfterlightGame.tsx`, `SettlementCanvas.tsx`) | React DOM / SVG / Tailwind | **Unsupported** inside Horizon Worlds | Horizon Worlds does **not** run React DOM or Tailwind; replaced natively by `AfterlightMobileUI.ts`. |
| Native Mobile Thumb-Zone HUD | `ui.UIComponent`, `ui.View`, `ui.Text`, `ui.Pressable`, `ui.ScrollView`, `ui.Binding` | **Source API Pattern (`PASS`) + TS/Harness (`PASS — MOCKED`)** · **Live Studio/Editor/Device (`NOT TESTED`)** | Implemented in `horizon-worlds/afterlight/AfterlightMobileUI.ts` with `Screen Overlay` Custom UI Gizmo layout and readable `>= 44` density-independent touch buttons. |
| Multi-Panel Switching (`Camp`, `Craft`, `Build`, `Tech`) & Modals (`Tutorial`, `Crisis`, `Pause`, `Ending`) | Reactive `ui.Binding<string>` / visibility styles + `hz.NetworkEvent` actions | **Source API Pattern (`PASS`) + TS/Harness (`PASS — MOCKED`)** · **Live Studio/Editor (`NOT TESTED`)** | Implemented cleanly inside `AfterlightMobileUI.ts` without constructing new UI trees per tick; `OpenTab` & `Snapshot` events scope by `targetPlayerId`. |

---

## 4. Persistence (`persistentStorage`)

| Feature / System | Verified Horizon API | Compatibility Status | Notes |
|---|---|---|---|
| Browser `localStorage` | Web Storage API | **Unsupported** in Horizon Worlds | Must not be used in `horizon-worlds/afterlight/`. |
| Horizon Player Persistent Variables (PPV) | `this.world.persistentStorage.getPlayerVariable<T>(player, key)` / `setPlayerVariable(player, key, value)` | **Source API Pattern (`PASS`) + TS/Harness (`PASS — MOCKED`)** · **Live Studio/Editor/Device (`NOT TESTED`)** | Requires creating Variable Group `Afterlight` with variable `CampaignState` (`Afterlight:CampaignState`) in Horizon Studio / Desktop Editor and debouncing async writes cleanly. Falls back to in-memory session state if the PPV key is not yet configured. |

---

## 5. Testing, Publishing & Competition Compliance

| Requirement | Official Rule / Workflow | Status |
|---|---|---|
| Creation Tool | Built in **Meta Horizon Create** or **Horizon Studio** (no external website/video-only submission) | **Awaiting real-environment verification** (Horizon Studio TS package ready; requires opening Horizon Desktop Editor to assemble scene & publish). |
| Mobile Compatibility | Playable on mobile phone (Meta Horizon mobile app / Editor mobile preview) | **Awaiting real-environment verification** |
| Entry Window & Freeze Rule | First published **Nov 23 – Dec 18, 2026 (1:00 PM PT)**; **no updates, unpublishing, or privating after Dec 18, 2026 1:00 PM PT** until winners announced | Enforced in `docs/AFTERLIGHT_PUBLISHING_CHECKLIST.md`. |
| Genre & Language | `Survival & Resource Management` · English in-game text | **Source Copy Verified (`PASS`) · Live Studio/Editor Listing (`NOT TESTED`)** (100% English in-game copy verified in source). |

---

## 6. Phase 5 Official SDK Audit & Unresolved Runtime Uncertainties

### Verified SDK Safeguards Implemented in Code
- **`ui.UIComponent.initializeUI()`:** Confirmed US English method signature (`initializeUI()`) against `developers.meta.com/horizon/` Custom UI APIs.
- **Server-Player vs Local-Player Guard (`AfterlightMobileUI.ts`):** `world.getLocalPlayer()` returns `world.getServerPlayer()` when a script executes in Default/Server ownership context. `applySnapshot` now computes `isServerCtx` (`localPlayer.id === serverPlayer.id`) so Default-mode UI gizmos do not drop targeted snapshots, while still isolating per-player snapshots in Local ownership mode.
- **Late-Mount Initial State Sync (`AfterlightRequestSyncEvent`):** When `AfterlightMobileUI.start()` runs in non-server Local ownership mode (`!isServerCtx && localPlayer`), it broadcasts `AfterlightRequestSyncEvent` so `AfterlightWorldManager` re-sends the player's current snapshot even if UI mounts after `OnPlayerEnterWorld`.
- **Disconnected Handle Safety (`safePlayerId`):** `AfterlightWorldManager.safePlayerId()` wraps `player.id` reads in `try/catch` to avoid throws on disconnecting player handles.

### Unresolved Runtime Uncertainties (Must Verify in Horizon Desktop Editor & Physical Phone)
1. **`Screen Overlay` Script Execution Ownership:** Whether Horizon Desktop Editor runs `MobileHUD_Gizmo` (`Screen Overlay`) in **Local** ownership per player or **Default** server ownership cannot be proven outside the Editor (`isServerCtx` makes both safe, but visual behavior must be confirmed in Preview Mode).
2. **`AudioGizmo.stop()` Mobile Audio Driver Behavior:** Calling `.stop()` on `ambientAudioEntity` when toggling `SFX: MUTED` is syntactically valid against `horizon/core`, but clean looping/stop behavior across iOS and Android Horizon clients requires real-device testing.
3. **`ScrollView` & Long Label Wrapping on Compact Phones:** `ScrollView` content height, wrapping inside `Craft`/`Build`/`Tech` rows, and safe-area margins around phone notches/home indicators on `360px`-wide screens cannot be visually proven in headless Node.js and require mobile QA captures (`MOB-01`–`MOB-12`).
