# AFTERLIGHT XR — Verification Plan

## Gate 0: Host readiness
- [x] PICO CLI (`@picoxr/pico-cli@1.0.1`) installed locally in `/tmp/pico-tools` (not added to root `package.json`).
- [x] Node.js 22+ available (`v22.24.0`).
- [ ] Compatible Java/JDK 21, Gradle, and Android SDK 35 available *(BLOCKED in this Linux gVisor container; run on Windows/macOS host or GitHub Actions JVM runner)*.
- [x] PICO Spatial SDK Stage template creation succeeds (`pico-cli project create`, SDK `6.3.4`, global template `6.3.0`).
- [ ] `pico-cli setup` completed on supported host (`project configure` returned `SETUP_REQUIRED` in this container).
- [ ] Official PICO emulator image downloaded and emulator boots (`emulator list` returned `count: 0`; host is Linux x86_64 gVisor, not supported Windows/macOS emulator host).
- [ ] Host has sufficient GPU/RAM/storage per current PICO docs (Windows 10/11 NVIDIA GPU or macOS 14+ Apple M1 Pro, 16 GB RAM+).

## Gate 1: Build
- [x] Official Stage template generated with package `com.zenieverse.afterlightxr` (`AfterlightValleyStage`, `style="3"`).
- [x] Deterministic simulation tests pass in GitHub Actions run `51543983172`.
- [x] PICO Android app unit tests pass (`:app:testDebugUnitTest`) in GitHub Actions run `51543983172`.
- [x] Debug APK builds and is uploaded as a GitHub Actions artifact (`:app:assembleDebug`, run `51543983172`).
- [ ] APK installs and launches on official PICO OS 6 emulator (not yet tested).

## Gate 2: Functional (Unit-tested in source; emulator run pending)
- [ ] Onboarding/tutorial and pause/recenter flows verified on emulator.
- [ ] Resource totals never become negative (covered by passing simulation tests in GitHub Actions run `51543983172`; emulator runtime confirmation pending).
- [ ] Invalid building placement is rejected (covered by passing simulation tests in GitHub Actions run `51543983172`; emulator runtime confirmation pending).
- [ ] Valid placement consumes exactly the intended resources (covered by passing simulation tests in GitHub Actions run `51543983172`; emulator runtime confirmation pending).
- [ ] Crew assignment updates production deterministically (covered by passing simulation tests in GitHub Actions run `51543983172`; emulator runtime confirmation pending).
- [ ] Crisis choices produce expected consequences (covered by passing simulation tests in GitHub Actions run `51543983172`; emulator runtime confirmation pending).
- [ ] `FLOURISHING`, `FRAGILE`, and `COLLAPSE` outcomes and restart verified on emulator.
- [ ] Core loop works offline (zero `INTERNET`/`CAMERA` permissions in `AndroidManifest.xml`; runtime confirmation pending).

## Gate 3: Runtime
- [ ] Three complete playthroughs on official PICO emulator.
- [ ] No crashes in monitored sessions.
- [ ] Text remains readable at intended seated viewing distance (`1.6m–2.55m`).
- [ ] Motion comfort and interaction alternatives reviewed.
- [ ] Known emulator limitations disclosed; 3D valley model is not yet wired (the bundled `box.usdz` is unreferenced by Kotlin code).

## Gate 4: Evidence and submission
- [ ] Actual emulator screenshots.
- [ ] Actual emulator screen recording.
- [ ] Public YouTube demo under 3 minutes (`DEMO_SCRIPT.md` ready for recording).
- [ ] APK download link.
- [x] English README, architecture docs, and build instructions authored.
- [ ] AI tools and exact model names disclosed in Devpost text (confirm the model/version actually used before submission).
- [x] Reused IP/assets (pre-existing Afterlight browser game) and new PICO work disclosed in README & `ELIGIBILITY_AND_SUBMISSION_STRATEGY.md`.
- [ ] Team representative eligibility confirmed with `hello@picospaceprogram.com`.
- [ ] Devpost form reviewed and submitted by authorized representative.

**Current state (2026-12-24):** GitHub Actions simulation tests, Android unit tests, Android debug APK assembly, and artifact upload have passed. **PICO emulator/headset installation and launch, runtime playthroughs, screenshots, demo video, eligibility confirmation, and Devpost submission remain incomplete.** See `VERIFICATION_REPORT.md` for exact evidence and blockers.
