# Dr. T — CareBridge Atlassian Forge App

**Competition:** Codegeist 2026  
**Track:** Apps for Specialized Industries — Healthcare Care-Navigation & Follow-Up Continuity  
**Forge app identity:** Independent from `apps/hatbridge-forge/`. The manifest currently contains the explicit unregistered CareBridge placeholder; no App ID is claimed until recovered or issued by Atlassian.

## Codespaces-free release

Use [the no-Codespaces Forge setup guide](../../docs/CAREBRIDGE_FORGE_SETUP.md). The GitHub Actions registration workflow includes Developer Space inspection and a persistent one-time registration lock. It uploads the manifest artifact immediately after registration, before strict post-registration lint, so a created App ID can still be recovered if lint later fails. After the registered App ID is committed and development deployment succeeds, use **CareBridge Forge Development Installation** to install only the explicitly approved Jira/Confluence development products. After development acceptance, use **CareBridge Forge Production Deploy — Explicit Release Gate** only with both confirmations; then enable **Sharing** in Developer Console and copy the judge installation link.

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
- `search:confluence`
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


## Authoritative release checkpoint — 2026-12-18 (after PR #43)

This checkpoint supersedes earlier dated status snapshots in this document.

### Engineering merged and verified
- PR #41 merged source-availability and Rovo knowledge privacy protections. Its branch tree matched `main`; no duplicate code remained.
- PR #42 merged the partial JSM service-desk resilience fix. Individual request-type lookup failures no longer discard other readable service desks; the UI no longer pre-fills hard-coded desk/type IDs. CareBridge Forge Verification run #80 passed.
- PR #43 merged a no-Codespaces GitHub Actions registration path and setup instructions. CareBridge Forge Verification run #81 passed.
- PR #40 was closed as superseded; its source-availability behavior is already represented by the merged implementation on `main`.
- Both registration and development-deploy workflows now expose `FORGE_EMAIL` and `FORGE_API_TOKEN` at job scope so every Forge CLI step receives the credentials. Secrets must exist in GitHub environment `carebridge-development`; their values must never be placed in source or chat.

