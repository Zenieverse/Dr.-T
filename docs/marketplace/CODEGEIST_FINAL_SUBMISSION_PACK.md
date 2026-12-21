# CareBridge Navigator — Codegeist 2026 Final Submission Pack

**Publisher:** Zenieverse  
**Category:** Apps for Specialized Industries — Healthcare  
**Forge app:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**GitHub `main` inspected:** `d99a8665d759edc01575e507813422bf635b66d1` (`2026-12-20T04:01:32Z`)  
**Verified code baseline:** `318693ebcdbc9427a5f51f8808740ce6aab93e80` ([CareBridge Forge Verification run #128](https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311))  
**Submission deadline:** December 22, 2026, 12:00 PM Pacific / December 23, 2026, 3:00 AM Vietnam  
**Production Forge baseline:** `21ad52b2a26348f2a9cb258d170468f0708862ff` ([run 50439172847](https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847)) — **NOT updated; gated pending explicit owner approval**

> **Submission integrity:** This pack strictly separates implemented code and automated checks from live Atlassian acceptance. Never claim an unverified surface, Rovo invocation, live storage TTL test, Marketplace review, or judge installation link has passed without direct evidence.

---

## 1. Project Summary (Devpost-Ready)

CareBridge Navigator is a Forge-native, **non-emergency administrative care-navigation** workspace for teams coordinating post-visit follow-ups across Jira Service Management and Confluence.

Healthcare administration routinely fragments across service requests, clinic knowledge pages, and ad-hoc task lists. When coordinators return days later, they struggle to separate confirmed records from informal notes, AI-generated drafts, and missing context. CareBridge makes those boundaries explicit in a single, traceable continuity brief.

### Four-Bucket Provenance Model & Human Approval Gate

Its central interaction is the **Care Re-entry Brief**, which enforces four distinct provenance buckets alongside an explicit human-approval gate before any write action:

1. **Verified Source Information** — authorized Jira Service Management and Confluence records, with source identifiers and sanitized Atlassian links kept strictly distinct from generated text.
2. **User-Recorded Information** — administrative tasks entered by an authorized user in a user-scoped vault.
3. **AI-Generated Suggestion — Unconfirmed** — inferred or summarized next administrative steps explicitly badged as unconfirmed for human review, never promoted to verified facts.
4. **Missing or Unavailable Context** — records that are absent, empty, or unreachable due to outages or permissions (explicitly distinguishing an outage from a confirmed empty result).

**Human Decisions & Approvals Required:** Any consequential follow-up write (such as creating a JSM follow-up request or posting a follow-up action) is blocked until an authorized human reviews the minimized payload and confirms it explicitly.

The Forge app declares Jira issue and global pages, a Jira Service Management portal request-detail panel, Confluence global page and content action, and a Rovo agent (`carebridge-navigator`) with four read-only `GET` actions.

CareBridge is deliberately **not** a clinical product. It does not diagnose, triage emergencies, prescribe, or recommend treatment. It is strictly for non-emergency administrative coordination.

---

## 2. What Is Technically Implemented

- Atlassian Forge app (`apps/carebridge-forge/`, `nodejs22.x`) declaring Jira, Jira Service Management, Confluence, and Rovo modules in `manifest.yml`.
- Four read-only `GET` Rovo action handlers: `summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, and `prepare-care-handoff`.
- Four-bucket Care Re-entry Brief separating verified source records, user-recorded tasks, unconfirmed AI suggestions, and missing/unavailable context.
- User-scoped administrative task ledger isolated by Atlassian `accountId` (Forge) and owner UID (Firestore `carebridge_*` with immutable audit rules).
- Explicit human-confirmation gate for JSM follow-up creation using server-issued, account-bound, payload-bound approval challenges with TTL (`300s` challenge, `600s` replay tombstone) and atomic `FAIL_IF_EXISTS` claim semantics.
- Deterministic URL/output sanitization, prompt and audit-log redaction, `https://*.atlassian.net` allowlist, `redirect: 'manual'`, and `GET`-only retry isolation (`POST`/`PUT` never auto-retried).
- Nine declared Forge scopes with documented justifications in `CAREBRIDGE_PERMISSION_JUSTIFICATION.md`; zero speculative scope, licensing, or compatibility changes.
- No external egress declared for the Forge app.
- Companion Dr. T web workspace (`?tab=carebridge`) with server-side Express proxy (`/api/carebridge/*`) and sanitized runtime diagnostics (`configDiagnostics` + preserved upstream HTTP `401` status codes).

---

## 3. Evidence, Judge-Surface Status & Limitations

### 3.1 GitHub Actions Verification (Exact CareBridge Workflow)

- **Workflow:** `CareBridge Forge Verification` (`.github/workflows/carebridge-forge.yml`, Workflow ID `431506181`)
- **Latest passing code run:** **Run #128** — `completed/success` (`2026-12-19T12:02:35Z`) on commit `318693ebcdbc9427a5f51f8808740ce6aab93e80` — https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311
- **Path-filter note:** Later documentation-only commits (`080ec284` and `d99a8665`) do not touch `apps/carebridge-forge/**` and did not auto-trigger `CareBridge Forge Verification`. Unrelated workflows (such as `ChatQuest Live CI`) are excluded.

- **Related Forge workflows (historical, Dec 18):** Dev deploy run #5 (`50235464670`, `1d762e6e`), dev install run #4 (`50236303770`, `2816e1ef`), production deploy run #4 (`50439172847`, `21ad52b2`, gated).

### 3.2 Fresh Local Automated Verification (`2026-12-20T13:27:10Z–13:28:24Z`)

| Command / Check | Result | Notes |
| --- | --- | --- |
| `npm --prefix apps/carebridge-forge ci --no-audit --no-fund` | **PASS** | `138` packages installed |
| `npm --prefix apps/carebridge-forge run typecheck` | **PASS** | `tsc --noEmit` exit `0` |
| `npm --prefix apps/carebridge-forge run test:all` | **PASS** | **`33/33`** (`24` approval/security + `9` Rovo actions, `0` failed) |
| `npm --prefix apps/carebridge-forge run build:ui` | **PASS** | `static/carebridge-ui/app.js` (`235.7kb`) |
| `npm --prefix apps/carebridge-forge run validate:manifest` | **PASS** | `5` functions, `4` Rovo actions, `9` official scopes, local assets verified |
| Rovo name & function-key limits check | **PASS** | `"CareBridge Care Navigator"` (`25` chars); `5` function keys `<=23` chars |
| `npm run test:carebridge` | **PASS** | **`15/15`** (guards, PHI scan, verifier, Express routes, Firestore rules) |
| `node apps/carebridge-forge/scripts/validate-marketplace-docs.mjs` | **PASS** | `7` docs, `9` scopes covered, App ID matched, zero forbidden tokens |
| Root `compile_applet` & `lint_applet` (`tsc --noEmit`) | **PASS** | Build succeeded; zero TypeScript errors |
| Authenticated `forge lint` | **BLOCKED** | `forge` CLI is not installed in this sandbox |

### 3.3 Judge-Perspective Surface Verification Status

| # | Experience | Status | Honest Evidence |
| --- | --- | --- | --- |
| 1 | Jira issue experience (`carebridge-jira-issue-panel`) | **BLOCKED** | Declared in `manifest.yml` & tested via unit suites; current live REST check returns HTTP `401` (`AUTHENTICATED_FAILED`, trace `deb91ff7d7a748d3bdaa047e7a8ed1e5`). |
| 2 | Jira global page (`carebridge-jsm-hub`) | **PARTIALLY VERIFIED** | Signed-in Dec 18 development evidence showed rendered 4-bucket brief and source references; current live REST check blocked by HTTP `401`. |
| 3 | JSM portal & request-detail experience (`carebridge-jsm-portal-panel`) | **BLOCKED** | Module observed mounted Dec 18, but inner content and interactions have not been verified; current REST lookup blocked by HTTP `401`. |
| 4 | Confluence experience (`carebridge-confluence-hub` + `carebridge-confluence-knowledge-link`) | **BLOCKED** | Prior probe returned HTTP `403` (`"Request rejected because caller cannot access Confluence"`); current auth returns HTTP `401`. |
| 5 | Administrative summary with source provenance (4-bucket brief) | **PARTIALLY VERIFIED** | Verified in `test:all` (`33/33`), `test:carebridge` (`15/15`), and Dec 18 global page render; current live Atlassian refresh blocked by HTTP `401`. |
| 6 | Follow-up task ledger & human approval workflow | **PARTIALLY VERIFIED** | Verified in automated suites (incl. `300s`/`600s` TTL and 5-way `FAIL_IF_EXISTS`), plus owner-reported `CB-TASK-TEST-001` persistence after refresh; independent read-back and live TTL/concurrency test remain unverified. |

### 3.4 Previously Observed Development Evidence & Current Blocker

- **Previously observed (Dec 18, development):** Signed-in Jira global page rendered the four-bucket brief with Jira/Confluence source references; synthetic JSM request `CR2-4` was created and read back; task `CB-TASK-TEST-001` was reported visible after refresh; JSM portal module was mounted (inner content not demonstrated).
- **Current release blocker (`2026-12-20T03:56Z`):** Read-only API check returned upstream Atlassian **HTTP `401 AUTHENTICATED_FAILED`** (preserved trace `deb91ff7d7a748d3bdaa047e7a8ed1e5`). Live Jira/JSM/Confluence/Rovo/TTL acceptance and judge-accessible installation remain **BLOCKED** until an actual upstream **HTTP `200`** is independently observed.
- **Protected fixtures:** `CR2-1`, `CR2-2`, and `CR2-3` remain preserved and must never be modified.

---

## 4. Reviewer Test Guide

Use a judge-controlled Atlassian Cloud site and **synthetic administrative records only**.

1. Install the shared Forge app using the owner-provided judge installation link (once external sharing is enabled and verified by the owner).
2. Open the **CareBridge Jira global page**. Confirm the four-bucket brief separates verified sources from user-recorded tasks, unconfirmed AI suggestions, and missing context.
3. Open a synthetic Jira issue and inspect the **CareBridge issue panel**.
4. Open the matching synthetic JSM portal request and inspect the **CareBridge portal panel**.
5. Open the **CareBridge Confluence global page** and invoke **Link Care Guidance to CareBridge** on a synthetic administrative checklist.
6. In Rovo, locate **CareBridge Care Navigator** and invoke its four read-only actions (`summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff`). Confirm citations, missing-context disclosure, and zero fabricated clinical advice.
7. Save a synthetic administrative task, refresh, and verify persistence in the user-scoped ledger.
8. Exercise approval expiry and concurrent single-use claim behavior with isolated synthetic keys.
9. For JSM creation, use a fresh synthetic request and require explicit human confirmation. **Never modify `CR2-1`, `CR2-2`, or `CR2-3`.**

If a surface is unavailable due to authentication, permissions, product access, or installation configuration, report the exact blocker rather than substituting a mock result.

---

## 5. Demo Script — Under Five Minutes

Record **only** real product UI and real verified outputs. Never simulate a live Atlassian API call or hide an active blocker.

### Primary Live Path (if Atlassian integration is restored to HTTP `200` before recording)

- **0:00–0:25 — Problem & Product.** "CareBridge Navigator helps care-navigation teams maintain non-emergency administrative continuity across Jira Service Management and Confluence."
- **0:25–1:25 — Four-Bucket Brief.** Show the Jira global page. Point to Verified Source Information, User-Recorded Information, AI-Generated Suggestion — Unconfirmed, and Missing or Unavailable Context. Open a verified source link if accessible.
- **1:25–2:05 — Follow-Up Task Ledger.** Show a synthetic administrative task and refresh persistence. Hide secrets and personal emails.
- **2:05–2:50 — Human Review & Approval Gate.** Show that a JSM follow-up is never created automatically; display the confirmation gate and payload minimization preview.
- **2:50–3:40 — Live Forge Surfaces.** Show only the Jira, JSM, and Confluence surfaces that work live on camera.
- **3:40–4:25 — Rovo Actions.** Invoke only actions that are live and visible. Highlight source provenance and missing-context labels.
- **4:25–4:50 — Honest Limitations & Close.** "CareBridge does not make clinical decisions. It makes administrative continuity explicit, traceable, and human-controlled."

### Honest Fallback Path (if live Atlassian auth remains HTTP `401` at recording time)

- **0:00–0:35 — Problem & Non-Emergency Scope.** Explain fragmented administrative care coordination and state clearly that CareBridge is non-diagnostic.
- **0:35–1:50 — Dr. T CareBridge Web Workspace (`?tab=carebridge`).** Walk through the **Sample Preview Sandbox** clearly labeled as synthetic preview data: 4-bucket Care Re-entry Brief, source-vs-AI provenance separation, and missing-context bucket.
- **1:50–2:40 — Task Ledger & PHI Minimization.** Create a synthetic administrative task, trigger the deterministic PHI guard with a fake test pattern (never real data) to show blocking, and inspect the immutable task audit trail.
- **2:40–3:25 — Human Approval & Consent Controls.** Show default-off follow-up consent, confirmation gating, and the honest **Atlassian Connection Status** (`Configured (Unverified)` / `Unauthorized` — never faked as `Connected`).
- **3:25–4:15 — Automated Forge Verification Evidence.** Briefly display `CareBridge Forge Verification` run #128 (`33/33` Forge tests, `15/15` root CareBridge tests, manifest validation for `5` functions / `4` Rovo actions / `9` scopes).
- **4:15–4:50 — Transparent Disclosure & Close.** State plainly that live Atlassian REST acceptance is currently blocked by upstream HTTP `401`, no clinical advice is given, and production remains gated on `21ad52b2`.

Upload the finished video publicly to YouTube and verify runtime is strictly under five minutes before submitting on Devpost.

---

## 6. Devpost Submission Form Copy

- **Project Title:** `CareBridge Navigator (Dr. T — CareBridge)`
- **Short Tagline:** `Non-emergency care coordination with source-grounded context and human-controlled follow-up.`
- **Category:** `Apps for Specialized Industries`
- **Problem:** Administrative care coordination is spread across service requests, knowledge pages, and task lists. When context fragments, staff risk confusing verified records with informal notes or AI-generated suggestions, and missing information can be overlooked.
- **Solution:** CareBridge brings authorized Jira Service Management and Confluence context into a structured continuity brief. It strictly separates **Verified Source Information**, **User-Recorded Information**, **AI-Generated Suggestion — Unconfirmed**, and **Missing or Unavailable Context**, and requires explicit human approval before any follow-up request write.
- **What Makes It Different:** Built around provenance, uncertainty disclosure, and safe human handoff rather than generic summarization. Enforces deterministic PHI/email minimization, strict URL/host allowlisting, account-bound approval challenges with TTL and atomic `FAIL_IF_EXISTS` replay protection, and honest outage-vs-empty-result reporting.
- **Technology:** Atlassian Forge (`nodejs22.x`), Jira, Jira Service Management, Confluence, declared Rovo agent (`carebridge-navigator`) with four `GET` actions, Custom Entity Store, React, TypeScript, Tailwind CSS, Express, Firebase Firestore.
- **Bonus Selection Rule:** Select **Best Agents** *only* if the installed Rovo agent is visible and judges can invoke its actions live. Do **not** select Best Atlassian MCP, Best Teamwork Graph, or Best Marketplace-Published App — those are not implemented or evidenced.

---

## 7. Final Owner-Only Release Gates

- [ ] Resolve live Atlassian authentication (obtain real upstream HTTP `200` on `GET /rest/api/3/myself`) and verify Confluence access if needed.
- [ ] Run authenticated `forge lint` and record output.
- [ ] Decide on `write:jira-work` scope and Paid multi-product licensing (`app.licensing` / `app.compatibility`) — keep unchanged until decided.
- [ ] Enable external judge sharing in Developer Console and copy the verified installation link.
- [ ] Capture **genuine signed-in product screenshots** (brand graphics are not product screenshots).
- [ ] Record and publish the **under-5-minute public YouTube demo**.
- [ ] Complete every required Devpost field before **December 22, 2026, 12:00 PM PST**.
- [ ] Select **Best Agents** only if live Rovo visibility and invocation are demonstrated.
- [ ] Do **not** claim Marketplace publication or review submission without a real listing or review-ticket URL.
- [ ] Keep production Forge gated on `21ad52b2` unless separately approved.
- [ ] Preserve `CR2-1`, `CR2-2`, and `CR2-3`; use synthetic administrative data only.

---

## 8. Final Integrity Rule

A polished submission is never worth a false claim. Present the strongest real end-to-end journey available, disclose active configuration blockers precisely, and let CareBridge's four-bucket provenance model and human-approval controls demonstrate why it is safer and more trustworthy than a generic AI summary.
