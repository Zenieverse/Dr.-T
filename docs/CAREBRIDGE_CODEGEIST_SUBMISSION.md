# Dr. T — CareBridge (Codegeist 2026 Devpost Submission Package)

## Devpost Metadata Fields (Copy-Ready)

- **Project Title:** `Dr. T — CareBridge`
- **Tagline (Short Description):** `Healthcare context. Connected workflows. Better follow-through.`
- **Track / Primary Category:** `Apps for Specialized Industries` (Healthcare Care-Navigation & Post-Visit Continuity)
- **Competition Deadline:** December 22, 2026, at 12:00 PM PST (`https://codegeist2026.devpost.com/`)
- **Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Atlassian Target Site:** `https://zenieverse.atlassian.net` (`CareBridge2`, Key `CR2`, Service Desk `2`, Request Type `5`)
- **Built With:** Atlassian Forge (`nodejs22.x`), Jira Service Management Cloud REST & Portal Modules, Confluence Cloud REST & Content Actions, Atlassian Rovo (`rovo:agent` + 4 `action` modules), React, TypeScript, Tailwind CSS, Express, Google Gemini (`gemini-4-hydrogen`), Firebase Firestore.

---

## Devpost Bonus Category Alignment (Verified Honestly)

- **Best Agents (`rovo:agent` + 4 `action` modules):** **Development deployment and installation are now verified; bonus eligibility remains conditional on live Rovo visibility and exercise of all four actions, plus judge-facing distribution.** CareBridge includes a genuine Rovo agent (`carebridge-navigator`) with 4 read-only `GET` action modules and strict non-diagnostic / unverified labeling rules.
- **Best MCP App / Best Teamwork Graph Integration / Best Marketplace-Published App:** **Not implemented / Not claimed.** CareBridge focuses on Apps for Specialized Industries; Best Agents remains conditional on live Rovo acceptance and judge distribution.

---

## Required Devpost Essay Sections

### 1. Inspiration
Patients, caregivers, and clinic care coordinators routinely lose track of non-emergency post-visit follow-ups—referrals stall across patient portals, transport requests vanish in email threads, and discharge guidance sits buried in clinic documentation. Returning to coordinate care days later forces everyone to piece together what was officially confirmed versus what was casually noted versus what is still missing.

We built **Dr. T — CareBridge** directly inside the **Dr. T** healthcare ecosystem and integrated it deeply with **Atlassian Jira Service Management, Confluence, and Rovo** so families and care teams maintain clear, privacy-protected continuity without ever blurring source facts, human decisions, and AI drafts.

### 2. What it does
Dr. T — CareBridge pairs a responsive iPad- and desktop-ready **8-section CareBridge Workspace** (`?tab=carebridge`) with an independent **Atlassian Forge application** (`apps/carebridge-forge/`):
1. **Care Overview:** Continuity snapshot summarizing active navigation context, open tasks, latest activity, real-time Service Desk verification state (`Connected` / `Unauthorized` / `Permission Denied` / `Unavailable`), outstanding consents, missing context gaps, and unconfirmed suggested next administrative actions.
2. **Care Coordination:** Non-emergency follow-up task ledger with Task ID, context reference, assignee, priority (`Routine`, `Soon`, `Time-Sensitive`), due date, source provenance (`Verified Source` vs. `User Recorded`), and immutable per-task history—protected by real-time SSN, MRN, DOB, and clinical diagnosis blockers.
3. **Clinical Knowledge Hub:** Consent-gated Confluence Cloud REST search separating verbatim official source excerpts and direct URLs from clearly marked unverified AI summaries.
4. **Jira Service Management (`CR2` / Desk `2` / Request `CR2-1`):** Strictly read-only connection verification against `https://zenieverse.atlassian.net` (`/rest/api/3/myself`, `/rest/servicedeskapi/servicedesk/2`, `/requesttype/5/field`, `/mypermissions`), plus a **Post-Submission Follow-Up Workspace** tracking `CR2-1` with explicit 6-state UI handling (`Connected`, `Consent required`, `Follow-up available`, `Follow-up blocked`, `Request not found`, `Verification unavailable`), read-only status refresh, and human-approved follow-up action previews (`comment`, `notification`, `transition`, `field_update`).
5. **Rovo Healthcare Assistant (`carebridge-navigator`):** Runs 4 Forge `action` modules (`summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff`) inside Atlassian Rovo and via CareBridge's PII-scrubbed Gemini synthesis endpoint—plus sanitized follow-up status drafts clearly marked as requiring human review.
6. **Care Re-entry Brief:** Structured 4-bucket handoff separating `VERIFIED SOURCE INFORMATION`, `USER-RECORDED INFORMATION`, `AI-GENERATED SUGGESTION — UNCONFIRMED`, and `MISSING OR UNAVAILABLE CONTEXT`.
7. **Privacy & Consent:** Default-off, revocable, expiring **Jira Service Management Follow-Up Consent** (`cb-jsm-followup-v1`) enforced server-side on every follow-up request (prior submissions never grant blanket follow-up access), configurable retention auto-pruning (`30`/`90`/`365`/`manual`), JSON workspace export, and permanent user purge.
8. **Activity & Audit History:** Dual client workspace history + owner-isolated append-only server audit trail (`consent_granted`, `consent_withdrawn`, `followup_status_retrieved`, `phi_scan_passed`, `phi_scan_blocked`, `proposed_action_previewed`, `human_approval_granted`, `human_approval_rejected`, `operation_submitted`, `operation_succeeded`, `operation_failed`, `ai_summary_drafted`) containing zero tokens or raw PHI.

