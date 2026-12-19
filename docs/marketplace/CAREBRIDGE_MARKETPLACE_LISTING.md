# CareBridge Navigator — Atlassian Marketplace Listing Package

**Product Name:** CareBridge Navigator  
**Publisher:** Zenieverse (Zen Zen)  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Version Baseline:** `1.0.0` (Forge runtime `nodejs22.x`)  
**Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Support Channel:** `https://github.com/Zenieverse/Dr.-T/issues`  
**Privacy Policy:** `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_PRIVACY_POLICY.md`  
**Terms of Service:** `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_TERMS_OF_SERVICE.md`

> **Listing Compliance Notice:** CareBridge Navigator is a **non-emergency administrative care-navigation and follow-up coordination** tool. It does not provide medical advice, diagnosis, clinical triage, prescriptions, or treatment recommendations, and is not marketed as an EHR or HIPAA-certified clinical system. CareBridge is an independent app built by Zenieverse — not an Atlassian product.

---

## 1. Copy-Ready Partner Portal Fields

### App Name (Max 80 chars)
`CareBridge Navigator — Care Coordination`

### Tagline / Summary (Max 150 chars)
`Non-emergency administrative care navigation for Jira Service Management, Confluence, and Rovo with strict 4-bucket source provenance.`

### Categories (Recommended)
- Primary: **IT & help desk** (or **Healthcare** / **Industry solutions**, if available in Partner Portal)
- Secondary: **Knowledge management** / **Workflow**

### Full Description (Markdown / Copy-Ready)

**Keep administrative follow-up coordination clear, grounded, and separated from AI drafts.**

CareBridge Navigator connects **Jira Service Management**, **Confluence**, and **Atlassian Rovo** to help authorized care coordinators and administrative teams manage non-emergency follow-up logistics without losing track of where information came from.

#### Strict 4-Bucket Care Re-entry Brief
Every workspace view and Rovo handoff separates information into four transparent buckets:
1. **Verified Source Information** — Live Jira Service Management request metadata and Confluence page references retrieved under the current user's permissions (`api.asUser()`).
2. **User-Recorded Information** — Administrative follow-up tasks saved to the user's isolated Forge workspace ledger (context label, description, priority, optional target date, assignee label, status).
3. **AI-Generated Suggestion — Unconfirmed** — Clearly labeled administrative next-step suggestions marked as unverified until reviewed by an authorized human.
4. **Missing or Unavailable Context** — Explicit reporting of missing fields, empty search results, or unavailable Atlassian sources — outages are never silently presented as "no results."

