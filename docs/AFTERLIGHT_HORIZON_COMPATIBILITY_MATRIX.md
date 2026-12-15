# AFTERLIGHT — Official Meta Horizon Compatibility Matrix

**Verified Against:**
- Meta Horizon Worlds TypeScript API Documentation (`https://developers.meta.com/horizon/`)
- Scripting Your World Reference (`https://developers.meta.com/horizon/learn/videos/scripting-your-world/`)
- Meta Horizon Creator Competition: Game Build 2026 Official Rules (`https://mhcp-game-build.devpost.com/rules`)

**Audit Date:** December 14, 2026 *(Phase 5 SDK Audit)*

---

## 1. TypeScript Modules & Simulation Logic

| Feature / File | Target Horizon Mechanism | Compatibility Status | Notes & Required Adaptation |
|---|---|---|---|
| Pure Simulation Core (`AfterlightSimulation.ts`) | Standard ES2020 TypeScript module inside Horizon `Scripts` | **Directly compatible** | Zero `window`, `document`, DOM, or Node-only imports; runs cleanly inside Horizon TS runtime. |
| 5 Raw Resources, 5 Crafting Recipes, 7 Buildings, 8 Techs, 3 Eras | Pure TypeScript state machine (`AfterlightSimulation.ts`) | **Directly compatible** | Full mechanics ported with deterministic math and seeded crisis selection (`seed` derived from `day` + `expeditionsCompleted`). |
| Progressive Daily Objectives & 3 Endings (`FLOURISHING`, `FRAGILE`, `COLLAPSE`) | Pure state evaluation + UI bindings | **Directly compatible** | Evaluated after every build, day advance, or crisis resolution. |

---

## 2. Meta Horizon World & Component APIs (`horizon/core`)

| Feature / System | Verified Horizon API | Compatibility Status | Notes |
|---|---|---|---|
| World Controller Component | `hz.Component` + `static propsDefinition` + `hz.Component.register(...)` | **Requires adaptation** (Ported in `AfterlightWorldManager.ts`) | Uses `PropTypes.Entity`, `PropTypes.Number`, `PropTypes.String`, `PropTypes.Boolean`. Avoids capitalized `Number`/`String` TS wrappers. |
| Resource Node & Building Interaction | `this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnPlayerEnterTrigger, ...)` & UI `Pressable` | **Requires native implementation** (in Horizon scene) | Trigger Gizmos + visual 3D/2.5D props in the Horizon valley scene must be linked in the Inspector. |
| Visual Valley Progression (Ruins → Solar Sanctuary) | `entity.visible.set(boolean)` on grouped props (`shelterL1..L3`, `beaconPlinth`, `beaconArray`, `beaconFlame`, etc.) | **Requires native implementation** (scene geometry) + **Awaiting real-environment verification** | Script toggles visibility per building level and era; 3D scene props must be assembled in Horizon Studio. |
| Audio Feedback (Gather, Craft, Build, Crisis, Victory, Ambient) | `entity.as(hz.AudioGizmo)?.play()` / `.stop()` | **Requires adaptation** | Browser Web Audio API (`soundEngine.ts`) is **Unsupported** in Horizon runtime. Replaced with `AudioGizmo` references on `AfterlightWorldManager`. |
| Particle Burst Feedback | `entity.as(hz.ParticleGizmo)?.play()` | **Requires adaptation** | Optional VFX gizmo references attached to resource nodes and beacon upgrade pad. |
| Player Entry / Exit Lifecycle | `hz.CodeBlockEvents.OnPlayerEnterWorld` / `OnPlayerExitWorld` | **Directly compatible** | Restores or initializes player campaign snapshot on join and flushes state safely on exit. |

---

## 3. Mobile Custom UI (`horizon/ui`)

| Feature / System | Verified Horizon API | Compatibility Status | Notes |
|---|---|---|---|
| Web React UI (`AfterlightGame.tsx`, `SettlementCanvas.tsx`) | React DOM / SVG / Tailwind | **Unsupported** inside Horizon Worlds | Horizon Worlds does **not** run React DOM or Tailwind; replaced natively by `AfterlightMobileUI.ts`. |
| Native Mobile Thumb-Zone HUD | `ui.UIComponent`, `ui.View`, `ui.Text`, `ui.Pressable`, `ui.ScrollView`, `ui.Binding` | **Requires adaptation** + **Awaiting real-environment verification** | Implemented in `horizon-worlds/afterlight/AfterlightMobileUI.ts` with `Screen Overlay` Custom UI Gizmo layout and readable `>= 44` density-independent touch buttons. |
| Multi-Panel Switching (`Camp`, `Craft`, `Build`, `Tech`) & Modals (`Tutorial`, `Crisis`, `Pause`, `Ending`) | Reactive `ui.Binding<string>` / visibility styles + `hz.NetworkEvent` actions | **Requires adaptation** | Implemented cleanly inside `AfterlightMobileUI.ts` without constructing new UI trees per tick. |

---

## 4. Persistence (`persistentStorage`)

| Feature / System | Verified Horizon API | Compatibility Status | Notes |
|---|---|---|---|
| Browser `localStorage` | Web Storage API | **Unsupported** in Horizon Worlds | Must not be used in `horizon-worlds/afterlight/`. |
| Horizon Player Persistent Variables (PPV) | `this.world.persistentStorage.getPlayerVariable<T>(player, key)` / `setPlayerVariable(player, key, value)` | **Requires adaptation** + **Awaiting real-environment verification** | Requires creating Variable Group `Afterlight` with variable `CampaignState` (`Afterlight:CampaignState`) in Horizon Studio and debouncing async writes cleanly to avoid race conditions. Falls back to in-memory session state if the PPV key is not yet configured in the Editor. |

---

## 5. Testing, Publishing & Competition Compliance

| Requirement | Official Rule / Workflow | Status |
|---|---|---|
| Creation Tool | Built in **Meta Horizon Create** or **Horizon Studio** (no external website/video-only submission) | **Awaiting real-environment verification** (Horizon Studio TS package ready; requires opening Horizon Desktop Editor to assemble scene & publish). |
| Mobile Compatibility | Playable on mobile phone (Meta Horizon mobile app / Editor mobile preview) | **Awaiting real-environment verification** |
| Entry Window & Freeze Rule | First published **Nov 23 – Dec 18, 2026 (1:00 PM PT)**; **no updates, unpublishing, or privating after Dec 18, 2026 1:00 PM PT** until winners announced | Enforced in `docs/AFTERLIGHT_PUBLISHING_CHECKLIST.md`. |
| Genre & Language | `Survival & Resource Management` · English in-game text | **Directly compatible** (100% English copy verified). |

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
