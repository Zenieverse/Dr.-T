# AFTERLIGHT: Worlds Reborn — PICO Spatial SDK Application

**Status:** Official PICO Spatial SDK `6.3.4` Stage project generated under `pico-app/` with spatial valley scene, floating HUD, command/crisis/log panels, lifecycle-safe `StateFlow` session wrapper, and expanded JVM unit tests (14 simulation tests + session state tests). The deterministic simulation test suite passed in GitHub Actions run `51540843850` on merge commit `fc0341d4f0930bf59b895b7fac11e4627dca3fc7`; this validates the JVM simulation project only, not the PICO Android app. **The PICO Android app has not yet been compiled, packaged as an APK, or run on the PICO OS 6 emulator or headset** in this Linux gVisor container (missing JDK 21, Gradle, Android SDK, and supported Windows/macOS emulator host).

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
- `VERIFICATION_REPORT.md` — factual record of host toolchain, successful simulation CI run `51540843850`, PICO CLI results, static checks, and remaining blockers.
- `DEMO_SCRIPT.md` — under-3-minute emulator recording script.
- `BUILD_BRIEF.md`, `AI_STUDIO_BUILD_PROMPT.md`, `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md` — product direction, prompt, and eligibility disclosures.

## Build & Run (On a Supported Host)
Requirements: macOS 14+ (Apple M1 Pro, 16 GB RAM+) or Windows 10/11 (NVIDIA GPU, 16 GB RAM+), Node.js 20+, JDK 21, Android SDK 35, and PICO CLI (`@picoxr/pico-cli`).

```bash
# 1. Verify / complete PICO environment setup on the supported host
npx @picoxr/pico-cli setup

# 2. Run pure Kotlin simulation tests (from pico-space-program/afterlight-xr/)
gradle test --no-daemon

# 3. Configure & build the PICO Spatial SDK Stage debug APK
cd pico-space-program/afterlight-xr/pico-app
npx @picoxr/pico-cli project configure --project .
./gradlew testDebugUnitTest assembleDebug --no-daemon

# 4. Install and launch on the official PICO OS 6 emulator
npx @picoxr/pico-cli emulator list
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.zenieverse.afterlightxr/.platform.LaunchActivity
```

## Provenance & Integrity Disclosure
Game concept and core mechanics derive from Zenieverse's pre-existing **Afterlight** browser game. This project is a native PICO Spatial SDK adaptation, not a wholly new original title. Review `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md` and confirm award-category and team representative eligibility with the organizers (`hello@picospaceprogram.com`) prior to submission.
