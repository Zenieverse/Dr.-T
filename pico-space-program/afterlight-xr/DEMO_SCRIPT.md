# AFTERLIGHT: Worlds Reborn — Demo Recording Script (< 3 Minutes)

**Target length:** 2:30–2:50 (strictly under 3:00 for PICO Space Program Devpost submission)  
**Platform:** Official PICO OS 6 Emulator (or physical PICO headset) running `com.zenieverse.afterlightxr`  
**Important:** Record genuine live footage from the installed APK only. Do not splice browser footage or mock UI frames as spatial footage.

---

## Pre-Recording Checklist
- [ ] Debug APK built with `./gradlew assembleDebug` and installed on PICO OS 6 emulator.
- [ ] Clear previous app data so the campaign starts at Day 1 with onboarding visible.
- [ ] Confirm HUD text (`FOOD`, `WATER`, `WOOD`, `STONE`, `METAL`, `POP`, `AP`, `HEALTH`, `HOPE`, `Day 1/10`) is legible at seated arc distance (`1.6m–2.55m`).
- [ ] Note honestly if placeholder `box.usdz` geometry is still active during capture.

---

## Shot-by-Shot Script

### 0:00–0:20 | Cold Open & Spatial Stage Launch
- **Visual:** Launch `AFTERLIGHT: Worlds Reborn` in `AfterlightValleyStage` (`StageStyle.Full`). Slowly pan across the valley arc showing the floating HUD, horizon panel, site cards, command panel, and log panel.
- **Narration:**
  > "This is AFTERLIGHT: Worlds Reborn, a native PICO Spatial SDK adaptation of Zenieverse's Afterlight survival strategy game. Everything runs offline inside a seated spatial Stage, powered by a deterministic Kotlin simulation engine."

### 0:20–0:45 | Onboarding, Layout & Controls
- **Visual:** Point to and dismiss the onboarding card. Click **Recenter** once to demonstrate seated arc recentering, then briefly click **Pause** and **Resume**.
- **Narration:**
  > "The layout keeps critical telemetry at eye level in a comfortable viewing arc. Players can dismiss guidance, recenter the valley at any time, or pause the simulation cleanly."

### 0:45–1:15 | Gathering & Crew Assignment
- **Visual:** Open the **Gather** tab on the command panel and gather resources (show `AP` decrementing and HUD totals updating). Switch to the **Crews** tab and reassign workers across `GATHERER`, `BUILDER`, and `GROWER` while keeping total population constant. Highlight the **Log** panel updating in real time.
- **Narration:**
  > "Every turn gives limited action points. Gathering pulls food, water, wood, stone, or metal directly from the authoritative simulation. Reassigning crews shifts daily production while strictly enforcing population invariants."

### 1:15–1:50 | Construction & Invalid Action Guard
- **Visual:** Select a structure site card (`SHELTER`, `WATER_COLLECTOR`, or `FARM`). Attempt to build when missing a resource (or show the exact blocker message) — then build an affordable structure and show exact cost deduction and HUD update.
- **Narration:**
  > "Selecting any valley site focuses the Build tab. The simulation rejects invalid placements with clear feedback and deducts exact resource costs when construction succeeds."

### 1:50–2:25 | Crisis Decision & Day Advancement
- **Visual:** Advance through days until a `DROUGHT` or `FOOD_SHORTAGE` crisis appears on the HUD banner and command panel. Attempt to advance day before resolving (showing the gate), then choose a crisis resolution option and advance the day.
- **Narration:**
  > "Across the ten-day campaign, droughts and food shortages force trade-offs between resources, health, and hope. Days cannot advance until every active crisis is resolved."

### 2:25–2:45 | Campaign Ending & Restart
- **Visual:** Show reaching Day 10 (`FLOURISHING`, `FRAGILE`, or `COLLAPSE` ending summary card), briefly call out the final status, and click **Restart** to confirm a clean reset to Day 1.
- **Narration:**
  > "Surviving ten days produces one of three deterministic endings — Flourishing, Fragile, or Collapse — with one-tap restart for replayability. Thanks for watching."

---

## Submission Disclosure Note
Include a brief caption/description note disclosing that this is a PICO Spatial SDK adaptation of Zenieverse's pre-existing Afterlight browser game, naming AI tools/workflows used, and linking the real emulator APK download.
