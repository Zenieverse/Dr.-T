# CareBridge — Google AI Studio Final Acceptance & Submission Prompt

**Purpose:** Finish every repository-side validation and judge-facing artifact that can be completed in Google AI Studio Build, without fabricating live Atlassian state or weakening release controls.

**Repository:** https://github.com/Zenieverse/Dr.-T  
**Project:** Dr. T — CareBridge  
**Competition:** Atlassian Codegeist 2026  
**Deadline recorded in the submission dossier:** 22 December 2026, 12:00 PM Pacific Time.

---

## Role

Act as the senior release engineer, QA lead, privacy reviewer, and competition submission producer for CareBridge. Work directly in the existing Dr. T repository. Preserve all existing modules and the independent HatBridge Forge app. Do not start a replacement app or rewrite working modules.

## Verified starting point

- CareBridge PR #22, #23, and #24 are merged to `main`.
- PR #24 merge commit: `8272b38c49a12a0733c43cb892f1b7cff6eef67a`.
- CareBridge Forge Verification run #51 passed on the PR #24 merge commit, including locked dependency install, TypeScript check, backend build/security tests, Custom UI build, manifest structural/registration-gate validation, and Rovo action limits.
- Release checklist update commit: `cc80c70d469329b2b9c9c4413064e90afacd322b`.
- Codegeist submission dossier update commit: `f61730f0b811698df8ad09335cde417c482fae35`.
- Forge manifest intentionally still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. This is a real external release blocker, not a code defect to bypass.
- The Forge app must not be described as registered, deployed, installed, or judge-accessible until those states are verified from an authenticated Atlassian account.
- Do not use real patient data. Use synthetic test data only. Do not modify existing JSM request `CR2-1`.

## Phase A — Repository and code audit

1. Pull the latest `main` from `https://github.com/Zenieverse/Dr.-T`. Confirm the current HEAD before changing anything.
2. Inspect all CareBridge changes merged in PRs #22–24 and the current files under:
   - `apps/carebridge-forge/`
   - `src/components/carebridge/`
   - `src/server/` (CareBridge server services)
   - `docs/CAREBRIDGE_*`
3. Identify concrete defects only. Do not make cosmetic rewrites that create regression risk.
4. Verify account isolation for every Forge resolver and Rovo action. A missing/anonymous principal must fail closed. Do not trust a caller-supplied account ID over Forge's authenticated invocation context.
5. Verify PHI/PII minimization before every outbound JSM write, Confluence search, AI synthesis, audit event, error message, and persisted task field. Confirm the email, SSN, MRN, DOB, diagnosis/lab and non-diagnostic policy tests cover both positive and negative cases.
6. Verify the Rovo agent has exactly the four declared read-oriented actions and that action results distinguish verified source records, user-entered information, unconfirmed AI output, and missing context.
7. Verify approval claims are single-use, expiring, owner-bound, digest-bound and fail closed under concurrent/replayed requests. Confirm human approval is required before any state-changing JSM operation.
8. Check URL construction, CQL escaping, issue/page ID validation, error redaction, audit-log immutability and least-privilege scopes.
9. If a real defect is found, implement the smallest fix, add a regression test, run relevant tests, and create a focused PR. Do not silently change security behavior.

## Phase B — Run the full local validation

From repository root, run the available CareBridge tests and build checks, including:

```bash
npm run test:carebridge
npx tsx scripts/test-firestore-security-rules.ts
npm run test:hatbridge
npx tsx scripts/test-health-alert.ts
npm run test:population-health
npm run test:presage
npm run build:dev
```

From `apps/carebridge-forge/`, run:

```bash
npm ci
npm run build:ui
npm run typecheck
npm run test:approval
npm run validate:manifest
```

The strict manifest validation is expected to stop at the unregistered App ID placeholder until the real CareBridge App ID has been recovered or registered. Do not replace the placeholder with a fake ID. CI structural validation with an explicit unregistered allowance is not proof of deployability.

Report exact command, exit code, test count, and any environment limitation. Never convert a skipped test into a pass.

## Phase C — Google AI Studio app acceptance

