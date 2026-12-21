# CareBridge Navigator — Final Demo Script & Devpost Submission Copy

**Competition:** Codegeist 2026 — Apps for Specialized Industries (Healthcare)  
**Deadline:** December 22, 2026, 12:00 PM Pacific / December 23, 2026, 3:00 AM Vietnam  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**Submission status (owner-reported, December 21, 2026):** Devpost submission completed; demo video recorded; judge installation link issued/shared; 4 of 7 optional evidence screenshots captured. The public demo URL and exact screenshot filenames are not recorded in this repository snapshot. Do not treat this script as an instruction to re-record or resubmit.

---

## Part 1 — Recorded Demo Script Reference (Honest Fallback Path)

The owner reports that the demo has already been recorded and submitted. The script below is retained as the narration and implementation reference; it is not an outstanding recording task.

**Target runtime:** `4:40` (strictly under `5:00`)  
**Resolution:** `1920x1080`, browser zoom `100%–110%`, bookmarks bar & notifications hidden, private window or clean profile.  
**Data rule:** Use **synthetic administrative text only**. Never expose tokens, `.env` values, browser dev tools secrets, or personal patient info.

| Timestamp | Screen / Recording Action | Exact Narration |
|---|---|---|
| **0:00–0:25** | Open Dr. T at `?tab=carebridge` in clean state. Keep cursor steady on the header and **Non-Emergency & Non-Diagnostic Boundary** banner. | "Hi, I'm presenting CareBridge Navigator — a non-emergency administrative care-navigation app built for healthcare teams coordinating post-visit follow-ups across Jira Service Management and Confluence. When coordination fragments across tickets, playbooks, and notes, teams risk confusing verified records with informal notes or AI suggestions. CareBridge is not a clinical product — it never diagnoses, triages emergencies, or recommends treatment." |
| **0:25–0:55** | Click **Load Sample Preview Sandbox**. Hover briefly over the `Atlassian: Unauthorized` (or `Unavailable`) pill, `Mode: Sample Preview Sandbox`, and the amber **Synthetic Sample Preview Sandbox Active** banner. | "Right now, I'm loading the explicitly labeled Sample Preview Sandbox. Notice two honesty guardrails right at the top: the live Atlassian connection status is shown transparently rather than mocked as connected, and this amber banner confirms we are viewing synthetic local fixtures — not live Jira, JSM, Confluence, or Rovo API results." |
| **0:55–1:45** | Click **6. Care Re-entry Brief**. Slowly scroll across the 4 buckets (`Bucket 1` through `Bucket 4`) and the **Human Approval Required & Non-Clinical Scope** footer. Optionally click **Mark Suggestion Reviewed by Human**. | "CareBridge's core differentiator is the four-bucket Care Re-entry Brief. Bucket 1 holds Verified Source Information — notice it stays empty in preview mode because CareBridge refuses to promote sample fixtures into verified facts. Bucket 2 isolates User-Recorded Information. Bucket 3 labels inferred or summarized guidance as AI-Generated Suggestion — Unconfirmed until a human marks it reviewed. And Bucket 4 explicitly reports Missing or Unavailable Context, separating outages from confirmed empty results." |
| **1:45–2:20** | Click **3. Clinical Knowledge Hub**. Show `[Sample Fixture]` page header, **Original Source Excerpt** on the left, and **AI-Generated Summary (Not Run)** on the right. | "Inside the Knowledge Hub, authorized Confluence pages keep verbatim source excerpts strictly separated from optional AI summaries. AI synthesis requires explicit consent and always carries an unverified banner. Source identifiers and sanitized links stay traceable back to the originating record." |
| **2:20–3:05** | Click **2. Care Coordination**. Expand **History** on `cb-sample-task-1`. Type a fake test pattern like `fake.user@example.com` into the task description to trigger the **Data Minimization Guard** warning, then clear it without saving sensitive data. | "In Care Coordination, every follow-up task records its owner, due date, priority, provenance tag, and an immutable audit trail. Notice our deterministic Data Minimization Guard running live: if sensitive identifiers like emails, SSNs, MRNs, DOBs, or diagnostic claims are entered, CareBridge blocks submission before storage or external transmission." |
| **3:05–3:40** | Click **7. Privacy & Consent**, then **4. Jira Service Management**. Highlight default-off **Jira Service Management Follow-Up Consent** (`cb-jsm-followup-v1`), **Atlassian Connection Status**, and **Human Approval Gate**. | "Every external integration — JSM, Confluence, Rovo, and Gemini — starts disabled by default under explicit, revocable consent. Under the hood in our Atlassian Forge app, any consequential follow-up write requires a server-issued, account-bound, payload-bound approval challenge with a 300-second TTL, 600-second replay tombstone, and atomic FAIL_IF_EXISTS claim protection so duplicate tickets cannot be created." |
| **3:40–4:15** | Switch browser tab to GitHub Actions Run #128 (`https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311`) and briefly show the green steps (`npm ci`, `typecheck`, `test:approval`, `build:ui`, `validate:manifest`, Rovo limits). Mention local `33/33` Forge tests & `15/15` root CareBridge tests. | "In our repository's CareBridge Forge Verification workflow — Run 128 — locked dependencies, TypeScript type-checking, Forge backend security and TTL tests, Custom UI bundling, manifest validation for 5 functions, 4 read-only Rovo GET actions, and 9 official scopes, plus Rovo limit checks all pass. Locally, all 33 Forge tests and all 15 CareBridge web/server tests also pass." |
| **4:15–4:45** | Return to `?tab=carebridge` **1. Care Overview** showing the clean boundary and honest status badge. | "To be completely transparent about limitations: live Atlassian REST acceptance is currently blocked by an upstream HTTP 401 AUTHENTICATED_FAILED response, so live Jira issue panels, JSM portal inner UI, Confluence pages, live Rovo invocation, and live TTL tests are not yet independently verified. Authenticated forge lint also awaits a local Forge CLI session, and production remains pinned on commit 21ad52b2. CareBridge prioritizes honest provenance, safety boundaries, and human control over pretending an unverified integration is live. Thank you." |

