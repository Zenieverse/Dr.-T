# AFTERLIGHT: Worlds Reborn — PICO Space Program Submission Draft

**Last verified:** 2026-12-25  
**Submission deadline:** February 1, 2027, 12:00 PM Pacific Time  
**Official rules:** https://pico-space-program.devpost.com/rules

> Preparation only — this is not a submitted Devpost entry. It distinguishes CI evidence from PICO runtime evidence. Do not claim a category until its requirements are met.

## Project title and tagline

**AFTERLIGHT: Worlds Reborn**  
Rebuild civilization. Survive the aftermath. Shape humanity's future.

## Short description

A native Kotlin PICO Spatial SDK adaptation of a civilization-survival strategy game, pairing a deterministic ten-day settlement simulation with a seated spatial valley diorama and seven management panels.

## Track and category caution

**Technical track:** Best Native Spatial SDK Track (PICO Spatial SDK / Kotlin), not Unity.

**Prize eligibility is not established.** The official rules reserve the main Best/Runner-Up prizes in both tracks for new Projects only, while track Honorable Mentions can include existing emulator or headset projects. Afterlight's source game existed previously as a browser game. The PICO app is a new platform adaptation, but the organizer should confirm in writing how it is classified before the entrant selects any prize category. Do not assume the browser game qualifies as a mobile-app or XR-game port.

- Native Spatial SDK Honorable Mention — Emulator Project: possible only after installation and a real playthrough on the official PICO emulator.
- Native Spatial SDK Headset Project prizes: not available until deployed and tested on PICO Space Pro; requires a public GitHub repository.
- Best Use of Frontier Models: do not select until exact model/version and concrete in-project use are confirmed.
- Best Use of Agentic Workflow: do not select until evidence shows an AI coding agent meaningfully using the PICO development workflow; retain prompts, diffs, human review and verification.
- Best Mobile App Port / XR Port: do not select on current browser-game provenance.
- University Cup: only if every team member meets the student/researcher condition.

## Project description — draft

AFTERLIGHT: Worlds Reborn brings a civilization-survival strategy loop into a native PICO Spatial SDK Stage. Across a ten-day campaign, players balance five resources — food, water, wood, stone and metal — assign gatherer, builder and grower crews, construct shelter and production structures, and respond to drought and food-shortage crises.

The spatial interface places seven focused management panels around a seated valley diorama. A deterministic Kotlin simulation remains authoritative for resource totals, crew allocation, construction, crises and campaign outcomes. The original procedural low-poly glTF valley is integrated with live settlement state: building nodes appear when structures are built, upgrades affect scale, and crisis/outcome state drives terrain and water material tints.

The PICO adaptation builds on Zenieverse's pre-existing browser-based Afterlight game. The PICO Spatial SDK Stage, Android application, spatial panels, Kotlin session integration, original procedural valley asset and platform build integration are the PICO-specific work. This provenance is disclosed so judges can assess project classification accurately.

## Implemented source features

- PICO Spatial SDK 6.3.4 Stage application, Android/Kotlin.
- Seven spatial Compose panels for HUD, horizon, commands, Chronicle and settlement sites.
- Original procedural glTF 2.0 low-poly valley diorama (afterlight_valley.glb).
- Live scene binding: shelter, water collector and farm visibility; upgrade scale; crisis/outcome terrain and water tints.
- Five resources; three crew roles; three buildable structures.
- Drought and food-shortage crisis decisions.
- Deterministic ten-day campaign with Flourishing, Fragile and Collapse outcomes.
- Onboarding, pause/resume, recenter, restart and event log.
- Offline-first manifest with no INTERNET or CAMERA permission.

## Verified CI and APK evidence

**Phase 3 implementation merged:** PR #120  
https://github.com/Zenieverse/Dr.-T/pull/120  
Merge commit: b02fec092dcd4840e1890d216cd4a948503eb631

**Phase 3 CI run #68:**  
https://github.com/Zenieverse/Dr.-T/actions/runs/51741048510  
Simulation tests passed; Android :app:testDebugUnitTest and :app:assembleDebug passed; debug APK artifact upload passed.

**Documentation correction PR #121:** merged into main  
https://github.com/Zenieverse/Dr.-T/pull/121  
Its run #70 also passed simulation and Android build/APK jobs.

