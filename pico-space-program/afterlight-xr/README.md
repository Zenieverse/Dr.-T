# AFTERLIGHT: Worlds Reborn — PICO Spatial SDK Application

**Status (verified 2026-12-24):** Official PICO Spatial SDK `6.3.4` Stage project with a seated spatial interface, seven Compose attachment panels, floating HUD, command/crisis/log panels, lifecycle-safe `StateFlow` session wrapper, and JVM unit tests. **A 3D valley model is not yet attached:** the bundled `box.usdz` is unreferenced in Kotlin source. GitHub Actions run [#46](https://github.com/Zenieverse/Dr.-T/actions/runs/51543983172) completed successfully on `main` commit [`35f175b3f58a3c65eb72a456b0091b2eeb3686eb`](https://github.com/Zenieverse/Dr.-T/commit/35f175b3f58a3c65eb72a456b0091b2eeb3686eb): simulation tests, Android `testDebugUnitTest`, `assembleDebug`, and APK artifact upload all passed. A real debug APK was produced (34,328,923 bytes; SHA-256 `663fbdf3a82cd4ca61c805b214472d5bf0e9a50de04fa6bd62c55c6c1c8fcca8`). **Not yet verified:** installation or launch on the official PICO OS 6 emulator or physical headset, spatial interaction/runtime behavior, screenshots, or video. The bundled `box.usdz` remains a template placeholder and needs replacement or explicit disclosure.

This is a native PICO Spatial SDK adaptation of Zenieverse's pre-existing Afterlight browser game — not a browser wrapper, mockup, or simulated headset UI.

## Competition & Identity
- **Competition:** [PICO Space Program](https://pico-space-program.devpost.com/)
- **Application Name:** `AFTERLIGHT: Worlds Reborn`
- **Android Package:** `com.zenieverse.afterlightxr`
- **Stage ID / Style:** `AfterlightValleyStage` / `style="3"` (`StageStyle.Full`)
- **SDK & Toolchain (Generated Template):** `@picoxr/pico-cli@1.0.1`, PICO Spatial SDK `6.3.4` (global template `6.3.0`), AGP `8.13.2`, Kotlin `2.1.20`, Gradle `8.13`, `compileSdk = 35`, `minSdk = 35`, `targetSdk = 35`
- **Permissions:** Zero `INTERNET` or `CAMERA` permissions (offline-first vertical slice)

## Playable Campaign Slice
- **Five resources:** `FOOD`, `WATER`, `WOOD`, `STONE`, `METAL`
- **Three structures:** `SHELTER`, `WATER_COLLECTOR`, `FARM`
- **Three crew roles:** `GATHERER`, `BUILDER`, `GROWER`
- **Two crises:** `DROUGHT`, `FOOD_SHORTAGE` (with meaningful choice trade-offs)
- **Ten-day campaign:** Deterministic `FLOURISHING`, `FRAGILE`, and `COLLAPSE` endings
- **Spatial controls:** Seated arc layout (`1.6m–2.55m`), onboarding card, pause/resume, recenter valley, restart campaign, and live event log

## Project Structure
- `src/main/kotlin/com/zenieverse/afterlightxr/simulation/AfterlightSimulation.kt` — authoritative pure deterministic Kotlin game engine (reused directly by `pico-app` via `kotlin.srcDir("../../src/main/kotlin")`).
- `src/test/kotlin/com/zenieverse/afterlightxr/simulation/AfterlightSimulationTest.kt` — 14 deterministic JVM unit tests covering resource bounds, construction, crew invariants, crises, and hand-traced `FLOURISHING`, `FRAGILE`, and `COLLAPSE` endings.
- `pico-app/` — official PICO Spatial SDK Stage project generated with `pico-cli project create`:
  - `app/build.gradle.kts` — wires shared `simulation/` source directory alongside PICO Compose fork (`com.pico.spatial.ui:*`).
  - `app/src/main/AndroidManifest.xml` — declares `AfterlightValleyStage` (`style="3"`), zero network/camera permissions.
  - `app/src/main/java/com/zenieverse/afterlightxr/state/AfterlightSessionState.kt` — lifecycle-safe `StateFlow` state holder wrapping `AfterlightSimulation`.
  - `app/src/main/java/com/zenieverse/afterlightxr/spatial/ValleySceneController.kt` — ECS anchor lifecycle, seated layout constants, atmosphere palette, `PhysicallyBasedMaterial` tinting, and `dispose()`.
  - `app/src/main/java/com/zenieverse/afterlightxr/ui/SettlementHud.kt` — floating spatial HUD (`FOOD`, `WATER`, `WOOD`, `STONE`, `METAL`, `POP`, `AP`, `HEALTH`, `HOPE`, `Day X/10`, crisis/condition banner).
  - `app/src/main/java/com/zenieverse/afterlightxr/ui/SettlementPanels.kt` — `ValleyHorizonPanel`, `SettlementSiteCard`, `SettlementCommandPanel` (Gather / Build / Crews tabs, Crisis decision card, Campaign ending summary, Onboarding, Pause / Recenter / Restart), `SettlementLogPanel`.
  - `app/src/main/java/com/zenieverse/afterlightxr/content/HomeStage.kt` — wires `SpatialView` (`initial`, `update`, `attachments` with 7 `AttachmentPanel`s) and `DisposableEffect` cleanup.
  - `app/src/test/java/com/zenieverse/afterlightxr/AfterlightSessionStateTest.kt` — JUnit 4 tests for pause guard, site selection, restart, recenter, and crew consistency.
- `ARCHITECTURE.md` — separation of simulation, session state, spatial scene, UI panels, and Stage lifecycle.
- `VERIFICATION_PLAN.md` — Gate 0–4 checklist (only completed items checked).
- `VERIFICATION_REPORT.md` — factual record of successful GitHub Actions simulation + Android build, APK artifact identity, PICO CLI results, and remaining runtime/evidence blockers.
- `DEMO_SCRIPT.md` — under-3-minute emulator recording script.
- `BUILD_BRIEF.md`, `AI_STUDIO_BUILD_PROMPT.md`, `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md` — product direction, prompt, and eligibility disclosures.
- `DEVPOST_SUBMISSION_DRAFT.md` — submission copy, verified CI/APK evidence, AI disclosure placeholders, eligibility, and final evidence checklist.

## Build & Run

### Verified CI build (2026-12-24)
The repository's GitHub Actions workflow successfully ran:
- deterministic simulation tests;
- `:app:testDebugUnitTest`;
- `:app:assembleDebug`;
- debug APK artifact upload.

Evidence: [GitHub Actions run #46](https://github.com/Zenieverse/Dr.-T/actions/runs/51543983172), commit `35f175b3f58a3c65eb72a456b0091b2eeb3686eb`.

The resulting APK was downloaded from the run artifact and inspected as an APK archive:
- File: `app-debug.apk`
- Size: `34,328,923` bytes
- SHA-256: `663fbdf3a82cd4ca61c805b214472d5bf0e9a50de04fa6bd62c55c6c1c8fcca8`

This is a **debug APK**, not a signed production release. CI build success does not prove that the app installs, launches, or behaves correctly on a PICO emulator/headset.

### Local build and runtime validation
Requirements for a supported build host: Node.js 20+, Git, JDK 21, Android SDK 35, and PICO CLI (`@picoxr/pico-cli`). The official PICO OS 6 emulator requires a supported Windows 10/11 or macOS 14+ host with the hardware specified in current PICO documentation. An iPad alone cannot run the Android build toolchain or official emulator.

```bash
# Configure the PICO CLI on a supported host
npx @picoxr/pico-cli setup

# Build from the PICO app directory
cd pico-space-program/afterlight-xr/pico-app
npx @picoxr/pico-cli project configure --project .
./gradlew testDebugUnitTest assembleDebug --no-daemon

# Install and launch on the official PICO OS 6 emulator
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.zenieverse.afterlightxr/.platform.LaunchActivity
```

**Runtime status:** No emulator or headset installation/launch has yet been performed. No runtime screenshots or demo video are claimed.

## Provenance & Integrity Disclosure
Game concept and core mechanics derive from Zenieverse's pre-existing **Afterlight** browser game. This project is a native PICO Spatial SDK adaptation, not a wholly new original title. Review `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md` and confirm award-category and team representative eligibility with the organizers (`hello@picospaceprogram.com`) prior to submission.


## Spatial scene accuracy note (2026-12-24)
The current Kotlin scene uses seven Compose `AttachmentPanel` elements. The bundled `pico-app/app/src/main/assets/box.usdz` is not loaded or referenced in Kotlin code, and `valleyRoot` is currently a bare `Entity()` without a `ModelComponent`. The current build must therefore be described as a panel-based spatial Stage interface, not a finished 3D valley environment. See `VERIFICATION_REPORT.md` for the source audit and safe next steps.
