# CareBridge Forge — authoritative release status (2026-12-18)

**This document is the current release source of truth.** Older dated checkpoints in the README and release checklist are historical snapshots and must not be used to describe the current Forge lifecycle.

## Verified engineering and lifecycle

- PR #68 merged the Node 22/CommonJS runtime fix; CareBridge Forge Verification #118 passed and development deployment workflow #5 succeeded.
- PR #69 merged the explicit development installation upgrade path; Verification #119 passed.
- Development installation workflow #4 succeeded. Its logs show manifest validation, Forge lint with no issues, and Jira and Confluence development installations reported as Up-to-date.
- Synthetic JSM request [CR2-4](https://zenieverse.atlassian.net/servicedesk/customer/portal/2/CR2-4) was explicitly approved, created, and read back with matching summary, request type, description, and To Do status. It contains administrative coordination text only.
- User-provided signed-in evidence confirms the Jira global page renders a populated four-bucket Care Re-entry Brief with Jira CR2-1–CR2-4 and four Confluence PM source references (131277, 131264, 131196, 131251). A later user-confirmed synthetic task-ledger check (CB-TASK-TEST-001) remained visible after refresh. This is user-reported persistence evidence, not an independent API/browser read-back. The CR2-4 portal module is mounted and Jira issue detail is visible; inner portal/issue-panel interactions remain open.
- PR #70 merged at `e79590b564067ce15c8a8cec8fca0167fb8eda0f`. Verification #121 passed on head `61355e8d3867361a592c3aae887e67f184365d06`; all ten verification steps completed successfully.

## Live acceptance matrix

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| Jira global page and 4-bucket brief | LIVE RENDERED; SOURCE PROVENANCE VISIBLE | User-provided signed-in content shows Jira and Confluence references; see live acceptance addendum |
| JSM synthetic create/read-back | LIVE VERIFIED | CR2-4 read-back; leave CR2-1, CR2-2, CR2-3 unchanged |
| JSM portal panel | MOUNTED; FUNCTIONALITY OPEN | Inspect inner content and exercise interactions |
| Jira issue panel | OPEN | CR2-4 issue detail visible; app panel content/interaction not demonstrated |
| Confluence retrieval in brief | SOURCES RETURNED | Four PM Confluence source references appear in the signed-in brief; this does not prove the Confluence global page/content-action UI or locate the intended CareBridge checklist |
| Rovo agent visibility and four actions | OPEN | Verify `carebridge-navigator` in Rovo UI; invoke `summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, `prepare-care-handoff` using synthetic non-clinical inputs |
| Task-ledger UI/persistence | USER-CONFIRMED PASS (refresh persistence) | CB-TASK-TEST-001 remained visible after refresh per user; independent read-back and duplicate-record inspection remain open |
| Custom Entity Store TTL | OPEN | Verify real expiry with isolated synthetic keys |
| Atomic `FAIL_IF_EXISTS` | OPEN | Verify concurrent claims against isolated synthetic keys |
| Developer Console Sharing / judge install link | OPEN | Configure external judge sharing and verify installation path |
| Five screenshots, demo under five minutes, Devpost | NOT CAPTURED | Capture genuine signed-in evidence, publish demo, finish submission |
| Production deployment | GATED | Development acceptance and separate explicit production approval required |

## Next execution order

1. **Finish live browser acceptance:** Jira issue panel and JSM portal panel inner content/interactions; locate the intended Confluence page (provide exact URL/title/space if it is not discoverable in the connected account), then verify Confluence global page and content action.
2. **Exercise Rovo:** confirm the installed agent is visible and invoke all four actions. Record actual outputs, provenance, and missing-context behavior; do not infer action success from manifest declarations or CI.
3. **Verify persistence and storage semantics:** task-ledger save/refresh/read-back; Custom Entity Store TTL expiry; concurrent `FAIL_IF_EXISTS`. Use isolated synthetic keys and no patient/clinical data.
4. **Prepare judge evidence:** five genuine screenshots with no credentials/account secrets on screen; public demo under five minutes; Developer Console Sharing and working judge installation instructions.
5. **Submit Devpost** only after the installation path and evidence are checked.

## Boundaries

- CareBridge is non-emergency administrative care-navigation only; no diagnosis, triage, prescriptions, or treatment advice.
- Synthetic administrative data only. Do not use patient or clinical information.
- Do not modify CR2-1, CR2-2, or CR2-3.
- No production deployment without a separate explicit approval after development acceptance.
- The connected Confluence search found no matching page in the searched spaces/queries; this is not proof that no such page exists elsewhere in the tenant.
- Deadline recorded in the submission dossier: December 22, 2026, 12:00 PM Pacific (December 23, 2026, 3:00 AM Vietnam).


## Task-ledger persistence — user confirmation (2026-12-18)

- **CB-TASK-TEST-001** — “Verify non-emergency administrative follow-up”; Routine priority; synthetic administrative-only wording.
- The user confirmed the task remained visible after refreshing the signed-in CareBridge page.
- **Status: USER-CONFIRMED PASS** for save persistence across refresh.
- Evidence is user-reported; no screenshot or independent browser/API read-back was supplied. Do not label this an automated or independently reproduced test.
- The user-provided excerpt repeats the task text. This alone does not prove duplicate stored records; inspect the actual task list before diagnosing or modifying records.

Updated acceptance matrix row: **Task-ledger UI/persistence | USER-CONFIRMED PASS (refresh persistence) | CB-TASK-TEST-001; screenshot/independent read-back and duplicate-display inspection remain desirable evidence.**


## Follow-up verification detail — CB-TASK-TEST-001

- Exact task title: **Verify non-emergency administrative follow-up**; description is synthetic administrative-only coordination; priority Routine.
- User reports the task remained visible after refresh. Status remains **Open**; completion is not evidenced. Due date was unspecified.
- The user-described assignee is **Care Navigation Coordinator**, but no live task-record read-back was supplied to independently verify the persisted assignee.
- Source inspection confirms `CareBridgeTask` has a `responsibleAssignee` field, and the coordination form defaults that field to `Care Navigation Coordinator`. The task list renders the assignee and due date. This is implementation evidence, not proof of the specific live record's field values.
- Jira JQL searches for the exact test ID and task title returned no matching Jira issues. The task ledger is separate from Jira, so this does not establish that the native CareBridge task is absent.
- No evidence currently establishes duplicate task records. Do not delete or alter any record without inspecting the live task list first.
