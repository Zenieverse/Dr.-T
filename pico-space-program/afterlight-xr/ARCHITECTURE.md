# Architecture — AFTERLIGHT: Worlds Reborn

## Design Principle
Every game rule lives in one pure, deterministic Kotlin module (`AfterlightSimulation.kt`) shared directly by both standalone JVM tests and the PICO Spatial SDK app (`pico-app`). The spatial scene, UI panels, and session state wrapper never duplicate formulas or invent local resource rules.

## Layer Separation

```
pico-space-program/afterlight-xr/
├── src/main/kotlin/.../simulation/AfterlightSimulation.kt   # Pure deterministic rules engine
├── src/test/kotlin/.../simulation/AfterlightSimulationTest.kt # 14 JVM unit tests
└── pico-app/app/src/main/java/com/zenieverse/afterlightxr/
    ├── Main.kt                      # Official template entry (DefaultStage -> PicoTheme -> HomeStage)
    ├── state/AfterlightSessionState.kt   # Lifecycle-safe StateFlow wrapper around AfterlightSimulation
    ├── spatial/ValleySceneController.kt  # ECS anchor lifecycle, seated layout, atmosphere palette, disposal
    ├── ui/SettlementHud.kt               # Floating spatial HUD panel
    ├── ui/SettlementPanels.kt            # Horizon, site cards, command/crisis/ending/onboarding, log panels
    └── content/HomeStage.kt              # SpatialView integration + 7 AttachmentPanels + DisposableEffect
```

### 1. Simulation (`simulation/AfterlightSimulation.kt`)
- Immutable `Settlement`, `GameAction`, `Building`, `CrewRole`, `Crisis`, `Outcome`, and `Resource` types.
- Pure `apply(state, action): Settlement` transition function — no RNG, wall clock, networking, camera, or persistence.
- Authoritative read-only helpers consumed by the UI and session layer: `MAX_CAMPAIGN_DAY`, `BUILD_ACTION_COST`, `GATHER_ACTION_COST`, `CRISIS_RESOURCE_COST`, `buildCost()`, `canBuild()`, `buildBlocker()`, `gatherYield()`, and `canAdvanceDay()`.
- Enforces non-negative resources, exact construction costs, crew population invariants (`gatherers + builders + growers == population`), crisis gating before advancing days, and deterministic `FLOURISHING`, `FRAGILE`, and `COLLAPSE` endings at Day 10 (or earlier on collapse).

### 2. Session State (`pico-app/.../state/AfterlightSessionState.kt`)
- Holds `MutableStateFlow<AfterlightUiState>` exposing read-only `StateFlow<AfterlightUiState>`.
- Tracks UI-only state (`activeTab`, `selectedSite`, `isPaused`, `showOnboarding`, `recenterRevision`, `feedbackMessage`) separately from `Settlement`.
- `dispatch(action)` blocks all `GameAction`s when `isPaused` or when `outcome != Outcome.PLAYING`, delegates transitions to `AfterlightSimulation.apply`, and converts rejected transitions into plain-language feedback via `buildBlocker()` / crisis / AP checks.
- Exposes `togglePause()`, `selectTab()`, `selectSite()`, `dismissOnboarding()`, `recenterValley()`, and `restart()`.

### 3. Spatial Scene (`pico-app/.../spatial/ValleySceneController.kt`)
- Manages PICO Spatial SDK ECS entities using verified `6.3.x` APIs (`Entity`, `TransformComponent`, `ModelComponent`, `PhysicallyBasedMaterial`, `Color4`, `Vector3`, `EulerAngles`).
- Positions valley anchors and panels in a comfortable seated arc (`1.6m–2.55m` viewing distance).
- Applies `ValleyAtmospherePalette` tinting via `PhysicallyBasedMaterial` (`setBaseColor`, `setEmissiveColor`) reflecting campaign health/hope/crisis state.
- Releases scene references cleanly in `dispose()` invoked from `HomeStage`'s `DisposableEffect`.
- Note: Uses the official template's bundled `box.usdz` placeholder mesh asset until custom original/licensed valley and structure `.usdz` assets are imported.

### 4. Spatial HUD & Panels (`pico-app/.../ui/SettlementHud.kt`, `SettlementPanels.kt`)
- Built with PICO's Compose fork (`com.pico.spatial.ui:*`: `PicoTheme`, `Text`, `Button`, `backgroundMaterial`, `Material`). Standard AndroidX Compose UI/Foundation artifacts are excluded in `pico-app/app/build.gradle.kts` per the official template.
- **HUD (`SettlementHud.kt`):** resources (`FOOD`, `WATER`, `WOOD`, `STONE`, `METAL`), `POP`, `AP`, `HEALTH`, `HOPE`, `Day X/10`, active condition/crisis banner.
- **Panels (`SettlementPanels.kt`):** `ValleyHorizonPanel`, `SettlementSiteCard` (for `SHELTER`, `WATER_COLLECTOR`, `FARM`), `SettlementCommandPanel` (Gather / Build / Crews tabs, Crisis decision card, Campaign ending summary, Onboarding card, Pause / Recenter / Restart controls), and `SettlementLogPanel`.

### 5. Stage Lifecycle (`pico-app/.../content/HomeStage.kt`)
- Keeps template `Main.kt` untouched (`DefaultStage { PicoTheme { HomeStage() } }`).
- Wires `SpatialView` (`initial`, `update`, `attachments`) with 7 `AttachmentPanel`s bound to `AfterlightSessionState.uiState` via `collectAsState()`.
- Uses `DisposableEffect` to call `ValleySceneController.dispose()` on teardown.
- `AndroidManifest.xml` declares `pico.spatial.stage.id="AfterlightValleyStage"` and `pico.spatial.stage.style="3"` (`StageStyle.Full`) with zero `INTERNET` or `CAMERA` permissions.

## Build Sharing Strategy
`pico-app/app/build.gradle.kts` adds:
```kotlin
sourceSets.named("main") {
    kotlin.srcDir("../../src/main/kotlin")
}
```
so `AfterlightSimulation.kt` remains the single source of truth without duplicating Kotlin files.

## Verification Truth
- Generated and statically structured against verified PICO Spatial SDK `6.3.x` sample APIs (`WelcomeSpace`, `Physics`, `SpatialMesh`).
- Kotlin compilation, JVM unit tests (`gradle test --no-daemon`), Android APK assembly (`assembleDebug`), emulator execution, and physical-headset testing have **not** yet been run in this container (see `VERIFICATION_REPORT.md`).
