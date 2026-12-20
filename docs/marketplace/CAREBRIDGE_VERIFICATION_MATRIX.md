# CareBridge Navigator — Verification Matrix

**Date:** 2026-12-19 (UTC: `2026-12-20T02:46Z`)  
**Remote `main` HEAD:** `318693ebcdbc9427a5f51f8808740ce6aab93e80` (`2026-12-19T12:02:33Z`)  
**Dedicated CareBridge CI:** **`CareBridge Forge Verification`** run **#128** (`50484923311`) — **`completed/success`**  
**Production Forge Deploy SHA:** `21ad52b2a26348f2a9cb258d170468f0708862ff` (`50439172847`)

---

## 1. GitHub Actions Workflows (Exact Workflow Names, SHAs & Run URLs)

| Workflow Name | Workflow ID / File | Commit SHA | Status / Conclusion | Run URL |
| --- | --- | --- | --- | --- |
| **CareBridge Forge Verification** (run **#128**) | `431506181` (`.github/workflows/carebridge-forge.yml`) | **`318693eb`** | **`completed/success`** (all 10 steps) | https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311 |
| CareBridge Forge Verification (prior baseline) | `431506181` (`.github/workflows/carebridge-forge.yml`) | `68884e0d` | `completed/success` (historical) | https://github.com/Zenieverse/Dr.-T/actions/runs/50445738465 |
| CareBridge Forge Manual Development Deploy | `457825223` (`.github/workflows/carebridge-forge-deploy-dev.yml`) | `1d762e6e` | `completed/success` (historical) | https://github.com/Zenieverse/Dr.-T/actions/runs/50235464670 |
| CareBridge Forge Development Installation | `458774107` (`.github/workflows/carebridge-forge-install-dev.yml`) | `2816e1ef` | `completed/success` (historical) | https://github.com/Zenieverse/Dr.-T/actions/runs/50236303770 |
| CareBridge Forge Production Deploy — Explicit Release Gate | `458777587` (`.github/workflows/carebridge-forge-deploy-prod.yml`) | `21ad52b2` | `completed/success` (**older commit live**) | https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847 |
| *(Excluded — unrelated)* ChatQuest Live CI | `403221190` (`.github/workflows/chatquest-live.yml`) | `68884e0d` | `completed/success` (not CareBridge CI) | https://github.com/Zenieverse/Dr.-T/actions/runs/50445738477 |

---

## 2. Automated Verification Commands & Evidence

*(Historical pre-sync local runs are explicitly distinguished from CI run #128 on `318693eb`.)*

| Check | Exact Command | Verified On | Result | Evidence / Count |
| --- | --- | --- | --- | --- |
| CI: Install, typecheck, build, approval + Rovo tests, UI bundle, manifest, Rovo limits | `.github/workflows/carebridge-forge.yml` (run #128) | **`318693eb`** | **PASS** | All 10 steps `success` (`12:02:35Z`–`12:02:59Z`) |
| Forge dependency install | `npm --prefix apps/carebridge-forge ci --no-audit --no-fund` | Pre-sync local tree (`2026-12-19T11:58Z`) | **PASS** | `138` packages installed |
| Forge typecheck / build / UI bundle | `typecheck`, `build`, `build:ui` | Pre-sync local tree (`2026-12-19T11:58Z`) | **PASS** | `tsc` exit `0`; `app.js` (`235.7kb`) |
| Forge approval + Rovo suites | `npm --prefix apps/carebridge-forge run test:all` | Pre-sync local tree (`2026-12-19T11:58Z`) | **PASS** | **`33/33`** (`24` `approval.test.mjs` + `9` `rovo-actions.test.mjs`) |
| Forge manifest structural check | `npm --prefix apps/carebridge-forge run validate:manifest` | Pre-sync local tree (`2026-12-19T11:58Z`) | **PASS** | `5` functions, `4` Rovo actions, `9` official scopes |
| Marketplace docs validator | `node apps/carebridge-forge/scripts/validate-marketplace-docs.mjs` | Post-sync doc update | **PASS** | `7` required docs, `9` scopes, App ID matched, `0` forbidden tokens |
| UI bundle reachability scan | `grep -rnIE 'prosemirror\|cheerio\|css-select\|css-what\|minimatch\|glob\(' apps/carebridge-forge/static/carebridge-ui/app.js` | Pre-sync local tree (`2026-12-19T11:58Z`) | **PASS** | **`0` matches** |
| Forge production dep audit | `npm --prefix apps/carebridge-forge audit --omit=dev --json` | Pre-sync local tree (`2026-12-19T11:58Z`) | **DISCLOSED** | `0` crit, `5` high, `7` mod (`12` transitive via `@forge/bridge` & `@forge/manifest`) |
| Authenticated `forge lint` | `which forge` | Sandbox (`2026-12-20T02:46Z`) | **BLOCKED (CLI unavailable)** | Must run in authenticated CLI or GitHub Actions |
| Root CareBridge / Firestore / Health Alert / Presage / VitalGarden | `test:carebridge`, `test-firestore-security-rules.ts`, `test-health-alert.ts`, `test:presage`, `test:vitalgarden` | Pre-sync local tree (`2026-12-19T11:59Z`) | **PASS** | CareBridge `15/15`, Firestore `36/36`, Health Alert exit `0`, Presage exit `0`, VitalGarden `14/14` |

---

## 3. Post-Sync Repository Hygiene Findings (`318693eb`)

| File | Diff | Classification | Finding |
| --- | --- | --- | --- |
| `.data/population-health-state.json` | `+1,031 / -1,031` (`88,502` B unchanged) | **Unrelated generated runtime state** | `20/20` participants synthetic; `0` phones/SSNs/tokens. **Pre-existing** `11` `@gmail.com` actor/recorder emails at `$.consents[].recordedBy` and `$.auditLogs[].actorId` (present identically in `68884e0d` and `318693eb`). Recommend separate cleanup commit to untrack or pseudonymize. |
| `server.impl.ts` | `+8 / -2` | **Dev-only HMR fix** | `hmr: { server: httpServer }` strictly inside `if (!isProduction)`; production static mode unchanged. |
| `server.cjs` | `+27 / -22` | **Compiled server bundle** | Reflects `server.impl.ts`, `carebridgeAtlassianService.ts`, and `carebridgeService.ts`. |

---

## 4. Live Atlassian Acceptance & Dev-Server Checks (`2026-12-20T02:46Z`)

| Acceptance Item | Observed Evidence | Status |
| --- | --- | --- |
| Dev server `/api/health` & `/api/vitalgarden/status` | Both HTTP `200` (`status: ok`, `state: LIVE_READY`) | **PASS** |
| Dev server `/api/carebridge/status` | HTTP `200`, `atlassianConfigured: true`, `connectionStatus: "Configured (Unverified)"` | **CONFIGURED (UNVERIFIED)** |
| Dev server `/api/carebridge/atlassian/verify` | `allChecksPassed: false`, `status: "Unauthorized"`, `GET /rest/api/3/myself` → **HTTP 401** | **BLOCKED (HTTP 401)** |
| Dev server `GET /api/carebridge/atlassian/jsm/desks` | Express **HTTP 403** wrapping upstream Atlassian **HTTP 401** | **BLOCKED (Upstream HTTP 401)** |
| Dev server `GET /api/carebridge/atlassian/jsm/requests/CR2-4` | **HTTP 401** (`JSM_REQUEST_LOOKUP_FAILED`) | **BLOCKED (HTTP 401)** |
| Dev server `GET /api/carebridge/atlassian/confluence/pages?consentGranted=true&q=status` | **HTTP 403** (`CONFLUENCE_API_ERROR`) | **BLOCKED (HTTP 403)** |
| A. Jira inner issue panel (`CR2-4`) | Requires signed-in browser test & screenshot | **BLOCKED (Owner Browser)** |
| B. JSM inner portal panel (`CR2-4`) & approval-gated creation | Requires signed-in browser test & screenshot | **BLOCKED (Owner Browser)** |
| C. Confluence global page & `Link Care Guidance to CareBridge` content action | Requires signed-in browser test & screenshot | **BLOCKED (Owner Browser)** |
| D. Task ledger `CB-TASK-TEST-001` create/refresh/independent read-back | Requires signed-in browser test after refresh | **BLOCKED (Owner Browser)** |
| E. Live Custom Entity Store TTL (`300s`/`600s`) & concurrent `FAIL_IF_EXISTS` | Unit-tested only (`test:all` #16–#17); live tenant verification open | **BLOCKED (Owner Tenant)** |
| F. Live Rovo agent `carebridge-navigator` + 4 `GET` actions (`summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff`) | Unit-tested only (`9/9`); zero live Rovo invocation evidence | **BLOCKED (Owner Rovo)** |
| Protected fixtures `CR2-1`, `CR2-2`, `CR2-3` | Untouched | **PRESERVED** |