### 3. How we built it
- **Web Workspace & Storage Isolation:** React, TypeScript, and Tailwind CSS with 44px minimum touch hitboxes for iPad Safari, backed by owner-isolated Firestore (`carebridge_tasks`, `carebridge_briefs`, `carebridge_consents`, `carebridge_integrations`, `carebridge_audit_logs`) with immutable audit log rules (`allow update, delete: if false;`) and clean local browser fallback.
- **Hardened Server Adapter (`src/server/`):** Express API proxy reading `ATLASSIAN_*` secrets exclusively server-side, enforcing `https://*.atlassian.net` allowlisting, `redirect: 'manual'` cross-origin redirect blocking, `12_000ms` timeouts (`504 ATLASSIAN_TIMEOUT`), `GET`-only transient retries (`POST`/`PUT` never auto-retried), single-use human-approved previews with idempotency protection, unified client+server PHI detection and redaction (`src/utils/carebridgePhiGuard.ts`), per-route rate limiting, and mandatory PII scrubbing prior to Gemini `gemini-4-hydrogen`.
- **Independent Forge App (`apps/carebridge-forge/`):** Distinct Forge manifest (`nodejs22.x`) preserving sibling HatBridge (`apps/hatbridge-forge/`) completely untouched, using `@forge/api` (`asUser()`), `@forge/kvs`, Custom UI (`jiraServiceManagement:portalRequestDetailPanel`, `jira:issuePanel`, `jira:globalPage`, `confluence:globalPage`, `confluence:contentAction`), and 4 Rovo `GET` actions.

### 4. Challenges we ran into
- Preventing accidental leakage of sensitive identifiers (SSN, labeled/unlabeled MRN, DOB, contacts, diagnoses, lab findings, clinical measurements) or server credentials (`ATLASSIAN_API_TOKEN`, email addresses) across errors, drafts, and audit logs while still permitting clean synthetic test disclaimers—solved via the shared deterministic `scanAndRedactCareBridgePhi` engine (`src/utils/carebridgePhiGuard.ts`), `redirect: 'manual'` off-origin blocks, and dynamic error scrubbing.
- Guaranteeing safe post-submission follow-up writes without duplicate ticket/comment creation on transient errors—solved via single-use expiring action previews, idempotency deduplication keys, human-approval enforcement, `GET`-only retry isolation, and single read-back verification.

### 5. Accomplishments that we're proud of
- Full end-to-end architecture authored directly across iPad Safari + Google AI Studio Build while keeping zero hardcoded secrets, clean TypeScript/lint passing, 40+ automated regression and Firestore rule checks, and complete separation from HatBridge and companion Dr. T modules.

### 6. What we learned
- Healthcare-adjacent workflows in specialized industries demand explicit human confirmation before external ticket creation, strict provenance labeling on every AI sentence, and honest state reporting (`Unavailable` / `Unauthorized` / `Permission Denied` / `Connected`) rather than optimistic status flags.

