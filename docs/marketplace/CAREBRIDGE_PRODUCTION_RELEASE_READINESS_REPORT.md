# CareBridge Navigator — Production Release Readiness Report

**Prepared:** 2026-12-18 (UTC: `2026-12-19T04:50Z`)  
**Product / Publisher:** CareBridge Navigator / Zenieverse (`Zen Zen`)  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Verified GitHub `main` HEAD:** `6be3ac66c23bbad7f298c42cd74c2fb26210c527`  
**Previous `main` Production-Deployed Commit:** `21ad52b2a26348f2a9cb258d170468f0708862ff`  
**Production Release Recommendation:** **HOLD / GATED** — Do **not** deploy `6be3ac66` or submit to Marketplace until account owner approves pricing/compatibility, resolves the omitted `approval.test.mjs` sync, and confirms live acceptance.

> **Status Truthfulness:** No production deployment was triggered during this review. No Marketplace listing, approval, or review ticket is claimed to exist yet.

---

## 1. Git Commit & Diff Audit (`21ad52b2...6be3ac66`)

- **Relationship:** `6be3ac66` is `1` commit ahead, `0` behind `21ad52b2` (`+751 / -99` across `16` files, committed `2026-12-19T04:45:27Z`).
- **SHA-256 Sync Check:** All `16` CareBridge Forge/source/test files checked locally match remote `6be3ac66` byte-for-byte.
- **Included in `6be3ac66`:**
  - Security hardening: `apps/carebridge-forge/src/coreService.ts`, `ui/src/main.ts`, rebuilt `static/carebridge-ui/app.js`
  - Docs parity: `apps/carebridge-forge/README.md` (`search:confluence` added)
  - Root test update: `scripts/test-carebridge.ts` (asserts registered App ID instead of placeholder)
  - Validator: `apps/carebridge-forge/scripts/validate-marketplace-docs.mjs`
  - All `7` Marketplace docs under `docs/marketplace/`
  - `3` generated JPG brand assets under **`app/src/main/res/drawable/`** (Android resource path — recommend copying/moving to `docs/marketplace/assets/` in a follow-up cleanup commit)
