# Dr. T — CareBridge Atlassian Forge App

**Competition:** Codegeist 2026  
**Track:** Apps for Specialized Industries — Healthcare Care-Navigation & Follow-Up Continuity  
**Forge app identity:** Independent from `apps/hatbridge-forge/`. The manifest currently contains the explicit unregistered CareBridge placeholder; no App ID is claimed until recovered or issued by Atlassian.

## Release without GitHub Codespaces

Codespaces is optional. Use the [Codespaces-free Forge release runbook](../../docs/CAREBRIDGE_NO_CODESPACES_RUNBOOK.md) to register (only if no existing app is found), deploy, and install CareBridge through guarded GitHub Actions workflows. The registration workflow requires an explicit no-existing-app confirmation and a persistent one-time lock; deployment and installation remain development-only and require explicit owner confirmation.

## Modules in the manifest

- Jira issue panel and global page
- Jira Service Management portal request detail panel
- Confluence global page and content action
- Rovo agent `carebridge-navigator` with four read-oriented care-navigation actions

These are repository declarations, not proof of registration, deployment, installation, or live availability.

## Declared Atlassian scopes

- `read:jira-work`
- `write:jira-work`
- `read:servicedesk-request`
- `write:servicedesk-request`
- `read:page:confluence`
- `read:confluence-content.summary`
- `read:confluence-space.summary`
- `storage:app`

## Local build and structural validation

Run from this directory with Node.js 22:

```bash
npm ci
npm run build:ui
npm run typecheck
npm run validate:manifest
```

The strict manifest validator intentionally fails while the CareBridge App ID placeholder remains. CI's `--allow-unregistered` mode is structural validation only and is not a deployment gate.

## Guarded registration and development deployment

1. Authenticate to the intended Atlassian account using `forge login`, then verify it with `forge whoami`.
2. Inspect the Atlassian Developer Console for an existing CareBridge app. If one exists, recover and use its existing App ID. Compare it with HatBridge's App ID; never reuse HatBridge's identity.
3. Only if no CareBridge app exists and this manifest still has the placeholder, run `forge register` exactly once from this app directory. Repeated registration can create a new app identity and disconnect previous environments, variables, secrets, and storage.
4. Verify the manifest now contains the correct real CareBridge Forge ARI, then run:

```bash
npm ci
npm run build:ui
npm run typecheck
npm run validate:manifest
forge lint
forge deploy -e development
forge install --product jira -e development --site zenieverse.atlassian.net
forge install --product confluence -e development --site zenieverse.atlassian.net
```

Do not deploy if any validation or lint step fails. Installation may require administrator approval. Confirm the intended site and development environment before accepting scopes.

## Release status — verified 2026-12-17

- PR #29 merged to `main` at `5ef83de068013b0aae458b99fcd93e164229135a`, closing the Jira list-summary privacy bypass.
- CareBridge Forge Verification run #57 passed on that exact merge commit, including TypeScript, backend approval/security tests, Custom UI build, manifest structural/registration-gate validation, and Rovo limits.
- The manifest still contains the intentional CareBridge App ID placeholder. The Forge app is **not yet confirmed registered, deployed, or installed**.
- The next step requires an authenticated owner session in GitHub Codespaces or a trusted local environment: inspect Atlassian Developer Console for an existing CareBridge app; recover its App ID if present, otherwise register exactly once. Then run strict manifest validation, `forge lint`, deploy to development, and install Jira and Confluence.
- After installation, verify the Jira issue panel/global page, JSM portal panel, Confluence global page/content action, and all four Rovo actions with authorized synthetic data. Capture real evidence and submit only after the judge-facing installation path works.

See [the detailed setup guide](../../docs/CAREBRIDGE_FORGE_SETUP.md), [Codespaces release handoff](../../docs/CAREBRIDGE_CODESPACES_HANDOFF.md), and [release checklist](../../docs/CAREBRIDGE_RELEASE_CHECKLIST.md). Never use real patient data in tests or demos. Preserve existing request `CR2-1` unchanged.


As of 2026-12-16, the repository CI and release documentation are merged, but the Forge app remains **unregistered, undeployed, and uninstalled**. Authenticated Forge lifecycle steps, live Custom Entity Store TTL/`FAIL_IF_EXISTS` checks, Rovo acceptance, synthetic JSM write/read-back, judge screenshots, public demo, and Devpost submission remain outstanding.

See [the detailed setup guide](../../docs/CAREBRIDGE_FORGE_SETUP.md) and [release checklist](../../docs/CAREBRIDGE_RELEASE_CHECKLIST.md). Never use real patient data in tests or demos.


## Manual development deployment

A guarded GitHub Actions workflow is available at `.github/workflows/carebridge-forge-deploy-dev.yml`. It runs only by explicit manual dispatch with the confirmation input enabled and deploys to the Forge **development** environment only. It requires GitHub environment `carebridge-development` with secrets `FORGE_EMAIL` and `FORGE_API_TOKEN`; never put credentials in source or workflow inputs.

Before dispatching, an authorized owner must register the CareBridge app exactly once (only if no existing CareBridge app is found) and commit the real App ID to `manifest.yml`. The workflow runs the strict manifest validator, TypeScript/security tests, Custom UI build, Forge authentication and `forge lint` before `forge deploy`. It does not install the app automatically; site admins must review scopes and explicitly install Jira and Confluence after deployment.


## Authoritative release checkpoint — 2026-12-18

This section supersedes older dated status snapshots elsewhere in this README.

- PR #33 merged: c1c8b5ef9ba5e75259bdee6ce72cefd54384ee38; CareBridge Forge Verification #63 passed. Combined approval/security and Rovo suite: 19 passed, 0 failed.
- PR #34 merged: abfa22258cff0c4888d0a95eda22d8087094aef2; documentation and development install handoff refreshed. CareBridge Forge Verification #64 was queued at the last check; inspect its result before claiming this commit's CI is green.
- **Not registered/deployed/installed yet:** manifest.yml still contains REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID. Structural CI is not registration evidence.
- The GitHub Actions development deployment workflow requires GitHub environment carebridge-development with secrets FORGE_EMAIL and FORGE_API_TOKEN. It validates, authenticates, lints, and deploys to development only. It deliberately does not install the app.
- Before registration, use the authenticated Atlassian Developer Console to check whether a CareBridge app already exists. Recover its exact App ID if present; otherwise register exactly once. Never reuse HatBridge's App ID.
- After development deployment, an authorized site admin must review scopes and install Jira and Confluence explicitly. Then verify all five declared surfaces, all four Rovo actions, and actual Forge storage behavior with synthetic data.
- Remaining evidence: genuine signed-in screenshots, a public demo under five minutes, judge installation path, and Devpost submission. Do not claim Rovo/Best Agents eligibility until a judge-eligible account can see and use the installed agent.
- Safety: no real patient data; do not modify existing JSM request CR2-1; do not expose tokens or commit secrets.
