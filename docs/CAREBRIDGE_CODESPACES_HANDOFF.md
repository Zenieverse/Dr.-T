# CareBridge — Historical Codespaces Release Handoff

> **Superseded on 2026-12-18:** Codespaces is no longer required. Use [the current Forge setup guide](CAREBRIDGE_FORGE_SETUP.md) and [the current Codespaces-free Forge setup instructions](CAREBRIDGE_FORGE_SETUP.md). The current path uses guarded GitHub Actions workflows for one-time registration, development deployment, and Jira/Confluence installation. This historical handoff is retained only for reference; do not follow its Codespaces-only steps.


This checklist completes the remaining **interactive Atlassian Forge release steps** for Dr. T — CareBridge. It is intentionally separate from the Dr. T web deployment and from HatBridge.

## Current repository baseline

- Repository: https://github.com/Zenieverse/Dr.-T
- Base branch: `main`
- Latest known merged baseline when this handoff was prepared: `b8581b4fa8b29cbdc488e8736afcca6da0fee929` (PR #8).
- PR #8 adds GitHub Actions verification for the CareBridge Forge package. Its successful CI run does **not** register, deploy, or install a Forge app.
- CareBridge manifest: `apps/carebridge-forge/manifest.yml`
- CareBridge app ID is still a placeholder until Forge registration is completed.
- HatBridge has its own manifest and app ID. **Never copy, replace, or reuse the HatBridge app ID.**

Before running commands, sync and inspect the actual branch state:

```bash
git status --short
git fetch origin
git switch main
git pull --ff-only origin main
git rev-parse HEAD
git status --short
```

If the working tree is not clean, stop and inspect the changes. Do not discard or overwrite unrelated work.

## 1. Open Codespaces from iPad Safari

1. Open https://github.com/Zenieverse/Dr.-T
2. Select **Code → Codespaces**.
3. Create a Codespace from the current `main` branch (or open the existing one).
4. In the terminal, run the sync commands above.

## 2. Authenticate and inspect Forge before registering anything

From the repository root:

```bash
node --version
npm --version
npm install --global @forge/cli@16.0.0
forge --version
forge login
forge whoami
forge install list
```

Use the interactive browser login. Do not paste API tokens into source files, terminal command history, chat, or screenshots.

**Registration safety gate:** inspect the output of `forge install list` and the Atlassian developer console for an existing CareBridge app first. If a CareBridge app already exists, recover and use its existing app ID. Only if no CareBridge registration exists, run the following from the CareBridge app directory:

```bash
cd apps/carebridge-forge
forge register
```

Follow the CLI prompts to register a distinct app named for CareBridge. Do not register a duplicate if an app already exists. After registration, inspect `manifest.yml` and confirm `app.id` is a real CareBridge app ID and is **not** the HatBridge ID.

## 3. Validate the package

From `apps/carebridge-forge`:

```bash
npm ci
npm run build:ui
npm run typecheck
npm run validate:manifest
forge lint
```

Stop and fix any errors before deployment. Do not bypass lint or weaken validation to force a pass.

## 4. Deploy and install to development only

Only after registration and validation succeed:

```bash
forge deploy -e development
forge install --product jira -e development --site zenieverse.atlassian.net
forge install --product confluence -e development --site zenieverse.atlassian.net
forge install list
```

The app targets Jira/Jira Service Management and Confluence modules. Do not substitute an unsupported `jira-servicedesk` product flag. Confirm the installed products and environment in the final `forge install list` output.

## 5. Verify the actual experience

After installation, open the Atlassian site and verify each surface that is available to the account:

- Jira global page: CareBridge Navigator.
- Jira issue panel.
- JSM portal request detail panel (test only with the existing approved synthetic request `CR2-1`).
- Confluence global page and content action.
- Rovo Chat agent: `CareBridge Care Navigator` (`carebridge-navigator`), including all four declared read-only actions.

Record actual outcomes, timestamps, app version/deployment ID, environment, and screenshots with tokens, email addresses, customer identifiers, and private data excluded.

**Do not create, edit, transition, comment on, or delete JSM tickets during verification.** Preserve the approved synthetic request `CR2-1` unchanged (expected current status: `To Do`). Do not use real patient data.

## 6. What remains separate from Forge

Forge deployment does not prove that the Dr. T web application is deployed or that its production Firebase configuration is correct. The production web build remains blocked until the deployment environment supplies approved production values:

- `VITE_RUNTIME_ENV=production`
- `VITE_FIREBASE_PROJECT_ID` (non-development project)
- `VITE_FIRESTORE_DATABASE_ID` (non-development database)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`

Do not use the development Firestore database as production configuration or bypass the fail-closed production validator.

The signed-in Firebase browser walkthrough also requires an interactive authenticated browser session. Automated tests and unauthenticated HTTP probes are not substitutes for that walkthrough.

## 7. Report release status accurately

Use separate statuses:

| Capability | Mark complete only when |
|---|---|
| Source merged | GitHub shows the PR merged into `main` |
| CI tested | Required workflow runs pass on the merged commit |
| Forge registered | CLI/developer console confirms a real CareBridge app ID |
| Forge deployed | `forge deploy` reports success for the target environment |
| Forge installed | `forge install list` confirms Jira and Confluence installations |
| Rovo verified | Agent appears and each action is exercised with authorized test data |
| Web production built | Production build succeeds with approved production environment values |
| Signed-in browser tested | Full authenticated user journey is completed |

Never describe a feature as connected, deployed, installed, or verified solely because its source code or manifest exists.


## Latest verified handoff — 2026-12-17 (after PR #29)

**GitHub baseline:** `main` at `5ef83de068013b0aae458b99fcd93e164229135a`.

**Closed engineering blocker:** PR #29 merged the Jira list-summary privacy bypass fix. CareBridge Forge Verification run #57 passed on the exact merge commit. The run completed dependency install, TypeScript typecheck, backend build + approval/security tests, Custom UI bundle build, manifest structural/registration-gate validation, Rovo agent/function-key limits, and explanatory registration-gate checks.

**Still blocked by authenticated Atlassian owner action:** `apps/carebridge-forge/manifest.yml` still has the intentional placeholder `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. CI's registration-gate check is not app registration. In an authenticated Codespace:
1. Run `forge login`, then `forge whoami`.
2. Inspect the Atlassian Developer Console and `forge install list` for an existing CareBridge registration. Recover that exact App ID if found. Compare it against HatBridge's ID; never reuse it.
3. Only if no CareBridge app exists, run `forge register` once from `apps/carebridge-forge/`.
4. Verify the real CareBridge ARI is written to the manifest, then run `npm ci`, `npm run build:ui`, `npm run typecheck`, `npm run validate:manifest`, and authenticated `forge lint`.
5. Only after all checks pass, run `forge deploy -e development`, install for Jira and Confluence on `zenieverse.atlassian.net`, and confirm both installations using `forge install list`.

Then exercise the five manifest surfaces and four Rovo actions using authorized synthetic data. Keep JSM request `CR2-1` unchanged. Capture real screenshots and a demo under five minutes; complete Devpost submission before December 22, 2026, 12:00 PM Pacific Time. No live installation, Rovo availability, screenshots, video, or submission is claimed by this repository handoff.


## Latest verified checkpoint — 2026-12-17 (PR #30 / run #59)

- PR #30 is merged to `main` at `862bdee208699489e8596363b5cd4e50e70093ae`.
- CareBridge Forge Verification run #59 passed on that exact commit. All named steps passed: Node setup, locked dependencies, TypeScript, backend + approval/security tests, Custom UI build, manifest structural/registration-gate validation, Rovo limits, and gate explanation.
- The connected Atlassian site is accessible. Read-only retrieval confirms synthetic test request `CR2-1` exists in project `CR2` and remains `To Do`; it was not modified.
- The manifest still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`. CI's expected registration-gate success does not register or deploy the app.

**Next actions in authenticated Codespaces:**
1. `cd apps/carebridge-forge && forge login && forge whoami`.
2. Inspect the Atlassian Developer Console and `forge install list` for an existing CareBridge app. Recover the exact existing App ID if found; compare it with HatBridge and never reuse HatBridge's identity.
3. Only if no CareBridge app exists, run `forge register` exactly once.
4. Run `npm ci`, `npm run build:ui`, `npm run typecheck`, `npm run validate:manifest`, and `forge lint`.
5. If all checks pass, `forge deploy -e development`, install for Jira and Confluence on `zenieverse.atlassian.net`, and verify with `forge install list`.
6. Test the five declared surfaces and four Rovo actions using authorized synthetic data. Preserve `CR2-1` unchanged.
7. Capture real screenshots and a public demo under five minutes; submit before December 22, 2026, 12:00 PM Pacific Time.

No Forge registration, deployment, installation, live Rovo availability, screenshots, video, or submission is claimed by this handoff.


## Optional GitHub Actions development deployment (added 2026-12-17)

The repository includes `.github/workflows/carebridge-forge-deploy-dev.yml`, a manual-only development deploy path. The workflow prints the exact Jira and Confluence installation commands after a successful development deployment; it does not execute those installs. Configure GitHub Actions environment `carebridge-development` with secrets `FORGE_EMAIL` and `FORGE_API_TOKEN` (Atlassian email and scoped API token). Never paste or commit these values.

Preconditions:
- An authorized owner has verified whether a CareBridge app already exists in Developer Console and recovered its App ID, or registered it once if absent.
- The real App ID is committed in `apps/carebridge-forge/manifest.yml`; strict `npm run validate:manifest` must pass.
- Workflow dispatch is manually confirmed for development only.

The workflow installs locked dependencies, runs typecheck and approval/security tests, builds the Custom UI, validates the registered manifest, authenticates Forge CLI, runs `forge lint`, and deploys only to the development environment. It does not auto-install on Jira or Confluence. Review requested scopes and perform installation explicitly as an authorized site admin after the development deployment succeeds.


## Latest verified checkpoint — 2026-12-18 (PR #33 / CareBridge CI #63)

- PR #33 merged into main at c1c8b5ef9ba5e75259bdee6ce72cefd54384ee38.
- CareBridge Forge Verification run #63 passed on that exact merge commit. Locked dependency install, TypeScript, backend build and approval/security tests, Custom UI build, manifest structural/registration-gate validation, and Rovo limit checks all passed.
- Combined approval + Rovo tests: 19 passed, 0 failed. Coverage includes all four Rovo actions, source provenance, missing/unavailable data, task filtering, four-bucket handoff, non-diagnostic notices, and no automatic JSM creation.
- The manifest still contains REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID. CI does not register, deploy, or install Forge.

**Next:** In authenticated Codespaces, run forge login and forge whoami; inspect Developer Console and forge install list for an existing CareBridge ID; recover it or register exactly once only if absent; never reuse HatBridge's ID. Then run npm ci, typecheck, test:approval, build:ui, validate:manifest, and authenticated forge lint. Deploy to development only; have the site admin review scopes and explicitly install Jira and Confluence. Verify five surfaces, four Rovo actions, and Custom Entity Store TTL/FAIL_IF_EXISTS using synthetic data. Preserve CR2-1 unchanged. Capture five genuine screenshots, a public YouTube demo under five minutes, test the judge install path, and submit by Dec 22 2026 12:00 PM Pacific (Dec 23 3:00 AM Vietnam).

**Still outstanding:** Forge registration, lint, deployment, installation, live Rovo/storage acceptance, approved production Firebase configuration, signed-in browser acceptance, screenshots, video, judge installation link, and Devpost submission. Do not claim Best Agents eligibility until installed Rovo is visible and tested.
