# VitalGarden — Presage SmartSpectra Challenge Round Two

**Status: Submission draft — NOT READY TO PUBLISH**  
**Project:** Dr. T by Zenieverse — VitalGarden v2.0.0-r2  
**Release branch:** `feat/presage-vitalgarden-round2`  
**Challenge tag:** `#presagechallenge`

> This document is a preparation draft, not a claim of a completed competition submission. Do not publish until live-signal acceptance and evidence are complete.

## Project summary

VitalGarden is a consent-led, camera-based wellbeing experience integrated into Dr. T. It combines a live sensing garden with a camera-free Mindfulness Studio. The intended experience turns a genuine Presage SmartSpectra signal into gentle visual feedback while remaining non-diagnostic.

## Current runtime capability statement

The reported Cloud Run Linux runtime does not provide a compatible Vulkan ICD. The reported native SDK investigation found that pulse, HRV and facial-expression model loading can fail on this host. The intended fallback is a CPU-compatible breathing-only configuration:

- Breathing rate
- Breathing amplitude
- Upper-chest breathing trace

These are target capabilities, not yet independently accepted on the public release branch. Do not claim they work until the exact branch commit is tested and a real, consented browser session produces fresh SDK-decoded output.

Pulse, HRV and facial-expression sensing must be described as unavailable on this runtime unless a compatible inference runtime is deployed and those signals are independently verified.

## Architecture

1. The browser owns the camera and requests permission only after explicit consent.
2. A visible self-view and framing guide help the user position face and upper chest.
3. The browser captures frames and sends them to the application server.
4. The server validates the session, frame format and timestamps.
5. The SmartSpectra Node SDK receives custom frame input.
6. The application displays only genuine SDK-decoded measurements that remain fresh.
7. The camera-free Mindfulness Studio remains available without camera access.

No raw camera frames should be persisted. Consent revocation must stop capture and invalidate the active session. Credentials remain server-side.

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

Expected local prerequisites: Node.js 20.x or 22.x and npm 10.x or later.

```bash
git clone https://github.com/Zenieverse/Dr.-T.git
cd Dr.-T
git checkout feat/presage-vitalgarden-round2
npm install
cp .env.example .env
# Configure PRESAGE_API_KEY on the server only. Never add it to VITE_* variables or commit it.
npm run dev
```

Open the application and select the VitalGarden tab. Exact runtime, camera permissions, SmartSpectra account configuration and SDK prerequisites must be documented from the final tested release before publication. Do not put judge credentials in this public file.

## Required acceptance evidence before publication

- [ ] Exact public commit SHA containing the CPU-mode implementation.
- [ ] Branch-level tests rerun against that exact commit.
- [ ] Runtime status confirms the effective metric configuration.
- [ ] Physical browser camera permission and visible preview.
- [ ] Real browser capture and transport FPS.
- [ ] Real SmartSpectra frame acceptance and successful processing.
- [ ] At least one genuine decoded Presage breathing signal with timestamp and freshness evidence.
- [ ] UI enters LIVE_RUNNING only while genuine measurements are fresh.
- [ ] Stop and consent withdrawal verified, including camera indicator release.
- [ ] No raw frames or secrets in logs, artifacts, screenshots or repository.
- [ ] Public 2–3 minute demo video showing the real live signal.
- [ ] Consent and Data Handling statement reviewed against actual SDK telemetry, server logs, retention and deletion behavior.
- [ ] Final DEV challenge template and eligibility/rules checked against the official page.
- [ ] DEV post URL recorded after successful publication.

## Demo outline (record only after acceptance)

1. Introduce VitalGarden and its non-medical purpose.
2. Show the consent gate and explain camera access.
3. Show the visible camera self-view and framing guide.
4. Demonstrate the real SmartSpectra signal arriving and the garden responding.
5. Show signal-quality guidance and the actual supported metric list.
6. Pause and stop the session; revoke consent and show the camera stopping.
7. Demonstrate the camera-free Mindfulness Studio.
8. Explain privacy, runtime limitations and reproducible setup.

Do not splice, synthesize or overlay readings. Clearly disclose any editing.

## Submission status

**NO-GO — not yet submittable.** The latest AI Studio report describes a CPU-mode repair, but the GitHub release branch was inspected and still contained the older six-metric configuration and single-frame capture loop. Physical-camera acceptance, genuine live signal evidence, video and final privacy review remain outstanding.