---

## Part 2 — Finalized Devpost Submission Fields (Copy-Ready)

### Project Title
`CareBridge Navigator (Dr. T — CareBridge)`

### Short Description (Elevator Pitch)
`Non-emergency administrative care coordination with a 4-bucket provenance model, PHI minimization, and human-approved follow-up.`

### Full Project Description
CareBridge Navigator is a non-emergency administrative care-navigation workspace built for teams coordinating post-visit follow-ups across Jira Service Management and Confluence, paired with a Dr. T companion web workspace (`?tab=carebridge`).

Its centerpiece is the **four-bucket Care Re-entry Brief**, which refuses to blend confirmed records with informal notes, AI output, or gaps:
1. **Verified Source Information** — authorized Jira Service Management and Confluence records with traceable IDs and sanitized links (sample fixtures are never promoted here).
2. **User-Recorded Information** — administrative tasks stored in a user-scoped vault with immutable audit trails.
3. **AI-Generated Suggestion — Unconfirmed** — inferred or summarized next administrative steps clearly marked for human review.
4. **Missing or Unavailable Context** — absent records, outages, or permission blocks reported transparently instead of appearing as confirmed empty results.

CareBridge enforces default-off, revocable consent, deterministic PHI/diagnostic-claim minimization before storage or transmission, strict `https://*.atlassian.net` URL sanitization, `GET`-only retry isolation, and server-issued, account-bound, payload-bound human-approval challenges (`300s` TTL, `600s` replay tombstone, atomic `FAIL_IF_EXISTS` claim semantics) before any consequential follow-up write. It is **not** a clinical, diagnostic, or emergency-response tool.