### 7. What's next for Dr. T — CareBridge
- Live Forge registration, development deployment and installation, production deployment, and Developer Console sharing to create a judge installation link—all through guarded GitHub Actions workflows and the Atlassian Developer Console (Codespaces is no longer required). Follow `docs/CAREBRIDGE_FORGE_SETUP.md`; do not deploy to production until development acceptance passes. Then complete live Rovo acceptance, clinic-coordinator usability testing, screenshots, the public demo, judge installation path, and Devpost submission before **December 22, 2026 (12:00 PM PST)**.

---

## Testing & Verification Instructions for Judges

1. **Web Workspace Preview:** Open Dr. T -> select the **CareBridge** tab (`?tab=carebridge`). Enable optional Sample Preview Sandbox on Care Overview or sign in with Google/Firebase Auth to exercise live JSM follow-up verification against `https://zenieverse.atlassian.net` (`CareBridge2` / `CR2`, Desk `2`, Request Type `5`, synthetic baseline `CR2-1`).
2. **Automated Verification Suite:**
   - `npm run test:carebridge` (`15/15` passing: task lifecycle, PHI minimization, 4-bucket brief isolation, JSM/Confluence guards, host/redirect lock, read-only verifier, Gemini PII scrubbing, Forge core + 4 Rovo actions, Express API, consent/approval/audit, Firestore rules)
   - `npx tsx scripts/test-firestore-security-rules.ts` (`33/33` passing including `carebridge_*` owner isolation, query rules, and immutable audit logs; deployed to Firebase project `gen-lang-client-0611153209`)
   - `npm run test:hatbridge` (`12/12`), `npx tsx scripts/test-health-alert.ts` (`46/46`), `npm run test:population-health` (`62/62`), `npm run test:presage` (all groups passing)
   - `node apps/carebridge-forge/scripts/validate-manifest.mjs` & `npm --prefix apps/carebridge-forge run typecheck`
3. **Technical Safety Disclosure:** CareBridge is a non-diagnostic administrative care-navigation and follow-up coordination tool. It does not provide medical advice, diagnosis, triage, or prescriptions, and is not certified as a HIPAA-covered EHR system.


## Release Verification Status — 2026-12-16 (authoritative post-merge update)

**Merged engineering baseline:** PR #14 is merged into `main` at `28cbbc53390481e5f52d3985309d971200f736c3`. The CareBridge Forge Verification workflow run #32 completed successfully on that merge commit. Its checks covered locked dependency installation, TypeScript type-check, backend build and approval-security regression tests, Custom UI bundle build, and Rovo/function-key validation.

**Important distinction:** run #32 is automated repository CI. It does not establish that a Forge app is registered, deployed, installed, or usable by judges. The Forge manifest still contains the placeholder `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`; therefore Forge registration, authenticated `forge lint`, development deployment, Jira/JSM and Confluence installation, live Rovo acceptance, and Custom Entity Store runtime verification remain outstanding.

**Other evidence:** Earlier Google AI Studio checks and the reported read-only Atlassian connection are environment-specific historical results. They are not substitutes for current signed-in browser acceptance. Synthetic request `CR2-1` must remain unchanged; do not use existing CareBridge requests as write-test fixtures.

**Bonus eligibility:** The Rovo agent and four actions exist in the Forge manifest, but do not claim Best Agents eligibility or provide a judge installation link until the independent CareBridge app is deployed and installed and the agent is visible and tested in Rovo.

**Submission readiness:** The copy-ready essay below is a draft, not a submitted Devpost entry. Before publishing, replace any unverified feature claims with evidence from the live installation, add a working installation link, capture current screenshots, and publish a public YouTube demonstration under five minutes.


---

## Post-Merge Release Update — 2026-12-16

**PR #14 is merged** into `main` at commit `28cbbc53390481e5f52d3985309d971200f736c3`. The merge adds server-issued, account-bound, expiring approval challenges for JSM follow-up creation, one-time replay claims, and automated regression coverage.

**Post-merge CI:** GitHub Actions CareBridge Forge Verification run #32 completed successfully on the merge commit. The run passed locked dependency installation, TypeScript type-check, backend build and approval security tests, Custom UI bundle build, and Rovo/function-key validation. This verifies the CI workflow only; it is not evidence of a registered, deployed, or installed Forge app.

