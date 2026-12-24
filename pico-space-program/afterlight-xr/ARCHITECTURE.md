# Architecture

- `simulation/`: pure deterministic Kotlin game rules, independent of Android/PICO.
- `spatial/` (next): PICO Spatial SDK Stage scene, verified input adapters, HUD and comfort controls.
- `assets/` (next): original/licensed valley art, structures, audio and icons.
- `app/` (next): lifecycle, pause/resume and settings.

Current vertical slice models five resources, three structures, three crew roles, two crises, a ten-day campaign and three endings. It is not yet a complete port of the browser game. Future phases can add the other resources, buildings, technologies, weather, expeditions and tutorial.

All actions are pure state transitions; no random numbers, wall clock, network, camera or persistence. UI renders `Settlement` and dispatches `GameAction`.

**Verification truth:** source and tests authored; not yet compiled or run. PICO SDK integration, APK build, emulator and headset testing remain pending.
