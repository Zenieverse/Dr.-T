# AFTERLIGHT — Entity-by-Entity Scene Manifest
## Meta Horizon Desktop Editor Assembly Build Sheet

> **Assembly Note:** Meta Horizon Desktop Editor cannot procedurally spawn binary `.horizon` scene assets from an external container. Every entity, hierarchy container, gizmo, script attachment, and transform below must be assembled in the Desktop Editor using original primitive/low-poly valley assets and marked **editor-verified** only after saving inside Horizon Studio.

---

## 1. Master Scene Hierarchy

```text
AFTERLIGHT_Valley_World (Root)
├── 00_Spawn_And_Lighting
│   ├── Spawn_Dawn_Overlook          (SpawnPoint)
│   ├── Sky_Dawn_Dome                (Environment / Lighting Preset)
│   └── Sign_Arrival_Charter         (World Text / Welcome Landmark)
├── 01_Afterlight_Systems
│   ├── WorldManager                 [Script: AfterlightWorldManager]
│   ├── MobileHUD_Gizmo              (CustomUI Gizmo · Screen Overlay) [Script: AfterlightMobileUI]
│   ├── Audio_FX
│   │   ├── SFX_Gather               (AudioGizmo)
│   │   ├── SFX_Craft                (AudioGizmo)
│   │   ├── SFX_Build                (AudioGizmo)
│   │   ├── SFX_Warning              (AudioGizmo)
│   │   ├── SFX_Crisis               (AudioGizmo)
│   │   ├── SFX_Victory              (AudioGizmo)
│   │   ├── SFX_Collapse             (AudioGizmo)
│   │   └── AMB_ValleyWind           (AudioGizmo · Loop = true)
│   └── VFX_FX
│       └── VFX_BuildBurst           (ParticleGizmo · One-Shot)
├── 02_Valley_Terrain_And_Eras
│   ├── Valley_Floor_Mesh            (Static Ground / Stream Basin / Summit Ridge)
│   ├── RuinedSettlementGroup        (Visible Era 1 only)
│   ├── Era2TurbinesGroup            (Visible Era 2+; hidden on Day 1)
│   └── Era3SolarGridGroup           (Visible Era 3 only; hidden on Day 1)
├── 03_Resource_Nodes
│   ├── Node_Orchard                 (Wild Fruit Trees) + Trigger_Orchard   [AfterlightResourceNodeTrigger]
│   ├── Node_River                   (Fresh Spring Basin) + Trigger_River  [AfterlightResourceNodeTrigger]
│   ├── Node_Timber                  (Pine Timber Stand) + Trigger_Timber  [AfterlightResourceNodeTrigger]
│   ├── Node_Quarry                  (Basalt Stone Ridge) + Trigger_Quarry [AfterlightResourceNodeTrigger]
│   └── Node_Ruins                   (Metal Salvage Wreck) + Trigger_Ruins [AfterlightResourceNodeTrigger]
├── 04_Camp_Hub_And_Stations
│   ├── Camp_Hearth_Plaza            (Central Campfire + Council Seating)
│   ├── Station_ResearchBench        (Solar Lab Desk) + Trigger_Research    [AfterlightStationTrigger]
│   └── Station_CouncilBell          (Crisis Bell Post) + Trigger_Council   [AfterlightStationTrigger]
└── 05_Building_Plots_And_Tiers
    ├── Pad_Shelter  [AfterlightBuildingPadTrigger] + Shelter_L1 / Shelter_L2 / Shelter_L3
    ├── Pad_Waterworks [AfterlightBuildingPadTrigger] + Waterworks_Group
    ├── Pad_Greenhouse [AfterlightBuildingPadTrigger] + Greenhouse_Group
    ├── Pad_TimberMill [AfterlightBuildingPadTrigger] + TimberMill_Group
    ├── Pad_Forge    [AfterlightBuildingPadTrigger] + Forge_Group
    ├── Pad_Clinic   [AfterlightBuildingPadTrigger] + Clinic_Group
    └── Pad_Beacon   [AfterlightBuildingPadTrigger] + Beacon_Plinth / Beacon_Array / Beacon_Flame
```

---

## 2. Exact Entity, Transform, Script & Property Build Sheet

*(Suggested meters in Horizon local coordinate space centered at `(0, 0, 0)` Camp Hearth Plaza so every zone is reachable within 5–12 seconds of mobile walking.)*

