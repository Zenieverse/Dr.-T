# Dr. T — CareBridge Codegeist 2026 Release Readiness Checklist

**Status Legend:** `IMPLEMENTED` · `TESTED` · `LIVE VERIFIED` · `DEPLOYED` · `INSTALLED` · `READY FOR REVIEW` · `NOT CAPTURED` · `SUBMITTED` · `BLOCKED BY EXTERNAL DEPENDENCY`

| Area / Requirement | Verification Artifact / Command | Current Status | Notes / Blocking Dependency |
| --- | --- | --- | --- |
| 1. CareBridge 8-Section Web UI (iPad/Desktop) | `src/components/carebridge/CareBridgeModule.tsx` | `TESTED` | Responsive layout, 44px touch targets, 7-item Care Overview, 4-bucket Brief, Follow-Up Consent & Audit views; interactive signed-in browser run requires live Google Sign-In in browser (`BLOCKED` in headless sandbox). |
| 2. Unified Non-Diagnostic & PHI Guard | `src/utils/carebridgePhiGuard.ts`, `carebridgeEngine.ts`, `carebridgeAtlassianService.ts` | `TESTED` | Blocks & redacts SSN, labeled/unlabeled MRN, DOB, contacts, diagnoses, labs, measurements without false-blocking synthetic disclaimers (`15/15` suite). |
| 3. Server-Side Credential, Timeout & Retry Safety | `src/server/carebridgeAtlassianService.ts` (`safeAtlassianFetch`, `sanitizeCareBridgeErrorText`) | `TESTED` | HTTPS + `*.atlassian.net` allowlist, `redirect: 'manual'`, `12s` timeout (`504`), `GET`-only retries (zero `POST`/`PUT` retries), credential redaction, zero secrets in frontend grep. |
| 4. Live Read-Only Atlassian Verifier (`CR2` / Desk `2` / Type `5`) | `GET /api/carebridge/atlassian/verify` | `LIVE VERIFIED` | Live check against `https://zenieverse.atlassian.net` returned `Connected` (`allChecksPassed: true`, `CR2`, `CareBridge2`, `Submit a request or incident`). |
| 5. Controlled Synthetic Test Request (`CR2-1`) | `GET /api/carebridge/atlassian/jsm/requests/CR2-1` | `LIVE VERIFIED` | Baseline synthetic request `CR2-1` confirmed intact on JSM Portal 2 (`status: "To Do"`, `https://zenieverse.atlassian.net/servicedesk/customer/portal/2/CR2-1`); zero unapproved JSM writes executed. |
| 6. Server-Enforced Follow-Up Consent (`cb-jsm-followup-v1`) | `src/server/carebridgeFollowupStore.ts`, `GET/POST /api/carebridge/consent/followup` | `TESTED` | Default off, disclosure-backed, expirable, revocable, per-user enforced server-side; unauthenticated probes fail closed with HTTP `401`. |
| 7. Post-Submission Follow-Up Workspace & Human Approval Gate | `CareBridgeAtlassianSections.tsx`, `/api/carebridge/followup/*` | `TESTED` | 6-state UI display, read-only status refresh, single-use payload previews, mandatory `humanApproved: true`, idempotency guard, post-write read-back. |
| 8. Privacy-Preserving Append-Only Audit Trail | `carebridgeFollowupStore.ts`, `carebridgeStorageService.ts`, `GET /api/carebridge/followup/audit` | `TESTED` | Owner-isolated reads (`401`/`403`), zero tokens/auth headers/raw PHI; immutable client audit log writes separated from mutable workspace batch so `batch.commit()` succeeds repeatedly. |
| 9. Confluence Knowledge Hub & AI Drafts | `CareBridgeAtlassianSections.tsx`, `src/server/carebridgeAiService.ts` | `TESTED` | Consent-gated CQL lookup + sanitized Gemini `gemini-4-hydrogen` / local draft explicitly marked `Requires Human Review`. |
| 10. Distinct CareBridge Forge Manifest (`nodejs22.x`) | `apps/carebridge-forge/manifest.yml`, `validate-manifest.mjs` | `TESTED` | Distinct `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`, `jiraServiceManagement:portalRequestDetailPanel`, Jira/Confluence modules, `rovo:agent` + 4 `action`s. |
| 11. CareBridge Forge Backend & Static UI Bundle | `apps/carebridge-forge/src/*`, `static/carebridge-ui/app.js` | `TESTED` | CareBridge Forge Verification runs #80, #89 and #91 passed TypeScript, backend/security tests, Custom UI bundle build, manifest gate, and Rovo/function-key checks on GitHub-hosted runners. |
| 12. HatBridge & Existing Dr. T Modules Preservation | `test:hatbridge`, `test-health-alert.ts`, `test:population-health`, `test:presage` | `TESTED` | HatBridge `12/12`, Health Alert `46/46`, Population Health `62/62`, Presage `5/5`, and `build:dev` all pass cleanly. |
| 13. Firestore Blueprint, Rules & Live Deployment | `firebase-blueprint.json`, `firestore.rules`, `deploy_firebase` | `DEPLOYED` | Added `allow get`/`allow list` owner query rules & enum checks; `deploy_firebase` completed to `gen-lang-client-0611153209` (`ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2`); `test-firestore-security-rules.ts` passes `33/33`. |
| 14. GitHub Synchronization (`Zenieverse/Dr.-T`) | `main` branch; PRs #41, #42, #43, #45 | `TESTED` | CareBridge code, release workflows, and current documentation are merged to GitHub `main`; no Codespaces session is required for the remaining Forge lifecycle. |
| 15. Live Forge registration / development & production deployment / install / judge sharing | `.github/workflows/carebridge-forge-register.yml`, `carebridge-forge-deploy-dev.yml`, `carebridge-forge-install-dev.yml`, `carebridge-forge-deploy-prod.yml` | `BLOCKED BY EXTERNAL DEPENDENCY` | Codespaces-free guarded workflows are ready; require existing-app identity check, development/production environment secrets, explicit manual dispatch, live development acceptance, site-admin scope approval, production deploy, and Developer Console Sharing setup. App ID placeholder remains; no live Forge lifecycle is evidenced. |
| 16. Demo Video, Screenshots & Devpost Submission | `docs/CAREBRIDGE_DEMO_SCRIPT.md`, `docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md` | `NOT CAPTURED` | Evidence-gated demo script and copy-ready submission essay exist; no genuine screenshots, public YouTube video, judge install link, or Devpost submission has been captured/completed. These follow live Forge install and signed-in browser acceptance. |


