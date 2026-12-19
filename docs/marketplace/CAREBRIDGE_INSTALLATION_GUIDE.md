# CareBridge Navigator — Installation & Setup Guide

**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Publisher:** Zenieverse  
**Supported Products:** Jira Cloud (with Jira Service Management), Confluence Cloud, Atlassian Rovo

---

## 1. Prerequisites

- An Atlassian Cloud site with **Jira Service Management** and **Confluence** enabled.
- **Site administrator** permissions to approve app installation and review the 9 declared Forge scopes.
- (Optional, for Rovo testing) **Atlassian Rovo** enabled on the site so the `CareBridge Care Navigator` agent is discoverable in Rovo Chat.
- Synthetic, non-clinical administrative test data only (do **not** enter patient records, MRNs, SSNs, DOBs, or diagnoses).

---

## 2. Installing the App

### Option A — Atlassian Marketplace (Once Published & Approved)
1. Open the CareBridge Navigator listing on Atlassian Marketplace.
2. Select **Get it now** and choose your target Atlassian Cloud site.
3. Review the requested permissions against [CAREBRIDGE_PERMISSION_JUSTIFICATION.md](./CAREBRIDGE_PERMISSION_JUSTIFICATION.md).
4. Confirm installation across both **Jira** (including Jira Service Management) and **Confluence**.

### Option B — Developer Console Share Link (Pre-Marketplace / Evaluation)
1. The app owner enables **Sharing** under **Atlassian Developer Console → CareBridge Navigator → Distribution**, selecting **Jira** and **Confluence**, and shares the generated installation URL directly with the evaluator (never commit signed installation URLs to public repositories).
2. Open the installation URL as a site administrator, select the target site, review scopes, and install into **Jira** and **Confluence**.

---

## 3. Verifying Installation Surfaces

After installation completes (and refreshing your browser):

1. **Jira Global Page:** Open **Apps → Dr. T — CareBridge Navigator** (route `carebridge`). Verify the non-clinical notice banner and the 4-bucket **Care Re-entry Brief** load.
2. **Jira Issue Panel:** Open any synthetic Jira/JSM issue and confirm the **CareBridge — Follow-Up Continuity** panel renders.
3. **JSM Portal Request Detail Panel:** Open a synthetic request in the JSM Customer Portal and confirm **CareBridge — Portal Follow-Up Status** appears and loads status information.
4. **Confluence Global Page:** Open **Apps → Dr. T — CareBridge Knowledge Hub** (route `carebridge`). Confirm the brief and forms load.
5. **Confluence Content Action:** Open any synthetic Confluence page, click **⋯ → Link Care Guidance to CareBridge**, and verify the page details appear with the **Link Guidance to CareBridge** button.
6. **Rovo Agent:** Open Rovo Chat (if enabled) and confirm **CareBridge Care Navigator** appears with its 4 conversation starters and read-only actions.

---

## 4. Recommended First-Time Smoke Test

1. In **Dr. T — CareBridge Navigator**, create a synthetic administrative task (for example: `"Verify non-emergency administrative follow-up checklist"`, Priority: `Routine`, Assignee: `Care Navigation Coordinator`).
2. Refresh the page and confirm the task appears in **Bucket 2 — User-Recorded Information**.
3. Verify the privacy guard blocks a test string containing an email address (e.g., `test@example.invalid`) without saving it.
4. Review a Confluence page summary and link it via the content action.
5. Verify **Bucket 3** labels any AI suggestion as **AI-Generated Suggestion — Unconfirmed**, and **Bucket 4** explicitly surfaces any missing fields or unavailable sources.

---

## 5. Uninstall & Data Handling Notes

- Site administrators may uninstall CareBridge Navigator at any time from **Atlassian Administration → Apps → Manage apps**.
- Uninstalling removes app access to Atlassian APIs. Records already created in **Jira Service Management** or **Confluence** remain inside the customer's Atlassian site under site retention policies.
- Per-user workspace records stored in Forge KVS do **not** currently have an automatic expiration policy; contact support via [GitHub Issues](https://github.com/Zenieverse/Dr.-T/issues) (without posting personal data or secrets) to request data-handling assistance.

---

## 6. Troubleshooting

- **"Atlassian Forge Bridge Unavailable":** Confirm CareBridge is opened inside an installed Jira/Confluence Cloud module (not directly outside the Atlassian iframe).
- **"Atlassian source unavailable":** CareBridge never masks API or permission errors as empty results. Verify the signed-in user has access to at least one JSM service desk and Confluence space, and confirm all scopes were approved during install.
- **No request types pre-filled:** Confirm the service desk exposes at least one readable request type for the signed-in user.
- **Rovo agent not visible:** Ensure Rovo is enabled on the site and the latest app deployment is installed on both Jira and Confluence.
