# CareBridge Navigator — Permission & Storage Justification

**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Manifest Source:** `apps/carebridge-forge/manifest.yml`  
**Authorization Model:** 100% `api.asUser()` (zero `api.asApp()` calls)  
**External Egress Permissions:** **None** (`permissions.external` is not declared)

Each entry below is drafted to satisfy Atlassian Marketplace reviewer expectations (clear, specific functional justification per scope, minimum 250 characters where appropriate).

---

## 1. Declared OAuth / Forge Scopes (9 Total)

### 1. `read:jira-work`
**Where used:** Jira issue panel (`carebridge-jira-issue-panel`), Jira global page (`carebridge-jsm-hub`), and Rovo actions referencing Jira issue keys.  
**Justification:** CareBridge Navigator requires `read:jira-work` to support Jira issue context integration when opened from a Jira issue panel or referenced in care-navigation workflows. The app never runs `asApp()` queries and only accesses issue context permitted to the currently signed-in user. No bulk issue scraping, exports, or background indexing are performed.

### 2. `write:jira-work`
**Where used:** Declared alongside Jira Service Management request creation capabilities.  
**Audit Transparency Note (Least-Privilege Review):** In the current `v1.0.0` implementation reviewed on 2026-12-18, CareBridge creates follow-up requests exclusively through the Jira Service Management REST endpoint (`POST /rest/servicedeskapi/request`), which is governed by `write:servicedesk-request`, and does not directly call Jira issue write endpoints (`/rest/api/3/issue`). CareBridge retains `write:jira-work` pending an authenticated `forge lint` check confirming whether JSM request creation or future Jira task linking requires it. If not required by `forge lint`, Zenieverse recommends removing `write:jira-work` in a subsequent release.

### 3. `read:servicedesk-request`
**Where used:** `fetchJsmServiceDesks`, `fetchJsmRequests`, and `fetchJsmRequestByKey` in `apps/carebridge-forge/src/index.ts`.  
**Justification:** CareBridge Navigator uses `read:servicedesk-request` under `api.asUser()` to retrieve authorized Jira Service Management service desks (`/rest/servicedeskapi/servicedesk`), available request types (`/requesttype`), recent follow-up requests (`/request?limit=12`), and individual request details (`/request/{issueKey}`) so users can view verified request status inside the 4-bucket Care Re-entry Brief, JSM portal panel, and Rovo read-only actions. Returned summaries are filtered through CareBridge's privacy guard before display.

### 4. `write:servicedesk-request`
**Where used:** `createJsmRequest` in `apps/carebridge-forge/src/index.ts`, called solely by `createJsmFollowUpConfirmedInForge`.  
**Justification:** CareBridge Navigator uses `write:servicedesk-request` strictly when an authorized user explicitly confirms creation of a new non-emergency administrative follow-up request in Jira Service Management (`POST /rest/servicedeskapi/request`). Before executing any write, the backend enforces (a) data-minimization and non-diagnostic input checks, (b) a server-issued approval token bound to the caller's Atlassian account ID and SHA-256 payload digest, (c) a `300`-second expiration window, and (d) an atomic single-use `FAIL_IF_EXISTS` claim in Forge Custom Entity Store. Rovo actions are strictly read-only (`actionVerb: GET`) and never invoke this write path.

### 5. `read:page:confluence`
**Where used:** `fetchConfluencePageById` in `apps/carebridge-forge/src/index.ts` (`/wiki/api/v2/pages/{pageId}?body-format=atlas_doc_format`).  
**Justification:** CareBridge Navigator uses `read:page:confluence` under `api.asUser()` when a user opens the Confluence content action (`Link Care Guidance to CareBridge`) or records a task linked to a Confluence page ID. It reads the authorized page metadata to verify existence, capture the safe relative/Atlassian URL, and link the guidance reference into the user's isolated CareBridge workspace.

