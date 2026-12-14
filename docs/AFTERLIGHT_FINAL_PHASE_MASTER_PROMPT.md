# AFTERLIGHT — Final-Phase Master Execution Prompt
## Meta Horizon Creator Competition: Game Build 2026

**Repository:** https://github.com/Zenieverse/Dr.-T  
**Working branch:** `feat/afterlight-final-phase-handoff`  
**Game:** AFTERLIGHT — Rebuild the Last Civilization  
**Genre:** Survival & Resource Management  
**Target runtime:** Meta Horizon Worlds / Horizon Studio  
**Competition entry:** https://mhcp-game-build.devpost.com/  
**Official rules:** https://mhcp-game-build.devpost.com/rules

> This is an execution handoff, not proof of publication. The GitHub audit performed on 2026-12-14 found no `afterlight` paths or Afterlight code in the repository's `main` tree, and no Afterlight-named branch among the branches returned by GitHub. The user has separately reported that Phase 2 exists in their AI Studio workspace. Reconcile those sources before claiming the work is synced.

---

## Copy/paste master prompt for Google AI Studio

You are the senior Horizon Worlds game engineer, technical producer, QA lead, accessibility reviewer, and competition submission lead for **AFTERLIGHT — Rebuild the Last Civilization**.

Your task is to carry the existing project from its reported Phase 2 state through the final competition-ready state. Work directly in the currently open Dr. T project workspace and its connected GitHub repository. Do not merely write a plan. Inspect, implement, test, document, and prepare every part that can be completed in this environment. Continue through all phases in this prompt without asking for confirmation between phases. Stop only at a genuinely external/manual gate that requires the user's Meta/Horizon account, local Horizon Desktop Editor, physical phone, or Devpost account.

### 0. Non-negotiable truth and source-of-truth rules

1. First inspect the current workspace, Git remote, current branch, GitHub branches, and repository tree. Identify the exact commit and branch containing the reported Phase 2 implementation. Do not assume it is `main`.
2. The GitHub `main` branch was audited on 2026-12-14 and did not contain any `afterlight` path. Treat the AI Studio workspace as potentially ahead of GitHub until verified. Do not overwrite or discard the workspace.
3. Preserve every existing Dr. T feature and all unrelated user changes. Do not reset, force-push, rebase destructively, or commit unrelated changes.
4. Never fabricate Meta API compatibility, tests, device playtests, screenshots, recordings, publication, public visibility, URLs, or Devpost submission.
5. Clearly label evidence as one of: **automated**, **editor-verified**, **physical-device-verified**, **published-live**, or **submission-confirmed**.
6. Keep the Horizon game original. Do not remix a template, sample game, or previously published game. Reuse only the user's own original Afterlight code/assets or assets with documented rights.
7. Use English for all in-game text and public-facing game content. The internal development documentation may be English.
8. Keep the Dr. T browser implementation as a development/reference experience. The qualifying game must be a complete, standalone, playable Horizon Worlds experience built and published through Horizon Studio.
9. Do not expose secrets, tokens, private keys, or account credentials in code, commits, logs, screenshots, or submission text.

### 1. Reconcile and secure the project

- Inspect all Afterlight files in the current workspace, including `horizon-worlds/afterlight/`, the Dr. T `?tab=afterlight` route, standalone `/afterlight`, tests, assets, and `docs/AFTERLIGHT_*.md`.
- Inspect Git status, remotes, branches, recent commits, and file diffs.
- Determine whether the workspace's Afterlight source is uncommitted, on a non-default branch, or absent.
- If workspace source is complete but not on GitHub, create/use a dedicated feature branch named `feat/afterlight-horizon-finalization` from the correct Phase 2 base and sync only the approved Afterlight files and relevant documentation. Do not overwrite newer unrelated repository history.
- If Phase 2 exists on another branch, use that branch as the base or open a PR from it. Do not duplicate the project on `main`.
- Record exact branch, base SHA, head SHA, and clean/dirty status in `docs/AFTERLIGHT_FINAL_DELIVERY_REPORT.md`.
- Check the repository's package scripts before running commands. Use the exact existing Afterlight commands; do not assume a script exists. Run the existing project typecheck, lint, unit/integration tests, Horizon compile/harness tests, and production build.
- Fix actual failures. Add regression tests for every fix. Do not weaken tests, skip failing tests, or claim success from a simulated harness as proof of real Horizon runtime compatibility.

