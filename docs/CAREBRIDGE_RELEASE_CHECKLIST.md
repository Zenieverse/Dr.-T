# Dr. T — CareBridge Codegeist 2026 Release Readiness Checklist

**Status Legend:** `IMPLEMENTED` · `TESTED` · `LIVE VERIFIED` · `DEPLOYED` · `INSTALLED` · `READY FOR REVIEW` · `SUBMITTED` · `BLOCKED BY EXTERNAL DEPENDENCY`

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
| 11. CareBridge Forge Backend & Static UI Bundle | `apps/carebridge-forge/src/*`, `static/carebridge-ui/app.js` | `TESTED` | `typecheck` (`tsc --noEmit`) & `validate-manifest.mjs` pass; `build:ui` requires `npm install` in `apps/carebridge-forge` (`@forge/bridge` not installed in sandbox). |
| 12. HatBridge & Existing Dr. T Modules Preservation | `test:hatbridge`, `test-health-alert.ts`, `test:population-health`, `test:presage` | `TESTED` | HatBridge `12/12`, Health Alert `46/46`, Population Health `62/62`, Presage `5/5`, and `build:dev` all pass cleanly. |
| 13. Firestore Blueprint, Rules & Live Deployment | `firebase-blueprint.json`, `firestore.rules`, `deploy_firebase` | `DEPLOYED` | Added `allow get`/`allow list` owner query rules & enum checks; `deploy_firebase` completed to `gen-lang-client-0611153209` (`ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2`); `test-firestore-security-rules.ts` passes `33/33`. |
| 14. GitHub Synchronization (`Zenieverse/Dr.-T`) | `docs/CAREBRIDGE_FORGE_SETUP.md` (Section 2) | `BLOCKED BY EXTERNAL DEPENDENCY` | Sandbox workspace has no `.git` directory or `gh` CLI auth; requires GitHub Codespaces / local git commit & push (`git push origin HEAD`). |
| 15. Live `forge register` / `deploy` / `install` | `docs/CAREBRIDGE_FORGE_SETUP.md` (Section 3) | `BLOCKED BY EXTERNAL DEPENDENCY` | Forge CLI not installed in AI Studio sandbox; must be run in GitHub Codespaces (`forge register`, `forge deploy -e development`, `forge install`). |
| 16. Demo Video, Screenshots & Devpost Submission | `docs/CAREBRIDGE_DEMO_SCRIPT.md`, `docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md` | `READY FOR REVIEW` | 9-step demo script & submission docs updated with verified evidence; screenshots/video (<5m) & Devpost submit follow live Forge install & signed-in browser check. |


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


## Validator repair verification — 2026-12-16

- PR #16's merged manifest validator contained an over-escaped regular expression for the `app.id` line. It searched for literal backslash sequences rather than whitespace and therefore failed to recognize the manifest declaration.
- PR #17 corrected the matcher in `apps/carebridge-forge/scripts/validate-manifest.mjs` and was merged to `main` after CareBridge Forge Verification run #35 passed.
- Repair commit: `ea3c5bae234a8d47b8f95bc1b2411b6a1d7ef74d`; merge commit: `2f8dc223c49628af3dd559ba44327eaa6ed487b2`.
- Run #35 verified locked dependency installation, TypeScript handlers, backend build and approval-security tests, Custom UI bundle, structural and strict registration-gate behavior, and Rovo/function-key constraints.
- The Vercel preview deployment checks were rate-limited by the Vercel free-tier daily deployment quota. This is separate from CareBridge Forge Verification and does not indicate a Forge deployment.
- The manifest still contains the unregistered CareBridge app ID placeholder. Passing CI proves the registration gate behaves as intended; it does not register, lint, deploy, or install the app.
- Outstanding live gates remain unchanged: authenticated Forge registration/lint/deployment, Jira/JSM and Confluence installation, Custom Entity Store runtime acceptance, Rovo visibility, signed-in browser walkthrough, public demo video, judge installation link, and Devpost submission.