Live Atlassian REST acceptance remains pending a fresh backend runtime. The latest check used stale PID `337` (started `2026-12-21T05:28:28Z`) and returned HTTP `401 AUTHENTICATED_FAILED` (trace `6297af62b9a14f30abe888e5a86bc4f8`); the replacement API token has not yet been tested, authenticated `forge lint` awaits a local Forge CLI session, and production remains pinned on `21ad52b2`. The companion web workspace includes an explicitly labeled **Sample Preview Sandbox** for honest, synthetic-only walkthroughs alongside verified CI Run #128 (`50484923311`), `33/33` Forge tests, and `15/15` root CareBridge tests.

### Problem
Healthcare administrative care coordination routinely fragments across service requests, clinic knowledge pages, and informal task lists. When coordinators resume a case days later, they struggle to separate verified system records from user notes, unconfirmed AI suggestions, and missing context — creating real risk of acting on stale, incomplete, or unverified text.

### Solution
CareBridge Navigator organizes non-emergency post-visit follow-up coordination inside a traceable workspace built for Jira Service Management and Confluence (with an accompanying Dr. T web workspace and explicitly labeled Sample Preview Sandbox). It enforces a strict **four-bucket provenance model** — separating:
1. **Verified Source Information** (authorized JSM & Confluence records with traceable IDs and sanitized links — sample fixtures are never promoted here),
2. **User-Recorded Information** (tasks in a user-scoped vault with immutable audit trails),
3. **AI-Generated Suggestion — Unconfirmed** (inferred or summarized next administrative steps clearly badged as unconfirmed for human review), and
4. **Missing or Unavailable Context** (distinguishing outages and permissions errors from confirmed empty results).

CareBridge is explicitly **not** a clinical tool: it does not diagnose, prescribe, recommend treatment, or handle emergencies.

### Innovation
Instead of offering generic AI summarization, CareBridge treats **provenance, uncertainty disclosure, and human approval** as first-class product primitives:
- Refuses to blend verified source facts, user notes, AI drafts, and missing context.
- Enforces explicit, default-off, revocable consent before any external Atlassian or AI action.
- Blocks consequential JSM writes behind server-issued, account-bound, payload-bound approval challenges (`300s` TTL, `600s` replay tombstone, atomic `FAIL_IF_EXISTS` claim semantics).
- Performs deterministic PHI/PII and diagnostic-claim blocking prior to storage or outbound requests, redacting audit logs and Confluence titles automatically.
- Keeps `GET`-only retry isolation (`POST`/`PUT` writes are never auto-retried) and strict `https://*.atlassian.net` URL allowlisting with `redirect: 'manual'`.

### Technical Implementation
- **Atlassian Forge App (`apps/carebridge-forge/`, `nodejs22.x`):** Declares `jira:issuePanel`, `jira:globalPage`, `jiraServiceManagement:portalRequestDetailPanel`, `confluence:globalPage`, `confluence:contentAction`, a Rovo agent (`carebridge-navigator`, `"CareBridge Care Navigator"`), four read-only `GET` Rovo action handlers (`summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff`), and Custom Entity Store entity `carebridge-approval-claims`.
- **Companion Dr. T Web Workspace (`?tab=carebridge`):** React, TypeScript, Tailwind CSS, Express server-side proxy (`/api/carebridge/*`), sanitized runtime diagnostics (`configDiagnostics` preserving upstream HTTP status codes without leaking secrets), and owner-isolated Firebase Firestore (`carebridge_*` collections with immutable audit rules).
- **Security & Guardrails:** 9 documented Forge scopes (zero external egress declared), shared deterministic PHI guard (`src/utils/carebridgePhiGuard.ts`), strict Atlassian host/path/control-character sanitization, and automated manifest & Marketplace docs validators.