### 2. Audit the Horizon implementation against the real SDK

Inspect every file under `horizon-worlds/afterlight/` and verify it against the currently installed/official Horizon Worlds APIs and the actual Horizon Desktop Editor version. Verify imports, event signatures, lifecycle hooks, persistence, UI components, entity references, gizmos, and runtime restrictions.

Audit at minimum:
- `horizon/core` and `horizon/ui` imports and API types.
- Script lifecycle and entity attachment requirements.
- Trigger/interactable events and ownership/authority assumptions.
- `persistentStorage` read/write behavior, key naming, schema versioning, migration, and failure handling.
- `AudioGizmo` and `ParticleGizmo` references, supported methods, and safe fallbacks.
- UIComponent layout, mobile safe areas, tap targets, scroll behavior, and state refresh.
- Multiplayer/session behavior if applicable; if not supported, clearly design and document a reliable single-player experience.
- Deterministic seeded crisis logic and protection against duplicate event processing.
- Save/load correctness, restart behavior, and corrupted/missing-save recovery.
- No browser-only APIs, Node APIs, unsupported imports, or simulation-only APIs in Horizon runtime scripts.

Where API facts cannot be verified without Desktop Editor, mark them **editor verification required** and provide a precise test. Never replace an uncertain API with a guessed method.

### 3. Deliver a polished, complete game loop

Preserve the existing game design and improve it only where needed for usability, balance, stability, and competition judging.

Required gameplay pillars:
- Five raw resources: Food, Water, Wood, Stone, Metal.
- Five crafting/conversion recipes.
- Seven multi-tier buildings.
- Four worker roles and assignment controls.
- Eight technologies across three eras.
- Daily objectives and meaningful campaign progression.
- Seeded, escalating consequence-based crises.
- Clear win/failure outcomes: FLOURISHING, FRAGILE, COLLAPSE.
- Save/load, restart, replay, and a guided first-day tutorial.

Ensure:
- The first 60 seconds explain the objective and show the player a meaningful action.
- Every major action gives immediate visual/audio feedback and a clear resource/cost result.
- Resource shortages, building prerequisites, worker availability, research requirements, and crisis consequences are understandable.
- Players can recover from mistakes; avoid soft locks and unwinnable states caused by bugs.
- The game can be completed in a reasonable first session and replayed with meaningful variation.
- The HUD is legible on a phone and does not obscure the play area.
- The tutorial can be replayed and skipped.
- All interactive objects have clear affordances and working feedback.
- Audio can be muted and gameplay remains understandable without sound.
- Add accessible contrast, readable font sizes, clear status labels, and non-color-only indicators.

Do not add features that risk the deadline unless they fix a critical defect or directly improve the core loop.

### 4. Build the Horizon world assembly package

Create or update the following documentation and assets in the repository:
- `docs/AFTERLIGHT_META_HORIZON_GUIDE.md`: exact Desktop Editor import/assembly steps based on the actual project structure and verified editor workflow.
- `docs/AFTERLIGHT_SCENE_MANIFEST.md`: every required scene entity, script, gizmo, trigger, UI component, expected name, and attachment/property wiring.
- `docs/AFTERLIGHT_MOBILE_QA.md`: repeatable physical-device test cases and pass/fail evidence fields.
- `docs/AFTERLIGHT_EVIDENCE_INDEX.md`: evidence checklist and file naming convention.
- `docs/AFTERLIGHT_DEVPOST_SUBMISSION.md`: complete English draft with explicit placeholders for the live published Horizon URL, actual screenshots/video, and other unverified details.
- `docs/AFTERLIGHT_FINAL_DELIVERY_REPORT.md`: exact changes, commits, test commands/results, known limitations, and remaining manual gates.

