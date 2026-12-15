# AFTERLIGHT — Horizon Desktop Editor Import Manifest

**Package Root:** `horizon-worlds/afterlight/`  
**Target Environment:** Meta Horizon Desktop Editor (`horizon/core`, `horizon/ui`)  
**Recommended Session Mode:** Single-Player Sanctuary (World Max Players = `1`), with per-player `Map<string, AfterlightCampaignState>` & `persistentStorage` PPV isolation built into `AfterlightWorldManager` for safe multi-tester preview rooms.

---

## 1. Script Files Included (Import All 5 Into Horizon `Scripts`)

| File Path | Role / Entry Component | Dependencies | Registered Component(s) |
|---|---|---|---|
| `horizon-worlds/afterlight/AfterlightTypes.ts` | Shared TypeScript interfaces for state, `seed`, `audioMuted`, snapshot, resources, buildings, techs, workers, crises, and outcomes | None (pure types) | None |
| `horizon-worlds/afterlight/AfterlightSimulation.ts` | Zero-DOM pure simulation engine: 5 resources (capped at `9999`), 5 craft recipes, 7 buildings (`L0–L3`), 4 worker roles, 8 techs (`3 Eras`), deterministic seeded crises/scouting, schema `v1 -> v2` migration (`migrateHorizonCampaign`), 3 endings | `./AfterlightTypes` | None |
| `horizon-worlds/afterlight/AfterlightWorldManager.ts` | Authoritative World Manager: per-player state lifecycle (`OnPlayerEnterWorld`/`OnPlayerExitWorld`), debounced `persistentStorage` PPV (`Afterlight:CampaignState`), `AudioGizmo` (mute-aware `play`/`stop`) & `ParticleGizmo`, 14 scene visibility groups, `NetworkEvent` + `LocalEvent` dispatch | `horizon/core`, `./AfterlightSimulation`, `./AfterlightTypes` | `AfterlightWorldManager` (`hz.Component`) |
| `horizon-worlds/afterlight/AfterlightInteractables.ts` | Spatial Trigger Gizmo scripts for 5 valley resource nodes (`orchard`, `river`, `timber`, `quarry`, `ruins`), 7 inspectable building pads, and 2 world UI stations (Research Lab -> `tech`, Council Plaza -> `camp`) | `horizon/core`, `./AfterlightSimulation`, `./AfterlightWorldManager`, `./AfterlightTypes` | `AfterlightResourceNodeTrigger`, `AfterlightBuildingPadTrigger`, `AfterlightStationTrigger` (`hz.Component`) |
| `horizon-worlds/afterlight/AfterlightMobileUI.ts` | Mobile-first Custom UI Screen Overlay (`Camp`, `Craft`, `Build`, `Tech` tabs, reactive cost/lock labels, non-color `[WARN]`/`[CRIT]` HUD badges, Tutorial Skip & Replay, Pause/Mute/Difficulty, Crisis choices, Ending scorecard, Restart) | `horizon/core`, `horizon/ui`, `./AfterlightSimulation`, `./AfterlightWorldManager`, `./AfterlightTypes` | `AfterlightMobileUI` (`ui.UIComponent`) |

---

## 2. Resources Created Manually Inside Meta Horizon Desktop Editor

1. **Player Persistent Variable Group:**
   - Group Name: `Afterlight`
   - Variable Name: `CampaignState` (`Afterlight:CampaignState`)
   - Type: Object / JSON (safely migrates old `v1` schemas or falls back gracefully if missing/corrupt).
2. **Trigger Gizmos (14 total):**
   - **5 Resource Node Triggers** (`orchard`, `river`, `timber`, `quarry`, `ruins`) with `AfterlightResourceNodeTrigger`.
   - **7 Building Inspection Pad Triggers** (`shelter`, `waterFilter`, `greenhouse`, `timberMill`, `forge`, `clinic`, `beacon`) with `AfterlightBuildingPadTrigger`.
   - **2 Station Interaction Triggers** (`Station_ResearchBench` -> `targetTab = "tech"`, `Station_CouncilBell` -> `targetTab = "camp"`) with `AfterlightStationTrigger`.
3. **Custom UI Gizmo (1):**
   - Display Mode: **Screen Overlay** (Mobile-first Local HUD)
   - Attached Script: `AfterlightMobileUI`
4. **AudioGizmos (8) & ParticleGizmo (1):**
   - Linked to `AfterlightWorldManager` properties (`gatherAudioEntity`, `craftAudioEntity`, `buildAudioEntity`, `warningAudioEntity`, `crisisAudioEntity`, `victoryAudioEntity`, `collapseAudioEntity`, `ambientAudioEntity`, `buildVfxEntity`).
5. **Visual Progression Entity Groups (14 scene containers):**
   - Linked to `AfterlightWorldManager` properties (`ruinedSettlementGroup`, `era2TurbinesGroup`, `era3SolarGridGroup`, `shelterL1Entity`..`shelterL3Entity`, `waterworksEntity`, `greenhouseEntity`, `timberMillEntity`, `forgeEntity`, `clinicEntity`, `beaconPlinthEntity`, `beaconArrayEntity`, `beaconFlameEntity`).
