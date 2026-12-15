# AFTERLIGHT — Desktop Editor Final Assembly Guide
## Code-Verified Assembly, Gizmo Wiring, Preview Sequence & Recovery Workflow

**Verified Against Actual Package Source (`horizon-worlds/afterlight/`):**
- **Scripts:** `5` `.ts` files (`AfterlightTypes.ts`, `AfterlightSimulation.ts`, `AfterlightWorldManager.ts`, `AfterlightInteractables.ts`, `AfterlightMobileUI.ts`)
- **Registered Horizon Components (`5` classes across `3` files):**
  - `AfterlightWorldManager` (`hz.Component`) — **26 `propsDefinition` entries** (`2` primitive config props, `8` `AudioGizmo` Entity refs, `1` `ParticleGizmo` Entity ref, `14` progression visibility Entity refs, `1` optional `mobileHudEntity` ref)
  - `AfterlightResourceNodeTrigger` (`hz.Component`) — `3` props (`nodeId`, optional `audioFeedbackEntity`, optional `particleFeedbackEntity`) → **5 Resource Triggers**
  - `AfterlightBuildingPadTrigger` (`hz.Component`) — `2` props (`buildingId`, `inspectOnly`) → **7 Building Pad Triggers**
  - `AfterlightStationTrigger` (`hz.Component`) — `3` props (`targetTab`, optional `audioFeedbackEntity`, optional `particleFeedbackEntity`) → **2 Station Triggers** (`Research Bench -> "tech"`, `Council Plaza -> "camp"`)
  - `AfterlightMobileUI` (`ui.UIComponent`) — **0 props** (`Screen Overlay` Custom UI Gizmo)
- **Scene Policy:** Original **Blank World**, **Max Players = `1`** (Single-Player Sanctuary; per-player `playerStates` + `targetPlayerId` Screen Overlay scoping also protects multi-tester preview rooms), **Mobile enabled**, **100% English**.

---

## 1. Exact Script Filenames & Destination Folder
1. Close Meta Horizon Desktop Editor completely before touching external `.ts` files.
2. Copy all **5** `.ts` files from `horizon-worlds/afterlight/` into your new Horizon world's local `Scripts` folder in dependency order (`1 -> 5`) without renaming:
   1. `(Horizon World Scripts)/AfterlightTypes.ts`
   2. `(Horizon World Scripts)/AfterlightSimulation.ts`
   3. `(Horizon World Scripts)/AfterlightWorldManager.ts`
   4. `(Horizon World Scripts)/AfterlightInteractables.ts`
   5. `(Horizon World Scripts)/AfterlightMobileUI.ts`
3. Do not import web React/DOM modules (`src/afterlight/`) into the Horizon `Scripts` folder.

## 2. Script Attachment Targets
- Empty Entity **`WorldManager`** → Attach **`AfterlightWorldManager`**
- Custom UI Gizmo **`MobileHUD_Gizmo`** → Attach **`AfterlightMobileUI`**
- 5 Trigger Gizmos inside `03_Resource_Nodes` → Attach **`AfterlightResourceNodeTrigger`**
- 7 Trigger Gizmos inside `05_Building_Plots_And_Tiers` → Attach **`AfterlightBuildingPadTrigger`**
- 2 Trigger Gizmos inside `04_Camp_Hub_And_Stations` → Attach **`AfterlightStationTrigger`**

## 3. Required Scene Entity Hierarchy
Assemble the scene tree inside a brand-new Blank World (no template/remix):
- `00_Spawn_And_Lighting`: `Spawn_Dawn_Overlook`, `Sky_Dawn_Dome`, `Sign_Arrival_Charter`
- `01_Afterlight_Systems`: `WorldManager`, `MobileHUD_Gizmo`, `Audio_FX` (`8` AudioGizmos), `VFX_FX` (`1` ParticleGizmo)
- `02_Valley_Terrain_And_Eras`: `Valley_Floor_Mesh`, `RuinedSettlementGroup`, `Era2TurbinesGroup`, `Era3SolarGridGroup`
- `03_Resource_Nodes`: `Node_Orchard`, `Node_River`, `Node_Timber`, `Node_Quarry`, `Node_Ruins`
- `04_Camp_Hub_And_Stations`: `Camp_Hearth_Plaza`, `Station_ResearchBench`, `Station_CouncilBell`
- `05_Building_Plots_And_Tiers`: `Pad_Shelter` + `Shelter_L1`/`L2`/`L3`, `Pad_Waterworks` + `Waterworks_Group`, `Pad_Greenhouse` + `Greenhouse_Group`, `Pad_TimberMill` + `TimberMill_Group`, `Pad_Forge` + `Forge_Group`, `Pad_Clinic` + `Clinic_Group`, `Pad_Beacon` + `Beacon_Plinth`/`Array`/`Flame`

## 4. Required Entity Names & Visual Architecture Note
- Entity names in Hierarchy may follow your project conventions, **but** using the exact names above matches `docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md` 1-to-1.
- Every visual progression prop on `AfterlightWorldManager` checks `?.visible.set(...)` safely. If you combine two visuals during early prototyping, leaving a minor group unassigned does not throw—however, wiring all **14 progression entities**, **8 AudioGizmos**, and **1 ParticleGizmo** is required for full Era I -> III + Beacon Stage 1 -> 3 storytelling.

## 5. Entity References & Property Wiring
Wire all `26` properties on `WorldManager` (`AfterlightWorldManager` — `25` core config/audio/VFX/progression props + optional `mobileHudEntity`), `5` `nodeId` strings (`orchard`, `river`, `timber`, `quarry`, `ruins`), `7` `buildingId` strings (`shelter`, `waterFilter`, `greenhouse`, `timberMill`, `forge`, `clinic`, `beacon`), and `2` `targetTab` strings (`tech`, `camp`) using the exact table in `docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md`.

