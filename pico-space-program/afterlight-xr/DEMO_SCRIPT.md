# AFTERLIGHT: Worlds Reborn — Honest Demo Recording Script

**Target length:** 2:30–2:50 (under the PICO Space Program 3-minute limit).  
**Capture target:** A real installed build running on a PICO OS 6 emulator or physical PICO headset.  
**Current source truth:** The present build is a native Kotlin/PICO Spatial SDK Stage with seven Compose attachment panels. It does **not** yet render a 3D valley mesh. Do not narrate or film an unimplemented valley, hand-tracking interaction, or physical-headset validation.

## Recording gate

Do not publish a video represented as PICO runtime footage until the APK has actually been installed and launched on the emulator/headset. If that gate is not available, record a clearly labelled desktop/source walkthrough only as supplementary material; it is not a substitute for the required runtime demo.

Before recording:
- Build and install the current APK on a supported PICO OS 6 emulator or headset.
- Confirm launch, panel visibility, readable text, input operation, and no crash.
- Reset app data or use Restart so the session begins at Day 1.
- Capture the real app display; keep the device/emulator context clear.
- Do not splice browser Afterlight gameplay into the PICO app footage.

## Shot-by-shot script

### 0:00–0:20 | Identify the project
**Show:** Launch the installed Afterlight XR application and its Stage interface.
**Narration:** “This is AFTERLIGHT: Worlds Reborn, a native Kotlin adaptation of Zenieverse’s existing civilization-survival game for PICO Spatial SDK. The current build presents its settlement controls as spatial panels and runs its deterministic game simulation locally.”

### 0:20–0:45 | Orientation and status
**Show:** Horizon/status panel, resource HUD, onboarding card; select Begin; point out the Chronicle/log panel.
**Narration:** “The Stage organizes the settlement status, commands, building sites, and event history into a seated spatial layout. The five core resources are Food, Water, Wood, Stone, and Metal.”

### 0:45–1:15 | Gather and manage crews
**Show:** Gather tab; perform two or three affordable gather actions and show resource/AP changes. Open Crews; increment/decrement roles and show the total population invariant.
**Narration:** “Each action changes the authoritative simulation. Crew assignments affect production, while the game preserves the total population and rejects invalid allocations.”

### 1:15–1:45 | Construct settlement
**Show:** Build tab and the Shelter, Water Collector, and Farm site cards. Show a blocked build if the current state provides one; gather resources if needed, then complete one affordable construction. Show updated costs/counts and Chronicle.
**Narration:** “Players invest scarce resources and action points in shelter, water collection, and food production. Construction is validated by the simulation before resources are spent.”

### 1:45–2:20 | Crisis and day progression
**Show:** Advance days until a drought or food-shortage crisis appears. Show both decision choices, select one, then advance when permitted.
**Narration:** “Environmental crises force trade-offs. The next day is gated until the active crisis is resolved, so decisions have consequences for settlement health and hope.”

### 2:20–2:45 | Campaign result and replay
**Show:** Continue to a campaign ending if achievable within the recording window; otherwise show the verified ending from a separate fresh run only if captured live. Show the outcome panel and Play Again/Restart.
**Narration:** “A campaign can end in Flourishing, Fragile, or Collapse. The session can be restarted for another attempt.”

## Claims and disclosure

- Describe the current scene as a **spatial panel-based Stage interface**, not a 3D valley.
- Do not claim PICO headset or emulator validation unless the recording proves it.
- Disclose that the original browser Afterlight game predates this PICO adaptation.
- Include the exact APK/release link and testing instructions in the submission.
- Any future 3D valley model, spatial object manipulation, hand tracking, or physical-device testing must be shown only after it is implemented and independently verified.
