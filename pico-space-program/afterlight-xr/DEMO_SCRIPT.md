# AFTERLIGHT: Worlds Reborn — Honest Demo Recording Script (Phase 3)

**Target length:** 2:30–2:50 (under the PICO Space Program 3-minute limit).  
**Capture target:** A genuine installed Phase 3 debug APK running on a supported PICO OS 6 emulator or physical PICO headset.  
**Important runtime gate:** The Phase 3 3D valley diorama (`afterlight_valley.glb`) is wired in Kotlin source and validated structurally as glTF 2.0, **but has not yet been compiled on Gradle/CI or launched on the PICO OS 6 emulator/headset**. Do not narrate or publish footage as runtime-verified until you capture the actual installed build.

---

## Pre-Recording Checklist
- [ ] Sync Phase 3 changes to `feat/afterlight-judge-demo-readiness` and confirm GitHub Actions (`simulation-tests` + `:app:testDebugUnitTest` + `:app:assembleDebug`) passes green.
- [ ] Download the **Phase 3** `AfterlightXR-debug-apk` artifact (do **not** overwrite `afterlight-xr-v1.0.0`).
- [ ] Install on a supported Windows 10/11 (NVIDIA GPU) or macOS 14+ (Apple M1 Pro, 16 GB+ RAM) host with official PICO OS 6 emulator or physical PICO headset.
- [ ] Launch `com.zenieverse.afterlightxr/.platform.LaunchActivity` and confirm the valley diorama loads cleanly **behind and below** the seven spatial panels, with `Shelter`, `Water Collector`, and `Farm` hidden at Day 1.
- [ ] Confirm HUD text legibility, seated viewing comfort, and controller/gaze pointer accuracy.
- [ ] Start at Day 1 (clear data or tap **Restart**). Do not splice browser Afterlight footage into the PICO app video.

---

## Shot-by-Shot Script

### 0:00–0:20 | Cold Open & Seated Valley Diorama
- **Show:** Launch `AFTERLIGHT: Worlds Reborn`. Gently look across the seated diorama (`node_valley_terrain` + `node_water` behind the lower panel arc), highlighting the floating HUD, horizon banner, site cards, command panel, and Chronicle log.
- **Narration:**
  > "This is AFTERLIGHT: Worlds Reborn, a native Kotlin PICO Spatial SDK adaptation of Zenieverse's civilization-survival game. It runs offline inside a seated Stage, pairing a deterministic simulation engine with an original low-poly 3D valley diorama."

### 0:20–0:45 | Onboarding, Recenter & Empty Build Pads
- **Show:** Dismiss the onboarding card. Tap **Recenter** once and briefly show **Pause** / **Resume**. Call out that Day 1 begins with empty pads — no constructed buildings appear until you actually build them.
- **Narration:**
  > "Every panel sits in a comfortable seated arc around the valley basin. Players can recenter or pause at any time, and the 3D scene mirrors authoritative game state — no structure appears until it is actually constructed."

### 0:45–1:15 | Gather & Crew Assignment
- **Show:** Open **Gather**, perform 2–3 gather actions (showing AP and HUD totals changing). Open **Crews**, reassign workers across `GATHERER`, `BUILDER`, and `GROWER`, and show the Chronicle log updating.
- **Narration:**
  > "Players spend daily action points gathering food, water, wood, stone, and metal, and reassign crews while the simulation strictly preserves total population."

### 1:15–1:50 | Construct Buildings — 3D Structures Appear
- **Show:** Select the **Shelter** site card (focusing the Build tab), construct a `SHELTER`, and immediately pan to show `node_site_shelter` appear on the west terrace. If resources allow, build a `WATER_COLLECTOR` or `FARM` so its corresponding 3D model node appears in the valley.
- **Narration:**
  > "Constructing a shelter, water collector, or farm deducts the exact resource costs and enables the matching 3D node directly on its valley pad."

### 1:50–2:25 | Crisis Condition Tint & Day Advancement
- **Show:** Advance days until a `DROUGHT` or `FOOD_SHORTAGE` crisis triggers. Show the warning banner on the HUD and the matching terrain/water condition tint shift in the valley. Resolve the crisis choice and advance the day.
- **Narration:**
  > "As droughts and food shortages strike across the ten-day campaign, crisis choices drive trade-offs between reserves, health, and hope, while shifting the valley's terrain and water atmosphere."

### 2:25–2:45 | Campaign Outcome & Clean Restart
- **Show:** Reach Day 10 (`FLOURISHING`, `FRAGILE`, or `COLLAPSE` ending card), briefly highlight the final valley mood, then tap **Restart** to confirm buildings clear and the campaign resets to Day 1.
- **Narration:**
  > "At Day 10 the campaign reaches a deterministic Flourishing, Fragile, or Collapse ending, with one-tap restart that resets both simulation state and the 3D valley. Thanks for watching."

---

## Submission Disclosure Note
Include a caption disclosing that this adapts Zenieverse's pre-existing Afterlight browser game, that `afterlight_valley.glb` is original procedural low-poly geometry (`tools/generate-valley-glb.mjs`), the verified AI tools/models used, and the link to the genuine PICO runtime APK.