- **Gap Caught in `6be3ac66`:** `apps/carebridge-forge/test/approval.test.mjs` was **not** included in `6be3ac66` (remote still has `15` tests instead of `20`). Those `5` missing regression tests (TTL `300s`/`600s`, 5-way atomic `FAIL_IF_EXISTS`, task-ledger round-trip/isolation, Confluence audit-log redaction, URL/ID validation) have been restored locally in this workspace and await the next GitHub sync.
- **CI Verification:**
  - `6be3ac66` — **[CareBridge Forge Verification run 50445018679](https://github.com/Zenieverse/Dr.-T/actions/runs/50445018679):** `completed/success` (`04:45:37Z`–`04:45:51Z`).
  - `21ad52b2` — **[Production Deploy run 50439172847](https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847):** `completed/success` (`03:43:03Z`–`03:44:19Z`). **`6be3ac66` is NOT yet deployed to production.**

---

## 2. Manifest, App ID & Declared Scopes Verification

- `manifest.yml` SHA-256: `a1ed80c6b8f1fc257c748a2d26fb7caac42286e8222ba8442db17cb489f3acff`
- Runtime: `nodejs22.x` | Bundler: `manual@2026` (`dist`)
- App ID: `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda` (distinct from HatBridge; zero `REPLACE_` placeholders)
- Modules: `jira:issuePanel`, `jira:globalPage`, `jiraServiceManagement:portalRequestDetailPanel` (`unlicensedAccess: [customer, unlicensed]`), `confluence:globalPage`, `confluence:contentAction`, `rovo:agent` (`carebridge-navigator`) + `4` read-only `GET` actions
- Custom Entity Store: `carebridge-approval-claims` (`accountId`, `claimedAt`, `payloadDigest`, `expiresAt`)
- External egress: **None** (`permissions.external` absent)
- Declared scopes (`9`): `read:jira-work`, `write:jira-work`, `read:servicedesk-request`, `write:servicedesk-request`, `read:page:confluence`, `read:confluence-content.summary`, `search:confluence`, `read:confluence-space.summary`, `storage:app`
- Protected fixtures check: zero hardcoded `CR2-1`, `CR2-2`, `CR2-3`, or `CR2-4` mutations in `apps/carebridge-forge/src/` or `ui/`

---

## 3. `write:jira-work` Least-Privilege Investigation

| Endpoint Called in `src/index.ts` | Method | Required Official Scope |
| --- | --- | --- |
| `/rest/servicedeskapi/servicedesk?limit=15` | `GET` | `read:servicedesk-request` |
| `/rest/servicedeskapi/servicedesk/${deskId}/requesttype?limit=15` | `GET` | `read:servicedesk-request` |
| `/rest/servicedeskapi/request?limit=12` | `GET` | `read:servicedesk-request` |
| `/rest/servicedeskapi/request/${issueKey}` | `GET` | `read:servicedesk-request` |
| `/rest/servicedeskapi/request` | `POST` | `write:servicedesk-request` |
| `/wiki/rest/api/content/search?cql=...` | `GET` | `search:confluence`, `read:confluence-content.summary`, `read:confluence-space.summary` |
| `/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format` | `GET` | `read:page:confluence` |

- **Verdict:** Official Atlassian JSM REST API documentation confirms `POST /rest/servicedeskapi/request` requires **`write:servicedesk-request`**, not `write:jira-work`. No current code calls `/rest/api/3/issue` writes.
- **Action Taken:** **`write:jira-work` is NOT removed** because authenticated `forge lint` is unavailable in this container.
- **Safe Removal Gate (Owner):** Remove `write:jira-work` only on a test branch, run `forge lint --non-interactive` + `forge deploy -e development` + `forge install --upgrade -e development`, verify `CR2` read + a synthetic dev JSM write/read-back, then promote.

---

## 4. Transitive Dependency Vulnerability Investigation (12 Advisories)

- **Scan:** `npm audit --omit=dev` against `apps/carebridge-forge/package-lock.json` → `0` critical, `5` high, `7` moderate.
- **Exact Chains (`npm ls --all`):**
  1. `@forge/bridge@7.4.0` → `@atlaskit/adf-schema@56.7.3` → `@atlaskit/adf-schema-generator@4.0.4` → `@atlaskit/editor-prosemirror@9.0.0` / `@8.0.3` → **`prosemirror-view@1.41.5`** (`5` High, paste XSS `GHSA-c8x8-7fp4-3x9w`).
  2. `@forge/api@8.5.1` → `@forge/manifest@13.9.1` → `cheerio@1.2.0` → `cheerio-select@2.1.0` → `css-select@5.2.2` → **`css-what@6.2.2`** (`5` Moderate, `GHSA-4x64-245j-54h4` / `GHSA-2xp8-p559-r942` / `GHSA-9j36-46c5-8qff`).
  3. `@forge/api@8.5.1` → `@forge/manifest@13.9.1` → **`glob@13.0.7`** → **`minimatch@10.2.6`** (`2` Moderate, `GHSA-qxr8-q827-836c` / `GHSA-c6wh-w8c3-cv3g` / `GHSA-g3hv-75wg-m249` / `GHSA-c859-jr93-m5j4`).
- **Bundle Reachability Proof:** `apps/carebridge-forge/static/carebridge-ui/app.js` contains **`0` matches** for `prosemirror`, `cheerio`, `css-select`, `css-what`, `minimatch`, and `glob(`.
- **Upstream Check:** Latest `@forge/bridge@7.5.1` still depends on `@forge/manifest@13.11.0` and `@atlaskit/adf-schema@^56.7.0`. Do **not** run `npm audit fix --force` (would downgrade `@forge/bridge` to breaking `5.8.0`).
- **Decision:** Accept temporarily as non-reachable transitive risk with documented disclosure in `CAREBRIDGE_SECURITY_DISCLOSURE.md`; re-audit when Atlassian ships patched `@forge/bridge` / `@forge/manifest`.

---

## 5. Paid Multi-Product Jira + Confluence Licensing Configuration

Current `manifest.yml` declares Jira, JSM, and Confluence modules **without** `app.licensing` or `app.compatibility`. Per official Atlassian Marketplace documentation, **multi-product compatible Forge apps with a required product can only be listed as Paid via Atlassian (free listings are not supported for that model).**

### Required Manifest Addition (Do Not Apply Without Owner Approval + `forge lint`)
```yaml
app:
  runtime:
    name: nodejs22.x
  id: ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda
  licensing:
    enabled: true
  compatibility:
    jira:
      required: true
    confluence:
      required: false
```
*(Important: confirm with `forge lint` whether `jiraServiceManagement` needs an explicit entry alongside `jira` + `confluence` for the installed Forge CLI version. Do not change `required: true` after publishing with active installs.)*

### Exact Partner Portal Settings Required
| Partner Portal Section | Required Setting / Value |
| --- | --- |
| App name | `CareBridge Navigator — Care Coordination` |
| Summary | `Non-emergency administrative care navigation for Jira Service Management, Confluence, and Rovo with strict 4-bucket source provenance.` |
| Pricing model | **Paid via Atlassian** (required for multi-product Jira + Confluence Forge apps; set lowest/evaluation-friendly tier if Codegeist launch) |
| Primary / Optional products | Primary: **Jira** (incl. JSM) · Optional: **Confluence** |
| Distribution | Transition from raw `Sharing` link to **Marketplace listing** (paid apps cannot share via raw console install links once licensed) |
| Vendor verification | Complete business/individual Partner identity verification (blocks review if pending) |
| Support email & SLA | Dedicated partner support inbox + response window (avoid personal-only email where possible) |
| Privacy Policy URL | `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_PRIVACY_POLICY.md` |
| Terms of Service / EULA | `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_TERMS_OF_SERVICE.md` |
| Privacy & Security tab | Complete all questionnaire fields + paste all 9 scope justifications from `CAREBRIDGE_PERMISSION_JUSTIFICATION.md` + note zero external egress (`Runs on Atlassian`) |
| Reviewer instructions | Paste `CAREBRIDGE_REVIEWER_TEST_GUIDE.md` + synthetic-only fixtures (no real patient data) |
| Brand assets | Upload logo (`1:1`), banner (`16:9`), workflow overview (`16:9`) from `app/src/main/res/drawable/` + **5 genuine signed-in screenshots** |
| Testing warning | **Always test paid builds on a development/staging environment** — installing a paid production app on your live billing site triggers charges |

---

## 6. Release Readiness Gate Summary

| Gate | Status | Notes |
| --- | --- | --- |
| Code & CI Verification (`6be3ac66`) | **PASS** | Run `50445018679` passed; local workspace restores 5 omitted tests (`29/29` Forge tests pass) |
| Security & Privacy Review | **PASS WITH DISCLOSURES** | 100% `asUser()`, zero egress, local hardening in `6be3ac66`, 12 non-reachable transitive deps disclosed |
| Manifest & Scopes | **HOLD** | Registered ID verified; `write:jira-work` needs `forge lint` test; `app.licensing`/`app.compatibility` await owner decision |
| Production Deploy (`6be3ac66`) | **GATED** | `21ad52b2` is live in prod (`50439172847`); do **not** deploy `6be3ac66` until explicit owner approval |
| Live Browser & Rovo Acceptance | **OPEN** | Inner Jira issue panel, JSM portal panel (`CR2-4`), Confluence global page/action, task-ledger read-back (`CB-TASK-TEST-001`), live Rovo agent + 4 actions, live Custom Entity Store TTL & `FAIL_IF_EXISTS` |
| Marketplace Assets & Screenshots | **PARTIAL** | 3 brand graphics committed (`app/src/main/res/drawable/`); **5 real signed-in screenshots & demo video (<5 min) missing** |
| Marketplace Listing & Review Ticket | **NOT SUBMITTED** | Requires Partner Portal account-owner actions above |

---

## 7. Prioritized Execution Order for Account Owner

1. **Sync local restored tests** (`apps/carebridge-forge/test/approval.test.mjs`) and updated docs (`docs/marketplace/`) to GitHub `main`. Optionally move the 3 JPGs from `app/src/main/res/drawable/` to `docs/marketplace/assets/`.
2. **Decide licensing/compatibility config** (Paid multi-product `app.licensing.enabled: true` + `app.compatibility`), test `write:jira-work` removal feasibility on a dev branch with `forge lint`, and **explicitly approve** production deploy of the verified commit.
3. **Close live acceptance gaps** (using synthetic data only; preserve `CR2-1`, `CR2-2`, `CR2-3`):
   - Jira issue panel & JSM portal panel (`CR2-4`) inner content/interaction
   - Confluence global page & `Link Care Guidance to CareBridge` content action
   - Rovo agent `carebridge-navigator` + all 4 read-only actions
   - Task-ledger read-back (`CB-TASK-TEST-001`) + isolated live Custom Entity Store TTL & `FAIL_IF_EXISTS` test
4. **Capture 5 genuine signed-in screenshots + public YouTube demo (<5 min)** (hide credentials, emails, account IDs).
5. **Submit in Atlassian Partner Portal** using the table in Section 5 and record the **real Marketplace review ticket URL** before updating Devpost.
