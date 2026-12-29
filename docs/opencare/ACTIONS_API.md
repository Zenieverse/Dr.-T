# OpenCare Network — Declared Actions & Bridge API

## 1. Dr. T OpenCare Network (`/opencare/site-actions.js`)

| Action | Effect | Bridge Shared | Input / Output Summary |
| --- | --- | --- | --- |
| `get_opencare_capabilities` | `read` | Yes | Returns network name, protocol metadata, agent count, partner info, and data minimization policy |
| `get_available_agents` | `read` | Yes | Returns all 7 agents, roles, tool lists, and availability |
| `get_care_workflow_state` | `read` | No | Returns store version, saved navigation plans (max 10), and latest discovered partner |
| `create_care_navigation_plan` | `write` | No | Validates goal (5–300 chars, PII rejected), runs deterministic safety screen, stores checklist locally |
| `get_safety_guidance` | `read` | No | Runs `OpenCareSafetyEngine.evaluate(query)` returning deterministic level, matched signals, and guidance |
| `get_consent_state` | `read` | No | Returns current version and up to 25 consent decisions |
| `record_consent_decision` | `write` | No | Validates HTTPS/loopback origin, non-PII `sharedFields`, purpose, and `expectedVersion`; records `approved` / `declined` / `revoked` |
| `get_audit_history` | `read` | No | Returns up to `limit` (1–100) local audit entries |
| `discover_partner_agents` | `read` | No | Fetches partner `agent-manifest.json` and referenced network JSON over CORS; reports failures honestly |

## 2. OpenCare Partner Directory Demo (`/opencare-partner/site-actions.js`)

*Synthetic demonstration fixtures only — NOT a real healthcare provider.*

| Action | Effect | Bridge Shared | Input / Output Summary |
| --- | --- | --- | --- |
| `get_directory_capabilities` | `read` | Yes | Returns demo disclaimer, supported service types, languages, and listing count |
| `search_demo_services` | `read` | Yes | Filters 4 synthetic fixtures by `serviceType`, `language`, `requireStepFree`, `requireTelehealth`, `requireEveningHours` |
| `get_service_hours` | `read` | Yes | Returns operating hours for one `listingId` or all 4 synthetic fixtures |
