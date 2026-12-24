# Google AI Studio Master Build Prompt — AFTERLIGHT: Worlds Reborn (PICO)

You are the implementation agent for the Zenieverse PICO Space Program project. Work only on branch `feat/pico-afterlight-xr-phase2` in the existing `Zenieverse/Dr.-T` repository. Preserve all existing Dr. T modules and production behavior.

## Phase 2 branch and prize objectives
The Phase 1 simulation foundation is already merged into `main` by PR #114. Continue on `feat/pico-afterlight-xr-phase2`; do not amend or recreate the merged Phase 1 branch. In addition to the playable spatial game, build auditable evidence for Best Use of Frontier Models (only if a real model is integrated into player-facing gameplay) and Best Use of Agentic Workflow (record actual agent/CLI-assisted implementation steps, prompts, diffs and test evidence). Prepare the public repository and genuine Space Pro build/evidence path for the Headset Project Prize. A headset loan application is submitted but approval/access is not confirmed. Do not claim Space Pro validation, an APK, or headset prize eligibility until demonstrated on the actual PICO Space Pro.

## Mission
Build a real PICO OS 6 spatial game adaptation of the existing Afterlight civilization game. Target PICO Spatial SDK for Kotlin using the official PICO CLI-generated **Stage** template. This is not a React web wrapper and not a mock headset screen.

## Mandatory first actions
1. Inspect the repository and read `pico-space-program/afterlight-xr/BUILD_BRIEF.md`.
2. Read current official PICO Spatial SDK and PICO CLI documentation. Use the installed PICO CLI agent skills/knowledge base to verify every SDK API, Gradle plugin, dependency, input method and spatial scene pattern. Never invent SDK symbols.
3. Establish whether the current AI Studio environment actually has a supported PICO CLI host, Node.js, Java/Android build chain, emulator access and sufficient resources. Report verified capabilities separately from missing capabilities.
4. Current PICO CLI prerequisites: Node.js 20+, Git, and a supported macOS/Windows/Linux host. Install with `npm install -g @picoxr/pico-cli`, then run `pico-cli setup`. The official PICO OS 6 Emulator itself is supported only on Windows 10/11 with the documented NVIDIA GPU requirements or macOS 14+ on Apple M1 Pro or later; Linux is not a supported emulator host. AI Studio on iPad is not itself a supported CLI/emulator host. If no supported remote Mac/Windows host is available, do not fabricate an APK or emulator evidence; continue with source, tests and docs, and state the blocker.
5. Generate the Stage template in the isolated `pico-app/` subdirectory with the currently documented syntax: `pico-cli project create --sdk-type spatial --template stage --dir pico-app --name AfterlightXR --package com.zenieverse.afterlightxr --format json`. Then run `pico-cli project detect --project pico-app --format json` and `pico-cli project configure --platform spatial --project pico-app --agent-tool current --yes --format json`. Check `tool_status` and `errors` before proceeding. Do not generate the project at the Dr.-T repository root.
6. Do not modify `src/App.tsx`, existing Afterlight web files, Health Alert, VitalGarden, CareBridge, or other unrelated Dr. T modules unless a minimal, separately justified integration is essential. Default to an isolated folder `pico-space-program/afterlight-xr/`.

## Build requirements
- Create the actual project with the exact official CLI sequence above. The PICO CLI command reference currently requires `--name`, `--package`, and `--template` for Spatial projects; use `--dir` to isolate the generated project.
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


## Verified official PICO references (checked 2026-12-24)
- CLI installation and setup: https://developer.picoxr.com/document/pico-cli/quickstart-common/
- Current CLI command reference: https://developer.picoxr.com/document/pico-cli/command-reference/
- Spatial Stage quickstart: https://developer.picoxr.com/document/pico-cli/quickstart-spatial/
- Spatial SDK overview: https://developer.picoxr.com/document/spatial-sdk/overview/?v=6.3.x
- Official competition rules: https://pico-space-program.devpost.com/rules

Note: use current command-reference syntax rather than older changelog examples. For a Spatial Stage project, `--name` and `--package` remain required. Current CLI installation docs specify Node.js 20+ and Git.