### 6. `read:confluence-content.summary`
**Where used:** `searchConfluencePages` and page summary display across the Care Re-entry Brief, Confluence global page, and `retrieve-care-knowledge` Rovo action.  
**Justification:** CareBridge Navigator uses `read:confluence-content.summary` to display concise page titles and excerpts returned by Confluence under the invoking user's permissions. Displaying summaries lets coordinators confirm whether a guidance page is relevant before opening the source record in Confluence. Excerpts are scrubbed through CareBridge's privacy guard before being returned to the UI or Rovo.

### 7. `search:confluence`
**Where used:** `searchConfluencePages` in `apps/carebridge-forge/src/index.ts` (`/wiki/rest/api/content/search?cql=...&limit=10&expand=space`).  
**Justification:** CareBridge Navigator uses `search:confluence` to run user-scoped CQL page searches (`type=page` plus sanitized administrative search terms) for the 4-bucket Care Re-entry Brief and the `retrieve-care-knowledge` Rovo action. Search input is checked by `sanitizeSearchQuery`, which blocks personal identifiers and strips CQL control delimiters (`"`, `\`, `;`, `{`, `}`, `[`, `]`).

### 8. `read:confluence-space.summary`
**Where used:** `expand=space` parameter in `searchConfluencePages` (`apps/carebridge-forge/src/index.ts`).  
**Justification:** CareBridge Navigator uses `read:confluence-space.summary` to include the Confluence space key alongside retrieved page references so users and Rovo responses preserve clear source provenance (distinguishing, for example, space `PM` templates from dedicated care-coordination spaces).

### 9. `storage:app`
**Where used:** Forge Key-Value Store (`@forge/kvs`) and Forge Custom Entity Store (`carebridge-approval-claims`).  
**Justification:** CareBridge Navigator uses `storage:app` solely inside Atlassian-managed Forge storage to persist (a) each user's isolated administrative workspace vault (`carebridge:v1:user:<accountId>:workspace`) containing tasks, linked record IDs, and sanitized audit entries, and (b) short-lived JSM write approval challenges and replay-prevention tombstones in the `carebridge-approval-claims` Custom Entity Store. No data is exported to external databases.

---

## 2. Custom Entity Store Declaration

**Entity Name:** `carebridge-approval-claims`  
**Declared Attributes:**
- `accountId` (`string`) — Atlassian account ID of the authenticated user who requested the approval challenge.
- `claimedAt` (`string`) — ISO-8601 timestamp when a single-use approval token was consumed (epoch sentinel prior to claim).
- `payloadDigest` (`string`) — Hex SHA-256 hash of the normalized, minimized JSM request payload (`serviceDeskId`, `requestTypeId`, `summary`, `description`, optional `taskIdToLink`).
- `expiresAt` (`string`) — ISO-8601 expiry timestamp of the approval challenge.

**TTL & Policy:**
- Pending approval challenge: `ttl: 300s`, `keyPolicy: 'FAIL_IF_EXISTS'`.
- Consumed replay-prevention tombstone (`<challengeKey>:consumed`): `ttl: 600s`, `keyPolicy: 'FAIL_IF_EXISTS'`.
- Workspace vault in standard Forge KVS (`carebridge:v1:user:<accountId>:workspace`): **No fixed TTL** currently configured; disclosed in `docs/CAREBRIDGE_PRIVACY_POLICY.md`.

---

## 3. Portal Unlicensed Access Justification

The `jiraServiceManagement:portalRequestDetailPanel` module declares:
```yaml
unlicensedAccess:
  - customer
  - unlicensed
```
This allows authorized JSM portal customers viewing their own follow-up request detail page to mount the **CareBridge — Portal Follow-Up Status** panel. All API access inside the resolver continues to enforce `api.asUser()` and account-scoped storage keys (`req.context?.principal?.accountId || req.context?.accountId`), so portal users cannot view another user's CareBridge workspace or unauthorized Jira/Confluence records.
