# AFTERLIGHT — Horizon World Scene Assembly Specification

**Goal:** Ensure every required survival, economy, progression, and visual landmark in `horizon-worlds/afterlight/` maps 1-to-1 to concrete scene objects in Meta Horizon Desktop Editor.

---

## 1. World Zone & Entity Mapping Table

| World Zone / Landmark | Scene Object / Group | Attached Horizon Script & Property | Visual State Transitions | Gameplay / Economy Role |
|---|---|---|---|---|
| **Title / Arrival Overlook** | `Spawn_Overlook_Plaza` + `Title_Signage_Backdrop` | `SpawnPoint` + `AfterlightWorldManager` (`OnPlayerEnterWorld`) + `AfterlightMobileUI` (Tutorial 1/4) | Golden sunrise skybox/lighting framing central valley and beacon hill | Greets new players with valley sightline, objective prompt, and immediate controls |
| **Ruined Valley** | `RuinedSettlementGroup` | `AfterlightWorldManager.ruinedSettlementGroup` | Visible in **Era 1**; replaced/cleared in **Era 2+** | Establishes post-collapse baseline before rebuilding |
| **Settlement Center** | `Camp_Hearth_Plaza` + `MobileHUD_Gizmo` | `AfterlightWorldManager` (`WorldManager`) + `AfterlightMobileUI` + `buildVfxEntity` | Warm hearth & ember VFX; central rally point | Hosts core HUD, Pause/Restart, Crew management (`forager`, `lumberjack`, `crafter`, `medic`) |
| **Food Area (Orchard)** | `Node_Orchard` + `Trigger_Orchard` | `AfterlightResourceNodeTrigger` (`nodeId: "orchard"`) | Wild fruit trees & terraced soil beds | Grants **Food** (+4 base, boosted by Tools & *Compost & Crop Rotation*) |
| **Farm / Greenhouse** | `Plot_Greenhouse` + `greenhouseEntity` | `AfterlightBuildingPadTrigger` (`buildingId: "greenhouse"`) + `AfterlightWorldManager.greenhouseEntity` | Hidden L0 → Visible when *Terrace Plots / Glass Conservatory / Biodome* built | Generates +4 daily **Food** per level (+2 with *Compost & Crop Rotation*) |
| **Water Source (Spring)** | `Node_River` + `Trigger_River` + `waterworksEntity` | `AfterlightResourceNodeTrigger` (`nodeId: "river"`) + `AfterlightBuildingPadTrigger` (`buildingId: "waterFilter"`) | Stream basin + `waterworksEntity` appears at Level 1+ | Grants **Water** on gather and +4 daily **Water** per Waterworks level (+2 with *Slow-Sand Filtration*) |
| **Forest & Wood Area** | `Node_Timber` + `Trigger_Timber` + `timberMillEntity` | `AfterlightResourceNodeTrigger` (`nodeId: "timber"`) + `AfterlightBuildingPadTrigger` (`buildingId: "timberMill"`) | Pine grove + sawmill rig visible at Level 1+ | Grants **Wood** on gather (+Timber Mill bonus) and +3 daily **Wood** per level |
| **Stone & Metal Areas** | `Node_Quarry` (`quarry`), `Node_Ruins` (`ruins`) | `AfterlightResourceNodeTrigger` (`nodeId: "quarry"` / `"ruins"`) | Basalt cliff outcrop + scrap transit wreckage | Grants **Stone** (`quarry`) and **Metal** (`ruins`) for crafting & high-tier construction |
| **Workshop / Forge** | `Plot_Forge` + `forgeEntity` | `AfterlightBuildingPadTrigger` (`buildingId: "forge"`) + `AfterlightWorldManager.forgeEntity` | Hidden until *Charcoal Metallurgy* (Era II) researched & built | +2 Stone & +2 Metal daily per level; unlocks **Forged Tools** & **Solar Glass** crafting |
| **Shelter District** | `Plot_Shelter` + `shelterL1Entity`, `shelterL2Entity`, `shelterL3Entity` | `AfterlightBuildingPadTrigger` (`buildingId: "shelter"`) | Swaps visibly across L1 *Canvas Lean-To* → L2 *Timber Longhouse* → L3 *Insulated Courtyard* | Expands survivor capacity (+4 per level) and shields against Early Frost |
| **Field Clinic** | `Plot_Clinic` + `clinicEntity` | `AfterlightBuildingPadTrigger` (`buildingId: "clinic"`) + `AfterlightWorldManager.clinicEntity` | Hidden until *Botanical Tinctures* researched & built | Restores +4 Health/day per level; pairs with **Herbal Medicine** & Camp Medics |
| **Renewable Energy & Research Facilities** | `Era2TurbinesGroup`, `Era3SolarGridGroup`, `Solar_Lab_Bench` | `AfterlightWorldManager.era2TurbinesGroup` & `era3SolarGridGroup` | Turbines appear in **Era 2**; solar array grid appears in **Era 3** | Visualizes progress across all **8 Technologies** and **3 Civilization Eras** |
| **Great Solar Beacon** | `Beacon_Ridge_Summit` + `beaconPlinthEntity`, `beaconArrayEntity`, `beaconFlameEntity` | `AfterlightBuildingPadTrigger` (`buildingId: "beacon"`) | Stage 1 Stone Plinth → Stage 2 Copper Array → Stage 3 Ignited Beacon Flame | Campaign win monument (**FLOURISHING** vs **FRAGILE** victory on Stage 3) |

---

## 2. Preserved Game Systems Check

- **5 Raw Resources:** `Food`, `Water`, `Wood`, `Stone`, `Metal`
- **5 Crafting Conversions:** `Purified Water`, `Kiln Charcoal`, `Forged Tools`, `Herbal Medicine`, `Solar Glass`
- **7 Multi-Tier Buildings:** `Shelter Quarter`, `Waterworks`, `Solar Greenhouse`, `Timber Mill`, `Salvage Forge`, `Field Clinic`, `Great Solar Beacon`
- **4 Worker Roles:** `forager`, `lumberjack`, `crafter`, `medic`
- **8 Technologies (3 Eras):** `Slow-Sand Filtration`, `Compost & Crop Rotation`, `Charcoal Metallurgy`, `Reinforced Timber Framing`, `Botanical Tinctures`, `Hydro-Mechanical Wheel`, `Photovoltaic Glass`, `Horizon Beacon Optics`