| Entity Name | Type | Suggested Position `(X, Y, Z)` | Script / Component Attached | Required Inspector Property Values |
|---|---|---|---|---|
| `Spawn_Dawn_Overlook` | SpawnPoint Gizmo | `(0, 1.5, -18)` facing `+Z` toward Beacon Ridge | Built-in SpawnPoint | Rotation facing `Camp_Hearth_Plaza` & `Beacon_Flame` sightline |
| `WorldManager` | Empty Entity | `(0, 0, 0)` | `AfterlightWorldManager` | `enablePersistence = true`, `defaultDifficulty = "standard"`, plus `23` audio/VFX/progression Entity refs & `1` optional `mobileHudEntity` (`26` props total) |
| `MobileHUD_Gizmo` | CustomUI Gizmo | `(0, 3, 0)` | `AfterlightMobileUI` | **Display Mode = `Screen Overlay`** |
| `SFX_Gather` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.gatherAudioEntity` |
| `SFX_Craft` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.craftAudioEntity` |
| `SFX_Build` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.buildAudioEntity` |
| `SFX_Warning` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.warningAudioEntity` |
| `SFX_Crisis` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.crisisAudioEntity` |
| `SFX_Victory` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.victoryAudioEntity` |
| `SFX_Collapse` | AudioGizmo | `(0, 1, 0)` | AudioGizmo (2D/Global) | Assign to `WorldManager.collapseAudioEntity` |
| `AMB_ValleyWind` | AudioGizmo | `(0, 2, 0)` | AudioGizmo (Looping) | Assign to `WorldManager.ambientAudioEntity` (stopped cleanly on Mute) |
| `VFX_BuildBurst` | ParticleGizmo | `(0, 1.5, 0)` | ParticleGizmo (Burst) | Assign to `WorldManager.buildVfxEntity` |
| `RuinedSettlementGroup` | Group Entity | `(0, 0, 0)` | Visual Group | Assign to `WorldManager.ruinedSettlementGroup` (visible Era 1) |
| `Era2TurbinesGroup` | Group Entity | `(8, 4, 20)` | Visual Group | Assign to `WorldManager.era2TurbinesGroup` (visible Era 2+) |
| `Era3SolarGridGroup` | Group Entity | `(-8, 4, 22)` | Visual Group | Assign to `WorldManager.era3SolarGridGroup` (visible Era 3) |
| `Trigger_Orchard` | Trigger Gizmo (`3×2×3`) | `(-14, 1, -4)` | `AfterlightResourceNodeTrigger` | `nodeId = "orchard"` |
| `Trigger_River` | Trigger Gizmo (`3×2×3`) | `(14, 0.5, -6)` | `AfterlightResourceNodeTrigger` | `nodeId = "river"` |
| `Trigger_Timber` | Trigger Gizmo (`3×2×3`) | `(-16, 1, 8)` | `AfterlightResourceNodeTrigger` | `nodeId = "timber"` |
| `Trigger_Quarry` | Trigger Gizmo (`3×2×3`) | `(16, 2, 10)` | `AfterlightResourceNodeTrigger` | `nodeId = "quarry"` |
| `Trigger_Ruins` | Trigger Gizmo (`3×2×3`) | `(10, 1, 18)` | `AfterlightResourceNodeTrigger` | `nodeId = "ruins"` |
| `Trigger_Research` | Trigger Gizmo (`2.5×2×2.5`) | `(-4, 1, 4)` | `AfterlightStationTrigger` | `targetTab = "tech"` (Research Bench) |
| `Trigger_Council` | Trigger Gizmo (`2.5×2×2.5`) | `(4, 1, 4)` | `AfterlightStationTrigger` | `targetTab = "camp"` (Council & Crisis Plaza) |
| `Pad_Shelter` | Trigger Gizmo (`3×2×3`) | `(-8, 1, 0)` | `AfterlightBuildingPadTrigger` | `buildingId = "shelter"`, `inspectOnly = true` |
| `Shelter_L1` / `L2` / `L3` | Group Entities | `(-8, 0, -2)` | Visual Groups | Assign to `shelterL1Entity`, `shelterL2Entity`, `shelterL3Entity` |
| `Pad_Waterworks` | Trigger Gizmo (`3×2×3`) | `(10, 0.8, -4)` | `AfterlightBuildingPadTrigger` | `buildingId = "waterFilter"`, `inspectOnly = true` |
| `Waterworks_Group` | Group Entity | `(12, 0.5, -4)` | Visual Group | Assign to `WorldManager.waterworksEntity` |
| `Pad_Greenhouse` | Trigger Gizmo (`3×2×3`) | `(-10, 1, -10)` | `AfterlightBuildingPadTrigger` | `buildingId = "greenhouse"`, `inspectOnly = true` |
| `Greenhouse_Group` | Group Entity | `(-12, 0, -10)` | Visual Group | Assign to `WorldManager.greenhouseEntity` |
| `Pad_TimberMill` | Trigger Gizmo (`3×2×3`) | `(-12, 1, 8)` | `AfterlightBuildingPadTrigger` | `buildingId = "timberMill"`, `inspectOnly = true` |
| `TimberMill_Group` | Group Entity | `(-13, 0, 10)` | Visual Group | Assign to `WorldManager.timberMillEntity` |
| `Pad_Forge` | Trigger Gizmo (`3×2×3`) | `(8, 1, 10)` | `AfterlightBuildingPadTrigger` | `buildingId = "forge"`, `inspectOnly = true` |
| `Forge_Group` | Group Entity | `(9, 0, 12)` | Visual Group | Assign to `WorldManager.forgeEntity` |
| `Pad_Clinic` | Trigger Gizmo (`3×2×3`) | `(6, 1, -10)` | `AfterlightBuildingPadTrigger` | `buildingId = "clinic"`, `inspectOnly = true` |
| `Clinic_Group` | Group Entity | `(8, 0, -12)` | Visual Group | Assign to `WorldManager.clinicEntity` |
| `Pad_Beacon` | Trigger Gizmo (`4×2×4`) | `(0, 3, 22)` | `AfterlightBuildingPadTrigger` | `buildingId = "beacon"`, `inspectOnly = true` |
| `Beacon_Plinth` / `Array` / `Flame` | Group Entities | `(0, 3, 26)` | Visual Groups (+ Torch Light/VFX) | Assign to `beaconPlinthEntity`, `beaconArrayEntity`, `beaconFlameEntity` |

---

## 3. Player Persistent Variable (`persistentStorage`) Configuration

| Group Name | Variable Name | Full Script Key | Type | Notes |
|---|---|---|---|---|
| `Afterlight` | `CampaignState` | `Afterlight:CampaignState` | Object (JSON) | Serializes `version: 2` `AfterlightCampaignState` per `player.id` with automatic `v1 -> v2` migration & corrupt-save fallback |