**Important approval limitation:** The UI asks for confirmation and the backend requires a server-issued token bound to the authenticated Atlassian account and exact request payload. The UI confirmation itself is not cryptographic proof of a human gesture: an authenticated user who has permission to create JSM requests can call the prepare and create resolvers directly. JSM authorization is still enforced by `api.asUser()`. Do not describe the browser confirmation as an independently server-verifiable consent signature.

**Still blocked / not yet evidenced:**
- The Forge manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`; registration has not been completed.
- Authenticated `forge lint`, development deployment, and Jira/JSM/Confluence installation have not been verified.
- Live Forge runtime tests for Custom Entity Store TTL and `FAIL_IF_EXISTS` behavior are still required. The implementation follows Atlassian's documented Custom Entity Store API, but the current CI tests use in-memory adapters.
- A signed-in browser walkthrough, real installation link, public demo video under five minutes, and final Devpost submission are outstanding.

**Submission strategy:** Select **Apps for Specialized Industries** and the **Best Agents** bonus category once the deployed Forge app's Rovo agent is accessible to judges. Do not claim Best MCP, Teamwork Graph, or Marketplace bonus eligibility; those integrations/listing are not implemented. Official deadline: **December 22, 2026, 12:00 PM Pacific Time**. Judging weights five criteria equally: implementation, design, impact, innovation, and presentation. Judges require a working installation link and a public YouTube demo under five minutes.

References:
- PR #14: https://github.com/Zenieverse/Dr.-T/pull/14
- Merge commit: https://github.com/Zenieverse/Dr.-T/commit/28cbbc53390481e5f52d3985309d971200f736c3
- CI run #32: https://github.com/Zenieverse/Dr.-T/actions/runs/49732697154
- Official rules: https://codegeist2026.devpost.com/rules
- Official challenge page: https://codegeist2026.devpost.com/


## Engineering evidence update — 2026-12-16

PR #17 is merged to `main` at `2f8dc223c49628af3dd559ba44327eaa6ed487b2`. It repairs the manifest app ID regular expression so the validator correctly recognizes `app.id` and enforces the unregistered-app gate. CareBridge Forge Verification run #35 passed all workflow steps, including type-checking, backend/security tests, Custom UI build, manifest validation, and Rovo validation. Codex review completed with no findings.

This is repository CI evidence only. The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. CareBridge is not yet registered, deployed, or installed on the Atlassian site, and no judge installation link is available yet. Authenticated Forge lifecycle steps and live acceptance remain mandatory before claiming submission readiness.


## Engineering status update — 2026-12-17

- PR #22 (task priority/date validation and removal of raw account ID from the UI), PR #23 (email-address blocking), and PR #24 (assignee and Confluence search data minimization) are merged.
- PR #24 merge commit: `8272b38c49a12a0733c43cb892f1b7cff6eef67a`.
- CareBridge Forge Verification run #51 passed on the merge commit: locked dependency install, Forge TypeScript type-check, backend build and approval security tests, Custom UI bundle build, manifest structure/registration gate, and Rovo agent/function-key limits.
- The PR #24 privacy review thread was resolved and diagnostic-claim regression coverage remains present.
- The release checklist was refreshed in commit `cc80c70d469329b2b9c9c4413064e90afacd322b`.

**Submission-critical gates remain external and incomplete:** the manifest still has the CareBridge App ID placeholder; authenticated Developer Console identity inspection/recovery or one-time registration, authenticated `forge lint`, development deployment, Jira/JSM and Confluence installation, live Custom Entity Store and Rovo acceptance, judge sharing/installation link, real screenshots, public YouTube demo under five minutes, and Devpost submission remain outstanding. Do not claim Best Agents eligibility until the deployed and installed Rovo agent is visible and tested. CI success is not deployment evidence.

**Deadline:** December 22, 2026 at 12:00 PM Pacific Time (December 23 at 3:00 AM Vietnam time). Official rules require a working judge installation path and a public YouTube demonstration under five minutes.


## Current verified release checkpoint — 2026-12-17 (PR #30 / run #59)

- Main commit: `862bdee208699489e8596363b5cd4e50e70093ae` (PR #30 merged).
- CareBridge Forge Verification run #59 passed on the exact main commit, including backend approval/security tests, TypeScript, Custom UI build, manifest structural/registration-gate validation, and Rovo limits.
- Connected Atlassian site access is confirmed. Read-only check confirms synthetic request `CR2-1` exists and remains `To Do`; it was not changed.
- **Still not submission-ready:** the CareBridge Forge App ID placeholder remains in the manifest. Registration, authenticated `forge lint`, deployment, Jira/Confluence installation, live Rovo testing, five real screenshots, and the public demo video are outstanding.
- Best Agents eligibility must not be claimed until the deployed and installed Rovo agent is visible and tested.
- Continue with the guarded GitHub Actions sequence in [CAREBRIDGE_FORGE_SETUP.md](CAREBRIDGE_FORGE_SETUP.md). Codespaces is optional. Do not reuse HatBridge's App ID or register a duplicate. Keep all test data synthetic and preserve `CR2-1`.


## Submission status refresh — 2026-12-18

PR #33 is merged at c1c8b5ef9ba5e75259bdee6ce72cefd54384ee38. CareBridge Forge Verification run #63 passed on that exact main commit. The combined approval/security and Rovo action suite reports 19 passed, 0 failed. This is repository CI evidence only.

**Still not judge-ready:** the manifest still contains the CareBridge registration placeholder. No authenticated Forge registration, lint, development deployment, Jira/Confluence installation, live Rovo action acceptance, or judge installation link is verified. Five genuine screenshots, a public YouTube demo under five minutes, and Devpost submission remain outstanding. Do not claim Best Agents eligibility until the deployed and installed Rovo agent is visible and tested. Do not use CR2-1 as a write-test fixture; use synthetic records only.

Official deadline remains December 22, 2026, 12:00 PM Pacific Time.


## Authoritative release checkpoint — 2026-12-18 (after PR #45)

- PR #41 merged the source-availability and Rovo knowledge privacy fixes.
- PR #42 merged per-service-desk request-type failure isolation and removal of hard-coded JSM IDs; CareBridge Forge Verification #80 passed.
- PR #43 merged the initial Codespaces-free registration workflow; Verification #81 passed.
- PR #45 merged persistent registration replay protection and a separately dispatched Jira/Confluence development installation workflow; Verification #89 passed. Main documentation refresh Verification #91 also passed.
- PR #40 and PR #44 were closed as superseded. There are no open CareBridge PRs at this checkpoint.
- The manifest still contains the unregistered App ID placeholder. The registration workflow has not been dispatched; deployment and installation are not evidenced.
- The registration workflow uses a persistent repository Actions variable lock and uploads the registered manifest immediately after registration, before strict lint. If the lock exists or a run is uncertain, inspect Developer Console and the prior run; do not retry or clear the lock blindly.
- GitHub environment `carebridge-development` must contain `FORGE_EMAIL` and a Forge-scoped `FORGE_API_TOKEN`. Never share either secret in chat.
- The Jira synthetic request `CR2-1` remains `To Do` and unchanged. It is not a write-test fixture.

### Remaining work
1. Verify the protected GitHub environment secrets exist.
2. Run the registration workflow in `inspect_spaces` mode and inspect Developer Console for an existing CareBridge app.
3. Only if none exists, run `register_once` with the selected Developer Space ID and explicit no-existing-app confirmation. Preserve the persistent lock.
4. Commit the registered manifest artifact; then run development deployment and confirm strict manifest validation and Forge lint.
5. Review scopes and run the development installation workflow for only approved Jira and/or Confluence products.
6. Verify all five Forge surfaces, four Rovo actions, Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`, plus an explicitly approved synthetic JSM create/read-back if needed.
7. Capture five genuine screenshots, publish a public YouTube demo under five minutes, provide judge installation/setup instructions, and complete Devpost.

