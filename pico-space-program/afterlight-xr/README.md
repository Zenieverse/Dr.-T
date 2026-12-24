# AFTERLIGHT: Worlds Reborn — PICO Spatial Adaptation

**Status:** Deterministic simulation source and unit tests authored. PICO app shell and emulator validation pending.

This is a spatial adaptation of Zenieverse's existing Afterlight browser game, not a web wrapper.

## Current playable-rule slice
- Five resources: food, water, wood, stone and metal.
- Three structures: shelter, water collector and farm.
- Three crew roles: gatherer, builder and grower.
- Drought and food-shortage crisis choices.
- Ten-day campaign with flourishing, fragile and collapse outcomes.

## Files
- `BUILD_BRIEF.md` — product direction and eligibility boundaries.
- `AI_STUDIO_BUILD_PROMPT.md` — implementation instructions.
- `VERIFICATION_PLAN.md` — evidence gates.
- `ARCHITECTURE.md` — separation of simulation and spatial presentation.
- `src/main/kotlin/com/zenieverse/afterlightxr/simulation/AfterlightSimulation.kt` — pure Kotlin game rules.
- `src/test/kotlin/com/zenieverse/afterlightxr/simulation/AfterlightSimulationTest.kt` — JVM unit tests.

## Next
1. Generate the official PICO Spatial SDK Stage project with current PICO CLI on a supported host.
2. Add this simulation and tests to that project.
3. Implement the spatial valley, interactions and HUD with verified SDK APIs.
4. Build/install/play-test in the official emulator.
5. Capture real evidence and document tool versions and results.

## Truth in testing
The Kotlin source and tests are committed, but compilation, unit-test execution, APK generation, PICO emulator installation, physical-headset testing and Devpost submission have **not** been completed.

## Provenance
Game concept and some mechanics derive from the pre-existing Afterlight browser game. This is a spatial adaptation, not a wholly new original game. Award-category eligibility must be checked against official rules.