## Post-Merge Verification Addendum — 2026-11-26

**GitHub baseline:** PR #5 (`83a2b3490ea5625c62ce53a71da084776f79c4c5`) and PR #6 (`f5c8f132f411aa38800bab6cd549a0d247c7da03`) are merged. Official Forge schema validation identified the Rovo agent name and function-key limits; the agent name is now 25 characters and the four action function keys are each <=23 characters. Install instructions use `--product jira`.

**Reported in Google AI Studio Build (/app/applet):** CareBridge 15/15; HatBridge 12/12; Firestore security 33/33; TypeScript lint, Forge UI build (232.9kb), Forge typecheck and manifest validation passed. Atlassian read-only verifier reported Connected (5/5), and synthetic request CR2-1 remained To Do. These results are environment-specific and are not Codespaces or live Forge deployment evidence.

**Release gates still open (post-PR #14):** The Forge security hardening is merged to `main`; PR #14 was merged at `28cbbc53390481e5f52d3985309d971200f736c3`, and CareBridge Forge Verification run #32 passed. The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. Distinct CareBridge registration, authenticated `forge lint`, development deployment, Jira/JSM/Confluence installation, live Custom Entity Store behavior, signed-in browser acceptance, and judge-facing demo evidence remain pending. Production Dr. T build remains fail-closed until approved non-development Firebase configuration is supplied. Do not claim the Forge app deployed or installed based on local manifest checks.


## CareBridge post-merge release gate — 2026-12-16

- PR #14 merged to `main`: `28cbbc53390481e5f52d3985309d971200f736c3`.
- CareBridge Forge Verification run #32 passed on the merge commit. This is CI evidence, not an authenticated Forge deployment.
- PR #15 contains the submission-status addendum. This checklist is updated here as well so the main release checklist no longer describes the merged Forge changes as an unpushed seven-file patch.
- Manifest app ID is still the literal `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. Do not deploy until a distinct CareBridge ID is registered; never reuse HatBridge's ID.
- Required before public submission: authenticated Forge lint; development deployment; Jira/JSM and Confluence installation; live validation of Custom Entity Store TTL and `FAIL_IF_EXISTS`; read-only Rovo checks; explicit approval for one synthetic JSM create/read-back test; signed-in browser screenshots; public demo video under five minutes; working judge installation link.
- Preserve synthetic-only testing. Do not modify CR2-1 or other existing CareBridge requests as a release test.
- Production Dr. T web build remains blocked until approved non-development Firebase configuration is provided; do not substitute the development Firebase project.


## Release status refresh — 2026-12-16

- Merged PR #16 corrected the manifest registration-gate workflow; merged PR #17 fixed the app ID matcher and CareBridge Forge Verification run #35 passed all nine steps.
- The manifest still contains the CareBridge-only placeholder. The app is not registered, linted by an authenticated Forge CLI, deployed, or installed.
- PRs #20 and #21 are merged; PR #21 refreshed the README and release handoff. PR #22 is merged with passing CareBridge Forge Verification run #41 and no major Codex findings. PR #23 adds email-address data minimization; run #43 passed, with review pending at this refresh. The Vercel preview failures were caused by the account's daily deployment quota and are not CareBridge Forge CI failures.
- The next live milestone requires a signed-in Codespaces/local CLI session: inspect Developer Console for an existing CareBridge registration, recover its App ID if present, otherwise register once; then run `npm ci`, UI build, typecheck, strict manifest validation, authenticated `forge lint`, and only then deploy/install to the development Jira and Confluence products.
- After installation: validate live Custom Entity Store TTL/`FAIL_IF_EXISTS`, Rovo visibility/actions, a separately approved synthetic JSM write/read-back, signed-in screenshots, public demo under five minutes, and Devpost submission.


## CareBridge privacy hardening update — 2026-12-17

- PR #22 task priority/date validation and account-display minimization remains merged.
- PR #23 email-address blocking remains merged.
- PR #24 is now merged to `main` at merge commit `8272b38c49a12a0733c43cb892f1b7cff6eef67a`.
- PR #24 applies the existing server-side minimized-text guard to optional responsible-assignee values and reuses the PHI identifier detector before Confluence knowledge searches. Regression coverage checks sensitive assignee/search inputs, safe administrative search, and continued blocking of diagnostic claims.
- CareBridge Forge Verification run #50 completed successfully on PR #24 head `b475230bb45907a6289701ac57eaab4e31d075df`. All workflow steps passed: locked dependency install, TypeScript type-check, backend build and approval security tests, Custom UI bundle build, manifest structural/registration-gate validation, Rovo agent/function-key limits, and registration-gate explanation.
- The PR #24 Codex review thread about preserving diagnostic-claim blocking is resolved; the regression test explicitly verifies diagnostic claims remain blocked.
- These are source/CI verification results only. They do not establish a registered, deployed, installed, or live-tested Forge app.

### Critical external release gates — unchanged

1. Sign in to the intended Atlassian account in GitHub Codespaces or a trusted local environment; inspect Developer Console for an existing CareBridge app and recover its exact App ID. Register exactly once only if no existing app exists. Never reuse HatBridge's App ID.
2. Run `npm ci`, `npm run build:ui`, `npm run typecheck`, strict `npm run validate:manifest`, and authenticated `forge lint` from `apps/carebridge-forge/`.
3. Only after all gates pass, deploy to the development environment and install for Jira and Confluence on `zenieverse.atlassian.net`; verify administrator approval and requested scopes.
4. Live-test Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`, Rovo agent visibility and four actions, and one separately approved synthetic JSM create/read-back. Preserve existing request `CR2-1` unchanged.
5. Complete signed-in browser acceptance, at least five genuine screenshots, a public/unlisted demo under five minutes, a working judge installation path, and the Devpost submission.

**Deadline recorded in the submission dossier:** December 22, 2026, 12:00 PM Pacific Time. Do not claim submission or Best Agents bonus eligibility until the live Forge installation and Rovo acceptance are evidenced.


## Demo evidence safety update — 2026-12-17

- Replaced the previous demo script with an evidence-gated narration and recording plan in commit `4b2ddc9ba833de31eb3cacc4a120a30331d90f77`.
- Removed instructions that treated existing request `CR2-1` as a synthetic demo fixture or assumed a live `Connected` state. Preserve CR2-1 unchanged.
- The new script requires fresh connection verification, synthetic-only test inputs, no credentials/PII on screen, honest disconnected states, and a verified Forge installation before showing live Forge/Rovo functionality.
- The script is a plan, not evidence that screenshots or a video have been captured or uploaded.
- GitHub Actions ChatQuest Live CI run #94 was triggered by this docs commit and was in progress at the time of the check: https://github.com/Zenieverse/Dr.-T/actions/runs/50035850578. Do not report it as passed until it completes.


## Post-merge privacy regression closure — 2026-12-17

- PR #27 added source-data minimization and legacy vault sanitization.
- PR #28 corrected the sanitizer whitespace normalization and regression-test email matcher.
- PR #29 closed the remaining Jira list-summary bypass by routing the list-based re-entry brief summary through `privacySafeSourceText`.
- PR #29 merged to `main` at `5ef83de068013b0aae458b99fcd93e164229135a`.
- CareBridge Forge Verification run #57 passed on that exact merge commit. All ten named workflow steps completed successfully: locked dependency installation, TypeScript typecheck, backend build and approval/security tests, Custom UI bundle build, manifest structural/registration-gate validation, Rovo limits, and registration-gate explanation.
- Verified source contains privacy filtering on both Jira summary output paths (current-request and list-based re-entry brief).

**Next blocking milestone is external and interactive, not another source-code fix:** the manifest still intentionally contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. An authorized owner must inspect the Atlassian Developer Console for an existing CareBridge app, recover its App ID if present, or register once only if absent. Then run authenticated `forge lint`, deploy to development, and install Jira and Confluence. Do not claim registration, deployment, installation, or Rovo availability from CI success.

Preserve the existing JSM request `CR2-1` unchanged. Use synthetic test data only. After installation, validate all five Atlassian surfaces and all four Rovo actions, then capture genuine screenshots, a demo under five minutes, and submit the Devpost entry before the recorded deadline of December 22, 2026, 12:00 PM Pacific Time.


## Latest main verification — PR #30 / run #59 (2026-12-17)

- PR #30 merged to main at `862bdee208699489e8596363b5cd4e50e70093ae`.
- CareBridge Forge Verification run #59 passed on that exact commit; every job step completed successfully.
- Passed steps: locked dependency install, TypeScript, backend build and approval/security tests, Custom UI bundle, manifest structural and expected registration-gate validation, Rovo limits, and registration-gate explanation.
- Read-only Atlassian check confirms `CR2-1` is the synthetic CareBridge integration test request and remains `To Do`; no edit or transition was performed.
- Target Atlassian site connection is accessible through the connected Atlassian account.
- The Forge manifest still contains the App ID placeholder. Registration, `forge lint`, deployment, Jira/Confluence installation, and live Rovo actions remain unverified.

**Next release gate:** authenticated Codespaces session; inspect existing Developer Console app identity before any one-time registration; strict manifest validation; `forge lint`; development deployment; Jira and Confluence installation; five-surface and four-action live acceptance. Do not alter `CR2-1`. Use synthetic-only data for any new write test. Evidence and Devpost submission remain outstanding.


## Latest verified release status — 2026-12-18 (PR #33 / CI #63)

- **Merged main:** c1c8b5ef9ba5e75259bdee6ce72cefd54384ee38 (PR #33).
- **CareBridge Forge Verification #63:** PASS on the exact main commit. Locked dependencies, TypeScript, backend + approval/security tests, Custom UI bundle, manifest registration gate, and Rovo limit checks all passed.
- **Rovo acceptance coverage:** combined test run reports 19 passed / 0 failed, including all four action handlers, provenance, missing/unavailable data, task filtering, handoff, non-diagnostic boundary, and no automatic JSM creation.
- **Registration/deployment:** NOT COMPLETE. Manifest still has REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID; no Forge deploy or install is evidenced by CI.
- **Next:** authenticated Developer Console identity check; recover existing CareBridge ID or register exactly once; authenticated lint; development deploy; explicit Jira + Confluence installs; live Rovo and Custom Entity Store tests; screenshots; public demo under five minutes; judge installation path; Devpost submission.
- **Preserve:** never reuse HatBridge App ID; never expose tokens; use synthetic data only; leave CR2-1 unchanged.
- **Deadline:** December 22, 2026, 12:00 PM Pacific Time (December 23, 3:00 AM Vietnam time).


## Authoritative checkpoint — 2026-12-18 (PRs #41–#43)

- PR #41 merged. Source-availability and Rovo knowledge privacy changes are on `main`.
- PR #42 merged. Partial JSM request-type lookup failures are isolated per desk, hard-coded Service Desk/Request Type fallback IDs were removed, and CareBridge Forge Verification #80 passed.
- PR #43 merged. A GitHub Actions no-Codespaces registration workflow and updated setup guide are on `main`; CareBridge Forge Verification #81 passed.
- PR #40 closed as superseded; the current implementation is already on `main`.
- Registration and development-deploy workflows now set Forge credentials at job scope. Configure GitHub environment `carebridge-development` with `FORGE_EMAIL` and `FORGE_API_TOKEN` without exposing their values.

### Remaining gates (not yet completed)
- [ ] Manually run registration workflow in `inspect_spaces` mode.
- [ ] Check Developer Console for an existing CareBridge identity; recover it if found.
- [ ] Only if no app exists, run `register_once` with an explicit confirmation and selected Developer Space ID.
- [ ] Commit the registered manifest artifact; strict manifest validation and Forge lint must pass.
- [ ] Manually deploy to development; explicitly install Jira and Confluence after scope review.
- [ ] Verify five Forge surfaces, four Rovo actions, Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`.
- [ ] Complete a separately approved synthetic JSM create/read-back test; preserve `CR2-1`.
- [ ] Capture five genuine screenshots, public YouTube demo under five minutes, judge installation link/instructions, and Devpost submission.

The Forge manifest still contains the unregistered placeholder. No Forge registration, deployment, installation, live Rovo acceptance, screenshots, video, or submission is claimed. Deadline: Dec 22, 2026, 12:00 PM Pacific (Dec 23, 3:00 AM Vietnam).


## Authoritative checkpoint — 2026-12-18 (after PR #45)

- PR #41 merged: source-availability and Rovo knowledge privacy protections.
- PR #42 merged: partial JSM request-type failure isolation and removal of hard-coded fallback IDs; CareBridge Forge Verification #80 passed.
- PR #43 merged: no-Codespaces registration workflow; Verification #81 passed.
- PR #45 merged: persistent one-time registration lock and explicit development Jira/Confluence install workflow; Verification #89 passed.
- PR #40 and #44 closed as superseded.
- Manifest App ID remains the unregistered placeholder. No registration, deployment, installation, or live Rovo acceptance is claimed.
- The registration workflow uploads the generated manifest immediately after registration and before strict lint. The fixed Git tag `carebridge-forge-registration-claimed` is the persistent one-time lock; do not delete it or retry an uncertain registration.
- GitHub environment `carebridge-development` must contain `FORGE_EMAIL` and `FORGE_API_TOKEN`; values must never be pasted into chat.
- Jira request `CR2-1` was read-only checked and remains `To Do`; preserve it unchanged.

### Remaining gates
- [ ] Verify the two protected Forge credentials exist in GitHub environment `carebridge-development`.
- [ ] Run registration workflow in `inspect_spaces` mode and inspect Developer Console for an existing CareBridge app.
- [ ] Only if no app exists, run `register_once` with exact Developer Space ID and explicit confirmation; respect the persistent lock.
- [ ] Commit the recovered/registered App ID; strict manifest validation and Forge lint pass.
- [ ] Run manual development deployment; confirm success.
- [ ] Review scopes and run the development installation workflow for approved Jira and/or Confluence products.
- [ ] Verify five Forge surfaces, four Rovo actions, Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`.
- [ ] Complete a separately approved synthetic JSM create/read-back if required; preserve `CR2-1`.
- [ ] Capture five genuine screenshots, public YouTube demo under five minutes, judge install link/setup instructions, and Devpost submission.

No live deployment, installation, Rovo visibility, screenshots, video, or submission is claimed. Deadline: Dec 22, 2026, 12:00 PM Pacific (Dec 23, 3:00 AM Vietnam).


## Authoritative evidence refresh — 2026-12-18 (after PR #45)

- PR #41 merged source-availability and Rovo knowledge privacy protections.
- PR #42 merged partial JSM request-type failure isolation and removal of hard-coded desk/type IDs; CareBridge Forge Verification #80 passed.
- PR #43 merged the initial Codespaces-free Forge registration path; Verification #81 passed.
- PR #45 merged the persistent one-time registration lock and explicit development installation workflow; Verification #89 passed. Main documentation refresh Verification #91 passed.
- PR #40 and PR #44 are closed as superseded; no open CareBridge PRs remain.
- Manifest App ID is still the unregistered placeholder. No registration, deployment, installation, or live Rovo acceptance is claimed.
- GitHub environment `carebridge-development` must contain `FORGE_EMAIL` and `FORGE_API_TOKEN`; never paste secrets into chat.
- Existing synthetic JSM request `CR2-1` remains `To Do` and unchanged.

### Release gates
- [ ] Run registration workflow `inspect_spaces`; inspect Developer Console for an existing CareBridge identity.
- [ ] If no app exists, run `register_once` with the selected Developer Space ID and explicit confirmation. Do not bypass or blindly clear the persistent registration lock.
- [ ] Commit the registered manifest; pass strict manifest validation and authenticated Forge lint.
- [ ] Run manual development deployment; verify success.
- [ ] Review scopes and run the development installation workflow for approved Jira/Confluence products.
- [ ] Verify five Forge surfaces, four Rovo actions, Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`.
- [ ] Complete a separately approved synthetic JSM create/read-back if required; preserve `CR2-1`.
- [ ] Capture five genuine screenshots, public YouTube demo under five minutes, judge install/setup instructions, and submit Devpost.

The official deadline is December 22, 2026, 12:00 PM Pacific (December 23, 3:00 AM Vietnam). Do not claim Best Agents eligibility until the installed Rovo agent is visible and tested.


## Authoritative release checkpoint — 2026-12-18 (after PR #50)

- PR #41 merged source-availability and Rovo knowledge privacy protections.
- PR #42 merged per-service-desk request-type failure isolation and removal of hard-coded JSM desk/type fallback IDs; CareBridge Forge Verification run #80 passed.
- PR #43 and PR #45 merged the Codespaces-free Forge registration, development deployment, and explicit Jira/Confluence installation workflows.
- PR #50 merged the registration replay-lock correction at `8fd8e551744ea315e2c425cdb37b1c0c70d5a1a2`. CareBridge Forge Verification run #93 passed on PR #50 head `6dae20cd9af549cb78639728e19c32fb5807553d`.
- The old registration workflow attempted to use the Actions Variables API with `GITHUB_TOKEN`, which does not have that separate permission. PR #50 replaces it with the fixed Git tag `carebridge-forge-registration-claimed`, created before registration using `contents: write`. Keep the tag after registration; never delete it or retry an uncertain run.
- The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. No registration, authenticated Forge lint, deployment, installation, live Rovo acceptance, screenshots, video, judge installation link, or Devpost submission is claimed.
- PR #44 was closed as superseded. PR #47 was closed after its documentation changes were already reflected in `main`.
- The registration workflow remains manual-only: run `inspect_spaces`, inspect Developer Console, and run `register_once` only if no CareBridge app exists. Download the registered manifest artifact and commit the App ID through a reviewed change.
- GitHub environment `carebridge-development` must contain `FORGE_EMAIL` and a Forge-scoped `FORGE_API_TOKEN`; never share either secret in chat.
- Existing synthetic JSM request `CR2-1` was read-only checked and remains `To Do`; preserve it unchanged.

### Remaining gates
- [ ] Confirm the protected Forge credentials exist in GitHub environment `carebridge-development`.
- [ ] Run registration workflow `inspect_spaces` and inspect Developer Console for an existing CareBridge identity.
- [ ] If no app exists, run `register_once` with the selected Developer Space ID and explicit confirmation; preserve the one-time Git tag.
- [ ] Review and commit the registered manifest artifact; pass strict manifest validation and authenticated Forge lint.
- [ ] Manually deploy to Forge development; verify success.
- [ ] Review scopes and run the development installation workflow for approved Jira and/or Confluence products.
- [ ] Verify five Forge surfaces, all four Rovo actions, Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`.
- [ ] If needed, complete a separately approved synthetic JSM create/read-back test; preserve `CR2-1`.
- [ ] Capture five genuine screenshots, publish a public YouTube demo under five minutes, test judge installation instructions, and submit Devpost.

**Competition deadline:** December 22, 2026, 12:00 PM Pacific Time (December 23, 2026, 3:00 AM Vietnam time). Do not claim Best Agents eligibility until the deployed and installed Rovo agent is visible and tested.


## Authoritative release checkpoint — 2026-12-18 (PRs #50 and #51)

- PR #50 merged the persistent one-time registration lock using the fixed Git tag `carebridge-forge-registration-claimed`; CareBridge Forge Verification #93 passed.
- PR #51 merged the explicit production deployment and judge-sharing release gate; PR verification #94 and main verification #95 passed.
- PR #41, #42, #43, and #45 remain merged. PR #40, #44, #47, and #48 are closed as superseded. No open CareBridge PRs remain.
- The manifest still contains the unregistered App ID placeholder. No registration, development deployment, installation, production deployment, or judge sharing is evidenced.
- The registration workflow uploads the manifest artifact before strict post-registration lint. The fixed Git tag is created before registration; if it exists or a run is uncertain, inspect Developer Console and logs. Do not delete the tag or retry blindly.
- Development and production GitHub environments must contain `FORGE_EMAIL` and `FORGE_API_TOKEN`. Do not paste secrets into chat.
- `CR2-1` remains `To Do` and unchanged.

### Final external gates
- [ ] Verify protected Forge secrets in `carebridge-development` and `carebridge-production`.
- [ ] Inspect Developer Spaces and Developer Console; recover an existing CareBridge ID or register exactly once.
- [ ] Commit the registered App ID; pass authenticated Forge lint.
- [ ] Deploy and install in development; complete all five Forge surface and four Rovo action acceptance tests.
- [ ] Verify Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`; preserve `CR2-1`.
- [ ] Run the double-confirmed production deployment only after development acceptance.
- [ ] Enable Developer Console **Sharing**, select Jira + Confluence, and capture the judge installation link.
- [ ] Capture five genuine screenshots, publish the public YouTube demo under five minutes, write judge setup instructions, and submit Devpost.

Official deadline: December 22, 2026, 12:00 PM Pacific (December 23, 3:00 AM Vietnam). Target Apps for Specialized Industries + Best Agents; do not claim bonus eligibility until the installed Rovo agent is visible and tested.


## Release update — 2026-12-18 (PR #55)

- PR #55 merged: development deployment now pins Forge CLI `16.0.0`, matching the registration, development installation, and production deployment workflows. CareBridge Forge Verification run #98 passed on PR head `fae3cd477beb5db776a24ede243e97a34aeaa97b`; merge commit: `d3e6a93a04c52037cc6326655b02babd5f254378`.
- This is a deterministic tooling correction only. It does not establish Forge registration, deployment, installation, production release, or judge access.
- The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. Continue with the protected GitHub Actions registration workflow: inspect Developer Spaces, check Developer Console for an existing CareBridge app, and register exactly once only if none exists. Preserve the fixed registration-lock tag.
- Connected Atlassian read-only verification confirms synthetic JSM issue `CR2-1` remains `To Do`; no JSM write was performed. Keep it unchanged.


## Final release checkpoint — 2026-12-18 (after PR #56)

- PR #55 merged the Forge CLI pin: registration, development deployment, development installation, and production deployment all use `@forge/cli@16.0.0`. CareBridge Forge Verification run #98 passed on PR #55's head commit.
- PR #56 refreshed this checklist and the submission dossier. The repository baseline is current; no further feature work is a substitute for the live Forge lifecycle.
- **Still blocked:** authenticated Developer Space inspection and Developer Console app-identity check; registration or recovery of the existing CareBridge App ID; authenticated Forge lint; development deploy/install; live five-surface/four-action and Custom Entity Store TTL/atomic `FAIL_IF_EXISTS` acceptance; approved synthetic JSM create/read-back; production deploy; Developer Console Sharing; judge installation link; five genuine screenshots; public demo under five minutes; Devpost submission.
- The registration workflow has not been dispatched. The manifest placeholder remains intentional. Do not run `register_once` until the Developer Console confirms no existing CareBridge app. Preserve the registration-lock tag and do not retry an uncertain registration.
- CR2-1 remains a read-only baseline and must remain unchanged. Vercel preview quota failures are unrelated to CareBridge Forge CI; do not treat them as Forge verification failures.
- **Deadline:** December 22, 2026, 12:00 PM Pacific Time (December 23, 2026, 3:00 AM Vietnam time).



## Current authoritative status — 2026-12-18 (supersedes earlier snapshots)

The previous checklist table and dated notes are historical snapshots. For current Forge lifecycle evidence and the live acceptance matrix, see [CareBridge authoritative release status](CAREBRIDGE_RELEASE_STATUS_2026-12-18.md) and [live acceptance addendum](CAREBRIDGE_LIVE_ACCEPTANCE_2026-12-18.md).

- Development deployment and Jira/Confluence installation are verified; development install run #4 reports both products Up-to-date.
- PR #70 merged; CareBridge Forge Verification #121 passed all ten steps.
- Jira global page render and CR2-4 synthetic JSM create/read-back are verified. The portal module is mounted, but inner portal and Jira issue-panel functionality are not yet verified.
- Confluence UI/content action, Rovo visibility and four live action calls, task-ledger persistence, Custom Entity Store TTL and atomic concurrency, judge sharing/install link, five screenshots, demo, and Devpost remain open.
- Production remains gated. Preserve CR2-1, CR2-2, and CR2-3; use synthetic administrative data only.


## Authoritative execution refresh — 2026-12-22

This refresh supersedes earlier statements in this file that the CareBridge App ID was still a placeholder or that development deployment/installation had not occurred.

### Completed and evidenced

- [x] CareBridge has a distinct registered Forge identity: `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`.
- [x] Privacy source-data minimization PR #27 merged (`c32fe3bb18ccde090a99d95673227b54ad6340df`).
- [x] Latest inspected development deployment run [#51047920702](https://github.com/Zenieverse/Dr.-T/actions/runs/51047920702) succeeded on main commit `6e0f6c7d947600819c99d1ff95c3b314f6356243`, including Forge lint and development deploy.
- [x] Latest inspected development installation run [#51048843130](https://github.com/Zenieverse/Dr.-T/actions/runs/51048843130) succeeded on the same main commit, including registered identity checks, manifest validation, Forge lint, and the selected installation upgrade step.
- [x] User-provided CR2-4 portal view shows the CareBridge Portal Follow-Up Status embedded app. Its app UUID matches the registered manifest ID. This confirms the module is mounted in that portal view, not that all embedded interactions pass.
- [x] Existing CR2-1, CR2-2, CR2-3, and CR2-4 remain unchanged by this release review. No JSM writes were made.

### Still open — do not mark complete without evidence

- [ ] Independently exercise the Jira issue panel and all JSM portal-panel interactions.
- [ ] Verify Confluence global page and content action in the live signed-in UI.
- [ ] Open the Rovo agent and exercise all four actions with synthetic administrative prompts.
- [ ] Verify Custom Entity Store TTL expiry and atomic concurrent `FAIL_IF_EXISTS` behavior in the live Forge runtime.
- [ ] Capture five genuine screenshots from the running app.
- [ ] Publish a public or unlisted YouTube demo under five minutes, with English captions.
- [ ] After development acceptance, obtain explicit authorization for the guarded production deployment.
- [ ] Enable Developer Console Sharing for Jira and Confluence; copy and test the real judge installation link.
- [ ] Complete and submit the Devpost entry; retain the submission receipt.

**Release decision:** Development engineering/deployment/installation gates have materially advanced and the latest GitHub Actions runs pass. The submission is **not yet judge-ready** because live acceptance, production distribution/sharing, screenshot/video evidence, and Devpost submission remain outstanding. Do not claim Best Agents eligibility until the production-distributed Rovo agent and four actions are verified. No production deployment is performed by this checklist update.
