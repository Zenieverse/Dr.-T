# Dr. T — CareBridge Atlassian Forge Setup

Google AI Studio does not provide an authenticated Forge CLI session. **Codespaces is no longer required**: the repository now includes a guarded GitHub Actions registration workflow and a separate development-deployment workflow. A trusted local terminal remains an alternative. Both paths require the Atlassian owner's scoped API token stored as GitHub environment secrets; never paste it into chat or commit it.

## No-Codespaces path (recommended when Codespaces credits are exhausted)

Workflow: `.github/workflows/carebridge-forge-register.yml`

1. In GitHub, open **Actions → CareBridge Forge Registration — No Codespaces Required → Run workflow** on `main`.
2. Select `inspect_spaces`. The workflow authenticates using `FORGE_EMAIL` and `FORGE_API_TOKEN` in GitHub environment `carebridge-development`, then lists Developer Spaces. It does not register or deploy anything.
3. Separately inspect the Atlassian Developer Console under the same account. If CareBridge already exists, recover its exact App ID and do not register again. Never use HatBridge's App ID.
4. Only if no CareBridge app exists, run the workflow again with `register_once`, provide a Developer Space ID from step 2, and explicitly check `confirm_no_existing_app`. This is a one-time identity operation.
5. The workflow runs locked dependencies, typecheck, tests, UI build, registration, strict manifest validation, and Forge lint. It uploads `carebridge-registered-manifest` as a short-lived artifact; no automatic commit or deployment occurs.
6. Download that artifact, commit the registered `apps/carebridge-forge/manifest.yml` to `main` (or ask the repository agent to commit the exact App ID), then run **CareBridge Forge Manual Development Deploy** with its development confirmation enabled.
7. Review requested scopes, then use **Repository → Actions → CareBridge Forge Development Installation → Run workflow**. Set `confirm_scope_review=true` and select only the Jira and/or Confluence product(s) approved for development. The workflow installs through the GitHub-hosted runner and prints `forge install list`.

The registration workflow deliberately refuses to register unless the manifest still has the placeholder and the operator confirms that Developer Console has no existing CareBridge app. If the registration outcome is uncertain, stop and inspect Developer Console before retrying.

### Registration replay protection

The registration workflow now creates the fixed Git tag `carebridge-forge-registration-claimed` immediately before calling `forge register`. GitHub rejects a second push of the same tag, so this provides a persistent one-time lock using the workflow's `contents: write` permission without relying on the separate Actions Variables API permission. If a run fails after the tag is created, inspect Developer Console and the workflow log before taking action. Do not delete the tag or retry unless you have confirmed no app was registered and no App ID needs recovery.


### Production release and judge installation link

Development deployment and installation are for acceptance testing only. Codegeist judges need a shareable installation link. Atlassian requires the app to be deployed to the **production** Forge environment before enabling distribution sharing.

