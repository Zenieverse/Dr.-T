# Google AI Studio — Next Implementation Prompt
## AFTERLIGHT: Worlds Reborn — Phase 3: real spatial valley + judging-ready runtime

You are the implementation agent for https://github.com/Zenieverse/Dr.-T on branch `feat/afterlight-judge-demo-readiness`.

### Verified starting point
- Current main commit at prompt creation: `8a93a439418e0c788bb00ec043d70d12dc62fc36`.
- Android/Kotlin Stage project: `pico-space-program/afterlight-xr/pico-app/`.
- Package: `com.zenieverse.afterlightxr`; PICO Spatial SDK BOM 6.3.4.
- Current scene is seven Compose AttachmentPanels. `HomeStage.kt` creates a bare `Entity()` as `valleyRoot`; no 3D model is loaded or attached.
- `app/src/main/assets/box.usdz` is a template icon/head asset, not a valley, and is not referenced by the app.
- Existing simulation, panel UI, tests, CI-built debug APK, and public release must be preserved.
- Last known CI run #46 passed simulation tests, Android `:app:testDebugUnitTest`, and `:app:assembleDebug`. This is build evidence only, not emulator/headset runtime evidence.
- The official PICO SDK documentation supports USD/USDZ and GLB assets and loading into `SpatialView`; verify exact signatures against SDK 6.3.4 docs/samples before using them.

### Mission
Move from panel-only scene to a credible, genuinely rendered spatial valley diorama while keeping the current playable simulation and all seven panels intact. Then make a truthful runtime validation and recording plan.

### First: inspect and report environment
1. Confirm branch and working tree. Do not overwrite user work.
2. Check whether this AI Studio session can access the GitHub-synced branch and write commits.
3. Check for Java 21, Gradle wrapper, Android SDK 35, PICO CLI setup, Spatial Editor, and a supported PICO OS 6 emulator/device. Report exact availability; do not infer from earlier sessions.
4. Read the latest official PICO Spatial SDK 6.3.4 model-loading, SpatialView, ECS, and material docs plus official sample code. Do not invent methods or imports.

### Implementation requirements
1. Keep all game rules and current panel controls unchanged.
2. Replace the empty valley root with a real original low-poly valley scene asset (USDZ preferred, GLB acceptable), authored in this repository or produced through an available verified asset workflow. It should contain named nodes for terrain, water/riverbed, shelter, water collector, and farm. Use original assets only; no copyrighted game art.
3. If this environment cannot author/export a valid 3D asset, STOP before pretending. Provide a concrete asset-generation/export procedure and continue only with safe integration scaffolding that compiles.
4. Load the model in `SpatialView.initial` using an SDK 6.3.4 verified loading API; do not block the UI thread. Attach the model to the scene and place it behind/below the existing panel arc. Keep the model inside the seated viewing envelope and do not occlude panels.
5. Tie the three settlement structures to actual simulation state: show/hide or scale the corresponding named model nodes based on building counts. Apply condition tint to actual mesh child entities that own ModelComponents, not the root if it has none.
6. Keep model-load failure graceful: current panels remain usable and a clear diagnostic is available in debug logs. Clean up loaded entities/resources safely with the Compose lifecycle.
7. Configure asset packaging correctly if the chosen format requires it (for example, verify no-compress requirements from official docs; do not add guessed Gradle settings).
8. Add focused tests for any pure mapping/visibility logic. Do not write fake SDK tests or claim runtime coverage from unit tests.

### Build and validation
- Run `./gradlew --no-daemon :app:testDebugUnitTest :app:assembleDebug` if the host has the required toolchain.
- If not, push the branch changes and let the repository GitHub Actions workflow validate compilation. Inspect the actual run and fix failures.
- Do not change or replace the existing published v1.0.0 release asset.
- Emulator/headset runtime testing is a separate gate. If no supported PICO OS 6 emulator or headset is available, say so clearly; do not claim a demo video can be recorded yet.

### Deliverables
- Working model integration and original asset (or explicit blocker if valid asset authoring is unavailable).
- Updated README with scene contents, exact build/test evidence, limitations, and install instructions.
- Updated demo script to match the actual implemented UI.
- A short report: files changed, commit SHA, CI run URL/status, APK artifact link/hash if rebuilt, and exact remaining physical/emulator validation steps.

### Hard constraints
Do not modify unrelated Dr. T modules, web Afterlight gameplay, Health Alert, VitalGarden, CareBridge, or ClawOps. Do not force-push. Do not edit the existing v1.0.0 release. Do not invent screenshots, videos, 3D assets, successful installs, device tests, or AI model IDs. Commit only work actually completed.
