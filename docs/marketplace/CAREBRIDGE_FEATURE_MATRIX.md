# CareBridge Navigator — Feature & Verification Matrix

**Date:** 2026-12-18  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Remote `main` Baseline Verified:** `21ad52b2a26348f2a9cb258d170468f0708862ff`  
**Production Deploy Run:** [GitHub Actions run 50439172847](https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847) (`success`, `2026-12-19T03:44:19Z`)

## Status Legend
- **A** — Implemented and verified (with exact evidence noted).
- **B** — Implemented, automated tests pass, but **not yet independently verified live** in signed-in Atlassian Cloud.
- **C** — Missing or not implemented in current repository.
- **D** — Requires Atlassian account-owner action in Developer Console, Partner Portal, or live site.

| Feature / Requirement | Status | Evidence & Remaining Gate |
| --- | --- | --- |
| Registered Forge app identity (`nodejs22.x`) | **A** | `apps/carebridge-forge/manifest.yml`; strict `validate:manifest` PASS (`5` functions, `4` Rovo actions, `9` scopes). |
| Production Forge environment deployment | **A** | [Run 50439172847](https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847) ran `forge lint --non-interactive` and `forge deploy --environment production --non-interactive` (`success` on `21ad52b2`). Local hardening edits in this workspace are **not yet deployed**. |
| Development Forge deployment & Jira/Confluence install | **A** | Dev install workflow [run 50236303770](https://github.com/Zenieverse/Dr.-T/actions/runs/50236303770) reported Jira and Confluence `Up-to-date`. |
| Production site installation (Jira + Confluence) | **D** | Prod deploy workflow explicitly does **not** install onto sites or enable sharing. Verify/install via Developer Console. |
| Jira global page (`carebridge-jsm-hub`) + 4-bucket brief | **A** | Signed-in rendered output documented in `docs/CAREBRIDGE_LIVE_ACCEPTANCE_2026-12-18.md` showing `CR2-1`–`CR2-4` and 4 Confluence PM references. |
| Synthetic JSM create & read-back (`CR2-4`) | **A** | Explicitly approved administrative request `CR2-4` created and read back (`To Do`). `CR2-1`, `CR2-2`, `CR2-3` remain unchanged. |
| JSM portal request detail panel (`carebridge-jsm-portal-panel`) | **B** | Module is mounted on `CR2-4` portal view (`unlicensedAccess: [customer, unlicensed]`). Inner status content and user interaction remain unverified live. |
| Jira issue panel (`carebridge-jira-issue-panel`) | **B** | `CR2-4` issue detail is visible; CareBridge issue-panel inner content and interaction not yet verified live. |
| Confluence global page (`carebridge-confluence-hub`) | **B** | Declared in manifest; live UI navigation/rendering on Confluence Cloud not yet verified. |
| Confluence content action (`carebridge-confluence-knowledge-link`) | **B** | Implemented with `linkConfluencePage` resolver; live UI execution not yet verified. |
| Rovo agent (`carebridge-navigator`) + 4 read-only `GET` actions | **B** | All 4 actions verified in automated unit tests (`test/rovo-actions.test.mjs`). Live visibility and invocation in Rovo UI remain unverified. |
| Per-account task ledger persistence & isolation | **B** | Automated round-trip & cross-account isolation tests PASS. Live UI persistence user-confirmed for `CB-TASK-TEST-001` across refresh, but independent read-back/screenshot not yet captured. |
| Privacy & non-diagnostic input/source guard | **A (unit)** / **B (live)** | Blocks emails, SSNs, MRNs, DOBs, diagnostic biomarkers, and prescribing phrases; screens source text and (with local hardening fix) redacts Confluence titles before writing to `auditLog`. |
| Server-issued approval challenge & replay protection | **A (unit)** / **B (live)** | Automated tests verify `300s` challenge TTL, `600s` tombstone TTL, payload binding, cross-account rejection, and 5-way concurrent `FAIL_IF_EXISTS` contention. Live Forge runtime TTL expiry & concurrent `FAIL_IF_EXISTS` remain open. |
| Automated workspace retention/deletion schedule | **C** | Not implemented. Forge KVS workspace vault has no fixed TTL; disclosed honestly in `docs/CAREBRIDGE_PRIVACY_POLICY.md`. |
| Automated `write:jira-work` scope usage | **C** | Scope is declared in `manifest.yml` but unused by current REST calls (all writes target JSM Service Desk API). Candidate for future least-privilege removal after `forge lint` verification. |
| Inline confirmation modal (replacing `window.confirm`) | **C** | Current `ui/src/main.ts` uses `window.confirm()` before submitting the approval token; some sandboxed browsers may suppress native modals. |
| Forge `app.licensing` / multi-product Marketplace config | **C / D** | Not yet configured in `manifest.yml`. Verify paid multi-product Marketplace requirement in Partner Portal before submission. |
| External egress (`external.fetch`) | **N/A (None)** | Zero external fetch permissions declared; zero outbound HTTP calls in Forge backend code. |
| Developer Console Sharing & installation link | **D** | Not yet configured or verified. Must be enabled by Atlassian account owner in Developer Console. |
| Partner Portal listing, Privacy/Security tab, & review ticket | **D** | Not yet created or submitted. |
| Five genuine signed-in screenshots & demo video (<5 min) | **D** | Brand artwork generated in-session (save from chat preview for upload); live Atlassian UI screenshots and YouTube video still required. |
| Privacy Policy & Terms of Service | **A (docs)** / **D (legal review)** | Published at `docs/CAREBRIDGE_PRIVACY_POLICY.md` and `docs/CAREBRIDGE_TERMS_OF_SERVICE.md` on `main`. Jurisdiction-specific legal review recommended before commercial release. |
