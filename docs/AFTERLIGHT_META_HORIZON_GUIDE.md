# AFTERLIGHT — Meta Horizon Desktop Editor Import & Setup Guide

**Project:** AFTERLIGHT — Rebuild the Last Civilization  
**Creator:** Zenieverse  
**Package Path:** `horizon-worlds/afterlight/`  
**Target Platform:** Meta Horizon Desktop Editor (`horizon/core`, `horizon/ui` — verify separately from Horizon Studio preview)  
**Recommended Mode:** Original blank world, Mobile enabled, **Max Players: `1`** (Single-Player Sanctuary; per-player PPV & HUD scoping also protect multi-tester preview rooms).

---

## 1. Prerequisites & Cache Safety Rule

1. Open **Meta Horizon Desktop Editor** signed into your active **MHCP** Meta account.
2. Confirm a test smartphone has the **Meta Horizon** mobile app installed and signed into your creator/tester account.
3. **CRITICAL CACHE-SAFETY RULE:** Horizon Desktop Editor watches and may cache/overwrite external `.ts` scripts while open. **Never** edit, pull, or sync files under `horizon-worlds/afterlight/` while Desktop Editor is running. Always **close Desktop Editor completely**, wait for background editor processes to exit, run your external sync/hash check, and then reopen the world.

---

## 2. Create a New Original World (Compliance Gate)

1. Inside Meta Horizon Desktop Editor, select **Create New World** using a **Blank World** starting point.
2. **Do NOT** remix or start from a template world, Creator sample game, or any previously published world.
3. Under World Settings:
   - **Title:** `AFTERLIGHT — Rebuild the Last Civilization`
   - **Genre:** `Survival & Resource Management`
   - **Language:** `English`
   - **Max Players:** `1` (Single-Player Sanctuary)
   - **Supported Platforms:** Ensure **Mobile** is enabled.

---

## 3. Script Import Procedure

1. Copy all 5 files from the repository's `horizon-worlds/afterlight/` folder into your Horizon project's `scripts/` directory, preserving exact filenames:
   - `AfterlightTypes.ts`
   - `AfterlightSimulation.ts`
   - `AfterlightWorldManager.ts`
   - `AfterlightInteractables.ts`
   - `AfterlightMobileUI.ts`
2. Wait for Desktop Editor's TypeScript compiler to finish building and verify **0 compile errors** and **0 red console warnings** before wiring scene objects.

---

## 4. Persistent Storage Variable Group Setup

1. Open **Systems → Variable Groups** in Desktop Editor.
2. Create a Variable Group named **`Afterlight`**.
3. Inside `Afterlight`, add an **Object** (JSON) Player Persistent Variable named **`CampaignState`** (full key resolved by runtime: `Afterlight:CampaignState`).
4. Note: `AfterlightWorldManager` automatically validates and migrates loaded saves (`version: 1` → `version: 2`, corrupted fields, missing keys) via `migrateHorizonCampaign`.

---

## 5. Scene Hierarchy & Entity Wiring

Assemble the full hierarchy and transforms specified in `docs/AFTERLIGHT_SCENE_MANIFEST.md`:
1. **`WorldManager`** (Empty Entity) → Attach `AfterlightWorldManager` (**26 Inspector properties total**):
   - `enablePersistence = true`
   - `defaultDifficulty = "standard"`
   - Link all **8 AudioGizmos** (`gatherAudioEntity`, `craftAudioEntity`, `buildAudioEntity`, `warningAudioEntity`, `crisisAudioEntity`, `victoryAudioEntity`, `collapseAudioEntity`, `ambientAudioEntity`).
   - Link **1 ParticleGizmo** (`buildVfxEntity`).
   - Link all **14 Visibility Containers** (`ruinedSettlementGroup`, `era2TurbinesGroup`, `era3SolarGridGroup`, `shelterL1Entity`..`shelterL3Entity`, `waterworksEntity`, `greenhouseEntity`, `timberMillEntity`, `forgeEntity`, `clinicEntity`, `beaconPlinthEntity`, `beaconArrayEntity`, `beaconFlameEntity`).
   - Link optional **`mobileHudEntity`** (`MobileHUD_Gizmo`) if running `AfterlightMobileUI` in Local execution mode (`owner.set(player)` handoff on join).
2. **`MobileHUD_Gizmo`** (Custom UI Gizmo) → Attach `AfterlightMobileUI`:
   - Set **Display Mode** to **Screen Overlay**.
   - Confirm `Camp`, `Craft`, `Build`, `Tech`, reactive costs/badges, `SFX: ON/MUTED`, `Replay Tutorial`, `Pause`, `Crisis`, and `Ending` overlays are visible without obstructing center terrain.
3. **5 Resource Node Triggers** → Attach `AfterlightResourceNodeTrigger` (`nodeId`: `"orchard"`, `"river"`, `"timber"`, `"quarry"`, `"ruins"`).
4. **7 Building Inspection Pads** → Attach `AfterlightBuildingPadTrigger` (`buildingId`: `"shelter"`, `"waterFilter"`, `"greenhouse"`, `"timberMill"`, `"forge"`, `"clinic"`, `"beacon"`, `inspectOnly: true`).
5. **2 Valley Station Triggers** → Attach `AfterlightStationTrigger`:
   - `Trigger_Research` (child of `Station_ResearchBench`) → `targetTab = "tech"` (opens Technology research tab cleanly)
   - `Trigger_Council` (child of `Station_CouncilBell`) → `targetTab = "camp"` (focuses Camp / Crisis / Crew controls)

---

## 6. Editor Verification & Acceptance

Run **Preview Mode** in Desktop Editor and execute all **11 checks** in `docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md` (Part A), including Audio Mute toggle, Skip/Replay Tutorial, Crisis choices, all 3 endings (`FLOURISHING`, `FRAGILE`, `COLLAPSE`), and clean Restart. Save the world and record the Editor version & World ID in `docs/AFTERLIGHT_EVIDENCE_INDEX.md`.
