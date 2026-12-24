# AFTERLIGHT: Worlds Reborn — PICO Space Program Build Brief

**Status:** Pre-build specification. No PICO APK, emulator run, or submission exists yet.
**Source project:** Dr. T `afterlight` web game.
**Target:** PICO Spatial SDK (Kotlin), PICO OS 6, Stage template.
**Branch:** `feat/pico-afterlight-xr`

## Product direction

Create a genuine spatial adaptation of Afterlight: a walk-up civilization sandbox in which the player surveys a valley, places structures, manages scarce resources, assigns crews, researches technologies, and responds to environmental crises. It must feel native to spatial computing—not a web page placed in a headset window.

### Core 3–5 minute playable loop

1. **Arrive:** Enter a compact valley diorama in a spatial Stage. A clear, comfortable onboarding prompt explains gaze/hand/controller alternatives.
2. **Survey:** Inspect terrain, water, forests, stone and metal deposits. Use readable spatial markers and a compact resource panel.
3. **Build:** Select a building card, preview its footprint, rotate/confirm placement, and receive immediate visual/audio feedback.
4. **Manage:** Assign worker crews and balance food, water, wood, stone and metal.
5. **Respond:** Resolve one authored crisis with meaningful trade-offs.
6. **Reflect:** Show a clear settlement outcome and replay option.

### MVP scope

- One polished valley scene, bounded play area and fixed comfortable horizon.
- Five primary resources: food, water, wood, stone, metal, plus processed resources (purified water, charcoal, tools, medicine and solar glass).
- Seven existing building concepts to preserve in the adaptation: shelter, water filter, greenhouse, timber mill, forge, clinic and beacon. Stage the MVP rollout, but retain a path to all seven.
- Four existing worker roles: forager, lumberjack, crafter and medic.
- Preserve the existing eight-technology / three-era progression and seeded crisis system after the core loop is stable.
- Deterministic local simulation; no network or account dependency.
- Save/resume only if supported cleanly by the SDK and validated.
- Optional AI advisor is a separate, explicitly network-dependent enhancement; core gameplay must work offline.

### Spatial UX requirements

- Prefer the Stage template for the immersive world; confirm all API names against the installed PICO CLI knowledge base and current SDK docs.
- Use spatial interactions supported by the current SDK: hand/gaze/controller input only after API verification.
- Provide equivalent controller or UI actions where gesture input is unavailable.
- Use comfortable scale, stable horizon, restrained motion, legible text and a recenter/pause path.
- Never require walking, rapid head movement, precise pinching, or standing.
- No unverified API guesses, fake device data, or simulated PICO runtime claims.

### Reuse and provenance

The browser Afterlight project is pre-existing. Its current engine includes action points, five primary resources plus processed resources, seven building types, four worker roles, eight technologies across three eras, weather, crises, expeditions, tutorial progression and FLOURISHING / FRAGILE / COLLAPSE endings. This work is a new PICO spatial adaptation created during the PICO submission period. Clearly disclose the pre-existing game rules, assets, and logic reused; identify every newly authored spatial feature. Do not claim the project is wholly new or eligible for a new-project-only first/runner-up award. It may be considered for categories open to existing projects if it meets their rules. Do not claim an XR-port award unless the original project independently meets the rule requiring an existing XR title publicly released before February 1, 2027.

### Definition of done

- Generated from the official PICO Spatial SDK template using PICO CLI.
- Builds a debug APK with the official toolchain.
- Installs and launches on the official PICO emulator.
- Core loop can be completed without network access.
- Crash monitoring is clean during a repeatable test session.
- Screenshots and a sub-3-minute YouTube demo show the actual app running in the PICO emulator.
- README lists exact SDK/tool versions, build/run steps, known emulator limitations, reused assets, AI tools/models and prompts.
- No submission until all required artifacts and team eligibility are verified.

## Toolchain reality

PICO's current quickstart says PICO CLI supports macOS, Windows and Linux and can create, build, install and inspect Spatial SDK projects. Its emulator is a desktop virtual device with significant host requirements (the official docs recommend 12 GB free memory and 32 GB disk). An iPad alone is not a supported PICO CLI/emulator host. Use an approved remote Linux/macOS/Windows build host only if available and compatible; do not represent GitHub web editing or AI Studio preview as PICO emulator testing.

## Official references

- PICO quickstart: https://developer.picoxr.com/document/pico-cli/quickstart-spatial/
- Spatial SDK overview: https://developer.picoxr.com/document/spatial-sdk/overview/?v=6.3.x
- Emulator guide: https://developer.picoxr.com/document/pico-cli/emulator-guide/
- PICO Space Program rules: https://pico-space-program.devpost.com/rules
