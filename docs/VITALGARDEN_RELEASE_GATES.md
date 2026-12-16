# VitalGarden Round Two — Release and Submission Gates

**Last reviewed:** 2026-12-16  
**Repository:** `Zenieverse/Dr.-T`  
**Release branch:** `feat/presage-vitalgarden-round2`  
**Status:** Engineering candidate; real-device sensing and submission evidence pending.

## Executive decision

Do not submit or publish a demo claiming live sensing until a consented physical-browser session produces at least one genuine, fresh SmartSpectra measurement. API-key presence, SDK initialization, HTTP 200, frame transport, and `LIVE_READY` do not prove live human sensing.

## Verified repository gap

A review of the release branch source on 2026-12-16 found that the checked-in implementation did not yet contain the latest AI Studio-reported Vulkan-free CPU metric selection and batch-frame transport changes:

- `src/server/vitalGardenServerService.ts` still advertised six metrics, including pulse, HRV and facial expression.
- The inspected server file did not contain `hasVulkanIcdSupport()`, `resolveVitalGardenMetricsConfig()`, or `processFrameBatch()`.
- The inspected browser session file still used the older 333 ms single-frame cadence.
- Submission documentation still described the earlier six-metric capability.

These findings must be rechecked after the latest AI Studio changes are synced to this branch. Do not assume workspace test results apply to a different Git commit.

## Release work sequence

### Gate 1 — Source synchronization

- [ ] Sync the latest AI Studio changes to this release branch only.
- [ ] Review the complete diff before committing.
- [ ] Confirm no API keys, tokens, raw frames, personal data, or local runtime artifacts are included.
- [ ] Preserve Presage Sense Round One and unrelated Dr. T modules.
- [ ] Record the exact branch commit SHA.

### Gate 2 — Linux CPU-mode correctness

On a Linux host without a compatible Vulkan ICD:

- [ ] Detect Vulkan availability safely and deterministically.
- [ ] Request only SDK metrics proven to work without Vulkan: `breathing.rate`, `breathing.amplitude`, and `breathing.upperTrace`.
- [ ] Do not request pulse, HRV, or facial expression metrics unless the required inference runtime is positively available.
- [ ] Verify actual SDK configuration and callbacks; do not infer capability from environment variables.
- [ ] Surface omitted metrics as unavailable, never as zero or as measurements in progress.
- [ ] Preserve real SDK errors and teardown behavior.

### Gate 3 — Transport and runtime

- [ ] Verify browser-owned camera capture and visible self-view.
- [ ] Verify actual capture FPS and transport FPS in a real browser.
- [ ] Verify RGB dimensions, stride, buffer length, pixel format, monotonic microsecond timestamps, batch size and server acceptance.
- [ ] Verify no frame starvation, silent rejection, or SDK lifecycle overlap.
- [ ] Verify stale readings expire within six seconds.
- [ ] Verify stop and consent revocation terminate capture and invalidate the session.

### Gate 4 — Physical human-sensing acceptance

Using a real camera, an informed consenting adult, and an authenticated browser:

- [ ] Confirm the user sees the live camera preview and grants explicit consent.
- [ ] Confirm genuine frames reach the SDK.
- [ ] Confirm SDK processing succeeds without Vulkan model-load errors.
- [ ] Capture genuine decoded breathing output and timestamps.
- [ ] Confirm the measurement remains fresh and the UI enters `LIVE_RUNNING` only while valid decoded data is fresh.
- [ ] Test poor lighting, chest-not-visible, no-face, retry, pause/resume, stop, and consent withdrawal.
- [ ] Capture unedited evidence with timestamps and no sensitive identifiers.

No synthetic frames, prerecorded clips, fabricated values, or mocked SDK callbacks may be used as proof.

### Gate 5 — Competition packaging

The official Round Two rules require:

1. One published DEV submission post using the supplied template and `#presagechallenge`.
2. A functional app integrating SmartSpectra and using at least one live Presage signal.
3. A public code repository with setup instructions.
4. A demo video showing the SDK integration and live Presage signal in action.
5. A Consent and Data Handling section describing camera consent and storage, sharing, retention, deletion, SDK telemetry, and optional AI use.
6. Judge testing instructions or credentials if login is required.

Additional rules: individual entries only, 18+, one entry per participant, English submission for prize eligibility, no diagnosis/treatment claims, no medical decision-making, and no covert or non-consensual monitoring. Credit non-generic third-party or open-source work.

**Official deadline:** December 27, 2026 at 11:59 PM Pacific Time. Verify the DEV challenge page again before submission in case of an official update.

## Submission positioning

Potential category fit, subject to actual product quality:

- **Best Accessibility or Wellbeing Use:** strongest fit if the camera-free Mindfulness Studio and the consent-led breathing feedback are polished, accessible, and clearly non-medical.
- **Best Game or Interactive Experience:** enter only if genuine live breathing signals meaningfully change an interactive garden experience, not merely decorate the screen.

A single entry may be considered for overall and both categories, but it can win only one prize. Choose categories only when the demo clearly demonstrates the criteria.

## Required evidence package

- [ ] Public repository URL and exact commit SHA.
- [ ] Reproducible setup instructions and dependency/runtime requirements.
- [ ] Sanitized status/diagnostic evidence showing the real SDK path.
- [ ] Real-browser capture showing consent and camera preview.
- [ ] Genuine live signal visible in the app and demonstrated in the video.
- [ ] Stop/revoke-consent evidence.
- [ ] Consent and Data Handling disclosure.
- [ ] 2–3 minute unedited or clearly edited walkthrough; disclose edits and do not misrepresent the signal.
- [ ] DEV submission post URL and confirmation.

## Current state as of 2026-12-16

| Item | Status |
|---|---|
| Release branch created | Done |
| GitHub release issue opened | Done |
| Latest AI Studio CPU-mode changes present on branch | Not verified; inspected source was still old |
| CPU-only metric selection in tracked source | Not verified / absent in inspected source |
| Automated tests on exact release branch commit | Pending |
| Physical-browser human sensing | Pending |
| Genuine live decoded signal evidence | Pending |
| Public demo video | Pending |
| DEV submission | Not submitted |

## Go / no-go

**NO-GO for submission** until Gates 1–4 pass and all required competition assets are ready. A truthful, narrower breathing-only implementation is preferable to claiming unavailable pulse/HRV/expression capabilities.
