# AFTERLIGHT — Physical Mobile QA Test Plan & Evidence Sheet

> **Verification Rule:** Automated Node.js tests (`test-afterlight.ts` and `test-afterlight-horizon.ts`) are classified strictly as **automated** checks. Mobile QA below must be marked **physical-device-verified** ONLY after testing on a real smartphone inside the Meta Horizon mobile app and saving unedited captures into `docs/evidence/afterlight/`.

---

## 1. Test Device & Build Metadata (Fill During Physical Playtest)

| Field | Value |
|---|---|
| **Device Model** | `[PENDING — e.g., iPhone 15 Pro / Pixel 8 / Galaxy S24]` |
| **Operating System** | `[PENDING — e.g., iOS 18.x / Android 15]` |
| **Meta Horizon App Version** | `[PENDING]` |
| **Horizon World ID / Build** | `[PENDING]` |
| **Test Date (UTC / PT)** | `[PENDING]` |
| **Launch Entry Path** | `[PENDING — Horizon World Listing / Preview Link]` |
| **Tester Account** | `[PENDING]` |

---

## 2. Repeatable Physical-Device Test Cases

| Case ID | Scenario | Exact Mobile Test Steps | Expected Result | Actual Result | Pass / Fail | Evidence File |
|---|---|---|---|---|---|---|
| **MOB-01** | **Launch & Load** | Open AFTERLIGHT from the Meta Horizon mobile app world link / listing. | Loads cleanly into `Spawn_Dawn_Overlook` facing Beacon Ridge; Screen Overlay HUD renders Day `1/30`, zero freezes. | `[PENDING]` | `[PENDING]` | `mob01_launch.png` |
| **MOB-02** | **First-Run Tutorial & Skip/Replay** | Read Tutorial `1/4` banner, gather once, tap `Skip Tutorial`, open `Pause` -> tap `Replay Tutorial`. | Objective and tutorial `1/4` explain first move immediately; Skip dismisses banner; Replay restores `Tutorial 1/4`. | `[PENDING]` | `[PENDING]` | `mob02_tutorial.png` |
| **MOB-03** | **Touch Targets & Safe Areas** | Tap all tabs (`Camp`, `Craft`, `Build`, `Tech`), scroll panels, and tap bottom bar (`Advance Day`, `SFX: ON`, `Pause`, `Restart`) one-handed. | All buttons respond cleanly (`>= 44px`), zero notch/home-indicator clipping, center 3D valley remains navigable. | `[PENDING]` | `[PENDING]` | `mob03_hud_layout.png` |
| **MOB-04** | **Text Legibility & Non-Color Alerts** | Read top resource strip, net forecast (`+Fd / +Wa`), button cost tags (`[CRAFT]`, `[NEED MATS]`, `[LOCKED]`), and `[WARN]/[OK]` line at arm's length. | High-contrast labels readable without squinting; status clear without relying on color alone. | `[PENDING]` | `[PENDING]` | `mob04_legibility.png` |
| **MOB-05** | **Walking Gather Triggers & Crafting** | Move avatar with virtual thumbstick into Orchard/River triggers; switch to `Craft` tab and craft *Purified Water* & *Charcoal*. | Spatial triggers grant resources + feedback SFX/VFX; Craft deducts inputs cleanly; `0 AP` blocks further AP actions cleanly. | `[PENDING]` | `[PENDING]` | `mob05_gather_craft.png` |
| **MOB-06** | **Building Construction & Era Evolution** | Build `Shelter Quarter L1` & `Waterworks L1`, visit `Station_ResearchBench`, research `Charcoal Metallurgy` (Era 2), build `Forge` -> `Solar Greenhouse`. | Costs deduct accurately, 3D building & Era 2 Wind Turbine groups become visible, and Station trigger opens `Tech` tab. | `[PENDING]` | `[PENDING]` | `mob06_build_era2.png` |
| **MOB-07** | **Crew Worker Assignment** | Adjust `+ / -` buttons across `forager`, `lumberjack`, `crafter`, `medic` in `Camp` tab. | Crew count never drops `< 0` or exceeds `population`; projected net Food/Water reflects role changes. | `[PENDING]` | `[PENDING]` | `mob07_workers.png` |
| **MOB-08** | **Crisis Decision & Recovery** | Advance to Day 3 Crisis (`Silted Wellspring`), read card, tap a choice (and test double-tap safety). | Crisis modal stays inside safe screen margins, unused choice #3 hidden, choice resolves once with clear feedback. | `[PENDING]` | `[PENDING]` | `mob08_crisis.png` |
| **MOB-09** | **Muted Audio Gameplay** | Tap `SFX: MUTED`, play 2 days (gather, craft, crisis, warning), confirm system volume off/muted. | Ambient & SFX silence immediately; `[WARN]`/`[CRIT]` tags and `statusMessage` keep game 100% understandable without sound. | `[PENDING]` | `[PENDING]` | `mob09_muted.png` |
| **MOB-10** | **Save / Relaunch Persistence** | On Day 4+ with built structures, force-close/exit Horizon world and relaunch on phone. | `Afterlight:CampaignState` PPV restores exact Day, buildings, resources, Era visuals, and techs. | `[PENDING]` | `[PENDING]` | `mob10_ppv_reload.png` |
| **MOB-11** | **Full Campaign Victory / Collapse & Restart** | Complete Campaign (`FLOURISHING` / `FRAGILE` Beacon Stage 3 or `COLLAPSE` test), then tap `Play Again` (and test Restart mid-Crisis). | Ending overlay displays tier scorecard; `Play Again` cleanly resets to Day 1 `PLAYING` and resets 3D Era visuals. | `[PENDING]` | `[PENDING]` | `mob11_ending_restart.png` |
| **MOB-12** | **Stability, FPS & Recording** | Record one continuous unedited gameplay video covering launch -> play -> crisis -> restart (`>= 3 min`). | Smooth mobile framerate, zero crashes, zero stuck triggers, zero clipping or input latency spikes. | `[PENDING]` | `[PENDING]` | `afterlight_mobile_playtest.mp4` |
