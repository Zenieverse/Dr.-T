# CareBridge — Codespaces-Free Forge Release Runbook

**Purpose:** Finish CareBridge's Forge lifecycle without GitHub Codespaces. GitHub-hosted Actions supplies Node.js 22 and the Forge CLI. The only human-only tasks are checking Atlassian Developer Console, adding protected credentials once, confirming the one-time registration decision, reviewing scopes, and exercising the live UI.

**Target site:** `https://zenieverse.atlassian.net`  
**Target environment:** Forge `development` only  
**Repository:** `https://github.com/Zenieverse/Dr.-T`

## 1. One-time credential setup

Open **GitHub → Settings → Environments → carebridge-development** and ensure these environment secrets exist:

- `FORGE_EMAIL`: email address of the Atlassian account that owns the target Developer Space.
- `FORGE_API_TOKEN`: Atlassian API scoped token with the Forge app selected.

If the existing `carebridge-forge-deploy-dev.yml` workflow already uses these secrets successfully, reuse them. Never paste the token into chat, workflow inputs, source files, or commits.

## 2. Inspect Developer Spaces before registration

Open **GitHub → Actions → CareBridge Forge Registration — No Codespaces Required** and run it on `main` with:

- `operation = inspect_spaces`
- Leave `confirm_no_existing_app = false`.
- No Developer Space ID is needed.

The inspection run authenticates to Forge using the protected secrets and runs `forge developer-spaces list`. It does **not** register an app or change the manifest.

Then open the [Atlassian Developer Console](https://developer.atlassian.com/console/myapps/) and inspect every Developer Space available to the same Atlassian account:

1. Search for an existing CareBridge / Dr. T CareBridge app.
2. If one exists, recover its exact Forge App ID (ARI). Do **not** run registration. Compare the ID with HatBridge's app ID; the two must remain distinct. Put the recovered CareBridge ID into `apps/carebridge-forge/manifest.yml` through a reviewed GitHub commit/PR.
3. Only if no CareBridge app exists, copy the exact Developer Space ID from the inspection output and continue below.

**Never treat a placeholder in the repository as proof that no Forge app exists.** The Developer Console is authoritative. Running `forge register` again creates a new app identity and can disconnect the previous app from its environments and storage.

## 3. Register exactly once (only when no app exists)

Open **GitHub → Actions → CareBridge Forge Registration — No Codespaces Required → Run workflow**:

- `operation = register_once`
- `developer_space_id`: exact ID from the inspection run.
- `app_name = CareBridge Navigator` (or the agreed app name).
- `confirm_no_existing_app = true` only after checking Developer Console.

The workflow:
1. Checks the CareBridge placeholder and protected credentials.
2. Runs locked dependency installation, typecheck, approval/security tests, and the Custom UI build.
3. Creates the persistent repository tag `carebridge-forge-registration-claimed` **before** calling Forge registration. GitHub rejects a second push of this fixed tag, so it is a fail-closed one-time lock and does not depend on the Actions Variables API.
4. Calls `forge register` once, using the exact Developer Space ID.
5. Runs strict manifest validation and `forge lint`.
6. Uploads the generated `manifest.yml` as artifact `carebridge-registered-manifest`.

After a successful run, download that artifact and review the App ID. Commit the registered manifest to `main` via a normal reviewed PR. Keep the tag `carebridge-forge-registration-claimed`; do not delete it to retry. If any step fails after the tag is created, inspect the Developer Console and workflow logs before doing anything else. Registration may have succeeded even if a later validation step failed.

If the Developer Console already contained a CareBridge app, do not dispatch `register_once`; use the recovered existing ID instead.

## 4. Deploy to development

After the registered App ID is committed to `main`, open **GitHub → Actions → CareBridge Forge Manual Development Deploy** and manually dispatch it with `confirm_development_deploy = true`.

That workflow performs `npm ci`, TypeScript/security tests, Custom UI build, strict manifest validation, Forge authentication, Forge lint, and `forge deploy --environment development`. It does not install the app.

Do not deploy while the manifest contains the placeholder or if any check fails.

## 5. Install Jira and Confluence development modules

Review the exact scopes in `apps/carebridge-forge/manifest.yml` and confirm that the site admin authorizes them.

Then manually dispatch **GitHub → Actions → CareBridge Forge Development Installation**:

- `confirm_scope_review = true`
- `install_jira = true` to install/upgrade Jira development.
- `install_confluence = true` to install/upgrade Confluence development.

Select only the approved products. The workflow uses `--confirm-scopes` only after the explicit scope-review confirmation and reports `forge install list --environment development --json`. It never targets production.

## 6. Live acceptance and evidence

Use authorized synthetic data only. Preserve existing JSM request `CR2-1` unchanged (currently verified as `To Do`).

- [ ] Jira global page — CareBridge Navigator.
- [ ] Jira issue panel.
- [ ] JSM portal request detail panel.
- [ ] Confluence global page and content action.
- [ ] Rovo agent `carebridge-navigator` appears in Rovo Chat.
- [ ] Exercise all four Rovo actions and verify source provenance, privacy filtering, and non-diagnostic labels.
- [ ] Verify Forge Custom Entity Store TTL and atomic `FAIL_IF_EXISTS` live.
- [ ] If a write test is required, create one new synthetic JSM request only after separate explicit approval; read it back. Never edit an existing request as a test.
- [ ] Capture five genuine signed-in screenshots with identifiers and secrets excluded.
- [ ] Publish a public or unlisted YouTube demo under five minutes.
- [ ] Test the judge installation path from a clean eligible account.
- [ ] Complete the Devpost submission before the official deadline.

## 7. What remains external

The workflow cannot inspect the signed-in Developer Console for the owner, decide whether an existing app is the intended CareBridge identity, approve Atlassian scopes on behalf of a site admin, capture genuine browser evidence, or submit the Devpost entry. Those actions must be performed and evidenced honestly.

The separate production Dr. T web build also remains gated on approved non-development Firebase configuration; this Forge runbook does not change that.

## Official Atlassian references

- [Forge register](https://developer.atlassian.com/platform/forge/cli-reference/register/)
- [Forge login and CI environment variables](https://developer.atlassian.com/platform/forge/cli-reference/login/)
- [Forge install](https://developer.atlassian.com/platform/forge/cli-reference/install/)
- [Forge deploy](https://developer.atlassian.com/platform/forge/cli-reference/deploy/)
