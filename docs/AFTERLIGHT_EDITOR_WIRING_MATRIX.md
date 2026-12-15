# AFTERLIGHT — Desktop Editor Exact Wiring Matrix

Verified directly against `horizon-worlds/afterlight/AfterlightWorldManager.ts`, `AfterlightInteractables.ts`, and `AfterlightMobileUI.ts`.

---

## 1. `WorldManager` (`AfterlightWorldManager` — 26 Properties Total)

| # | Inspector Property Name | `PropTypes` | Default / Target Scene Object | Required? | Runtime Behavior if Unwired |
|---|---|---|---|---|---|
| **1** | `enablePersistence` | `Boolean` | `true` | Config | Disables PPV read/write if `false` |
| **2** | `defaultDifficulty` | `String` | `"standard"` (`"relaxed"` \| `"standard"` \| `"hardship"`) | Config | Invalid string falls back to `"standard"` |
| **3** | `gatherAudioEntity` | `Entity` | `SFX_Gather` (`AudioGizmo`) | Optional* | Plays on gather & scout when `!audioMuted` |
| **4** | `craftAudioEntity` | `Entity` | `SFX_Craft` (`AudioGizmo`) | Optional* | Plays on crafting & medicine use |
| **5** | `buildAudioEntity` | `Entity` | `SFX_Build` (`AudioGizmo`) | Optional* | Plays on building & tech research |
| **6** | `warningAudioEntity` | `Entity` | `SFX_Warning` (`AudioGizmo`) | Optional* | Plays on day end if Health `<= 40` or low Food |
| **7** | `crisisAudioEntity` | `Entity` | `SFX_Crisis` (`AudioGizmo`) | Optional* | Plays when `CRISIS` phase triggers |
| **8** | `victoryAudioEntity` | `Entity` | `SFX_Victory` (`AudioGizmo`) | Optional* | Plays when `VICTORY` is achieved |
| **9** | `collapseAudioEntity` | `Entity` | `SFX_Collapse` (`AudioGizmo`) | Optional* | Plays when `GAME_OVER` (`COLLAPSE`) occurs |
| **10** | `ambientAudioEntity` | `Entity` | `AMB_ValleyWind` (`AudioGizmo`, Loop) | Optional* | Starts on join; `.stop()` called on `SFX: MUTED` |
| **11** | `buildVfxEntity` | `Entity` | `VFX_BuildBurst` (`ParticleGizmo`) | Optional* | Plays burst on building construction/upgrade |
| **12** | `ruinedSettlementGroup` | `Entity` | `RuinedSettlementGroup` | Progression (`1/14`) | `visible.set(state.era === 1)` |
| **13** | `era2TurbinesGroup` | `Entity` | `Era2TurbinesGroup` | Progression (`2/14`) | `visible.set(state.era >= 2)` |
| **14** | `era3SolarGridGroup` | `Entity` | `Era3SolarGridGroup` | Progression (`3/14`) | `visible.set(state.era >= 3)` |
| **15** | `shelterL1Entity` | `Entity` | `Shelter_L1` | Progression (`4/14`) | `visible.set(buildings.shelter === 1)` |
| **16** | `shelterL2Entity` | `Entity` | `Shelter_L2` | Progression (`5/14`) | `visible.set(buildings.shelter === 2)` |
| **17** | `shelterL3Entity` | `Entity` | `Shelter_L3` | Progression (`6/14`) | `visible.set(buildings.shelter >= 3)` |
| **18** | `waterworksEntity` | `Entity` | `Waterworks_Group` | Progression (`7/14`) | `visible.set(buildings.waterFilter >= 1)` |
| **19** | `greenhouseEntity` | `Entity` | `Greenhouse_Group` | Progression (`8/14`) | `visible.set(buildings.greenhouse >= 1)` |
| **20** | `timberMillEntity` | `Entity` | `TimberMill_Group` | Progression (`9/14`) | `visible.set(buildings.timberMill >= 1)` |
| **21** | `forgeEntity` | `Entity` | `Forge_Group` | Progression (`10/14`) | `visible.set(buildings.forge >= 1)` |
| **22** | `clinicEntity` | `Entity` | `Clinic_Group` | Progression (`11/14`) | `visible.set(buildings.clinic >= 1)` |
| **23** | `beaconPlinthEntity` | `Entity` | `Beacon_Plinth` | Progression (`12/14`) | `visible.set(buildings.beacon >= 1)` |
| **24** | `beaconArrayEntity` | `Entity` | `Beacon_Array` | Progression (`13/14`) | `visible.set(buildings.beacon >= 2)` |
| **25** | `beaconFlameEntity` | `Entity` | `Beacon_Flame` | Progression (`14/14`) | `visible.set(buildings.beacon >= 3)` |
| **26** | `mobileHudEntity` | `Entity` | `MobileHUD_Gizmo` | Optional* | Calls `owner.set(player)` on join if using Local UI execution mode |

*\*Optional gizmos fail safely via optional chaining & `try/catch` without throwing runtime errors, but wiring all 24 scene entities delivers complete competition-grade feedback.*

---

## 2. Trigger & UI Scripts (`14` Triggers + `1` Custom UI Gizmo)

| Scene Gizmo Entity | Script Class | Property Values | Event Dispatched |
|---|---|---|---|
| `MobileHUD_Gizmo` (Screen Overlay) | `AfterlightMobileUI` | `propsDefinition = {}` | Listens `AfterlightSnapshotNet` / `AfterlightSnapshot` / `AfterlightOpenTabNet` |
| `Trigger_Orchard` | `AfterlightResourceNodeTrigger` | `nodeId = "orchard"` (+ optional audio/VFX) | `AfterlightGather` |
| `Trigger_River` | `AfterlightResourceNodeTrigger` | `nodeId = "river"` (+ optional audio/VFX) | `AfterlightGather` |
| `Trigger_Timber` | `AfterlightResourceNodeTrigger` | `nodeId = "timber"` (+ optional audio/VFX) | `AfterlightGather` |
| `Trigger_Quarry` | `AfterlightResourceNodeTrigger` | `nodeId = "quarry"` (+ optional audio/VFX) | `AfterlightGather` |
| `Trigger_Ruins` | `AfterlightResourceNodeTrigger` | `nodeId = "ruins"` (+ optional audio/VFX) | `AfterlightGather` |
| `Pad_Shelter` | `AfterlightBuildingPadTrigger` | `buildingId = "shelter"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Pad_Waterworks` | `AfterlightBuildingPadTrigger` | `buildingId = "waterFilter"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Pad_Greenhouse` | `AfterlightBuildingPadTrigger` | `buildingId = "greenhouse"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Pad_TimberMill` | `AfterlightBuildingPadTrigger` | `buildingId = "timberMill"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Pad_Forge` | `AfterlightBuildingPadTrigger` | `buildingId = "forge"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Pad_Clinic` | `AfterlightBuildingPadTrigger` | `buildingId = "clinic"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Pad_Beacon` | `AfterlightBuildingPadTrigger` | `buildingId = "beacon"`, `inspectOnly = true` | `AfterlightBuild` (`inspectOnly`) |
| `Trigger_Research` | `AfterlightStationTrigger` | `targetTab = "tech"` (+ optional audio/VFX) | `AfterlightUtilityAction` (`openTab: "tech"`) |
| `Trigger_Council` | `AfterlightStationTrigger` | `targetTab = "camp"` (+ optional audio/VFX) | `AfterlightUtilityAction` (`openTab: "camp"`) |
