# Dr. T — CareBridge Atlassian Forge Setup (GitHub Codespaces + iPad Safari)

Because Google AI Studio runs in an iPad-accessible web sandbox without the Atlassian Forge CLI or interactive OAuth login, follow this verified step-by-step workflow in **GitHub Codespaces** (works natively inside iPad Safari) to register, deploy, and install **CareBridge Forge** separately from HatBridge.

---

## 1. Prerequisites

- Atlassian Cloud developer site (`https://<your-site>.atlassian.net`) with **Jira Service Management** and **Confluence** enabled (Rovo enabled if testing Rovo Chat).
- Atlassian API token for `@forge/cli` login (`https://id.atlassian.com/manage-profile/security/api-tokens`).
- GitHub repository (`Zenieverse/Dr.-T`) opened in **GitHub Codespaces** via iPad Safari or desktop browser.

---

## 2. Synchronize `Zenieverse/Dr.-T` to GitHub (If Not Yet Synced)

Because this AI Studio workspace has no `.git` metadata or `gh` CLI credentials attached, push your exported CareBridge changes safely from GitHub Codespaces or your local clone (never force-push and never include `.env` or secret files):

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

### 3.1 Prepare an authenticated Codespace

Use Node.js 22 and install the current Forge CLI (the official CLI documentation lists 16.1.0 as the current performance release on 2026-12-16):

```bash
node --version
npm install -g @forge/cli@latest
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
cd /workspaces/Dr.-T/apps/carebridge-forge
# Run this ONLY after confirming in Developer Console that no CareBridge app exists.
# This command writes the newly assigned App ID into this app's manifest.
forge register
```

Immediately inspect `manifest.yml` and confirm `app.id` is a real Forge ARI, not a placeholder and not HatBridge's ID. Preserve the resulting App ID in the repository. If registration reports an error or the result is uncertain, stop and inspect Developer Console before retrying.

### 3.3 Deterministic build, lint, deploy and install

The repository includes `package-lock.json`; use `npm ci` for a reproducible dependency install.

```bash
cd /workspaces/Dr.-T/apps/carebridge-forge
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



## Post-Merge Codespaces Handoff — 2026-11-26

The Google AI Studio Build runtime used for recent checks is `/app/applet`, which has no `.git` directory and no `@forge/cli`. Do not attempt Git pushes or Forge lifecycle commands from that container.

The verified remote baseline is `main` at `f5c8f132f411aa38800bab6cd549a0d247c7da03` (PR #5 + PR #6 merged). Official `@forge/cli@16.0.0` validation required the 25-character agent name `CareBridge Care Navigator`, four function keys no longer than 23 characters, and the supported install flag `--product jira`.

The seven-file schema/doc patch is prepared for branch `chore/carebridge-forge-schema-fixes`. Review and push it as a focused PR. After merge, authenticate with `forge login`, inspect registrations/installations, register CareBridge only if needed, preserve HatBridge's app ID, validate, lint, deploy to development and install with `--product jira` and `--product confluence`.

Do not claim the patch is pushed or merged until GitHub confirms it.

Production build is blocked until the deployment platform provides explicit `VITE_RUNTIME_ENV=production` and approved non-development `VITE_FIREBASE_PROJECT_ID`, `VITE_FIRESTORE_DATABASE_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, and `VITE_FIREBASE_MESSAGING_SENDER_ID`. Never use the development Firestore database as production configuration or bypass the fail-closed validator.

The server status field `githubTokenConfigured` is a boolean readiness indicator only. The real `GITHUB_TOKEN`, if used, must be injected through the server runtime's supported secret mechanism; a readiness flag alone does not establish that authenticated GitHub operations have been tested.
