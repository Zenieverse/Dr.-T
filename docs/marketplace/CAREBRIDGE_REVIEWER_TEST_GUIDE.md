# CareBridge Navigator — Marketplace Reviewer Test Guide

**App Name:** CareBridge Navigator  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Current Synced `main` Candidate:** `318693ebcdbc9427a5f51f8808740ce6aab93e80` ([CareBridge Forge Verification run #128](https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311))  
**Current Production Forge Deployment:** `21ad52b2a26348f2a9cb258d170468f0708862ff` ([run 50439172847](https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847))  
**Intended Review Scope:** Authorized Jira Service Management + Confluence Cloud test site (with Rovo enabled if testing the agent).  
**Safety Policy:** **Synthetic administrative data only.** Do **not** enter real patient names, MRNs, SSNs, DOBs, diagnoses, lab values, or emergency instructions.

> **Protected Fixtures on `zenieverse.atlassian.net`:** **Do NOT modify, transition, or delete `CR2-1`, `CR2-2`, or `CR2-3`.** `CR2-4` is a synthetic administrative request reserved for read-only verification. On a reviewer-owned test site, create fresh synthetic fixtures below.

---

## 1. Synthetic Test Fixtures (Safe Administrative Data)

- **JSM Service Desk:** Any sandbox service desk with at least one request type (e.g., `Ask a question`).
- **Sample JSM Request:** Summary `Confirm clinic transport scheduling window`; Description `Synthetic administrative coordination test only. No patient or clinical information.`
- **Sample Confluence Page:** Title `Administrative Post-Visit Follow-Up Checklist`; Body `Synthetic checklist: confirm appointment date, verify transport contact window, note whether administrative follow-up is needed.`

---

## 2. Step-by-Step Verification Scenarios

### Scenario A — Jira Global Page & 4-Bucket Brief
1. Open **Apps → Dr. T — CareBridge Navigator**.
2. **Expected:** Non-clinical safety banner renders; 4-bucket Care Re-entry Brief separates (1) Verified Source Information, (2) User-Recorded Information, (3) AI-Generated Suggestion — Unconfirmed, and (4) Missing or Unavailable Context; zero raw account IDs or credentials appear.

### Scenario B — Task Ledger Persistence & Privacy Guard
1. Submit a task with `patient@example.invalid` in the description → **Expected:** blocked with `DATA_MINIMIZATION_BLOCKED`.
2. Submit a diagnostic phrase (`You have diabetes and should start taking medication`) → **Expected:** blocked with `NON_DIAGNOSTIC_POLICY_BLOCKED`.
3. Submit a clean synthetic task (e.g., `CB-TASK-TEST-001` — `Verify non-emergency administrative follow-up checklist`), refresh, and independently confirm it persists in Bucket 2.
4. *(Optional multi-user check)* Sign in as a second Atlassian user → **Expected:** isolated per-`accountId` vault does not show the first user's task.

### Scenario C — Jira Issue Panel & JSM Portal Request Detail Panel
1. Open `CR2-4` (or sandbox request) in Jira Agent View → inspect **CareBridge — Follow-Up Continuity** panel and **Open in JSM** link.
2. Open the same request in JSM Customer Portal → inspect **CareBridge — Portal Follow-Up Status** (`customer` / `unlicensed` access).

### Scenario D — Confluence Global Page & Content Action
1. Open **Apps → Dr. T — CareBridge Knowledge Hub** in Confluence.
2. On the synthetic checklist page, trigger **⋯ → Link Care Guidance to CareBridge** and click **Link Guidance to CareBridge**.
3. **Expected:** Confirmation notice displays; returned title/excerpt/URL are sanitized before display or audit logging.

### Scenario E — Confirmation-Gated JSM Follow-Up Creation & Approval Controls
1. Submit **without** ticking the confirmation box → **Expected:** blocked client-side.
2. Tick confirmation, submit, and click **Cancel** on the prompt → **Expected:** `Request not created. Approval was not submitted.`
3. *(Optional sandbox write test)* Confirm creation → **Expected:** creates exactly one synthetic JSM request via single-use server-issued token (`300s` challenge TTL, `600s` replay tombstone TTL, atomic `FAIL_IF_EXISTS`).

### Scenario F — Rovo Agent (`carebridge-navigator`) & 4 Read-Only Actions
1. `summarize-care-context`
2. `retrieve-care-knowledge`
3. `summarize-followup-tasks`
4. `prepare-care-handoff`

**Expected:** Every action includes the unverified AI banner, non-clinical notice, source provenance, and explicit missing-context reporting; all 4 actions use `actionVerb: GET` and never create JSM requests.

---

## 3. Known Limitations & Release Alignment
- **Production vs. `main`:** Forge production runs `21ad52b2`, while `main` (`318693eb`) contains additional URL/return-value sanitization hardening and regression tests (`CareBridge Forge Verification` run #128). Production deployment awaits explicit owner approval after dev acceptance.
- **No automatic KVS vault TTL:** Approval claims (`300s`) and tombstones (`600s`) auto-expire; user workspace vaults persist until removed manually/via support.
- **Native `window.confirm()` prompt:** Allow browser modal dialogs when testing Scenario E.
- **External Rovo availability:** Rovo agent testing requires a site with Atlassian Rovo enabled.
- **Uninstall & cleanup:** Uninstalling CareBridge revokes site access; synthetic Jira/Confluence test records can be removed manually by a site admin.
