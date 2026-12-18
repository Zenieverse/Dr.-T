# CareBridge Privacy Policy

**Service:** Dr. T — CareBridge (Atlassian Forge app)  
**Publisher/app owner:** Zen Zen (Zenieverse)  
**Last updated:** 18 December 2026  
**Support and privacy contact:** [CareBridge support on GitHub](https://github.com/Zenieverse/Dr.-T/issues)

## 1. Scope and important boundary

CareBridge is a non-emergency administrative care-navigation and coordination tool. It is not a medical device or a substitute for a licensed clinician. It does not provide diagnosis, clinical triage, prescriptions, or treatment instructions. Do not enter patient records, medical record numbers, dates of birth, diagnostic details, or other sensitive health information.

This policy describes the CareBridge Atlassian Forge app. Atlassian products and the separate Dr. T web preview may have their own privacy terms and data practices.

## 2. Information the app processes

Depending on which app features an authorized user invokes, CareBridge may process:

- **Atlassian account identifier:** the Atlassian account ID available in the authenticated Forge context. The app uses it to separate each user's CareBridge workspace data.
- **User-entered administrative workspace data:** task identifiers, context labels, minimized task descriptions, priority, due date, assignee label, status, audit event summaries, and links or identifiers for related Jira Service Management requests or Confluence pages.
- **Atlassian source information:** limited Jira Service Management request metadata and Confluence page metadata/excerpts returned by Atlassian APIs under the current user's permissions. The app uses Atlassian's authenticated user-context access.
- **Short-lived approval records:** approval challenge and replay-protection records used to require explicit confirmation before a JSM follow-up write. The implementation sets these records with short TTLs (300 seconds for approval challenges and 600 seconds for replay-prevention tombstones).

The app's Forge manifest declares an accountId attribute for its approval-claim storage entity. Workspace records are stored in Forge KVS under a per-account key. The current implementation does not establish a fixed expiry period for the workspace vault; do not assume that all workspace tasks are automatically deleted after 90 days.

## 3. How information is used

Information is used only to:
- maintain a user's separate administrative care-navigation workspace;
- display user-recorded follow-up tasks and audit summaries;
- retrieve authorized Jira Service Management and Confluence information;
- prepare care-continuity summaries that distinguish source records, user notes, AI suggestions, and unavailable information; and
- carry out a JSM administrative follow-up only after explicit user confirmation and applicable permissions.

CareBridge is designed to minimize data. Input guards block several common personal identifiers and diagnostic or medication-related phrases. These safeguards reduce risk but cannot guarantee that every sensitive item will be detected. Users must not submit patient or clinical data.

## 4. Where information is stored and shared

CareBridge stores its workspace and short-lived approval records using Atlassian Forge storage services. Jira Service Management and Confluence information is requested from Atlassian using the invoking user's permissions. When a user explicitly confirms a JSM follow-up, the requested administrative text is sent to the selected Jira Service Management site.

Atlassian processes data under its own terms, privacy policy, security controls, and applicable product configuration. The app owner does not control Atlassian's infrastructure or data residency.

CareBridge does not intentionally sell personal information or use workspace data for advertising. The Forge storage and retrieval functions described here do not intentionally transmit workspace data to an external AI provider. Other Dr. T products or separately enabled integrations may have different data flows.

## 5. Retention and deletion

Short-lived approval records use the TTL values described above. The current Forge workspace vault does not have a verified automatic retention/deletion schedule in the implementation reviewed for this policy. Workspace data may remain in Forge storage until deleted through an available app function or the applicable administrative/storage process.

To request help with access, correction, or deletion, contact the support channel below and include only the minimum information needed. Do not include patient information or secrets. Requests may require verification and may be subject to Atlassian platform capabilities, legal obligations, and records retained in Jira or Confluence.

## 6. Access and security

Access to Atlassian source data is subject to the current user's Atlassian permissions and the app's declared scopes. Workspace keys are scoped by Atlassian account ID. The app applies input minimization and explicit confirmation for JSM writes. No software control can guarantee absolute security; users and site administrators should review requested scopes and restrict access appropriately.

## 7. Children and sensitive information

CareBridge is not designed for children to use independently and is not intended to collect health records or sensitive personal data. Do not enter patient data, clinical notes, or emergency information.

## 8. Changes to this policy

This policy may be updated when the app's functionality or data practices change. The “Last updated” date above will be revised when material changes are made.

## 9. Contact

For privacy questions or support, use [https://github.com/Zenieverse/Dr.-T/issues](https://github.com/Zenieverse/Dr.-T/issues). Do not post personal, medical, authentication, or confidential Atlassian information in a public issue. Ask for a private contact route where sensitive account-specific assistance is required.
