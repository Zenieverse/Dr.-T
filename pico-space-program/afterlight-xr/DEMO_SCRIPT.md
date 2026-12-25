# AFTERLIGHT: Worlds Reborn — PICO Demo Recording Plan

**Target length:** 2:30–2:50 (must remain under 3 minutes).  
**Capture target:** Actual installed app running on official PICO OS 6 emulator or PICO Space Pro.  
**Current gate:** CI compile and unit tests have passed, but no official emulator/headset runtime footage or playthrough has been verified. This script is a plan, not a claim that a demo exists.

## Pre-recording acceptance checklist

- [ ] Use the latest verified APK and record its SHA-256 before installation.
- [ ] Install on official PICO OS 6 emulator or physical PICO Space Pro.
- [ ] Record runtime target, OS/runtime version, date and install result.
- [ ] Launch package com.zenieverse.afterlightxr, activity .platform.LaunchActivity.
- [ ] Confirm the Stage opens and the valley asset loads; verify graceful fallback if it does not.
- [ ] Confirm all seven spatial panels are visible, readable and interactable.
- [ ] Check seated placement, diorama scale, lighting/material tint, pointer/controller/gaze behavior and performance.
- [ ] Complete a real playthrough: gather, crew assignment, construction, crisis resolution, day advancement, campaign ending and restart.
- [ ] Capture only genuine emulator/headset footage. Do not substitute browser gameplay, editor previews, mockups or composited fake headset UI.
- [ ] Upload the final video publicly to YouTube and keep it below three minutes.

## Shot-by-shot script (use only after acceptance passes)

### 0:00–0:20 — Open on the actual spatial valley
Show the installed app launching. Slowly reveal the valley diorama and seven spatial panels.

Narration: “This is AFTERLIGHT: Worlds Reborn, a native Kotlin PICO Spatial SDK adaptation of a civilization-survival strategy game. A deterministic settlement simulation is presented through a seated spatial valley and focused management panels.”

### 0:20–0:45 — Orientation and controls
Show onboarding, recenter and pause/resume. Demonstrate actual interaction with the panels.

Narration: “The interface is arranged for seated play. Players can orient the scene, pause the campaign and inspect settlement status inside the spatial environment.”

### 0:45–1:15 — Gather and assign crews
Show resource totals changing after gather actions. Reassign gatherer, builder and grower roles. Show the event log.

Narration: “Five resources and three crew roles create the central survival trade-offs. The simulation keeps population and resource rules deterministic.”

### 1:15–1:50 — Construct and show live scene binding
Build a shelter, water collector or farm only when the actual game state allows it. Show the corresponding valley node becoming visible.

Narration: “Construction changes the settlement and its spatial representation. The valley reflects the authoritative simulation state rather than a pre-rendered demonstration.”

### 1:50–2:25 — Crisis and day advancement
Show a real drought or food-shortage event, choose a response, and show the actual state/scene update.

Narration: “Crises force decisions about reserves, health and hope. The campaign state also changes the valley's visual atmosphere.”

### 2:25–2:45 — Outcome and restart
Show a genuine campaign ending and restart to Day 1.

Narration: “The ten-day campaign can end in Flourishing, Fragile or Collapse. Restart begins a new settlement, ready for another strategy.”

## Required disclosure

State that this PICO app adapts Zenieverse's pre-existing browser-based Afterlight game. Identify the PICO-specific work added during the competition period. List only AI tools and model versions actually used and evidenced. Include the exact tested APK build and target runtime.

## Do not publish until

- Actual emulator/headset run is recorded and footage matches the submitted APK.
- All narration claims have been observed on target runtime.
- Video is public on YouTube and under three minutes.
- No third-party trademarks or unlicensed copyrighted music/material are included.
