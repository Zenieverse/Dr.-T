# VitalGarden Round Two — Release Control and Submission Readiness

**Last reviewed:** 2026-12-16  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**Release branch:** `feat/presage-vitalgarden-round2`  
**Base commit used to create branch:** `747f85d420226b5a32c67895281957ec000b5588`

## Release decision

**NOT SUBMISSION-READY.** This is a release-control record, not a claim that the product is accepted or that all implementation changes are present on this branch.

## Repository evidence

Inspection of the branch's tracked source found the following discrepancies against the latest AI Studio engineering report:

- `src/server/vitalGardenServerService.ts` still reports six requested metrics: pulse rate, HRV, breathing rate, breathing amplitude, upper trace, and facial expression.
- The inspected server file did not contain the reported `hasVulkanIcdSupport()`, `resolveVitalGardenMetricsConfig()`, or `processFrameBatch()` implementations.
- `src/components/vitalgarden/VitalGardenSession.tsx` still contained the older 333 ms single-frame capture loop.
- The existing submission documentation still described the broader six-metric implementation and an older test count.

Therefore the AI Studio changes described in the December 16 report have not yet been verified in this GitHub branch. Do not treat AI Studio test results as branch test results until the exact source is synchronized and the tests are rerun against that commit.

## Required technical acceptance

### A. Source synchronization

- [ ] Sync the latest verified AI Studio changes to this release branch only.
- [ ] Confirm the exact branch commit SHA and inspect the changed files.
- [ ] Preserve `main`; do not force-push or merge without review.

### B. Runtime and metric truthfulness

On Linux without a compatible Vulkan ICD:

- [ ] Detect runtime capability reliably; do not infer Vulkan availability merely from a package or environment variable.
- [ ] Request only SDK-confirmed CPU-compatible metrics.
- [ ] Do not request pulse, HRV, or facial-expression models if they trigger Vulkan-dependent model loading.
- [ ] Report the actual effective metric set to the client.
- [ ] Keep unavailable metrics explicitly unavailable, not zero, simulated, or implied to be measured.

### C. Real camera-to-SDK proof

- [ ] Browser camera stream acquired only after explicit consent.
- [ ] Visible self-view and useful framing guidance.
- [ ] Actual camera frames transported to the server.
- [ ] SDK accepts frames and processes them without native errors.
- [ ] At least one genuine decoded live Presage signal appears in the application.
- [ ] Measurement timestamps and freshness are verified.
- [ ] `LIVE_RUNNING` is impossible without genuine, fresh SDK-decoded measurements.
- [ ] Stop and consent withdrawal stop capture and invalidate the session.
- [ ] No raw camera frames are persisted.

### D. Automated verification

Run against the exact release-branch commit and retain raw output:

- `npm run test:vitalgarden`
- `npm run test:presage`
- `npx tsx scripts/test-firestore-security-rules.ts`
- `npx tsx scripts/test-health-alert.ts`
- `npx tsc --noEmit`
- `npm run build:dev`

Record failures honestly. Unit tests do not replace physical-browser acceptance.

### E. Competition evidence

- [ ] Public repository with reproducible setup instructions.
- [ ] README explains architecture, supported metrics, limitations, runtime prerequisites, and attribution for reused/open-source work.
- [ ] Demo video visibly proves SmartSpectra integration and at least one real live Presage signal.
- [ ] Consent and Data Handling section explains camera permission, frame processing, storage, sharing, retention, deletion, SDK telemetry, and optional AI service use.
- [ ] Screenshots show the actual app and real signal; no fabricated readings or placeholder evidence.
- [ ] Judge testing instructions and credentials, if login is required, are prepared safely.
- [ ] DEV submission uses the official template and `#presagechallenge`.
- [ ] Confirm individual eligibility and all official rules before submission.

## Product positioning

VitalGarden should be presented as a camera-consented, privacy-conscious human-sensing garden for everyday wellbeing—not a medical diagnostic or treatment system.

If the current Cloud Run Linux runtime supports only CPU breathing metrics, state that limitation clearly. Do not market pulse, HRV, or expression sensing as operational until they are proven on the deployed runtime.

The camera-free Mindfulness Studio is a useful complementary experience, but it does **not** substitute for the challenge requirement to demonstrate at least one live Presage signal.

## Submission rule and deadline

The official DEV Round Two page states that entries require a functional app using at least one live Presage signal, a public code repository with setup instructions, a demo video, and a Consent and Data Handling section. The stated deadline is **December 27, 2026 at 11:59 PM Pacific Time**. Verify the official page again immediately before submitting.

Official challenge page: https://dev.to/challenges/presage-2026-12-09/  
Official contest rules: https://dev.to/page/presage-2026-12-09-contest-rules

## Current gate status

| Gate | Status |
|---|---|
| Release branch exists | PASS |
| AI Studio CPU-mode changes synchronized to this branch | BLOCKED / NOT VERIFIED |
| Branch automated tests rerun | NOT RUN |
| Physical camera acceptance | NOT RUN / BLOCKED |
| Genuine live Presage signal evidenced | NOT VERIFIED |
| Public demo video | NOT READY |
| Consent and Data Handling final review | NOT READY |
| DEV post submitted | NOT SUBMITTED |

**Do not declare the entry submission-ready until every required gate above has evidence.**