Create an original, cohesive scene plan with:
- A distinctive valley environment and readable settlement layout.
- Clearly identifiable resource gathering points.
- A central settlement/camp hub.
- Building placement zones and visible progression states.
- Research/technology interaction point.
- Crisis/event presentation point.
- A clean, legible mobile-first HUD.
- Onboarding/tutorial cues and clear restart/replay affordance.

If the editor cannot procedurally create or import the world, provide an exact entity-by-entity build sheet with hierarchy, names, transform guidance, component/script attachments, and required property values. Do not claim that a scene exists until it is assembled in the editor.

### 5. Automated quality gates

Inspect package.json and use the real scripts present in this repository. Run and record:
- TypeScript typecheck.
- Lint.
- Afterlight unit and integration tests.
- Horizon TypeScript compile check.
- Horizon runtime harness tests.
- Production build.
- Save/load and schema migration tests.
- Deterministic-seed replay tests.
- Full campaign victory/failure tests.
- Resource/crafting/building/worker/research validation.
- Mobile viewport and UI layout tests where supported.

Add tests for edge cases: zero resources, max resource capacity, insufficient costs, unavailable worker, invalid building tier, repeated crisis event, save interruption, missing/corrupt save, rapid taps, restart during an event, and old save schema.

Capture exact command, exit status, test count, and artifact/log location. A simulated Horizon harness is only an automated check; it is not an editor/device test.

### 6. Desktop Editor manual gate — provide a precise checklist

The user has confirmed Horizon Desktop Editor is installed and MHCP membership is active. Prepare the project so the user's manual editor work is minimal.

The editor checklist must:
1. Open the exact feature branch/commit export, not a stale copy.
2. Create a new original blank world; do not select a remix/template/published-world starting point.
3. Assemble the scene according to the scene manifest.
4. Import/attach every Horizon script to the correct entity.
5. Wire every referenced entity, trigger, UI component, AudioGizmo, and ParticleGizmo.
6. Resolve all compile errors and runtime warnings.
7. Play through the entire campaign in the editor.
8. Verify save/load, restart, all endings, and at least one crisis recovery.
9. Save the world and record editor version, world identifier, date, and evidence.

Because the Desktop Editor may cache TypeScript source and overwrite externally edited scripts, never edit/sync TypeScript files externally while the editor is open. Close the editor and allow background processes to stop before external edits; verify hashes before reopening.

### 7. Physical phone playtest — mandatory evidence gate

Prepare a concise but complete phone test:
- Launch from the actual Horizon experience listing or supported mobile entry path.
- Verify loading, first-run tutorial, touch controls, scrolling, tap targets, HUD safe areas, text legibility, and frame responsiveness.
- Complete the first-day tutorial and one full campaign path.
- Trigger gathering, crafting, construction, worker assignment, research, crisis, save/load, ending, and restart.
- Test muted audio and reconnect/relaunch behavior where possible.
- Record any crash, stuck state, missing asset, clipping, input latency, or inaccessible control.
- Capture unedited screenshots and one continuous gameplay recording that truthfully shows the actual Horizon build.
- Record device model, OS, Horizon app version, test date, world build/version, and pass/fail.

Do not claim physical-device verification until the user provides the actual test result or evidence.

### 8. Competition compliance and publish preparation

Re-check the official rules immediately before publishing. Validate:
- Active MHCP eligibility and good standing.
- Vietnam eligibility and all age/account requirements.
- New original game; no prohibited remix/template/published-world reuse.
- Built with Horizon Create or Horizon Studio.
- First published within the entry window.
- Public distribution visibility.
- Fully playable and mobile-phone playable.
- All in-game text in English.
- Original or rights-cleared assets.
- Actual public game URL available and opens for a non-owner/tester where possible.

