# CareBridge Navigator — genuine product demo runbook

**Purpose:** Record a short, judge-facing demonstration of the currently installed CareBridge development app. This runbook is a capture plan, not evidence that a recording or public demo already exists.

## Non-negotiable demo integrity

- Record the real signed-in Atlassian development site and the real app UI. Do not use mockups, generated UI footage, fabricated data, or edited-in success states.
- Use synthetic administrative data only. Do not show patient information, clinical records, credentials, API tokens, email addresses, or unrelated browser tabs.
- Do not claim production readiness, public judge installation, Rovo action execution, Confluence UI acceptance, Custom Entity Store TTL, or atomic concurrency acceptance unless separately demonstrated live.
- If a surface or action is unavailable, say so and show the actual state rather than concealing it.
- Do not create or modify CR2-1, CR2-2, or CR2-3. CR2-4 is the existing synthetic administrative request; do not change it during recording.

## Suggested 3–4 minute recording

### 0:00–0:20 — Product and scope
Show the signed-in Atlassian Jira site and open **Apps → Dr. T — CareBridge Navigator** (or the app entry shown in the site's navigation). Say: “CareBridge Navigator supports non-emergency administrative follow-up coordination. It is not a clinical decision, diagnosis, triage, or treatment system.”

### 0:20–1:20 — Jira global page
Show the actual CareBridge global page. Demonstrate the rendered care re-entry brief and visible source provenance. Point out which items are Jira/JSM records, which are Confluence references, and which are user-recorded tasks. Do not imply that a reference has been opened or verified if only its ID/title is visible.

### 1:20–2:00 — Synthetic JSM request
Open the existing synthetic request **CR2-4** in Jira/JSM. Show its administrative-only summary and To Do status. If the CareBridge issue panel or portal panel inner content is not functional, explicitly mark that as unfinished; the presence of a mounted panel shell is not a successful interaction demo.

### 2:00–2:50 — Task ledger and read-back
If the task-ledger control is available, create a fresh synthetic administrative follow-up task with a harmless label such as “Demo: confirm appointment logistics”; save it once, refresh, and show the same task still present. If the exact task lookup action is available, query the returned exact task ID and show its result. Do not present a test ID or prior user report as an independently verified live read-back.

### 2:50–3:30 — Rovo (only if actually visible)
Open Rovo and show **CareBridge Care Navigator** only if it is visible in the signed-in site's agent list. Invoke the four actions using synthetic, non-clinical inputs. Show actual outputs and source references. If the agent is absent or actions cannot be invoked, state that clearly; the manifest declaration and successful deployment are not proof of live Rovo availability.

### 3:30–4:00 — Close and limitations
Summarize what was demonstrated and name any acceptance items still open. Avoid saying “fully live,” “production ready,” or “publicly available” unless each claim has separate evidence.

## Capture checklist

- [ ] Start from a clean browser window with no secrets or unrelated tabs visible.
- [ ] Show the real Jira global page and its provenance.
- [ ] Show CR2-4 without changing it.
- [ ] Show task save + refresh persistence only if performed during this recording.
- [ ] Show exact task read-back only if the live action is available and returns the matching ID.
- [ ] Show Rovo agent and actions only if visible and invoked successfully.
- [ ] Record any failed or unavailable surface honestly.
- [ ] Export a continuous MP4, ideally 1080p, with readable UI and clear narration.
- [ ] Review the full video for personal data, credentials, accidental edits, and unsupported claims.
- [ ] Upload to an accessible judge-facing location and verify the link in a signed-out/private browser session.

## Current known acceptance boundary (2026-12-21)

The development deploy and Jira/Confluence development installation workflows completed successfully. Jira global-page rendering and the synthetic JSM request CR2-4 have prior evidence. The Jira issue-panel inner interaction, JSM portal-panel inner interaction, Confluence UI, live Rovo visibility and action invocations, independent task-ledger read-back, Custom Entity Store TTL, concurrent `FAIL_IF_EXISTS`, judge sharing, and public demo publication remain separate acceptance items. Production deployment remains gated pending development acceptance and separate approval.

**Do not submit this runbook as a demo video or claim it is a public demo URL.**
