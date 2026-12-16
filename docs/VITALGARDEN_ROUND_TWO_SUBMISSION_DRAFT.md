# VitalGarden — Presage SmartSpectra Challenge Round Two

**Status: Submission draft — NOT READY TO PUBLISH**  
**Project:** Dr. T by Zenieverse — VitalGarden v2.0.0-r2  
**Release branch:** `feat/presage-vitalgarden-round2`  
**Challenge tag:** `#presagechallenge`  
**Official entry deadline:** December 27, 2026, 11:59 PM PST (December 28, 2026, 2:59 PM in Vietnam, UTC+7)

> This is a preparation draft, not a published entry or proof of completed acceptance. Do not publish until all required evidence exists.

## Project summary

VitalGarden is a consent-led, camera-based wellbeing experience integrated into Dr. T. It combines a live sensing garden with a camera-free Mindfulness Studio. The intended experience turns a genuine Presage SmartSpectra signal into gentle, meaningful visual feedback while remaining non-diagnostic.

## Runtime capability and limitations

The reported Cloud Run Linux runtime does not provide a compatible Vulkan ICD. The reported native SDK investigation found that pulse, HRV and facial-expression model loading can fail on this host. The intended fallback is a CPU-compatible breathing configuration:

- Breathing rate
- Breathing amplitude
- Upper-chest breathing trace

These are target capabilities, not yet independently accepted on the public release branch. Do not claim they work until the exact branch commit is tested and a real, consented browser session produces fresh SDK-decoded output.

Pulse, HRV and facial-expression sensing must be described as unavailable on this runtime unless a compatible inference runtime is deployed and those signals are independently verified. The challenge requires at least one live Presage signal; a genuine breathing signal is sufficient if proven.

## What makes this a distinct Round Two project

VitalGarden must be presented and demonstrated as a new project for this challenge round, not as a resubmission of a prior November entry. Its distinctive work is the living-garden interaction, camera-consented breathing experience, CPU-runtime capability adaptation, and camera-free Mindfulness Studio. Clearly credit Dr. T platform infrastructure, prior reusable components, third-party libraries, and any non-generic open-source work. Do not imply that previously built Round One functionality is new Round Two work.

## Architecture

1. The browser owns the camera and requests permission only after explicit consent.
2. A visible self-view and framing guide help the user position face and upper chest.
3. The browser captures frames and sends them to the application server.
4. The server validates the session, frame format and timestamps.
5. The SmartSpectra Node SDK receives custom frame input.
6. The application displays only genuine SDK-decoded measurements that remain fresh.
7. The camera-free Mindfulness Studio remains available without camera access.

No raw camera frames should be persisted. Consent revocation must stop capture and invalidate the active session. Credentials remain server-side. Final disclosure must be checked against actual implementation and Presage telemetry/privacy documentation.

## Safety and limitations

- VitalGarden is an everyday wellbeing and mindfulness experience, not a medical device.
- It does not diagnose, treat, or make medical decisions.
- Measurements are not guaranteed and may be unavailable due to lighting, movement, camera quality, device performance or signal quality.
- Users must be able to decline camera use and use the camera-free Mindfulness Studio.
- No covert monitoring or recording is permitted.
- Do not present missing measurements as zero or infer health status from absent data.

## Reproducible setup

Repository: https://github.com/Zenieverse/Dr.-T  
Release branch: `feat/presage-vitalgarden-round2`

Expected local prerequisites: Node.js 20.x or 22.x and npm 10.x or later. Confirm exact tested versions before publication.

```bash
git clone https://github.com/Zenieverse/Dr.-T.git
cd Dr.-T
git checkout feat/presage-vitalgarden-round2
npm install
# Configure PRESAGE_API_KEY on the server only; never put it in VITE_* variables or commit it.
npm run dev
```

Open the application and select the VitalGarden tab. Exact runtime, camera permissions, SmartSpectra account configuration and SDK prerequisites must be documented from the final tested release. Do not put judge credentials in this public file; add secure judge instructions only if login is required.

## Official entry requirements

The official Round Two rules require a single published DEV submission post using the submission template and `#presagechallenge`, a functional app using at least one live Presage signal, a public code repository with setup instructions, a demo video showing SDK integration and live signal(s), and a Consent and Data Handling section disclosing camera consent and relevant data storage, sharing, retention, deletion, SDK telemetry and optional AI use. Include judge testing instructions/credentials if login is required.

Eligibility and format: participants must be 18 or older; **individual entries only — no team submissions**; one entry per participant; the project must be new and must not reuse/resubmit the November entry. English submissions are required for prize eligibility. Eligibility is also subject to DEV/MLH general contest rules and country restrictions; verify the entrant's eligibility before publishing. No diagnosis/treatment claims, medical decision-making or covert/non-consensual monitoring.

Potential categories (select only if the final demo clearly supports them):
- Best Accessibility or Wellbeing Use — strong fit if consent, usability, accessibility and responsible data handling are demonstrated.
- Best Game or Interactive Experience — only if a real live human signal meaningfully changes the garden interaction on screen.

An entry may be considered for the overall prize and both categories, but can win only one prize. Judges assess use of underlying technology, usability/user experience, and originality/creativity. The official rules and challenge page must be checked again immediately before publication.

Official challenge page: https://dev.to/challenges/presage-2026-12-09/  
Official contest rules: https://dev.to/page/presage-2026-12-09-contest-rules

## Required acceptance evidence before publication

- [ ] Exact public commit SHA containing the CPU-mode implementation.
- [ ] Branch-level tests rerun against that exact commit.
- [ ] Runtime status confirms the effective metric configuration.
- [ ] Physical browser camera permission and visible preview.
- [ ] Real browser capture and transport FPS.
- [ ] Real SmartSpectra frame acceptance and successful processing.
- [ ] At least one genuine decoded Presage signal with timestamp and freshness evidence.
- [ ] UI enters LIVE_RUNNING only while genuine measurements are fresh.
- [ ] Stop and consent withdrawal verified, including camera indicator release.
- [ ] No raw frames or secrets in logs, artifacts, screenshots or repository.
- [ ] Public 2–3 minute demo video showing the real live signal.
- [ ] Consent and Data Handling statement reviewed against actual implementation and SDK telemetry.
- [ ] Attribution for non-generic third-party/open-source components.
- [ ] Entrant confirms 18+ and individual-entry status; country eligibility checked against general rules.
- [ ] DEV submission uses the official template, one entry only, English, and `#presagechallenge`.
- [ ] Select both prize categories only if the recorded product genuinely demonstrates both criteria.
- [ ] DEV post URL and publication confirmation recorded.

## Demo outline (record only after acceptance)

1. Introduce VitalGarden and its non-medical purpose.
2. Show the consent gate and explain camera access.
3. Show the visible camera self-view and framing guide.
4. Demonstrate the real SmartSpectra signal arriving and the garden responding.
5. Show signal quality guidance and the actual supported metric list.
6. Pause and stop the session; revoke consent and show the camera stopping.
7. Demonstrate the camera-free Mindfulness Studio.
8. Explain privacy, runtime limitations and reproducible setup.

Do not splice, synthesize or overlay readings. Clearly disclose any editing.

## Submission status

**NO-GO — not yet submittable.** On December 16, 2026, the inspected GitHub release branch still contained the six-metric configuration and older single-frame capture loop; the reported CPU-mode and batch-transport changes were not present in the inspected source. Physical-camera acceptance, genuine live signal evidence, video and final privacy review remain outstanding.