**APK from run #68:**
- Artifact: AfterlightXR-debug-apk, ID 17831770464
- APK size: 34,399,709 bytes
- APK SHA-256: 1548c4420842f1fbc168a3fb3c871b4bcf336efb5f2777024fa6bbafcf566189
- Artifact ZIP digest: sha256:d1e7b7c19cc46a1871b1d9a85d5319f3b879c429521b6cd5bebe3693a7de3c3c
- Expiry: 2027-01-24
- Build type: debug APK, not a signed production/store release.

Post-merge main-branch CI run #71 passed both simulation and Android build/APK jobs: https://github.com/Zenieverse/Dr.-T/actions/runs/51742050988. Its artifact ID is 17831513652; because the 90-day retention change is not yet merged, this particular artifact currently expires 2027-01-24.

## Runtime status — not yet verified

No successful PICO OS 6 official emulator or physical headset installation/launch/playthrough has been recorded. CI compilation and JVM tests do not prove runtime rendering or interaction.

Still to verify on official emulator or PICO Space Pro:
- Stage launch and valley asset load/fallback.
- Visibility and legibility of all seven spatial panels.
- Seated placement, scale, lighting and material tints.
- Pointer/controller/gaze interaction.
- Gather, crew assignment, construction, crisis resolution, day advancement, ending and restart.
- Stability, performance and runtime logs.

## Testing instructions — execute on supported PICO runtime

1. Download the exact APK attached to the eventual Devpost submission or a stable public release.
2. Install using the official PICO emulator/device workflow (ADB/official PICO tooling).
3. Launch package com.zenieverse.afterlightxr, activity .platform.LaunchActivity.
4. Confirm Stage launch, valley visibility and all seven panels.
5. Play a representative loop: gather resources, reassign crews, construct a structure, resolve a crisis, advance days, reach an ending, restart.
6. Record runtime target, OS/runtime version, APK SHA-256, date, install/launch result, test cases, failures and logs.

**This runtime procedure has not yet been executed.**

## AI tools and models — truthful disclosure required

Known development assistance:
- Google AI Studio: used by the project owner for PICO Spatial SDK implementation/build prompts. Exact model identifiers and dated session evidence must be confirmed from actual AI Studio history/export.
- ChatGPT: planning, code review, GitHub repository operations, documentation, CI review and submission preparation. Preserve exact model/date details if the category requires them.
- GitHub Actions: automated deterministic tests, Android unit tests, Android compile and debug APK artifact upload.
- PICO CLI: repository records @picoxr/pico-cli@1.0.1 for project generation/detection. Do not claim an AI agent autonomously ran PICO CLI build/deploy/test unless actual logs prove it.

Do not invent model names, prompt logs, CLI output or agent autonomy. Best Use of Frontier Models and Best Use of Agentic Workflow remain unselected until their evidence gates are met.

## Eligibility and team representation — blocking

The official eligible-country list does not include Vietnam. A Vietnam-based participant may contribute as a Non-Eligible Team Member only if a real, consenting, authorized team Representative is an Eligible Individual under the rules. The Representative must submit the entry. Prizes are awarded only to eligible team members.

- Authorized eligible Representative: **[real consenting person; confirm residence and eligibility]**
- Team name/members: **[confirm]**
- Written organizer confirmation of project classification: **[request and record response]**

Never borrow a person's identity, misstate residence or submit as an ineligible representative.

## Final submission checklist

- [x] Public GitHub repository.
- [x] Root MIT license.
- [x] Native PICO Spatial SDK source and build instructions.
- [x] Phase 3 CI simulation tests and Android build passed.
- [x] Debug APK artifact produced and checksum recorded.
- [x] Post-merge main run #71 passed both jobs; artifact uploaded (retention update pending).
- [ ] APK attached to Devpost or hosted at stable public URL, unchanged through winner announcement.
- [ ] Official PICO emulator or Space Pro install/launch/playthrough.
- [ ] Real screenshots from actual PICO runtime.
- [ ] Public YouTube demo under 3 minutes showing actual app running on PICO Platform or official emulator.
- [ ] Exact AI tool/model disclosures supported by records.
- [ ] Organizer's written category/provenance clarification.
- [ ] Eligible Representative and team authorization confirmed.
- [ ] Authorized Representative completes and submits Devpost form.

Organizer: hello@picospaceprogram.com
