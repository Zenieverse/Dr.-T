# CareBridge Forge — authoritative release status (2026-12-18)

**This document is the current release source of truth.** Older dated checkpoints in the README and release checklist are historical snapshots and must not be used to describe the current Forge lifecycle.

## Verified engineering and lifecycle

- PR #68 merged the Node 22/CommonJS runtime fix; CareBridge Forge Verification #118 passed and development deployment workflow #5 succeeded.
- PR #69 merged the explicit development installation upgrade path; Verification #119 passed.
- Development installation workflow #4 succeeded. Its logs show manifest validation, Forge lint with no issues, and Jira and Confluence development installations reported as Up-to-date.
- Synthetic JSM request [CR2-4](https://zenieverse.atlassian.net/servicedesk/customer/portal/2/CR2-4) was explicitly approved, created, and read back with matching summary, request type, description, and To Do status. It contains administrative coordination text only.
- User-provided signed-in evidence confirms the Jira global page renders a populated four-bucket Care Re-entry Brief with Jira CR2-1–CR2-4 and four Confluence PM source references (131277, 131264, 131196, 131251). A later user-confirmed synthetic task-ledger check (CB-TASK-TEST-001) remained visible after refresh. This is user-reported persistence evidence, not an independent API/browser read-back. The CR2-4 portal module is mounted and Jira issue detail is visible; inner portal/issue-panel interactions remain open.
- PR #70 merged at `e79590b564067ce15c8a8cec8fca0167fb8eda0f`. Verification #121 passed on head `61355e8d3867361a592c3aae887e67f184365d06`; all ten verification steps completed successfully.

## Live acceptance matrix

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| Jira global page and 4-bucket brief | LIVE RENDERED; SOURCE PROVENANCE VISIBLE | User-provided signed-in content shows Jira and Confluence references; see live acceptance addendum |
| JSM synthetic create/read-back | LIVE VERIFIED | CR2-4 read-back; leave CR2-1, CR2-2, CR2-3 unchanged |
| JSM portal panel | MOUNTED; FUNCTIONALITY OPEN | Inspect inner content and exercise interactions |
| Jira issue panel | OPEN | CR2-4 issue detail visible; app panel content/interaction not demonstrated |
| Confluence retrieval in brief | SOURCES RETURNED | Four PM Confluence source references appear in the signed-in brief; this does not prove the Confluence global page/content-action UI or locate the intended CareBridge checklist |
| Rovo agent visibility and four actions | OPEN | Verify `carebridge-navigator` in Rovo UI; invoke `summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff` using synthetic non-clinical inputs |
| Task-ledger UI/persistence | USER-CONFIRMED PASS (refresh persistence) | CB-TASK-TEST-001 remained visible after refresh per user; independent read-back and duplicate-record inspection remain open |
| Custom Entity Store TTL | OPEN | Verify real expiry with isolated synthetic keys |
| Atomic `FAIL_IF_EXISTS` | OPEN | Verify concurrent claims against isolated synthetic keys |
| Developer Console Sharing / judge install link | OPEN | Configure external judge sharing and verify installation path |
| Five screenshots, demo under five minutes, Devpost | NOT CAPTURED | Capture genuine signed-in evidence, publish demo, finish submission |
| Production deployment | GATED | Development acceptance and separate explicit production approval required |

## Next execution order

1. **Finish live browser acceptance:** Jira issue panel and JSM portal panel inner content/interactions; locate the intended Confluence page (provide exact URL/title/space if it is not discoverable in the connected account), then verify Confluence global page and content action.
2. **Exercise Rovo:** confirm the installed agent is visible and invoke all four actions. Record actual outputs, provenance, and missing-context behavior; do not infer action success from manifest declarations or CI.
3. **Verify persistence and storage semantics:** task-ledger save/refresh/read-back; Custom Entity Store TTL expiry; concurrent `FAIL_IF_EXISTS`. Use isolated synthetic keys and no patient/clinical data.
4. **Prepare judge evidence:** five genuine screenshots with no credentials/account secrets on screen; public demo under five minutes; Developer Console Sharing and working judge installation instructions.
5. **Submit Devpost** only after the installation path and evidence are checked.

## Boundaries

- CareBridge is non-emergency administrative care-navigation only; no diagnosis, triage, prescriptions, or treatment advice.
- Synthetic administrative data only. Do not use patient or clinical information.
- Do not modify CR2-1, CR2-2, or CR2-3.
- No production deployment without a separate explicit approval after development acceptance.
- The connected Confluence search found no matching page in the searched spaces/queries; this is not proof that no such page exists elsewhere in the tenant.
- Deadline recorded in the submission dossier: December 22, 2026, 12:00 PM Pacific (December 23, 2026, 3:00 AM Vietnam).


## Task-ledger persistence — user confirmation (2026-12-18)

- **CB-TASK-TEST-001** — “Verify non-emergency administrative follow-up”; Routine priority; synthetic administrative-only wording.
- The user confirmed the task remained visible after refreshing the signed-in CareBridge page.
- **Status: USER-CONFIRMED PASS** for save persistence across refresh.
- Evidence is user-reported; no screenshot or independent browser/API read-back was supplied. Do not label this an automated or independently reproduced test.
- The user-provided excerpt repeats the task text. This alone does not prove duplicate stored records; inspect the actual task list before diagnosing or modifying records.

Updated acceptance matrix row: **Task-ledger UI/persistence | USER-CONFIRMED PASS (refresh persistence) | CB-TASK-TEST-001; screenshot/independent read-back and duplicate-display inspection remain desirable evidence.**


## Follow-up verification detail — CB-TASK-TEST-001

- Exact task title: **Verify non-emergency administrative follow-up**; description is synthetic administrative-only coordination; priority Routine.
- User reports the task remained visible after refresh. Status remains **Open**; completion is not evidenced. Due date was unspecified.
- The user-described assignee is **Care Navigation Coordinator**, but no live task-record read-back was supplied to independently verify the persisted assignee.
- Source inspection confirms `CareBridgeTask` has a `responsibleAssignee` field, and the coordination form defaults that field to `Care Navigation Coordinator`. The task list renders the assignee and due date. This is implementation evidence, not proof of the specific live record's field values.
- Jira JQL searches for the exact test ID and task title returned no matching Jira issues. The task ledger is separate from Jira, so this does not establish that the native CareBridge task is absent.
- No evidence currently establishes duplicate task records. Do not delete or alter any record without inspecting the live task list first.


## CareBridge Forge Verification restoration & local QA run — 2026-12-22 (UTC)

- **Observed `origin/main` HEAD:** `2be2c7d2d2b134bcc5eca5293869873fa06af5c6` (PR #79 merged `2026-12-21T13:05:14Z`, `docs/carebridge-demo-runbook`).
- **Existing workflow status on GitHub:** `.github/workflows/carebridge-forge.yml` (`CareBridge Forge Verification`, ID `431506181`) is **active** — it was not missing or disabled. Latest CareBridge Forge Verification run on `main`: **#142** (`https://github.com/Zenieverse/Dr.-T/actions/runs/50763058466`, `eafe6dc344`, `completed/success`, `2026-12-21T08:45:42Z`). Subsequent `workflow_dispatch` runs on `eafe6dc344` also succeeded: Manual Development Deploy (`https://github.com/Zenieverse/Dr.-T/actions/runs/50803694764`, `2026-12-21T12:45:57Z`) and Development Installation (`https://github.com/Zenieverse/Dr.-T/actions/runs/50804104826`, `2026-12-21T12:48:25Z`). On `2be2c7d2d2` (PR #79, docs-only), only `ChatQuest Live CI` (`50806996301`) ran.
- **Branch / PR URL / new commit SHA / new CI run URL:** **BLOCKED / NOT CREATED FROM THIS SANDBOX.** The workspace has no `.git` directory or `gh` CLI, and the sandbox `GITHUB_TOKEN` returns HTTP `401` on GitHub API authentication. Local changes are ready to push to `fix/carebridge-verification-workflow` via GitHub Sync or a local git checkout.
- **Local sync & fixes applied (unrelated projects and workflows untouched):**
  1. Synced 8 CareBridge files from `origin/main` (`2be2c7d2d2`) that were behind locally: `apps/carebridge-forge/README.md`, `apps/carebridge-forge/manifest.yml`, `apps/carebridge-forge/src/coreService.ts`, `apps/carebridge-forge/src/index.ts`, `apps/carebridge-forge/src/rovoCore.ts`, `apps/carebridge-forge/test/approval.test.mjs`, `.github/workflows/carebridge-forge-deploy-prod.yml`, and `.github/workflows/carebridge-forge-install-prod.yml`.
  2. Updated `.github/workflows/carebridge-forge.yml` so both `pull_request` and `push` triggers watch `apps/carebridge-forge/**` and all six CareBridge Forge workflow files (adding missing `carebridge-forge-install-prod.yml` to `pull_request` and all sibling workflows to `push`), switched test step to `npm run test:all`, and added a `dist/` production dependency packaging verification step (`@forge/api`, `@forge/kvs`, `@forge/resolver`) matching `carebridge-forge-deploy-prod.yml`.
  3. Fixed two double-escaped regex bugs in `apps/carebridge-forge/src/coreService.ts` (`/\\s+/g` → `/\s+/g` and `/template\\s*-\\s*/` → `/template\s*-\s*/`) and added regression coverage in `apps/carebridge-forge/test/approval.test.mjs` for multi-space short JSM summaries and `Template - Status report` / `Template - Decision documentation` pages whose excerpts mention `follow-up`.
  4. Updated the synthetic Confluence page `701` excerpt in `scripts/test-carebridge.ts` to include care-coordination follow-up wording required by the stricter source-quality filter (no production filter or test assertion weakened).
- **Exact local verification results executed on `2026-12-22T04:27–04:28Z`:**
  - `npm --prefix apps/carebridge-forge ci --no-audit --no-fund`: **PASS**
  - `npm --prefix apps/carebridge-forge run typecheck`: **PASS** (`tsc --noEmit`)
  - `npm --prefix apps/carebridge-forge run test:all`: **PASS (`36/36` tests, `0` failed, `0` skipped, `536.79ms`)** — covers approval security, replay/TTL/concurrency, 4-bucket provenance, source-quality filtering, user/workspace isolation, exact task ID lookup & missing-task wording, URL/PHI guards, and all 4 Rovo action handlers
  - `npm --prefix apps/carebridge-forge run build:ui`: **PASS** (`static/carebridge-ui/app.js`, `235.7kb`)
  - `npm --prefix apps/carebridge-forge run validate:manifest`: **PASS** (`5` functions, `4` Rovo actions, `9` official scopes, JSM portal module & local assets)
  - `dist/` production dependency packaging (`npm install --omit=dev --prefix apps/carebridge-forge/dist`): **PASS** (`124` packages; `@forge/api`, `@forge/kvs`, `@forge/resolver` verified)
  - Rovo agent name & function-key limits: **PASS** (`CareBridge Care Navigator`, `25` chars; `5` keys ≤ `23` chars)
  - `node apps/carebridge-forge/scripts/validate-marketplace-docs.mjs`: **PASS** (`7` docs, `9` scopes, App ID matched, zero forbidden tokens)
  - `npm run test:carebridge`: **PASS (`15/15`)**
- **Data safety & boundaries:** Synthetic administrative fixtures only (`example.com`, `example.org`, `example.invalid`, `clinic.org`, `zenieverse.test`). `CR2-1`, `CR2-2`, `CR2-3`, and `CR2-4` untouched. KVS task records remain distinct from Jira/JSM requests; unit tests do not prove live Rovo invocations; Forge build/dev install do not prove public judge access.
- **Outstanding live acceptance & submission blockers:** Authenticated live Atlassian/Rovo/Confluence/panel acceptance, public demo video under 5 minutes, Developer Console Sharing / working judge installation link, and final Devpost submission remain open. Do not deploy to production without explicit approval.
- **Stale doc note (`docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md`):** Historical dated entries from 2026-12-16 to 2026-12-18 still reference `REPLACE_WITH_CAREBRIDGE_FORGE_REGISTER_APP_ID` and unregistered/undeployed status, which predate the committed App ID (`ffcf37e7-dc12-4199-9be4-363d7f477cda`) and the successful dev deploy/install runs (`50803694764` / `50804104826`). Public demo URL and judge install link remain unprovided and must not be invented.



## Remote CareBridge Forge Verification — 2026-12-22 (UTC)

- **Delivery observed:** GitHub Sync published the five-file CareBridge verification change directly to `main`; no feature branch or pull request was created. This supersedes the earlier local-sandbox delivery blocker, but it was a direct-main push rather than the planned PR workflow.
- **Commit:** [`1f762436edd1948e0aaa2ccba3cc04a0ca82d25f`](https://github.com/Zenieverse/Dr.-T/commit/1f762436edd1948e0aaa2ccba3cc04a0ca82d25f) — `fix(carebridge-forge): fix regex escaping and add production verification`, created `2026-12-22T04:49:34Z`.
- **Dedicated CI:** [CareBridge Forge Verification run #143](https://github.com/Zenieverse/Dr.-T/actions/runs/50975415928) on that commit completed **success**. Workflow ID `431506181`; job `verify` completed successfully.
- **Verified GitHub Actions steps:** dependency install, TypeScript type-check, `npm run test:all`, Custom UI build, manifest validation, production dependency packaging for `dist/`, and Rovo agent/function-key limits — all completed successfully. The workflow's final explanatory step also completed successfully.
- **Scope:** Commit diff contains the workflow trigger/test/packaging changes, two regex corrections, regression coverage, synthetic fixture wording, and append-only release evidence. It does not establish live Atlassian/Rovo acceptance or public judge access.
- **Other repository status checks:** the combined commit status also shows unrelated Vercel contexts (two pending and one failure for separate Zen Town projects). They are not the CareBridge Forge Verification workflow and are not counted as a CareBridge CI failure.
- **Release decision:** **REMOTE ENGINEERING VERIFICATION PASS.** The prior statement that no dedicated remote CI run existed is superseded. Live integration acceptance, judge-sharing/install link, public demo URL, and final Devpost submission remain open. No production deployment is authorized by this verification.


## Live development release evidence — 2026-12-22 (UTC)

- **Registered Forge identity confirmed in the repository manifest:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`. This is the CareBridge App ID, not the HatBridge identity.
- **Development deployment:** [CareBridge Forge Manual Development Deploy run #6](https://github.com/Zenieverse/Dr.-T/actions/runs/50803694764) completed successfully on `eafe6dc344a10a35d18d33f90cc6a9120075fb4d`. Job steps confirm protected credentials, registered App ID, backend packaging, Forge CLI authentication, `forge lint`, and `forge deploy --environment development` all succeeded.
- **Development installation:** [CareBridge Forge Development Installation run #5](https://github.com/Zenieverse/Dr.-T/actions/runs/50804104826) completed successfully. The selected development installation upgrade step succeeded. The run metadata available for this checkpoint does not expose which product-selection booleans were chosen, so this record does not claim both Jira and Confluence were installed.
- **Live JSM read:** request [CR2-4](https://zenieverse.atlassian.net/browse/CR2-4), “CareBridge non-emergency administrative follow-up coordination,” is readable through the connected Atlassian account and remains **To Do**. Its customer-visible transition metadata returned an empty list. No JSM write was performed; CR2-1, CR2-2, CR2-3, and CR2-4 remain unchanged.
- **Confluence source-quality check:** Confluence search for CareBridge/follow-up content returned no results. The previously referenced pages 131277, 131264, 131196, and 131251 are generic Project Management templates/overview pages, not approved CareBridge follow-up guidance. Do not present them as clinical or care-navigation source material.
- **Still unverified:** actual in-product rendering and interaction of the Jira issue panel, JSM portal detail panel, Confluence global page/content action; visible and callable Rovo agent/actions; live Custom Entity Store TTL and atomic `FAIL_IF_EXISTS` behavior; public judge installation sharing/link; public demo URL; and final Devpost submission.
- **Release boundary:** Development deployment and installation are confirmed; production deployment remains unauthorized and was not performed. Do not claim submission-ready status until the live UI/Rovo acceptance and judge-access gates are evidenced.