### Still NOT registered, deployed, or installed
- `apps/carebridge-forge/manifest.yml` still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`.
- PR/CI success does not register, deploy, install, or prove Rovo visibility.
- The new `.github/workflows/carebridge-forge-register.yml` is merged but has NOT been manually dispatched. Its inspection mode lists Developer Spaces without changing the app. Its registration mode requires explicit confirmation that no CareBridge app already exists, a selected Developer Space ID, and the existing manifest placeholder.
- The registration workflow uploads the registered manifest as an artifact; it deliberately does not commit the new identity or deploy. Commit the reviewed manifest before running the separate development-deploy workflow.

### Exact remaining release sequence
1. Confirm GitHub environment `carebridge-development` contains `FORGE_EMAIL` and a Forge-scoped `FORGE_API_TOKEN`. Do not send either secret in chat.
2. Run **Actions → CareBridge Forge Registration — No Codespaces Required → Run workflow** with `inspect_spaces`.
3. In Atlassian Developer Console, inspect the same account for an existing CareBridge app. If present, recover that exact App ID and do not register. Never reuse HatBridge's ID.
4. Only if none exists, run the registration workflow with `register_once`, the selected Developer Space ID, and `confirm_no_existing_app=true`. Download the registered-manifest artifact and commit the real App ID.
5. Run **CareBridge Forge Manual Development Deploy** with its confirmation enabled. Review all scopes; then an authorized site admin explicitly installs Jira and Confluence.
6. Verify the five declared Forge surfaces and all four Rovo actions. Verify Custom Entity Store TTL and atomic `FAIL_IF_EXISTS` behavior with synthetic data. Run one separately approved synthetic JSM create/read-back only after review. Preserve existing request `CR2-1` unchanged.
7. Capture at least five genuine signed-in screenshots, record a public YouTube demo under five minutes, provide the judge installation link and configuration instructions, and complete the Devpost submission.

**Competition deadline:** December 22, 2026, 12:00 PM Pacific Time (December 23, 2026, 3:00 AM Vietnam time). The official rules require an installable Forge app, judge access/install instructions, a public YouTube demo under five minutes, category/bonus selections, and a complete Devpost form. Do not claim Best Agents eligibility until the installed Rovo agent is visible and its actions are exercised.

**Safety:** synthetic test data only; no real patient data; no credentials in logs/screenshots; do not modify `CR2-1`; do not register more than once.


## Authoritative release checkpoint — 2026-12-18 (after PR #45)

This section supersedes the earlier PR #43-only checkpoint above.

### Merged engineering and verification
- PR #41: source-availability and Rovo knowledge privacy protections merged.
- PR #42: partial JSM request-type failures are isolated per service desk; fabricated fallback desk/type IDs removed. CareBridge Forge Verification #80 passed.
- PR #43: Codespaces-free GitHub Actions registration path merged. CareBridge Forge Verification #81 passed.
- PR #45: persistent fail-closed registration lock and separate Jira/Confluence development installation workflow merged. CareBridge Forge Verification #89 passed.
- PR #40 and PR #44 were closed as superseded; their useful source/release improvements are represented by the merged changes.
- Development deployment and installation workflows use protected `carebridge-development` environment secrets. The install workflow requires explicit scope review and product selection, targets development only, and uses `--upgrade`.

### Still NOT registered, deployed, or installed
- `manifest.yml` still contains `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID`.
- The registration workflow has not been manually dispatched. The persistent repository variable `CAREBRIDGE_REGISTRATION_CLAIMED` is claimed only immediately before registration; if it exists, stop and inspect the prior run and Developer Console before doing anything else.
- PR/CI success does not establish Forge registration, deployment, installation, or Rovo visibility.
- The registration workflow uploads the registered manifest immediately after registration, before strict post-registration lint, so the App ID can be recovered if lint fails. It does not deploy or install.
- The existing Jira request `CR2-1` was read-only checked and remains `To Do`; it must remain unchanged.

### Remaining release sequence
1. Confirm GitHub environment `carebridge-development` contains `FORGE_EMAIL` and a Forge-scoped `FORGE_API_TOKEN`. Do not share either value in chat.
2. Run **Actions → CareBridge Forge Registration — No Codespaces Required** with `inspect_spaces`. Inspect Atlassian Developer Console under the same account for an existing CareBridge app and recover its exact App ID if found.
3. Only if no app exists, run `register_once` with the exact Developer Space ID and `confirm_no_existing_app=true`. The workflow sets a persistent one-time lock before registration. Never retry an uncertain run or clear the lock until Developer Console confirms no app was created. Download the recovery artifact and commit the real App ID.
4. Run **CareBridge Forge Manual Development Deploy** with its explicit development confirmation. Confirm strict manifest validation and Forge lint pass.
5. Review scopes, then run **CareBridge Forge Development Installation** with `confirm_scope_review=true` and only the approved Jira/Confluence selections. Verify the installation inventory.
6. Live-test all five Forge surfaces and all four Rovo actions; verify Custom Entity Store TTL and atomic `FAIL_IF_EXISTS` with synthetic data. Perform one separately approved synthetic JSM create/read-back only if needed. Do not change `CR2-1`.
7. Capture five genuine signed-in screenshots, record a public YouTube demo under five minutes, provide the judge installation link and configuration instructions, and complete Devpost.

**Deadline:** December 22, 2026, 12:00 PM Pacific (December 23, 2026, 3:00 AM Vietnam). The official Codegeist rules require a real installable Forge app, judge access/setup instructions, a public YouTube demo under five minutes, category/bonus selections, and a complete submission. Best Agents eligibility must not be claimed until the installed Rovo agent is visible and exercised.

**Safety:** no real patient data; no credentials in code, logs, or screenshots; no duplicate Forge registration; no modification of `CR2-1`.


## Authoritative release checkpoint — 2026-12-18 (after PR #50 and PR #51)

- PR #41 merged source-availability and Rovo knowledge privacy protections.
- PR #42 merged partial JSM request-type failure isolation and removed hard-coded desk/type IDs; Verification #80 passed.
- PR #43 and PR #45 merged the Codespaces-free registration, development deployment, and scoped Jira/Confluence installation workflows; Verification #81 and #89 passed.
- PR #50 replaced the Actions Variables API lock with a fixed one-time Git tag `carebridge-forge-registration-claimed`, created before `forge register`; Verification #93 passed. Keep the tag; never delete it or retry an uncertain registration.
- PR #51 added a double-confirmed production deployment workflow; PR verification #94 passed and main verification #95 passed.
- PR #40, #44, #48, and #47 were closed as superseded; no open CareBridge PRs remain at this checkpoint.
- The manifest still contains the unregistered CareBridge App ID placeholder. Registration, development deployment, development installation, production deployment, distribution sharing, live Rovo acceptance, screenshots, video, judge link, and Devpost submission are NOT claimed.
- The registration workflow is manual-only. It first lists Developer Spaces; only after a Developer Console check confirming no existing CareBridge app may the owner dispatch `register_once`. The persistent tag is the replay lock. The workflow uploads the registered manifest before strict post-registration lint so the App ID can be recovered if lint fails.
- GitHub environments `carebridge-development` and `carebridge-production` must contain `FORGE_EMAIL` and `FORGE_API_TOKEN`; never share secret values in chat.
- Jira request `CR2-1` was read-only checked and remains `To Do`; do not modify it.

### Remaining release sequence
1. Verify the protected secrets in both GitHub environments.
2. Run registration workflow `inspect_spaces`; inspect Developer Console for an existing CareBridge identity.
3. Only if none exists, run `register_once` with the exact Developer Space ID and explicit confirmation. Keep the fixed tag. Recover the App ID from the artifact and commit the manifest.
4. Run development deployment; confirm strict manifest validation and authenticated Forge lint pass.
5. Review scopes; install Jira and Confluence development modules through the explicit installation workflow.
6. Complete live acceptance of all five Forge surfaces, four Rovo actions, Custom Entity Store TTL and atomic `FAIL_IF_EXISTS`, plus a separately approved synthetic JSM write/read-back only if needed.
7. Only after development acceptance, run the double-confirmed production deployment workflow using `carebridge-production` secrets.
8. In Developer Console Distribution, choose **Sharing** (not organization-only for external judges), select Jira and Confluence, save, and copy the installation link. The judges' site admin must install both products.
9. Capture five genuine screenshots, publish a public YouTube demo under five minutes, provide judge setup instructions, and submit Devpost.

**Deadline:** December 22, 2026, 12:00 PM Pacific (December 23, 2026, 3:00 AM Vietnam). Target category: Apps for Specialized Industries. Target bonus: Best Agents, because the manifest declares `rovo:agent` plus four Rovo actions. Do not claim the bonus until the installed agent is visible and exercised by judges. Best MCP, Teamwork Graph, and Marketplace bonuses are not implemented/claimed.


## Authoritative live release checkpoint — 2026-12-18 (after PR #68/#69 and live JSM acceptance)

This checkpoint supersedes all earlier statements in this README that say the CareBridge app is unregistered, undeployed, or uninstalled.

### Confirmed development lifecycle
- The manifest contains the registered CareBridge App ID: `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`.
- PR #68 fixed the Forge Node 22/CommonJS backend runtime compatibility issue. Verification #118 passed; development deployment workflow #5 completed successfully. The user confirmed the Forge Bridge error no longer appears.
- PR #69 added the explicit upgrade path for existing Jira and Confluence development installations. Verification #119 passed.
- Development installation workflow [run #4](https://github.com/Zenieverse/Dr.-T/actions/runs/50236303770) completed successfully. Its logs confirm manifest validation, Forge lint with no issues, and Jira plus Confluence development installations at `Up-to-date`.
- PR #70 is the live-acceptance evidence PR. Its addendum is [docs/CAREBRIDGE_LIVE_ACCEPTANCE_2026-12-18.md](../../docs/CAREBRIDGE_LIVE_ACCEPTANCE_2026-12-18.md).

### Live acceptance confirmed so far
- Jira global page: user supplied signed-in rendered CareBridge page.
- JSM request: separately approved synthetic administrative request CR2-4 was created and read back with matching summary, request type, description, and To Do status. [Portal request](https://zenieverse.atlassian.net/servicedesk/customer/portal/2/CR2-4) · [Jira issue](https://zenieverse.atlassian.net/browse/CR2-4).
- JSM portal request-detail module: CareBridge — Portal Follow-Up Status is visible in the CR2-4 portal request Apps section. Inner content and interaction remain unverified.
- Jira issue detail: CR2-4 issue view is visible with the expected summary, requester, API origin, administrative description, To Do status, and SLA fields. The CareBridge issue-panel content and interaction remain unverified.

### Remaining acceptance and submission gates
1. Verify the inner JSM portal panel and Jira issue panel render useful content and behave correctly.
2. Verify Confluence global page and Confluence content action.
3. Verify the installed Rovo agent `carebridge-navigator` is visible, then invoke all four declared actions with synthetic, non-clinical prompts and retain truthful outputs.
4. Verify task-ledger save and refresh persistence using a synthetic administrative task.
5. Verify Custom Entity Store TTL expiry and concurrent `FAIL_IF_EXISTS` behavior with isolated synthetic keys; source code and CI tests are not live-runtime proof.
6. Capture five genuine signed-in screenshots, publish a public demo under five minutes, configure Developer Console Sharing and confirm the judge installation path, then complete Devpost.

### Release controls
- Development is deployed and Jira/Confluence are installed. Production has NOT been deployed and remains gated pending separate explicit approval after development acceptance.
- CR2-4 is administrative only and contains no patient or clinical details. Do not modify CR2-1, CR2-2, or CR2-3.
- Do not claim Best Agents eligibility until a judge-eligible account can see and use the installed Rovo agent and its actions.
- Deadline recorded in the submission dossier: December 22, 2026, 12:00 PM Pacific (December 23, 2026, 3:00 AM Vietnam).


## Current authoritative status — 2026-12-18 (after PR #70)

Use [the current release status](../../docs/CAREBRIDGE_RELEASE_STATUS_2026-12-18.md) and [live acceptance evidence](../../docs/CAREBRIDGE_LIVE_ACCEPTANCE_2026-12-18.md) as the source of truth. Earlier dated checkpoints in this README are historical and superseded.

- Development deployment and Jira/Confluence installation are verified; do not describe the app as unregistered, undeployed, or uninstalled.
- PR #70 merged at `e79590b564067ce15c8a8cec8fca0167fb8eda0f`; CareBridge Forge Verification #121 passed on its head commit.
- Jira global page rendering and synthetic JSM request CR2-4 create/read-back are evidenced. Portal module mounting is evidenced, but inner portal and Jira issue-panel functionality remain open.
- Confluence UI/content action, live Rovo visibility and four action invocations, task-ledger persistence, Custom Entity Store TTL and concurrent `FAIL_IF_EXISTS`, judge sharing/link, screenshots, demo, and Devpost remain open.
- Production is not deployed and remains gated by development acceptance and separate explicit approval.
- Preserve CR2-1, CR2-2, and CR2-3; use synthetic administrative text only.

## Authoritative checkpoint — 2026-12-21 (after PR #77)

This checkpoint supersedes the 2026-12-18 status bullets above where they describe current engineering progress. It does not replace the live acceptance evidence or authorize a production deployment.

### Engineering verified
- PR #72 merged source-quality filtering and explicit missing-context reporting; production deploy workflow #6 completed successfully for that release.
- PR #73 added exact saved CareBridge task lookup by task ID to the Rovo follow-up summarization action, including an account-isolation regression test.
- PRs #74–#77 corrected the missing-task read-back assertion. PR #77 merged at `250d9b2a84915219e962085465eec052366d50c4`.
- CareBridge Forge Verification passed on PR #77 and on the merge commit. The final test now compares the complete expected missing-task message exactly; no runtime behavior was changed by PR #77.
- The task identifier (for example, `cb-task-...`) is stored in the user-isolated Forge KVS workspace, not as a Jira issue key. An exact lookup must use the same signed-in user's workspace.

### Still requires live acceptance
- CI proves resolver behavior and account isolation in tests; it does **not** independently prove the specific saved task exists in live Forge KVS or that the installed Rovo action can retrieve it end-to-end.
- In the installed development Rovo agent, invoke the exact-task lookup using the saved task ID and the same signed-in account that created it. Confirm the task details are returned, then test a nonexistent ID and a different user context to confirm safe not-found/isolation behavior. Use synthetic administrative content only.
- Recheck the inner JSM portal and Jira issue panels, Confluence global page/content action, all four Rovo actions, task persistence after refresh, and Custom Entity Store TTL/concurrent `FAIL_IF_EXISTS` behavior as listed in the live acceptance evidence.
- Capture genuine signed-in screenshots, publish the public demo under five minutes, confirm judge-facing Sharing/install access, and complete the Devpost submission.

### Deployment boundary
- The PR #77 change is a test-only correction; it does not require a production redeploy.
- Do not dispatch production deployment until development acceptance is complete and the separate production confirmations are explicitly approved.
- Do not claim judge-ready or Best Agents eligibility until the judge-eligible account can install/see the app and exercise the Rovo agent and actions.

### Current CI follow-up
- CareBridge Forge Verification on merge commit `250d9b2a84915219e962085465eec052366d50c4` succeeded.
- ChatQuest Live CI is a separate repository workflow and is not a CareBridge release gate.


## Authoritative release status — 2026-12-22 (UTC)

This section supersedes all older dated status snapshots above. The registered CareBridge App ID is `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`. CareBridge Forge Verification run #143 passed on commit `1f762436edd1948e0aaa2ccba3cc04a0ca82d25f`. Development deployment run #6 succeeded, and development installation run #5 explicitly set both `INSTALL_JIRA=true` and `INSTALL_CONFLUENCE=true`; the Forge CLI confirmed the development app was current in Jira and Confluence on `zenieverse.atlassian.net`. See [deployment run #6](https://github.com/Zenieverse/Dr.-T/actions/runs/50803694764), [installation run #5](https://github.com/Zenieverse/Dr.-T/actions/runs/50804104826), and [verification run #143](https://github.com/Zenieverse/Dr.-T/actions/runs/50975415928).

**Still not accepted:** live in-product rendering/interaction of the Jira issue panel, JSM portal detail panel, Confluence global page/content action; visible and callable Rovo agent/actions; live Custom Entity Store TTL and atomic `FAIL_IF_EXISTS` behavior; public Developer Console sharing and judge installation link; public demo URL; final Devpost submission. The connected Atlassian account can read CR2-4, but its customer-visible transition metadata is empty. Confluence search found no approved CareBridge follow-up guidance; previously referenced generic Project Management pages are not approved knowledge sources. CR2-1 through CR2-4 were not modified.

**Production gate:** The owner has authorized production deployment after development acceptance. Do not dispatch the production deployment workflow until the live acceptance checks above are evidenced. The production workflow requires both `confirm_development_acceptance=true` and `confirm_production_deploy=true`; the available GitHub connector can inspect but cannot dispatch workflow_dispatch. Production has not been deployed, installed, or shared. Do not claim judge-ready or submission-complete status.
