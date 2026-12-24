# AFTERLIGHT: Worlds Reborn — PICO Space Program Submission Draft

**Last verified:** 2026-12-24  
**Official submission deadline:** February 1, 2027, 12:00 PM Pacific Time  
**Official rules:** https://pico-space-program.devpost.com/rules

> This is a preparation draft, not a submitted Devpost entry. Replace every `[CONFIRM]` field only with verified information. Do not claim emulator/headset runtime validation, video evidence, or eligibility that has not been established.

## Project title

AFTERLIGHT: Worlds Reborn

## One-line summary

A native Kotlin PICO Spatial SDK Stage adaptation of a deterministic civilization-survival strategy game, with a seated spatial interface, live settlement telemetry, resource decisions, crew management, and crisis-driven campaign outcomes. The current build presents seven spatial attachment panels; a 3D valley model is not yet connected.

## Track

**Best Native Spatial SDK Track Submission (PICO Spatial SDK / Kotlin).**

The project uses the official PICO Spatial SDK 6.3.4 Stage template. Do not submit it under the Unity track.

## Optional award categories — current recommendation

- **Best Use of Frontier Models:** Do not select until the exact model name/version used in Google AI Studio and any other AI tools is confirmed and the entry can explain the model's concrete contribution.
- **Best Use of Agentic Workflow:** Do not select based only on AI-assisted prompting. Current evidence confirms Google AI Studio-assisted development and PICO CLI project generation/detection, but does not establish an agent autonomously operating the PICO CLI/build/test loop.
- **Best Mobile App Port:** Not supported by the current provenance; the source project was a browser game, not an existing iOS/Android app.
- **Best XR Game Port:** Not supported by the current provenance; the source project was a browser game, not an existing headset XR game.
- **Headset Project Prizes:** Not eligible at present; no PICO Space Pro deployment has been verified. The public GitHub repository exists, but hardware deployment is still required.
- **Emulator project awards:** Potentially relevant only after a real run on the official PICO emulator has been completed and recorded.

## Project description (draft)

AFTERLIGHT: Worlds Reborn brings a civilization-survival strategy loop into a native PICO Spatial SDK Stage. The player oversees a settlement across a ten-day campaign, balancing five resources — food, water, wood, stone, and metal — while assigning gatherer, builder, and grower crews, constructing shelter and production structures, and responding to drought and food-shortage crises.

The current spatial interface organizes settlement telemetry in a floating HUD and presents command, crisis, site-selection, and event-log attachment panels in a seated Stage layout. It does not yet render a 3D valley mesh. The Kotlin simulation is deterministic and separated from the spatial presentation layer, making core resource, construction, crew, crisis, and ending rules independently testable.

The project adapts the user's pre-existing browser-based Afterlight game. The PICO Spatial SDK Stage, Android application layer, spatial HUD/panels, lifecycle-safe session state, and Android build integration were developed for this PICO submission period. The source project's prior existence and the new PICO-specific work are disclosed here; final prize-category eligibility should be confirmed with the organizer.

## Features implemented in source

- Native Kotlin PICO Spatial SDK 6.3.4 Stage project.
- Floating settlement HUD for FOOD, WATER, WOOD, STONE, METAL, population, action points, health, hope, day, and crisis/condition.
- Three structures: shelter, water collector, and farm.
- Three crew roles: gatherer, builder, and grower.
- Drought and food-shortage crisis decisions.
- Ten-day deterministic campaign with Flourishing, Fragile, and Collapse outcomes.
- Onboarding, pause/resume, recenter, restart, and event log.
- Offline-first design; Android manifest has no INTERNET or CAMERA permission.

## Build and test evidence