## 6. Trigger Configuration
- Set all **14 Trigger Gizmos** to Detect Players (`OnPlayerEnterTrigger`), roughly `2.5×2×2.5` to `4×2×4` meters around each valley landmark so mobile avatars enter comfortably without pixel-hunting.
- Set `inspectOnly = true` on all `7` `AfterlightBuildingPadTrigger` gizmos so walking over a plot highlights that structure in `MobileHUD_Gizmo` instead of accidentally spending materials before the player reads the cost.

## 7. Audio & Particle Gizmo Configuration
- Place the **8 AudioGizmos** inside `01_Afterlight_Systems/Audio_FX/` with 2D/global audibility (`AMB_ValleyWind` set to Loop).
- Note: Pressing **`SFX: MUTED`** in the HUD stops `ambientAudioEntity` (`.stop()`) and gates all future `playAudioGizmo()` calls.
- Place `VFX_BuildBurst` (`ParticleGizmo`, One-Shot burst) above `Camp_Hearth_Plaza` and wire `buildVfxEntity`.

## 8. Custom UI Configuration (`MobileHUD_Gizmo`)
- Set **Display Mode** to **Screen Overlay** so `AfterlightMobileUI` binds smoothly on mobile phones without world-space occlusion.
- `AfterlightMobileUI` listens on both `AfterlightSnapshotNetworkEvent` and `AfterlightSnapshotLocalEvent`, guards Default/Server execution contexts via `world.getServerPlayer()`, filters Local updates via `targetPlayerId` against `world.getLocalPlayer()`, emits `AfterlightRequestSyncEvent` on client mount so initial snapshots are never missed, and enforces `minHeight: 44` across all `Pressable` buttons.

## 9. Persistent Variable Configuration
- Open **Systems → Variable Groups** in Desktop Editor.
- Create Group **`Afterlight`** → Add Variable **`CampaignState`** (Type: **Object / JSON**, full runtime key: `Afterlight:CampaignState`).
- Leave `enablePersistence = true` on `WorldManager`. Missing/corrupt/`v1` PPV payloads safely migrate or recover via `migrateHorizonCampaign`.

## 10. Preview Mode Validation Sequence
Run in Desktop Editor Preview Mode and log results in `docs/AFTERLIGHT_RELEASE_CANDIDATE_CHECKLIST.md`:
1. **Load & Spawn:** Enter `Spawn_Dawn_Overlook`; verify Day `1/30`, Era `1`, Health `86%`, Hope `78%`, Food `18`, Water `20`, `RuinedSettlementGroup` visible, Era 2/3 & Beacon hidden.
2. **Tutorial Skip & Replay:** Verify Tutorial `1/4` banner → `Skip Tutorial` → `Pause` → `Replay Tutorial`.
3. **Gathering (`5` Nodes):** Walk into Orchard/Spring/Timber/Quarry/Ruins triggers + verify `4 AP` cap stops on 5th attempt with clear status hint.
4. **Crafting (`5` Recipes):** Purify Water (`+Purified Water`), Kiln Charcoal, then unlock Forge/Techs for Tools, Medicine, Solar Glass.
5. **Construction (`7` Buildings):** Construct Shelter `L1->L3` (`shelterL1Entity`..`L3` swap), Waterworks, Greenhouse, Timber Mill, Forge, Clinic, Beacon `1->3`.
6. **Workers (`4` Roles):** Shift `+ / -` on `forager`, `lumberjack`, `crafter`, `medic`; verify net forecast updates & bounds (`0..population`).
7. **Stations & Tech (`8` Techs):** Step into `Station_ResearchBench` (auto-switches HUD to `Tech`), unlock Era 1 -> 2 -> 3 (`Era2TurbinesGroup` & `Era3SolarGridGroup` appear).
8. **Crises & Mute:** Advance to Day 3 Crisis (`Silted Wellspring`), toggle `SFX: MUTED`, verify `[CRISIS]` overlay & zero soft-lock emergency option, resolve cleanly.
9. **Persistence:** Make progress to Day 4+, stop Preview/exit, re-enter Preview, verify Day/resources/buildings restore from `Afterlight:CampaignState`.
10. **Endings & Clean Restart:** Test Beacon Stage 3 Victory (`FLOURISHING` & `FRAGILE`), `COLLAPSE`, and `Restart` (including Restart mid-Crisis).

## 11. Console Error Checklist
- `[ ]` `0` TypeScript compile errors in Horizon Script Console.
- `[ ]` `0` uncaught `ReferenceError` / `TypeError` on `OnPlayerEnterWorld` & `OnPlayerExitWorld`.
- `[ ]` `0` missing entity-cast errors on `AudioGizmo` / `ParticleGizmo`.
- `[ ]` `0` `persistentStorage` Variable Group key mismatch warnings (`Afterlight:CampaignState`).

## 12. Closed-Editor Save & Cache-Safety Workflow
1. Always **Save World** inside Horizon Desktop Editor after verifying Preview Mode.
2. Record **Editor Version**, **World ID**, and **Test Date** inside `docs/AFTERLIGHT_RELEASE_CANDIDATE_CHECKLIST.md`.
3. **NEVER edit or sync TypeScript files externally while Desktop Editor is open.** Always close Desktop Editor cleanly and allow background Horizon processes to stop before copying or pulling updated `.ts` scripts; re-verify script contents before reopening.
