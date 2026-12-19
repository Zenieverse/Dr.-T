# CareBridge Navigator — Verification Matrix

**Date:** 2026-12-19 (UTC: `2026-12-19T11:59Z`)  
**Remote `main` Baseline SHA:** `68884e0d4f99c085ef57d1c9790b3d8898e7183f`  
**Local Candidate:** `68884e0d` + local hardening edits (not yet pushed to GitHub)  
**Production Forge Deploy SHA:** `21ad52b2a26348f2a9cb258d170468f0708862ff` (`50439172847`)

---

## 1. Automated Commands & Actual Evidence

| Check | Exact Command | Target SHA / State | Result | Evidence / Count |
| --- | --- | --- | --- | --- |
| Forge dependency install | `npm --prefix apps/carebridge-forge ci --no-audit --no-fund` | Local candidate (`68884e0d` + fixes) | **PASS** | `138` packages installed in `8s` |
| Forge TypeScript check | `npm --prefix apps/carebridge-forge run typecheck` | Local candidate | **PASS** | `tsc --noEmit` exit `0` |
| Forge backend build | `npm --prefix apps/carebridge-forge run build` | Local candidate | **PASS** | `tsc` exit `0` |
| Forge Custom UI bundle | `npm --prefix apps/carebridge-forge run build:ui` | Local candidate | **PASS** | `static/carebridge-ui/app.js` (`235.7kb`) |
| Forge approval + Rovo suites | `npm --prefix apps/carebridge-forge run test:all` | Local candidate | **PASS** | **`33/33`** (`24` `approval.test.mjs` + `9` `rovo-actions.test.mjs`, `0` fail, `0` skipped) |
| Restored 5 approval tests check | Included in `test:all` (tests #16–#20) | `68884e0d` & local candidate | **PASS** | `300s`/`600s` TTL, 5-way `FAIL_IF_EXISTS`, task-ledger isolation, audit-title redaction, URL/ID validation |
| New hardening regression tests | Included in `test:all` (tests #21–#24) | Local candidate | **PASS** | Backslash/CRLF/host-label URL blocks; `linkConfluencePageInForge`, `getCareWorkspaceSnapshot`, and `createJsmFollowUpConfirmedInForge` sanitization |
| Forge manifest structural check | `npm --prefix apps/carebridge-forge run validate:manifest` | Local candidate | **PASS** | `5` functions, `4` Rovo actions, `9` official scopes, JSM portal panel, assets present |
| Marketplace docs validator | `node apps/carebridge-forge/scripts/validate-marketplace-docs.mjs` | Local candidate | **PASS** | `7` required docs, `9` scopes covered, App ID matched, zero forbidden tokens |
| UI bundle reachability scan | `grep -cE 'prosemirror\|cheerio\|css-select\|css-what\|minimatch\|glob\(' apps/carebridge-forge/static/carebridge-ui/app.js` | Local candidate | **PASS** | **`0` matches** |
| Forge production dep audit | `npm --prefix apps/carebridge-forge audit --omit=dev --json` | Local candidate | **DISCLOSED** | `0` critical, `5` high, `7` moderate (`12` total, transitive via `@forge/bridge` & `@forge/manifest`) |
| Authenticated `forge lint` | `which forge` | Sandbox container | **UNAVAILABLE** | `forge` CLI not installed in sandbox; runs in GitHub Actions deploy workflows |
| Root CareBridge suite | `npm run test:carebridge` | Local candidate | **PASS** | **`15/15`** |
| Firestore security rules suite | `tsx scripts/test-firestore-security-rules.ts` | Local candidate | **PASS** | **`36/36`** |
| Health Alert regression suite | `tsx scripts/test-health-alert.ts` | Local candidate | **PASS** | Exit `0` (`ALL HEALTH ALERT VERIFICATION AND INVARIANT TESTS PASSED`) |
| Presage Sense regression suite | `npm run test:presage` | Local candidate | **PASS** | Exit `0` |
| VitalGarden regression suite | `npm run test:vitalgarden` | Local candidate | **PASS** | **`14/14`** test groups |

---

## 2. GitHub Actions Workflows (Exact Workflow Names & Run URLs)

| Workflow Name | Workflow ID / File | Commit SHA | Status / Conclusion | Run URL |
| --- | --- | --- | --- | --- |
| **CareBridge Forge Verification** | `431506181` (`.github/workflows/carebridge-forge.yml`) | `68884e0d` | `completed/success` (all 10 steps) | https://github.com/Zenieverse/Dr.-T/actions/runs/50445738465 |
| CareBridge Forge Manual Development Deploy | `457825223` (`.github/workflows/carebridge-forge-deploy-dev.yml`) | `1d762e6e` | `completed/success` | https://github.com/Zenieverse/Dr.-T/actions/runs/50235464670 |
| CareBridge Forge Development Installation | `458774107` (`.github/workflows/carebridge-forge-install-dev.yml`) | `2816e1ef` | `completed/success` | https://github.com/Zenieverse/Dr.-T/actions/runs/50236303770 |
| CareBridge Forge Production Deploy — Explicit Release Gate | `458777587` (`.github/workflows/carebridge-forge-deploy-prod.yml`) | `21ad52b2` | `completed/success` (older commit) | https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847 |
| *(Unrelated — not counted as CareBridge CI)* ChatQuest Live CI | `403221190` (`.github/workflows/chatquest-live.yml`) | `68884e0d` | `completed/success` | https://github.com/Zenieverse/Dr.-T/actions/runs/50445738477 |

---

## 3. Live Atlassian Acceptance & Dev-Server Checks (`zenieverse.atlassian.net`)

| Acceptance Item | Observed Evidence | Status |
| --- | --- | --- |
| Dev server `/api/carebridge/status` | HTTP `200`, `atlassianConfigured: true`, `connectionStatus: "Configured (Unverified)"` | **LIVE CONFIGURED (UNVERIFIED)** |
| Dev server `/api/carebridge/atlassian/verify` (read-only) | `allChecksPassed: false`, `status: "Unauthorized"`, `GET /rest/api/3/myself` → **HTTP 401** | **BLOCKED (HTTP 401 — Rotate Secret)** |
| Dev server `GET /api/carebridge/atlassian/jsm/requests/CR2-4` | **HTTP 401** (`JSM_REQUEST_LOOKUP_FAILED`) | **BLOCKED (HTTP 401)** |
| Dev server `GET /api/carebridge/atlassian/jsm/desks` | Express **HTTP 403** wrapping upstream Atlassian **HTTP 401** (`JSM_PERMISSION_OR_API_ERROR`) | **BLOCKED (Upstream HTTP 401)** |
| Dev server `GET /api/carebridge/atlassian/confluence/pages?consentGranted=true&q=status` | **HTTP 403** (`CONFLUENCE_API_ERROR`) | **BLOCKED (HTTP 403)** |
| Jira global page (`Dr. T — CareBridge Navigator`) & 4-bucket brief | Prior user capture showed `CR2-4`..`CR2-1` + 4 PM Confluence pages (`docs/CAREBRIDGE_LIVE_ACCEPTANCE_2026-12-18.md`) | **PREVIOUSLY RENDERED (Pre-hardening)** |
| Jira issue panel (`CR2-4`) | Issue detail visible; CareBridge issue-panel inner content/interaction not captured | **OPEN** |
| JSM portal panel (`CR2-4`) | Embedded shell mounted; inner content/interaction not captured | **OPEN** |
| Confluence global page & `Link Care Guidance to CareBridge` content action | Not yet exercised live | **OPEN** |
| Task ledger save & refresh (`CB-TASK-TEST-001`) | User confirmed visible after refresh; independent read-back & duplicate check pending | **USER-CONFIRMED ONLY; READ-BACK OPEN** |
| Live Custom Entity Store TTL (`300s`/`600s`) | Unit-tested only (`test:all` #16); live expiry not yet observed | **OPEN** |
| Live concurrent `FAIL_IF_EXISTS` (single winner) | Unit-tested only (`test:all` #17); live concurrency not yet observed | **OPEN** |
| Live Rovo agent `carebridge-navigator` + 4 actions (`summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff`) | Unit-tested only (`9/9`); zero live Rovo invocation evidence | **OPEN** |
| Protected fixtures `CR2-1`, `CR2-2`, `CR2-3` | Untouched in code, tests, and this session | **PRESERVED** |