1. Finish the live development acceptance tests first; do not skip the five Forge surfaces, four Rovo actions, storage TTL/atomic-claim checks, and synthetic-only safety review.
2. Configure GitHub environment `carebridge-production` with `FORGE_EMAIL` and `FORGE_API_TOKEN`. Keep the values secret; they may be the same Atlassian owner credentials, but store them separately from development.
3. Open **Actions → CareBridge Forge Production Deploy — Explicit Release Gate**. Run only after checking both `confirm_development_acceptance` and `confirm_production_deploy`. The workflow reruns typecheck, all Forge tests, UI build, strict manifest validation, and Forge lint before `forge deploy --environment production`.
4. After successful production deployment, open Atlassian Developer Console → CareBridge → **Distribution** → **Distribution controls → Edit**. Choose **Sharing** (not “Sharing within organization” if judges are outside the owner's organization), select both Jira and Confluence, and save.
5. Copy the generated installation link and include it with the judge setup instructions in Devpost. The site admin installing the link must install both products if both were selected.

The production workflow does not install the app on a site or enable sharing; those are deliberate, separately reviewed steps. Never deploy to production before development acceptance is complete.

### Development installation without a local CLI


**First-install note:** the first Jira/Confluence installation must use plain `forge install` (without `--upgrade`). The CLI documents `--upgrade` as upgrading an *existing* installation; using it for a first install can fail with `INSTALL_TARGET_NOT_FOUND`. The workflow intentionally uses plain install for both selected products. Re-running after the app is already installed is handled by Forge's install flow and scope confirmation.

After the app ID is committed to `main` and the existing **CareBridge Forge Manual Development Deploy** workflow succeeds, use `.github/workflows/carebridge-forge-install-dev.yml` from GitHub Actions. It requires an explicit scope-review confirmation and separate Jira/Confluence selections, uses the `carebridge-development` environment secrets, targets development only, and reports the resulting installation inventory. It does not deploy or touch production.



---

## 1. Prerequisites

- Atlassian Cloud developer site (`https://<your-site>.atlassian.net`) with **Jira Service Management** and **Confluence** enabled (Rovo enabled if testing Rovo Chat).
- Atlassian API token for `@forge/cli` login (`https://id.atlassian.com/manage-profile/security/api-tokens`).
- GitHub repository (`Zenieverse/Dr.-T`); use the GitHub Actions workflows for a Codespaces-free route, or a trusted local terminal if preferred.

---

## 2. Synchronize `Zenieverse/Dr.-T` to GitHub (If Not Yet Synced)

Because this AI Studio workspace has no `.git` metadata or `gh` CLI credentials attached, use the GitHub Actions workflows for the release lifecycle or a trusted local clone for source changes (never force-push and never include `.env` or secret files):

```bash
git status
git diff --stat
# Stage CareBridge implementation, rules, tests, Forge app, and docs selectively
git add \
  src/components/carebridge/ \
  src/server/carebridge*.ts \
  src/types/carebridgeTypes.ts \
  src/utils/carebridgePhiGuard.ts \
  src/App.tsx \
  src/components/layout/Navbar.tsx \
  server.impl.ts \
  package.json \
  firebase-blueprint.json \
  firestore.rules \
  scripts/test-carebridge.ts \
  scripts/test-firestore-security-rules.ts \
  apps/carebridge-forge/ \
  docs/CAREBRIDGE_*.md

git status
git commit -m "Release harden Dr. T CareBridge JSM follow-up, Firestore rules, and Forge package"
git push origin HEAD
```

---

## 3. Register & Deploy CareBridge Forge (Distinct App ID)

**Never reuse HatBridge's Forge App ID. Never run `forge register` twice for an already-registered CareBridge app.** Atlassian documents that each repeated registration creates a new App ID and disconnects the previous app ID from its environments, stored variables, provider client secrets, and storage. Treat registration as a one-time identity operation.

CareBridge lives in `apps/carebridge-forge/` and currently has the explicit placeholder `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`; HatBridge is separate in `apps/hatbridge-forge/`.

### 3.1 Prepare an authenticated Forge CLI session (optional local path)

Use Node.js 22 and install the latest stable Forge CLI using Atlassian's official installation instructions:

```bash
node --version
npm install -g @forge/cli@16.0.0
forge --version
```

Create an Atlassian **API token with scopes**, selecting Forge in the token-creation flow. Run `forge login` and enter the Atlassian account email and scoped token only at the CLI's secure prompts. Do not paste tokens into chat, commit them, put them in shell command arguments, or add them to repository files.

```bash
forge login
forge whoami
```

### 3.2 Check registration before changing the manifest

1. Open the Atlassian Developer Console while signed in to the same Atlassian account.
2. Check whether a CareBridge app already exists under that account. If one exists, recover its existing App ID and place that exact ID in this manifest; **do not register another app**.
3. Compare the CareBridge App ID against HatBridge's App ID. They must be different.
4. Only if no CareBridge app exists and this manifest still contains the CareBridge placeholder, run the registration command exactly once from the CareBridge Forge app directory.

```bash
cd apps/carebridge-forge
# Run this ONLY after confirming in Developer Console that no CareBridge app exists.
# This command writes the newly assigned App ID into this app's manifest.
forge register
```

Immediately inspect `manifest.yml` and confirm `app.id` is a real Forge ARI, not a placeholder and not HatBridge's ID. Preserve the resulting App ID in the repository. If registration reports an error or the result is uncertain, stop and inspect Developer Console before retrying.

### 3.3 Deterministic build, lint, deploy and install

The repository includes `package-lock.json`; use `npm ci` for a reproducible dependency install.

```bash
cd apps/carebridge-forge
npm ci
npm run build:ui
npm run typecheck
npm run validate:manifest
forge lint
```

Do not deploy if any validation fails or if the manifest still contains a placeholder. After all checks pass:

```bash
forge deploy -e development
forge install --product jira -e development --site zenieverse.atlassian.net
forge install --product confluence -e development --site zenieverse.atlassian.net
```

Installation may require Atlassian admin approval and requested scopes. Confirm the exact target site and environment before accepting. Do not install to production or grant broader permissions as a workaround.

To enable Atlassian Rovo testing, ensure `https://zenieverse.atlassian.net` has Rovo activated and verify the `CareBridge Care Navigator` agent (`carebridge-navigator`) appears in Rovo Chat.

---

## 4. Server-Side Live API Bridge for Dr. T Web App

When running the Dr. T Express backend with direct Atlassian REST integration for the CareBridge web tab (`?tab=carebridge`), configure **server-side** environment variables (never in client `VITE_*` vars):

```env
ATLASSIAN_SITE_URL=https://zenieverse.atlassian.net
ATLASSIAN_EMAIL=your-atlassian-account-email@example.com
ATLASSIAN_API_TOKEN=your-server-side-atlassian-api-token
CAREBRIDGE_DEFAULT_SERVICE_DESK_ID=2
CAREBRIDGE_DEFAULT_REQUEST_TYPE_ID=5
```

Verify configuration health cleanly via `GET /api/carebridge/status` and read-only JSM connectivity via `GET /api/carebridge/atlassian/verify`. Follow-up endpoints (`/api/carebridge/consent/followup`, `/api/carebridge/followup/*`, `/api/carebridge/followup/audit`) additionally require a verified Firebase Auth Bearer ID token and explicit per-user **Jira Service Management Follow-Up Consent** (`cb-jsm-followup-v1`).

---

## 5. Firestore Rules Deployment Status

CareBridge adds owner-isolated collections (`carebridge_tasks`, `carebridge_briefs`, `carebridge_consents`, `carebridge_integrations`, `carebridge_audit_logs`) to `firestore.rules` and `firebase-blueprint.json` (including `allow get` + `allow list` owner checks on consents/integrations, `consentPolicyVersion`, `followUpConsentExpiresAt`, `followUpConsentWithdrawnAt`, `requestKey`, `operationType`, `policyVersion`, and `correlationId`).

- **Confirmed Firebase Project:** `gen-lang-client-0611153209` (`firestoreDatabaseId: ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2`)
- **Deployment Executed:** `deploy_firebase` completed (`Firestore rules deploy completed`), followed by passing `npx tsx scripts/test-firestore-security-rules.ts` (`33 PASSED, 0 FAILED`).

To re-deploy manually from a local or Codespaces Firebase CLI session:

```bash
firebase deploy --only firestore:rules --project gen-lang-client-0611153209
```



## Current Forge Release Handoff — 2026-12-18

The repository baseline includes merged CareBridge PRs #14, #15, #16, #17, #20, #21, and #22. PR #17 corrected the manifest app ID matcher; PR #20 consolidated release documentation; PR #21 aligned the README and release handoff; PR #22 added server-side task priority/date validation and removed the raw account ID from the UI. PRs #18 and #19 were closed as superseded. PR #23 adds email-address data minimization; CareBridge Forge Verification run #43 passed, with review pending at this refresh.

The Forge app is **not registered, deployed, or installed**. The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. Do not infer registration from the passing CI structural validator. Before running `forge register`, inspect the signed-in Atlassian Developer Console for an existing CareBridge app and recover its App ID if present. Repeated registration can create a new app identity and disconnect existing environments, variables, provider secrets, and storage. Never reuse HatBridge's App ID.

Use the Codespaces-free GitHub Actions registration, deployment, and installation workflows described above, or use a trusted local clone with Node.js 22 and an authenticated Forge CLI session. From `apps/carebridge-forge/`, run `npm ci`, `npm run build:ui`, `npm run typecheck`, `npm run validate:manifest`, and authenticated `forge lint` before any development deployment. Follow Section 3 and the app README for the guarded registration/deploy/install sequence. The AI Studio Build sandbox does not provide the authenticated Forge CLI session required for these operations.

After development installation, complete live Custom Entity Store TTL/`FAIL_IF_EXISTS` checks, read-only Rovo acceptance, and one explicitly approved synthetic JSM create/read-back test. Preserve CR2-1 and all existing JSM records unchanged. Capture signed-in browser screenshots and a public demo under five minutes; submit only after a working judge installation path is available.

Production Dr. T web build remains blocked until approved non-development Firebase configuration is provided. Do not substitute the development Firebase project or bypass the fail-closed production configuration validator.


## Latest engineering update — 2026-12-17

PR #22, #23, and #24 are merged. PR #24 merge commit: `8272b38c49a12a0733c43cb892f1b7cff6eef67a`. CareBridge Forge Verification run #51 passed on the merge commit. The release checklist and Devpost dossier were refreshed, and the [Google AI Studio final acceptance prompt](CAREBRIDGE_AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md) now provides the full repository audit, testing, product acceptance, evidence, and submission workflow.

**Unchanged external gate:** CareBridge is not confirmed registered, deployed, or installed. The manifest placeholder remains intentional until the existing Developer Console identity is recovered or a one-time registration is performed by an authenticated owner. Never invent an App ID, bypass strict manifest validation, or reuse HatBridge identity.


## Final release handoff — 2026-12-18 (after PR #56)

- PR #55 is merged: all four CareBridge Forge lifecycle workflows now use the pinned Forge CLI version `16.0.0`. CareBridge Forge Verification run #98 passed on the PR head. PR #56 refreshed the release checklist and submission dossier.
- This confirms repository/CI readiness only. The manifest remains intentionally unregistered until the authenticated Atlassian Developer Console identity check is completed. No Forge registration, authenticated lint, development deployment, installation, production deployment, sharing, or judge link is evidenced.
- The supported no-Codespaces sequence remains: run the registration workflow in `inspect_spaces` mode; inspect Developer Console for an existing CareBridge app; register once only if none exists; commit the exact registered manifest; deploy and install in development; complete live acceptance; then production deploy and enable Sharing.
- The optional local CLI instructions now pin `@forge/cli@16.0.0` to match CI. Do not use `@latest` for release validation.
- Preserve the fixed tag `carebridge-forge-registration-claimed`; never delete it or retry an uncertain registration. Keep CR2-1 unchanged.