1. Open Dr. T's existing CareBridge tab at `?tab=carebridge`. Preserve the current tab architecture and all other Dr. T tabs.
2. Test the CareBridge workspace at iPad and desktop widths. Verify keyboard access, clear loading/empty/error states, readable labels, and usable touch targets.
3. Verify the non-diagnostic boundary is prominent and no UI wording implies diagnosis, triage, treatment or prescription.
4. Verify Care Coordination rejects synthetic sensitive identifiers locally and server-side before submission. Use examples such as `MRN: SYNTHETIC-99812` and `person@example.invalid`; never use real identifiers.
5. Verify clean administrative text can pass, with the user able to inspect the exact outbound payload before any write.
6. Verify default-off, expiring, revocable follow-up consent. Revoking consent must immediately block subsequent follow-up reads and writes.
7. Verify the four-bucket Care Re-entry Brief and provenance labels. Missing records must be shown as missing, never invented.
8. Verify read-only JSM status and Confluence source retrieval only when the signed-in account has permission. If credentials or authorization are absent, show a truthful disconnected/unavailable state.
9. Verify approval preview is single-use and human approval is required before write operations. Test only with a newly created, clearly synthetic test request after explicit owner approval. Do not alter `CR2-1`.
10. Verify audit events contain correlation/policy metadata but no raw PHI, tokens, authorization headers, or personal email addresses.
11. Check browser console and network requests for unhandled errors, leaked credentials, direct client-side Atlassian secrets, and accidental cross-origin redirects.

## Phase D — Forge lifecycle boundary

Google AI Studio is not a substitute for an authenticated Forge CLI and Developer Console session. Do not pretend otherwise.

The following must be completed by the owner in a trusted Codespace or local terminal after inspecting the signed-in Atlassian Developer Console:

1. Recover the existing CareBridge App ID if already registered; otherwise register exactly once. Never reuse HatBridge's App ID.
2. Set the exact App ID in `apps/carebridge-forge/manifest.yml`.
3. Authenticate using `forge login`; verify `forge whoami`.
4. Run `npm ci`, `npm run build:ui`, `npm run typecheck`, `npm run validate:manifest`, and authenticated `forge lint`.
5. Only after all checks pass, run `forge deploy -e development`.
6. Install to Jira and Confluence on the intended development site, with administrator approval and minimum required scopes.
7. Verify Jira issue panel/global page, JSM portal panel, Confluence global page/content action, and Rovo agent visibility.
8. Live-test Custom Entity Store TTL and `FAIL_IF_EXISTS`, including replay/concurrency behavior.
9. Test all four Rovo actions under a least-privilege account and an account without access. Confirm inaccessible records are not disclosed.
10. Run one explicitly approved synthetic JSM create/read-back test and verify it does not alter pre-existing requests.

Do not request, print, commit, or place Atlassian API tokens, Firebase credentials, or other secrets in source code, browser bundles, prompts, screenshots, or chat.

## Phase E — Competition evidence

Produce only genuine evidence from the running build and signed-in Atlassian installation:

- Five screenshots: Care Overview; PHI/data-minimization guard; JSM verified/read-only state and approval preview; 4-bucket re-entry brief; Rovo agent plus consent/audit.
- A public or unlisted YouTube demo under five minutes, target 4:00–4:30.
- Show real connected states only when live requests succeed. Label offline, local, sample, or unavailable states honestly.
- Remove or blur emails, account IDs, tokens, private patient information, and unrelated workspace content.
- Verify the judge installation path works in a separate eligible account or clean browser session.
- Update `docs/CAREBRIDGE_RELEASE_CHECKLIST.md`, `docs/CAREBRIDGE_FORGE_SETUP.md`, `docs/CAREBRIDGE_DEMO_SCRIPT.md`, and `docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md` with evidence-backed status only.
- Keep the Devpost essay concise, outcome-focused and technically precise. Do not claim HIPAA certification, clinical validation, live deployment, Rovo bonus eligibility, or completed submission without evidence.

## Required final report

Return a concise release report with:

1. Current Git commit and changed files.
2. Exact test commands, pass/fail counts and logs or CI links.
3. Security findings and fixes with PR/commit references.
4. Which UI acceptance checks were performed in the real running app.
5. Forge registration/deployment/installation status — explicitly separate verified from blocked.
6. Screenshot/video paths and judge installation URL, if genuinely created and verified.
7. Remaining blockers, named owner, and exact next action for each.
8. A final Go / No-Go recommendation for Devpost submission.

**Absolute rule:** Never fabricate live integrations, test results, screenshots, demo links, deployment, app registration, installation, judge access, or submission status. A truthful No-Go is better than a false launch claim.
