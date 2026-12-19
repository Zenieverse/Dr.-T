# CareBridge Navigator — Marketplace Reviewer Test Guide

**App Name:** CareBridge Navigator  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Intended Review Account Scope:** Authorized Jira Service Management + Confluence Cloud test site (with Rovo enabled if testing the agent).  
**Safety Policy:** **Synthetic administrative data only.** Do **not** enter real patient names, MRNs, SSNs, DOBs, diagnoses, lab values, or emergency instructions.

> **Protected Fixtures on Zenieverse Reference Site:** If reviewing inside `zenieverse.atlassian.net`, **do NOT modify, transition, or delete `CR2-1`, `CR2-2`, or `CR2-3`.** `CR2-4` is a synthetic administrative request created for read-only verification. On a reviewer-owned test site, create a fresh synthetic JSM project and Confluence page using the templates below.

---

## 1. Synthetic Test Fixtures (Safe Administrative Data)

Create the following inside your review test site:
- **JSM Service Desk:** Any sample service desk (e.g., `Care Navigation Sandbox`) with at least one request type (e.g., `Ask a question`).
- **Sample JSM Request:**
  - Summary: `Confirm clinic transport scheduling window`
  - Description: `Synthetic administrative coordination test only. No patient or clinical information.`
- **Sample Confluence Page:**
  - Title: `Administrative Post-Visit Follow-Up Checklist`
  - Body: `Synthetic checklist: confirm appointment date, verify transport contact window, note whether administrative follow-up is needed.`

---

## 2. Step-by-Step Verification Scenarios

### Scenario A — Jira Global Page & 4-Bucket Brief
1. Navigate to **Apps → Dr. T — CareBridge Navigator**.
2. **Expected:**
   - Displays the non-clinical administrative safety notice banner.
   - Renders the **Care Re-entry Brief** with four distinct buckets:
     1. *Verified Source Information* (authorized JSM requests and Confluence pages with `Source` buttons).
     2. *User-Recorded Information* (empty initially until a task is added).
     3. *AI-Generated Suggestion — Unconfirmed* (clearly labeled as unverified).
     4. *Missing or Unavailable Context* (explicitly lists missing tasks/records or API outages).
   - No raw Atlassian account IDs or credentials appear anywhere in the UI.

### Scenario B — Task Ledger Persistence & Privacy Guard
1. Submit a task with a synthetic email address in the description (e.g., `Contact person@example.invalid`).
   - **Expected:** Blocked with `DATA_MINIMIZATION_BLOCKED`; nothing is saved.
2. Submit a diagnostic phrase (e.g., `You have diabetes and should start taking medication`).
   - **Expected:** Blocked with `NON_DIAGNOSTIC_POLICY_BLOCKED`; nothing is saved.
3. Submit a valid administrative task:
   - Context: `Post-Visit Scheduling`
   - Description: `Verify non-emergency administrative follow-up checklist`
   - Priority: `Routine`
   - Assignee: `Care Navigation Coordinator`
   - **Expected:** Task saves (`Saved CareBridge follow-up task cb-task-...`), appears in Bucket 2, and persists across page refresh.
4. (Optional multi-user check) Sign in as a second Atlassian user on the same site.
   - **Expected:** The second user does **not** see the first user's tasks (per-`accountId` Forge KVS isolation).

### Scenario C — Jira Issue Panel & JSM Portal Request Detail Panel
1. Open the synthetic JSM request in **Jira Agent View** and check the **CareBridge — Follow-Up Continuity** issue panel.
   - **Expected:** Shows `Current JSM Request: <KEY>` and the **Open in JSM** button along with the 4-bucket brief.
2. Open the same request in the **JSM Customer Portal** and inspect **CareBridge — Portal Follow-Up Status**.
   - **Expected:** Panel mounts cleanly for `customer` / `unlicensed` portal roles without exposing unauthorized data or throwing a Forge Bridge error.

### Scenario D — Confluence Global Page & Content Action
1. Navigate to **Apps → Dr. T — CareBridge Knowledge Hub** in Confluence.
   - **Expected:** Renders the CareBridge workspace cleanly without errors.
2. Open the synthetic Confluence page `Administrative Post-Visit Follow-Up Checklist`.
3. Trigger **⋯ → Link Care Guidance to CareBridge**.
4. Click **Link Guidance to CareBridge**.
   - **Expected:** Shows confirmation notice `Linked Confluence guidance "..." to CareBridge.` and logs the sanitized event in the user's vault.

### Scenario E — Confirmation-Gated JSM Follow-Up Creation
1. In the **Create Jira Service Management Follow-Up Request** form, enter a verified Desk ID and Request Type ID (auto-populated from readable desks when available), a minimal administrative summary, and notes.
2. Attempt submitting **without** checking the confirmation checkbox.
   - **Expected:** Blocked before calling the backend write resolver.
3. Check the confirmation checkbox, click **Confirm & Create JSM Request**, and click **Cancel** on the confirmation prompt.
   - **Expected:** Reports `Request not created. Approval was not submitted.` — zero JSM issues created.
4. (Optional write test on reviewer sandbox site) Repeat and click **OK** on the confirmation prompt.
   - **Expected:** Creates exactly one synthetic JSM request and links its key inside the workspace.

### Scenario F — Rovo Agent (`carebridge-navigator`) & 4 Read-Only Actions
Open Rovo Chat (if enabled on the site), select **CareBridge Care Navigator**, and test:
1. `summarize-care-context` — *"Summarize my authorized care-navigation context and open follow-up tasks"*
2. `retrieve-care-knowledge` — *"Search Confluence knowledge pages for post-visit follow-up instructions"*
3. `summarize-followup-tasks` — *"Summarize follow-up task deadlines and JSM request status"*
4. `prepare-care-handoff` — *"Prepare a care-navigation handoff showing missing information"*

**Expected for all 4 actions:**
- Output includes the unverified AI banner and non-clinical disclaimer.
- Verified Atlassian sources are separated from user-recorded tasks and AI suggestions.
- Missing or inaccessible records are explicitly reported rather than invented.
- Zero JSM write operations occur (all actions use `actionVerb: GET`).

---

## 3. Known Limitations Reviewers Should Expect
- **No automated Forge KVS retention TTL:** Approval challenges (`300s`) and replay tombstones (`600s`) expire automatically, but user workspace vaults persist until deleted manually/via support.
- **Native `window.confirm()` prompt:** Final JSM creation uses `window.confirm()` in Custom UI; ensure browser pop-up/modal blockers are disabled when testing Scenario E.
- **External Rovo availability:** Rovo agent testing requires a site with Atlassian Rovo enabled.
- **Non-clinical scope:** CareBridge intentionally blocks medical diagnostic/prescribing inputs.
- **Production vs. candidate commit:** GitHub Actions run `50439172847` deployed commit `21ad52b2a26348f2a9cb258d170468f0708862ff` to Forge production. Remote `main` (`68884e0d4f99c085ef57d1c9790b3d8898e7183f`) passed `CareBridge Forge Verification` (run `50445738465`), and additional URL/return-value sanitization hardening prepared locally should be synced and deployed after dev acceptance before final Marketplace review.

---

## 4. Uninstall & Data Handling
Uninstalling CareBridge Navigator from **Administration → Manage apps** revokes its access to the test site. Synthetic JSM requests and Confluence pages created during testing remain inside the test site and can be deleted manually by a site administrator.
