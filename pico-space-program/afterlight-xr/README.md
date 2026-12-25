# AFTERLIGHT: Worlds Reborn — PICO Spatial SDK Application

**Status (2026-12-25, Phase 3 merged and CI-built):** Official PICO Spatial SDK `6.3.4` Stage application with seven Compose spatial `AttachmentPanel`s, deterministic Kotlin simulation, **and a newly generated original low-poly glTF 2.0 valley diorama (`afterlight_valley.glb`) wired asynchronously into `HomeStage.kt` and `ValleySceneController.kt`** with pure JVM visibility/tint tests (`ValleyVisualStateTest.kt`).

> **Truth in verification:** Phase 3 is merged to `main` by [PR #120](https://github.com/Zenieverse/Dr.-T/pull/120) (merge commit `b02fec092dcd4840e1890d216cd4a948503eb631`). GitHub Actions run [#68](https://github.com/Zenieverse/Dr.-T/actions/runs/51741048510) passed both deterministic simulation tests and the Android job (`:app:testDebugUnitTest` + `:app:assembleDebug`); the `AfterlightXR-debug-apk` artifact was uploaded successfully. This is a CI debug build, not a signed store release. No PICO OS 6 emulator or physical-headset runtime test has been performed.

This is a native PICO Spatial SDK adaptation of Zenieverse's pre-existing Afterlight browser game — not a browser wrapper, mockup, or simulated headset UI.

## Competition & Identity
- **Competition:** [PICO Space Program](https://pico-space-program.devpost.com/)
- **Application Name:** `AFTERLIGHT: Worlds Reborn`
- **Android Package:** `com.zenieverse.afterlightxr`
- **Stage ID / Style:** `AfterlightValleyStage` / `style="3"` (`StageStyle.Full`)
- **Integrated Branch:** `main` (PR #120, merge commit `b02fec0`)
- **SDK & Toolchain:** PICO Spatial SDK BOM `6.3.4`, AGP `8.13.2`, Kotlin `2.1.20`, Gradle `8.13`, `compileSdk`/`minSdk`/`targetSdk = 35`
- **Permissions:** Zero `INTERNET` or `CAMERA` permissions (offline-first)

## Implemented Spatial Valley Scene (Phase 3)
- **Model asset:** `pico-app/app/src/main/assets/afterlight_valley.glb` (`242,408` bytes, `2,910` triangles, `8,730` vertices, `13` PBR materials, SHA-256 `21a91d9e8465b9af524eb2c4581e2bd91365cceb6240716c26885ac798bffb3b`)
- **Provenance:** 100% original procedural glTF 2.0 geometry generated deterministically by `tools/generate-valley-glb.mjs` (zero external dependencies, zero copyrighted artwork). Note: the unused template file `assets/box.usdz` remains untouched on disk but is **not** loaded.
- **Named nodes (right-handed Y-up, 1 unit = 1 meter):**
  - `node_valley_terrain` — sculpted terraced valley basin, horseshoe mountain ridges, snow-dusted crests, riverbed bank, post-collapse stone archway ruin, central hearth landmark, 12 stylized conifer trees, and mossy boulders.
  - `node_water` — semi-transparent teal riverbed & basin water mesh (`alphaMode: "BLEND"`).
  - `node_site_shelter` — stone foundation, timber cabin, slate gable roof, chimney, firewood pile, glowing doorway lantern (hidden until `SHELTER` count ≥ 1).
  - `node_site_water` — octagonal stone cistern, water disc, timber tripod, angled condensation sails, copper intake pipe (hidden until `WATER_COLLECTOR` count ≥ 1).
  - `node_site_farm` — three stepped raised timber beds, dark soil strips, sprouting crop rows, rain barrel, fence posts (hidden until `FARM` count ≥ 1).
- **Seated placement:** `valleyRoot` at `Vector3(0f, 0.36f, -2.52f)` with scale `0.90f` (world X `[-1.40m, +1.40m]`, Y `[+0.23m, +0.99m]`, Z `[-3.47m, -1.78m]`), keeping the diorama cleanly behind and below the seven existing spatial panels (`afterlight_hud`, `afterlight_horizon`, `afterlight_command`, `afterlight_log`, and three `SettlementSiteCard`s).
- **Verified PICO Spatial SDK `6.3.4` APIs:** `Entity.load("asset://afterlight_valley.glb")` on `Dispatchers.IO`, `addChild`, `findEntity`, `getChildren`, `enabled`, `TransformComponent`, `ModelComponent`, `PhysicallyBasedMaterial` (`setBaseColor`/`setEmissiveColor`), `destroy`, and `androidResources { noCompress += listOf(".usdz", ".glb") }`.
- **Graceful fallback:** Any model-load exception is caught and logged; all seven Compose panels remain playable.
- **Authoritative simulation link:** `ValleyVisualState.kt` (`ValleyVisualMapper`) maps `Settlement` building counts directly to node visibility (`count > 0`) and capped upgrade scale (`1.0f` to `1.28f`), and maps crisis/outcome state to terrain and water PBR tints targeting descendant `ModelComponent` entities (not an empty root).

## Preserved Playable Campaign
- Five resources (`FOOD`, `WATER`, `WOOD`, `STONE`, `METAL`), gather actions, three crew roles (`GATHERER`, `BUILDER`, `GROWER`), `SHELTER` / `WATER_COLLECTOR` / `FARM` construction, `DROUGHT` and `FOOD_SHORTAGE` crises, ten-day campaign, `FLOURISHING` / `FRAGILE` / `COLLAPSE` endings, onboarding, pause/resume, recenter, restart, and Chronicle/event log.

## Build, Asset Regeneration & Test Commands
```bash
# Regenerate & structurally validate the original glTF 2.0 valley diorama (Node.js)
node pico-space-program/afterlight-xr/tools/generate-valley-glb.mjs

# Pure deterministic simulation tests (JVM)
cd pico-space-program/afterlight-xr
gradle test --no-daemon

# Android unit tests (AfterlightSessionStateTest + ValleyVisualStateTest) & debug APK
cd pico-space-program/afterlight-xr/pico-app
./gradlew --no-daemon :app:testDebugUnitTest :app:assembleDebug

# Install & launch on official PICO OS 6 emulator or headset (requires supported host)
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.zenieverse.afterlightxr/.platform.LaunchActivity
```

## Known Limitations & Runtime Status
- **Phase 3 CI / APK:** Passed on GitHub Actions run [#68](https://github.com/Zenieverse/Dr.-T/actions/runs/51741048510). Artifact: `AfterlightXR-debug-apk` (34,399,709-byte APK inside 13,033,960-byte ZIP); APK SHA-256 `1548c4420842f1fbc168a3fb3c871b4bcf336efb5f2777024fa6bbafcf566189`. GitHub artifact ID `17831770464`; expires 2027-01-24. Download from the run's Artifacts section.
- **Emulator / Headset Runtime:** **Not performed.** Lighting, diorama scale, material tint intensity, gaze/pointer interaction, readability, and performance remain unverified until tested on a PICO OS 6 emulator or physical headset. CI compilation and unit tests do not prove runtime rendering. CI compile and unit tests do not prove runtime rendering.
- **Visual art:** Procedural low-poly stylized geometry (2,910 triangles) without baked texture maps; adequate for a clear miniature diorama, subject to visual tuning once observed in-headset.
- **Provenance & eligibility:** Adaptation of Zenieverse's pre-existing Afterlight browser game; confirm category and Eligible Representative requirements with `hello@picospaceprogram.com` per `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md`.