#### Key Capabilities
- **Jira & JSM Surfaces:** Jira issue panel (`CareBridge — Follow-Up Continuity`), Jira global page (`Dr. T — CareBridge Navigator`), and JSM customer portal request detail panel (`CareBridge — Portal Follow-Up Status` with `customer` and `unlicensed` portal access).
- **Confluence Knowledge Integration:** Confluence global page (`Dr. T — CareBridge Knowledge Hub`) and page content action (`Link Care Guidance to CareBridge`) to retrieve and link authorized administrative guidance.
- **Rovo Agent (`CareBridge Care Navigator`):** Four read-only (`GET`) Rovo actions — `summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, and `prepare-care-handoff` — constrained by non-diagnostic guardrails and explicit missing-context reporting.
- **Data-Minimized, Confirmation-Gated JSM Writes:** Creating a JSM follow-up request requires an explicit checkbox confirmation, a confirmation prompt, and a server-issued, account-bound, single-use approval token stored in Forge Custom Entity Store (`300s` challenge TTL, `600s` replay tombstone TTL) with `FAIL_IF_EXISTS` atomic claim protection.
- **Privacy & Safety Guards:** Deterministic input checks block common sensitive identifiers (emails, SSN patterns, MRN, DOB, diagnostic biomarker terms) and diagnostic/medication phrases before saving tasks, searching Confluence, or creating JSM requests. Source text read into the workspace and audit log is screened using the same privacy guard.
- **Zero External Egress in Forge:** All Forge backend functions execute on Atlassian Forge (`nodejs22.x`) using `api.asUser()` with no declared `external.fetch` permissions.

#### Important Scope & Safety Boundary
CareBridge Navigator is designed strictly for **non-emergency administrative coordination** (for example: scheduling handoffs, checklist review, transport confirmation, documentation links). Do **not** enter patient health records, medical record numbers, dates of birth, diagnoses, prescriptions, or emergency information. Always verify decisions directly against authorized source records in Jira Service Management and Confluence.

---

## 2. Supported Products & Multi-Product Marketplace Requirement

The Forge manifest (`apps/carebridge-forge/manifest.yml`) declares modules across:
- **Jira / Jira Service Management Cloud:** `jira:issuePanel`, `jira:globalPage`, `jiraServiceManagement:portalRequestDetailPanel`
- **Confluence Cloud:** `confluence:globalPage`, `confluence:contentAction`
- **Atlassian Rovo:** `rovo:agent` (`carebridge-navigator`) + 4 `action` modules (`actionVerb: GET`)

> **Verified Atlassian Marketplace Policy Gate (Account-Owner Decision Required):**  
> Per official Atlassian Developer documentation (*Listing Forge apps* / *Distribute your apps*), **multi-product compatible Forge apps that declare a required Atlassian product can only be listed on the Atlassian Marketplace as paid apps — free listings are not supported for that multi-product distribution model.**  
> Before submitting in the Partner Portal, the account owner must confirm whether to:
> 1. Configure `app.licensing.enabled: true` and list as **Paid via Atlassian** (with test/evaluation tier for reviewers), **or**
> 2. Confirm current single-product vs. multi-product listing eligibility in the Partner Portal for this manifest.  
> See [CAREBRIDGE_RELEASE_CHECKLIST.md](./CAREBRIDGE_RELEASE_CHECKLIST.md) for verification details.

---

## 3. Setup Overview

1. Install CareBridge Navigator on the target Atlassian Cloud site covering **Jira (with Jira Service Management)** and **Confluence**.
2. Grant the requested scopes after administrator review (documented individually in [CAREBRIDGE_PERMISSION_JUSTIFICATION.md](./CAREBRIDGE_PERMISSION_JUSTIFICATION.md)).
3. Open **Apps → Dr. T — CareBridge Navigator** in Jira or **Dr. T — CareBridge Knowledge Hub** in Confluence to confirm the four-bucket Care Re-entry Brief loads.
4. For complete step-by-step instructions, see [CAREBRIDGE_INSTALLATION_GUIDE.md](./CAREBRIDGE_INSTALLATION_GUIDE.md).

---

## 4. FAQ

**Does CareBridge Navigator send workspace data to external AI APIs?**  
No. The Forge backend (`apps/carebridge-forge/`) declares zero `external.fetch` permissions and performs no outbound HTTP calls. All data access uses Atlassian Forge storage and `api.asUser()` calls to the customer's Atlassian Cloud site.

**Does CareBridge Navigator diagnose conditions or triage emergencies?**  
No. It is strictly for non-emergency administrative care-navigation and documentation coordination. Input guards and Rovo agent instructions explicitly block diagnostic claims and medication instructions.

**How does CareBridge handle user permissions?**  
Every Jira Service Management and Confluence request executes through `api.asUser()`. Users only see records they already have permission to access. No `api.asApp()` calls exist in the Forge codebase.

**How long is workspace data retained?**  
Short-lived JSM approval challenges expire after `300` seconds and replay tombstones after `600` seconds. The per-account workspace vault in Forge KVS does **not** currently implement an automated retention/deletion schedule (see [CAREBRIDGE_PRIVACY_POLICY.md](https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_PRIVACY_POLICY.md)).

**Does CareBridge modify existing JSM requests automatically?**  
No. All four Rovo actions are strictly read-only (`actionVerb: GET`). Creating a new JSM request requires explicit UI confirmation and a single-use server-issued approval token bound to the exact payload and user account.

---

## 5. Visual Assets & Screenshot Checklist

### Brand Artwork Committed in `6be3ac66` (No Atlassian Logos / No Fake UI)
Three cohesive Zenieverse-branded visuals are committed in `6be3ac66` (currently located under Android resource path `app/src/main/res/drawable/`; optional cleanup to move/copy into `docs/marketplace/assets/`):
- **App Logo (`1:1`):** `app/src/main/res/drawable/carebridge_marketplace_logo_1797654810999.jpg` (`307,197` bytes) — matches `apps/carebridge-forge/static/icons/carebridge.svg`.
- **Listing Banner (`16:9`):** `app/src/main/res/drawable/carebridge_listing_banner_1797654811567.jpg` (`433,351` bytes) — conceptual banner illustrating organized administrative pathways.
- **4-Bucket Workflow Illustration (`16:9`):** `app/src/main/res/drawable/carebridge_workflow_overview_1797654811485.jpg` (`389,521` bytes) — conceptual visual of the 4-bucket provenance separation model.

### Genuine Signed-In Screenshots Still Required (Account Owner Must Capture)
Do **not** substitute mockups or generated art for Marketplace product screenshots. Capture these directly from a signed-in Atlassian Cloud site using synthetic administrative data only (hide credentials, tokens, personal emails, and account IDs):
1. Jira global page showing the populated 4-bucket Care Re-entry Brief.
2. Jira issue panel mounted and rendered on synthetic request `CR2-4` (or a new test issue; do not modify `CR2-1`, `CR2-2`, or `CR2-3`).
3. JSM portal request detail panel (`CareBridge — Portal Follow-Up Status`) showing inner status content.
4. Confluence global page or content action (`Link Care Guidance to CareBridge`) linking a synthetic administrative checklist.
5. Rovo agent (`CareBridge Care Navigator`) returning a grounded action result with provenance and unverified-output notice.

### Demo Video Outline (Target: Under 5 Minutes, Public Unlisted/Public YouTube)
1. **0:00–0:35** — Problem & non-clinical administrative safety boundary.
2. **0:35–1:40** — Jira global page walkthrough & strict 4-bucket provenance brief.
3. **1:40–2:30** — Recording a synthetic follow-up task + privacy guard blocking a sample email/identifier.
4. **2:30–3:20** — Confluence knowledge hub & `Link Care Guidance to CareBridge` content action.
5. **3:20–4:15** — Rovo agent (`CareBridge Care Navigator`) executing read-only actions + explicit missing-context output.
6. **4:15–4:50** — Confirmation-gated JSM request creation flow & installation summary.
