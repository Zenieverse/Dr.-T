# Google AI Studio Master Build Prompt — AFTERLIGHT: Worlds Reborn (PICO)

You are the implementation agent for the Zenieverse PICO Space Program project. Work only on branch `feat/pico-afterlight-xr` in the existing `Zenieverse/Dr.-T` repository. Preserve all existing Dr. T modules and production behavior.

## Mission
Build a real PICO OS 6 spatial game adaptation of the existing Afterlight civilization game. Target PICO Spatial SDK for Kotlin using the official PICO CLI-generated **Stage** template. This is not a React web wrapper and not a mock headset screen.

## Mandatory first actions
1. Inspect the repository and read `pico-space-program/afterlight-xr/BUILD_BRIEF.md`.
2. Read current official PICO Spatial SDK and PICO CLI documentation. Use the installed PICO CLI agent skills/knowledge base to verify every SDK API, Gradle plugin, dependency, input method and spatial scene pattern. Never invent SDK symbols.
3. Establish whether the current AI Studio environment actually has a supported PICO CLI host, Node.js, Java/Android build chain, emulator access and sufficient resources. Report verified capabilities separately from missing capabilities.
4. If this environment cannot run PICO CLI, do not fabricate an APK or emulator evidence. Still prepare the implementation source/specification that can be completed on a compatible remote host, and state the exact blocker.
5. Do not modify `src/App.tsx`, existing Afterlight web files, Health Alert, VitalGarden, CareBridge, or other unrelated Dr. T modules unless a minimal, separately justified integration is essential. Default to an isolated folder `pico-space-program/afterlight-xr/`.

## Build requirements
- Create the actual project with the official CLI command pattern from current docs, using `pico-cli project create --sdk-type spatial --template stage` and a unique package name such as `com.zenieverse.afterlightxr`. Confirm current CLI syntax before running.
- Produce a polished spatial valley scene, stable horizon, readable resource HUD, onboarding, pause/recenter affordance and accessible interaction alternatives.
- Implement a deterministic offline game loop: survey resources; place shelter, water collector and farm; assign gatherer/builder/grower crews; resolve one drought/food crisis; show an outcome and replay.
- Keep game rules deterministic and testable. Separate simulation state from UI/rendering.
- Use only current verified Spatial SDK APIs. Use small, well-scoped Kotlin components and lifecycle-safe state.
- Avoid network calls, login, telemetry, camera permissions and personal data in the MVP.
- Use original or properly licensed art/audio only. No third-party logos or copyrighted music.
- Keep the browser Afterlight code intact. Document precisely what is reused and what is newly implemented in the PICO adaptation.

## Required tests and evidence
- Unit tests for resource accounting, placement validation, crew assignment, crisis resolution, win/fragile/collapse outcome rules and restart.
- Build debug APK using the official toolchain.
- Install and launch on official PICO emulator; monitor crashes; run a complete playable loop at least three times.
- Capture real emulator screenshots and a short screen recording. Do not generate substitute screenshots or claim a test passed without command output.
- Note emulator limitations: gesture/3D interaction and performance must not be overstated; label any physical-device checks not performed.
- Run the PICO spatial quality review skill if available.
- Add exact build commands, tool versions, test output and evidence inventory to the project README.

## Deliverables
1. Isolated Kotlin PICO Spatial SDK Stage project.
2. `BUILD_BRIEF.md`, `README.md`, architecture notes, test plan and verified evidence report.
3. Installable debug APK only if genuinely built.
4. A concise <3-minute demo script after emulator validation.
5. A candid eligibility note: Afterlight is pre-existing browser game IP adapted during the submission period. Do not claim eligibility for new-project-only track winner/runner-up prizes or Best XR Game Port unless rules are independently satisfied.

## Work style
Act autonomously on code and documentation within this branch. Make small commits, preserve unrelated code, run available checks, and report exactly what changed, what passed, what remains blocked, and the next action requiring the user. Do not ask the user to paste repository files already accessible through GitHub. Do not claim deployment, emulator execution, submission, or account registration unless actually completed.