**No screenshots, video, judge installation link, or Devpost submission are claimed to exist.** The official deadline is December 22, 2026, 12:00 PM Pacific Time (December 23, 2026, 3:00 AM Vietnam time).


## Authoritative submission status — 2026-12-18 (after PR #50)

CareBridge's Codespaces-free release route is now repaired and merged. PR #50 corrected the one-time Forge registration lock: the workflow now claims the fixed repository tag `carebridge-forge-registration-claimed` using `contents: write`, instead of attempting the Actions Variables API with an insufficient `GITHUB_TOKEN`. CareBridge Forge Verification run #93 passed on the PR head; merge commit is `8fd8e551744ea315e2c425cdb37b1c0c70d5a1a2`.

**Still not judge-ready:** the manifest continues to contain `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. No authenticated Forge registration, lint, development deployment, Jira/Confluence installation, live Rovo action acceptance, Custom Entity Store runtime verification, judge installation link, genuine screenshots, public YouTube demo, or Devpost submission is evidenced.

**Next sequence without Codespaces:**
1. Configure/verify `FORGE_EMAIL` and Forge-scoped `FORGE_API_TOKEN` in GitHub environment `carebridge-development`.
2. Dispatch the Forge registration workflow in `inspect_spaces` mode.
3. Inspect Developer Console under the same Atlassian account. Recover an existing CareBridge App ID if one exists; do not register a second app.
4. Only if no app exists, dispatch `register_once` with the exact Developer Space ID and explicit confirmation. Keep the one-time Git tag; never retry an uncertain registration.
5. Download and review the `carebridge-registered-manifest` artifact, commit the real App ID, then run the manual development deployment workflow.
6. Review scopes and run the development installation workflow for Jira and Confluence.
7. Complete live acceptance, capture evidence, publish the under-five-minute YouTube demo, verify the judge installation path, and submit before the deadline.

Existing JSM request `CR2-1` remains a read-only synthetic baseline in `To Do` and must not be modified. Best Agents bonus eligibility is conditional on the installed Rovo agent being visible and tested.

**Official deadline:** December 22, 2026, 12:00 PM Pacific Time.


## Authoritative release checkpoint — 2026-12-18 (after PRs #50 and #51)

PR #50 merged the persistent one-time registration lock using the fixed Git tag `carebridge-forge-registration-claimed` (Verification #93 passed). PR #51 merged the double-confirmed production deployment and judge-sharing workflow (PR verification #94 and main verification #95 passed). PR #41, #42, #43, and #45 are also merged. The Codespaces-free release path is now prepared end-to-end in GitHub Actions, but no authenticated Forge lifecycle has been executed.

**Still not registered or live:** `apps/carebridge-forge/manifest.yml` retains the CareBridge-only App ID placeholder. The registration workflow has not been dispatched; no development or production deployment, installation, Developer Console sharing, judge installation link, live Rovo acceptance, screenshots, video, or Devpost submission is evidenced. The fixed tag lock is created immediately before registration; do not delete it or retry an uncertain registration. The workflow uploads the registered manifest before post-registration lint for recovery.

**Final sequence:** verify `carebridge-development` and `carebridge-production` secrets; inspect Developer Console; register exactly once only if no CareBridge app exists; commit the App ID; deploy and install in development; verify all five Forge surfaces, four Rovo actions, and Custom Entity Store; only then run the explicit production deploy; enable **Sharing** in Developer Console, select Jira and Confluence, and copy the judge installation link. Keep `CR2-1` unchanged.

**Submission strategy:** Apps for Specialized Industries + Best Agents (the manifest contains `rovo:agent` and four actions). Do not claim MCP, Teamwork Graph, or Marketplace bonus eligibility. The demo must be public on YouTube and under five minutes, and the submission must include a working judge installation link and detailed setup instructions.

**Official deadline:** December 22, 2026, 12:00 PM Pacific Time (December 23, 2026, 3:00 AM Vietnam time).


## Release update — 2026-12-18 (PR #55)

- PR #55 merged: development deployment now pins Forge CLI `16.0.0`, matching the registration, development installation, and production deployment workflows. CareBridge Forge Verification run #98 passed on PR head `fae3cd477beb5db776a24ede243e97a34aeaa97b`; merge commit: `d3e6a93a04c52037cc6326655b02babd5f254378`.
- This is a deterministic tooling correction only. It does not establish Forge registration, deployment, installation, production release, or judge access.
- The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. Continue with the protected GitHub Actions registration workflow: inspect Developer Spaces, check Developer Console for an existing CareBridge app, and register exactly once only if none exists. Preserve the fixed registration-lock tag.
- Connected Atlassian read-only verification confirms synthetic JSM issue `CR2-1` remains `To Do`; no JSM write was performed. Keep it unchanged.


## Final execution checkpoint — 2026-12-18 (after PR #56)

PR #55 is merged and pins `@forge/cli@16.0.0` consistently across all CareBridge Forge lifecycle workflows; CareBridge Forge Verification run #98 passed on the PR head. PR #56 refreshes the release checklist and this submission dossier. These changes improve reproducibility and documentation only.

**Submission remains blocked by live release evidence:** no registered CareBridge App ID is committed; no authenticated Forge lint, development deployment, Jira/Confluence installation, live Rovo acceptance, Custom Entity Store TTL/atomic-claim verification, production deployment, Developer Console Sharing, judge installation link, screenshots, public demo, or Devpost submission is evidenced. The manifest placeholder is deliberate until Developer Console identity is checked. The registration workflow must first run in `inspect_spaces` mode; do not register a duplicate or retry an uncertain registration. Preserve the fixed registration-lock tag.

The Vercel daily deployment-quota comments on recent PRs are unrelated to the CareBridge Forge verification workflow. Keep CR2-1 unchanged. Deadline remains December 22, 2026, 12:00 PM Pacific Time.



## Authoritative submission status — 2026-12-22 (live GitHub evidence)

This section supersedes the older 2026-12-16 through 2026-12-18 statements above that the CareBridge Forge App ID was still a placeholder or that development deployment/installation had not occurred.

### Verified release facts

- **Repository main HEAD at review:** `6e0f6c7d947600819c99d1ff95c3b314f6356243`.
- **Registered CareBridge Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`. The current `apps/carebridge-forge/manifest.yml` contains this real ID; it no longer contains the registration placeholder.
- **Privacy minimization:** PR [#27](https://github.com/Zenieverse/Dr.-T/pull/27) is merged. Merge commit: `c32fe3bb18ccde090a99d95673227b54ad6340df`.
- **Development deployment:** [CareBridge Forge Manual Development Deploy run #51047920702](https://github.com/Zenieverse/Dr.-T/actions/runs/51047920702) completed successfully on the reviewed main commit. Its successful steps include credential presence checks (values not printed), typecheck/security tests, Custom UI build, registered App ID validation, backend dependency packaging, Forge authentication, Forge lint, and `forge deploy --environment development`.
- **Development installation:** [CareBridge Forge Development Installation run #51048843130](https://github.com/Zenieverse/Dr.-T/actions/runs/51048843130) completed successfully on the same commit. Its successful steps include registered identity/credential validation, build, manifest validation, Forge lint, and the selected development installation upgrade step.
- **Portal module evidence:** the user supplied the signed-in CR2-4 request panel showing the embedded **CareBridge — Portal Follow-Up Status** app content. The embedded app UUID matches the registered CareBridge App ID above. This supports that the portal module is mounted in that request view; it does not by itself prove all inner interactions.
- **Automated verification:** the latest inspected CareBridge deployment and installation workflows both completed successfully. The repository's dedicated CareBridge verification workflow has also passed on recent main commits (see GitHub Actions history).

### Submission claims and remaining evidence

The app is registered, deployed to Forge development, and the development installation workflow succeeded. Do not describe this as a production deployment or public judge-ready installation.

Still required before a complete judge-ready submission:
1. Finish live acceptance of the installed Jira issue panel, JSM portal panel interactions, Confluence global page/content action, and all four Rovo actions.
2. Verify Custom Entity Store TTL expiry and concurrent atomic `FAIL_IF_EXISTS` behavior against the live Forge runtime.
3. Complete a safe signed-in end-to-end demonstration using synthetic administrative data only. Preserve existing requests CR2-1 through CR2-4; do not use them as write-test fixtures.
4. Capture five genuine screenshots from the running application and publish a public or unlisted YouTube demo under five minutes with English captions.
5. After development acceptance, explicitly authorize and run the guarded production deployment. Then enable Developer Console **Sharing** for Jira and Confluence and verify the generated judge installation link. The production deployment and sharing steps are not evidenced as complete.
6. Paste the real video and judge-installation URLs into Devpost, review the final entry, and submit it.

### Current competition position

- Primary track: **Apps for Specialized Industries**.
- Best Agents: conditional; do not claim eligibility until the production-distributed Rovo agent is visible and its four actions are exercised live.
- Do not claim Best MCP App, Teamwork Graph, or Marketplace-Published App.
- Official deadline recorded for this challenge: **December 22, 2026, 12:00 PM Pacific / December 23, 2026, 03:00 Vietnam time**.

No screenshots, video URL, judge installation URL, or Devpost submission receipt are claimed in this update. No production deployment is claimed or performed by this documentation update.