**Verified in GitHub Actions on 2026-12-24**
- Workflow: [Afterlight XR Simulation Tests — run #46](https://github.com/Zenieverse/Dr.-T/actions/runs/51543983172)
- Commit: [`35f175b3f58a3c65eb72a456b0091b2eeb3686eb`](https://github.com/Zenieverse/Dr.-T/commit/35f175b3f58a3c65eb72a456b0091b2eeb3686eb)
- Deterministic simulation tests: passed.
- Android `:app:testDebugUnitTest`: passed.
- Android `:app:assembleDebug`: passed.
- APK artifact upload: passed.

**APK artifact identity**
- File: `app-debug.apk`
- Size: 34,328,923 bytes
- SHA-256: `663fbdf3a82cd4ca61c805b214472d5bf0e9a50de04fa6bd62c55c6c1c8fcca8`
- Build type: debug APK, not a signed production release.

**Not yet verified**
- Installation or launch on official PICO OS 6 emulator or physical PICO headset.
- Runtime playthroughs, spatial interaction/input behavior, stability, and performance.
- Actual screenshots and video.
- Final custom valley art; the bundled `box.usdz` is still the generated template placeholder mesh.

Do not describe CI compilation as a successful emulator/headset test.

## Testing instructions — draft, incomplete until runtime acceptance

1. Download the submitted debug APK attached to the Devpost entry (or from a stable public release link added before submission).
2. Install it on the official PICO OS 6 emulator or the target PICO device using the official PICO CLI/ADB workflow.
3. Launch package `com.zenieverse.afterlightxr`.
4. Verify the Stage opens, the HUD and panels are visible, and the player can gather resources, assign crews, construct an affordable structure, resolve a crisis, advance days, reach an ending, and restart.
5. Record the actual environment, OS/emulator version, install/launch result, and any known limitations.

**This procedure has not yet been executed.** Complete it before claiming the app is working on the target runtime.

## AI tools and models disclosure — must be completed

Known tools:
- Google AI Studio — used to generate and revise the PICO Spatial SDK project and implementation.
- ChatGPT — used for planning, code review, documentation, GitHub repository operations, and CI/submission preparation.

Exact model names/versions:
- Google AI Studio model observed for the 2026-12-24 audit session only: **`models/gemini-4-hydrogen`**. This does not establish which model was used in earlier development sessions.
- Earlier Google AI Studio sessions: **[CONFIRM model identifiers from AI Studio history]**
- ChatGPT model(s): **[CONFIRM models actually used during the development period; do not assume all sessions used the current model]**
- Other AI models/tools: **[LIST only if actually used; otherwise write “None”]**

PICO CLI:
- `@picoxr/pico-cli@1.0.1` was used to generate/detect/configure the official Spatial Stage project. This alone does not establish that an autonomous agent ran the full CLI build/test loop.

## Existing project and IP disclosure

The underlying Afterlight game concept and core game mechanics derive from the creator's pre-existing browser game in the Zenieverse/Dr.-T repository. The PICO Spatial SDK adaptation is new work for the PICO submission period. The entrant should explain exactly which simulation logic was reused and which PICO-specific scene, UI, session, build, and testing work was added.

The official rules distinguish new projects from existing projects and reserve some awards for existing mobile/XR ports. Because the source project was browser-based, do not assume that it automatically qualifies as a mobile-app port or XR-game port. Request written category guidance from the organizer.

## Eligibility — blocking confirmation

The official eligible-country list does not include Vietnam. A Vietnam-based creator may participate as a **Non-Eligible Team Member** only if the team has a real, consenting, authorized Representative who is an Eligible Individual under the rules. The Representative must submit the entry. Prize money and finale travel are awarded only to eligible team members.

- Eligible Representative: **[CONFIRM real person, country of residence, consent, and authorization]**
- Team name and membership: **[CONFIRM]**
- Written organizer guidance on project classification: **[REQUEST / RECORD RESPONSE]**

Do not invent or borrow a representative or misstate residency.

## Required final assets

- [x] Public GitHub repository and source tree.
- [x] CI-built Android debug APK artifact.
- [x] English project README, architecture, and verification report.
- [ ] Downloadable APK attached to Devpost or hosted at a stable public URL.
- [ ] Official emulator or headset installation/launch acceptance.
- [ ] Real runtime screenshots.
- [ ] Public YouTube demo video under 3 minutes, showing actual running project footage.
- [ ] Final testing instructions and known limitations.
- [ ] Exact AI tool/model disclosure.
- [ ] Eligible Representative and team authorization confirmed.
- [ ] Written organizer clarification on browser-game provenance/category eligibility.
- [ ] Devpost entry completed and submitted by the authorized Representative.

## Organizer contact

hello@picospaceprogram.com

## Official references

- Hackathon: https://pico-space-program.devpost.com/
- Official rules: https://pico-space-program.devpost.com/rules
- Schedule: https://pico-space-program.devpost.com/details/dates
- PICO CLI: https://developer.picoxr.com/document/pico-cli/quickstart-common/
- PICO Spatial SDK: https://developer.picoxr.com/document/spatial-sdk/overview/?v=6.3.x


## Spatial scene and asset status (audit 2026-12-24)

The bundled `pico-app/app/src/main/assets/box.usdz` file (217,200 bytes) is not referenced or loaded by the Kotlin source. `HomeStage.kt` creates a bare `Entity()` for `valleyRoot` without attaching a `ModelComponent`; the tint hook in `ValleySceneController.kt` therefore has no model to tint. The seven visible spatial elements are Compose `AttachmentPanel`s: `afterlight_horizon`, `afterlight_hud`, `afterlight_command`, `afterlight_log`, `afterlight_site_shelter`, `afterlight_site_water`, and `afterlight_site_farm`.

Accordingly, describe the current build as a spatial Stage interface with floating/attached panels, **not as a completed 3D valley environment**. The smallest safe future asset task is to author or license an original valley `.usdz`, then add it to `valleyRoot` on a dedicated branch using verified PICO Spatial SDK 6.3.4 model-loading APIs, compile in GitHub Actions, and visually validate on the official emulator before claiming it works.
