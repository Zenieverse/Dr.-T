# AFTERLIGHT: Worlds Reborn — PICO Spatial Adaptation

**Status (2026-12-24):** Phase 1 deterministic Kotlin simulation and tests are merged in PR #114. Phase 2 CI exposed an incorrect crew-assignment test expectation; the test was corrected to cover valid and invalid assignments. A fresh CI rerun is in progress and is not yet confirmed passing. The official PICO Spatial SDK app shell, APK, emulator validation and PICO Space Pro validation remain pending. Phase 2 work is tracked in [draft PR #115](https://github.com/Zenieverse/Dr.-T/pull/115).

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
- `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md` — country/team eligibility, project classification and five-entry limits.
- `ARCHITECTURE.md` — separation of simulation and spatial presentation.
- `src/main/kotlin/com/zenieverse/afterlightxr/simulation/AfterlightSimulation.kt` — pure Kotlin game rules.
- `src/test/kotlin/com/zenieverse/afterlightxr/simulation/AfterlightSimulationTest.kt` — JVM unit tests.

## Next
1. Use a supported PICO CLI host (macOS 14+ Apple M1 Pro or Windows 10/11 with the documented GPU/RAM/storage requirements) and install Node.js 20+, Git and PICO CLI.
2. Generate the official Spatial SDK Stage project using the documented CLI sequence.
3. Add this simulation and tests to that project.
4. Implement the spatial valley, interactions and HUD with verified SDK APIs.
5. Build/install/play-test in the official PICO emulator.
6. Capture real evidence and document tool versions and results.

GitHub Actions is configured to run the pure Kotlin simulation tests on Ubuntu. The first CI run compiled Kotlin source and tests but failed two assertions; the fixture and crew-allocation logic have since been corrected, and the corrected branch still needs a fresh passing CI result. This CI job does not run the PICO emulator.

## Truth in testing
The Kotlin source and tests are committed, but compilation, unit-test execution, APK generation, PICO emulator installation, physical-headset testing and Devpost submission have **not** been completed.

## Provenance
Game concept and some mechanics derive from the pre-existing Afterlight browser game. This is a spatial adaptation, not a wholly new original game. Award-category eligibility must be checked against official rules.