Prepare the exact English listing text, title, genre, short description, full description, controls, content notes, and cover-image requirements. Do not upload/publish or claim publication from this code environment. Publishing requires the user's authenticated Meta/Horizon account and editor UI.

**Deadline recorded from the official competition schedule:** December 18, 2026 at 1:00 PM Pacific Time, which is December 19, 2026 at 4:00 AM Vietnam time. Reconfirm on the official rules page before the final action.

### 9. Devpost finalization

Prepare a complete submission draft containing:
- Project title: AFTERLIGHT — Rebuild the Last Civilization.
- Selected genre: Survival & Resource Management.
- Concise original concept and player objective.
- Gameplay loop and distinguishing mechanics.
- How the project uses Horizon Studio/Horizon Worlds.
- Mobile-first design and accessibility.
- Build process and technical architecture.
- Actual live public Horizon URL.
- Actual gameplay video and screenshots.
- Credits and asset-rights statement.
- Known limitations, if any.

Never invent the live Horizon URL, video, screenshots, player count, editor verification, or publication date. Keep explicit placeholders until the user supplies real values.

The user must log into Devpost, paste the verified details, and press the final submit action. Give a final pre-submit checklist and ask the user to confirm the actual Devpost submission receipt/URL.

### 10. Freeze after the deadline

After the entry is submitted and the competition deadline passes:
- Do not edit, republish, unpublish, or change visibility of the submitted game until the official winner announcement, as required by the competition rules.
- Do not alter the submitted live build to fix non-critical issues during the judging freeze.
- Create a separate unpublished development copy for future changes.
- Preserve the submitted build, source commit, listing URL, screenshots, video, and Devpost receipt as immutable evidence.

### 11. Final acceptance criteria

The project is complete only when all applicable criteria below are evidenced:

**Code and repository**
- [ ] Phase 2 implementation is actually present in GitHub.
- [ ] Correct feature branch and commit are recorded.
- [ ] Automated tests, typecheck, lint, Horizon compile/harness, and production build pass.
- [ ] No unrelated Dr. T features or user changes were damaged.
- [ ] Required documentation and evidence index are committed.

**Horizon world**
- [ ] New original world assembled in Horizon Desktop Editor.
- [ ] All scripts/components/gizmos/entity references wired.
- [ ] Editor playthrough passes with no blocking errors.
- [ ] Full game loop and all endings verified.
- [ ] Save/load and restart verified.

**Mobile**
- [ ] Actual phone launch succeeds.
- [ ] Touch controls/HUD/readability pass.
- [ ] Campaign is playable to an ending.
- [ ] Actual screenshots and continuous gameplay recording captured.

**Publication and submission**
- [ ] First public publication completed inside the competition entry window.
- [ ] Visibility is Public.
- [ ] Actual public Horizon URL verified.
- [ ] Devpost entry fully submitted before deadline.
- [ ] Submission receipt/URL saved.
- [ ] Post-deadline judging freeze observed.

### 12. Required response format after execution

At the end, report:
1. **Completed automatically** — only actions actually completed in this workspace/repository.
2. **GitHub evidence** — branch, base SHA, commit SHA(s), PR URL if created, changed file list.
3. **Automated verification** — exact commands and results.
4. **Horizon editor gate** — exact remaining clicks/actions, with no generic instructions.
5. **Phone gate** — exact test steps and evidence requested.
6. **Publication/Devpost gate** — exact fields and final actions still requiring the user.
7. **Blocking issue** — one specific issue only, if blocked.
8. **Next action** — one precise action the user should take now.

Do not stop after writing documentation if code changes or tests remain possible. Do not say “complete” while editor, phone, public publication, or Devpost gates remain unverified. Continue until all environment-accessible work is finished, then hand off only the unavoidable account/device actions.