### Atlassian Technologies Used
- Atlassian Forge (`nodejs22.x`, Custom UI, Custom Entity Store, `@forge/api`, `@forge/bridge`, `@forge/kvs`, `@forge/resolver`)
- Jira (`jira:issuePanel`, `jira:globalPage`)
- Jira Service Management (`jiraServiceManagement:portalRequestDetailPanel`, JSM REST adapters)
- Confluence (`confluence:globalPage`, `confluence:contentAction`, Confluence search adapters)
- Rovo (`rovo:agent` and 4 read-only `GET` actions — **declared and unit-tested; live Rovo invocation NOT yet independently verified**)

*Do NOT claim:* Best Atlassian MCP, Best Teamwork Graph, Best Marketplace-Published App, or **Best Agents** (only select *Best Agents* if live Rovo visibility and invocation are actually demonstrated before submission).

### Testing and Evidence
- **GitHub Actions (`CareBridge Forge Verification`, Run #128):** `completed/success` on commit `318693ebcdbc9427a5f51f8808740ce6aab93e80` — https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311
- **Local Forge Suite (`apps/carebridge-forge`, Dec 20, 2026):** `npm ci` (`138` pkgs), `tsc --noEmit`, `test:all` (**`33/33`** passed: `24` approval/security/TTL/`FAIL_IF_EXISTS` + `9` Rovo actions), `build:ui` (`235.7kb`), `validate:manifest` (`5` functions, `4` Rovo actions, `9` scopes), Rovo name/key limits check — all **PASS**.
- **Root CareBridge Suite (`npm run test:carebridge`, Dec 20, 2026):** **`15/15`** passed (guards, PHI scan, verifier, Express routes, Firestore rules, HTTP `401` preservation, `POST` non-retry isolation).
- **Marketplace Docs Validator:** **PASS** (`7` docs, `9` scopes covered, App ID `ffcf37e7-dc12-4199-9be4-363d7f477cda` matched, `0` forbidden tokens).
- **Production build & TypeScript:** `compile_applet` and `lint_applet` (`tsc --noEmit`) — **PASS**.

### Limitations (Honest Disclosure)
- **Live Atlassian integration acceptance is currently BLOCKED pending a fresh runtime:** The latest diagnostic at `2026-12-21T06:00:16Z` still ran against backend PID `337`, started at `2026-12-21T05:28:28Z`, before the replacement API token could be loaded. Jira `GET /rest/api/3/myself` returned HTTP `401 AUTHENTICATED_FAILED` on that stale process (trace `6297af62b9a14f30abe888e5a86bc4f8`). **The replacement token has not been tested.** The backend/container must start as a new process before authentication can be evaluated; do not rotate another token based on this stale-process result.
- **Unverified live surfaces:** Jira issue panel, JSM portal inner request UI, Confluence pages, live Rovo agent invocation, and live storage TTL/concurrency acceptance are not yet independently verified under a live HTTP `200` session.
- **Tooling & distribution:** Authenticated `forge lint` requires a local Forge CLI session. Production Forge deploy remains pinned to `21ad52b2a26348f2a9cb258d170468f0708862ff` (gated pending owner approval).
- **Not published on Marketplace:** No Marketplace listing or review submission is claimed.
- **Sample Preview Sandbox:** The `?tab=carebridge` preview mode uses synthetic local fixtures labeled `Sample Fixture` and never impersonates live Jira, JSM, Confluence, or Rovo data.

### Demo Video Status
**Recorded and submitted (owner-reported).** The public URL was not present in the repository materials available for this documentation update, so no URL is invented here. This section is a status record, not a request to re-record or resubmit.

### Working Product or Installation URL
- **Public source repository:** https://github.com/Zenieverse/Dr.-T
- **Shared Dr. T Preview URL (includes `?tab=carebridge` Sample Preview Sandbox):** https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=carebridge
- **Judge Forge Installation URL:** Issued/shared by the owner (owner-reported). The signed URL is intentionally omitted from this public file because it contains a bearer-like signature. Judges should use the installation link supplied in the Devpost submission.
- **Installation verification:** External judge installation has not been independently verified in this repository update. The app ID and link structure were checked previously; that does not establish successful installation.
