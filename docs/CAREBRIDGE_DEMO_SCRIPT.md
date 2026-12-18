# CareBridge — Evidence-Gated Competition Demo Script

**Target duration:** 4:00–4:30 (must remain under 5:00)  
**Project:** Dr. T — CareBridge  
**Competition:** Atlassian Codegeist 2026  
**Recording status:** Script only. No video or screenshots are claimed to exist until captured from a real running build.

## Non-negotiable recording rules

- Record the current application and actual Atlassian tenant only. Never substitute a static mockup or fabricated API response while narrating it as live.
- Use synthetic test data only. Do not display real patient information, emails, account IDs, tokens, secrets, browser storage, or authorization headers.
- Do not modify existing JSM request `CR2-1` or any other pre-existing request as a demo fixture. Use a newly created synthetic test request only after explicit owner approval; otherwise demonstrate read-only UI and label unavailable actions.
- Show a `Connected` state only after a fresh authenticated request succeeds in the recording session. If an integration is unavailable, show its truthful disconnected/unavailable state and narrate the limitation.
- The Forge app is not currently evidenced as registered, deployed, or installed. Therefore do not record or narrate Forge installation, live Rovo availability, or a judge install link as completed until the authenticated lifecycle is completed and verified.
- Avoid clinical claims. CareBridge is non-emergency, non-diagnostic administrative care navigation; it does not diagnose, triage, prescribe, or recommend treatment.
- Keep the final video public or unlisted on YouTube, with English captions, and under five minutes.

## Recording readiness gate

Before recording, confirm each item live:

- [ ] Latest `main` has been synced into the existing Dr. T AI Studio project.
- [ ] The actual `?tab=carebridge` route loads without console errors.
- [ ] The current build's UI sections and labels match what will be narrated.
- [ ] Atlassian connection state is freshly verified, or explicitly shown as unavailable.
- [ ] Forge app registration, authenticated lint, deployment and installation are complete before showing any Forge or Rovo live claim.
- [ ] A judge installation link is included only after production deployment and Developer Console distribution status is set to Sharing; select both Jira and Confluence if both are needed.
- [ ] All test records are synthetic and newly created for this demo; no existing request is altered.
- [ ] Five genuine screenshots are captured from the running app, with secrets and personal data excluded.
- [ ] Screen recording is 1920x1080 or better, audio is clear, captions are enabled, and duration is checked.

If any gate is unchecked, either postpone recording or narrate that capability as an implementation awaiting live validation. Do not imply a pending gate is operational.

## 4-minute-20-second narration and shot list

### 0:00–0:30 — Problem and product
**Show:** Dr. T CareBridge tab and its real current landing screen.

**Narration:**  
"CareBridge is a care-continuity workspace inside Dr. T. It is designed to help authorized users organize administrative follow-up, retrieve permitted knowledge sources, and prepare a clear handoff when information is incomplete. Its scope is deliberately non-emergency and non-diagnostic."

### 0:30–1:00 — Workspace and provenance
**Show:** Actual CareBridge overview and the available workspace sections. Point out which information is connected, user-entered, generated, or unavailable.

**Narration:**  
"The workspace makes provenance visible. A verified source record is not the same as a user-entered note, and neither is the same as an AI-generated suggestion. Missing information remains explicitly missing rather than being invented."

### 1:00–1:35 — Privacy and data minimization
**Show:** Enter a clearly synthetic blocked test string such as `MRN: SYNTHETIC-99812` or `person@example.invalid` in the relevant guard. Show the actual blocked result. Then use safe administrative text such as `Confirm the outpatient scheduling window`.

**Narration:**  
"CareBridge applies data-minimization checks before sensitive text can be sent to connected services. Here, a synthetic identifier is rejected. A neutral administrative task can proceed to review. No real patient data is used in this demonstration."

### 1:35–2:05 — Follow-up and consent
**Show:** Actual consent control, default state, expiration and revoke behavior. If the live backend is unavailable, show the honest unavailable state and do not claim the consent is server-enforced.

**Narration:**  
"Follow-up access is designed around explicit, limited consent. The user can inspect the scope, grant access for a defined period, and withdraw it. We only describe this as server-enforced after the live backend behavior has been verified."

### 2:05–2:40 — Atlassian connection and read-only retrieval
**Show:** Freshly verified JSM/Confluence connection and authorized read-only results, if available. Show source identifiers and retrieval time without exposing personal details. Otherwise show disconnected/unavailable.

**Narration when verified:**  
"With an authorized Atlassian connection, CareBridge retrieves only the records the current user is permitted to access. The source and retrieval state remain visible."

**Narration when not verified:**  
"The Atlassian connection is not enabled in this environment yet. The integration is implemented in the project, but live tenant access remains a release gate."

### 2:40–3:15 — Human approval boundary
**Show:** Exact payload preview and approval/rejection control. Do not execute a write against an existing request. If a newly created synthetic fixture and explicit approval are not available, show preview only.

**Narration:**  
"State-changing actions are separated from preparation. The user can inspect the proposed action and its minimized payload before any approved write. A preview is not evidence that a write has occurred."

### 3:15–3:50 — Care Re-entry Brief
**Show:** Actual four-bucket brief:
1. Verified Source Information
2. User-Recorded Information
3. AI-Generated Suggestion — Unconfirmed
4. Missing or Unavailable Context

**Narration:**  
"The handoff separates verified records, user notes, unconfirmed suggestions, and missing context. This makes uncertainty visible to the next authorized person instead of disguising it as fact."

### 3:50–4:20 — Forge, Rovo and close
**Show:** Only show a real installed CareBridge Forge app and the Rovo agent after deployment and installation are independently verified. Otherwise show the source configuration and clearly label it as not yet installed.

**Narration when installed and tested:**  
"CareBridge extends into Atlassian through its Forge modules and Rovo Navigator, with four narrowly scoped retrieval actions. Access remains governed by the user's Atlassian permissions."

**Narration when not installed:**  
"The Forge and Rovo integration is prepared in source, but registration, deployment and live installation are still pending. We are not presenting those as completed capabilities."

**Closing line:**  
"Dr. T CareBridge: clearer continuity, visible provenance, and privacy-first coordination — without pretending to replace clinical judgment."

## Five screenshot targets

Capture only after the relevant screen has been loaded in the real running application. Suggested filenames:

1. `01-carebridge-overview.png` — actual overview and non-diagnostic boundary.
2. `02-carebridge-privacy-guard.png` — synthetic identifier rejection and safe administrative input.
3. `03-carebridge-atlassian-state.png` — actual verified connection or honest unavailable state.
4. `04-carebridge-reentry-brief.png` — four provenance buckets.
5. `05-carebridge-approval-and-audit.png` — real preview/approval and privacy-safe audit, or clearly marked unavailable state.

Do not create placeholder screenshots, draw fake connection badges, or use generated imagery as product evidence.

## Upload and final QA

- [ ] Duration is below 5:00.
- [ ] Video is public or unlisted on YouTube.
- [ ] English captions are enabled and reviewed.
- [ ] No credentials, emails, account identifiers or patient data are visible.
- [ ] Every "live", "connected", "deployed", "installed" and "verified" statement is backed by evidence from the recording session.
- [ ] Five genuine screenshots are uploaded to the Devpost gallery.
- [ ] Judge installation instructions are tested in a separate eligible account or clean browser session.
- [ ] The Devpost draft is reviewed against the current live build before publishing.

**Current known limitation:** GitHub CI has passed the CareBridge Forge verification workflow, but this alone does not prove registration, deployment, installation, live Rovo availability, screenshot capture, video publication, or Devpost submission. See `CAREBRIDGE_RELEASE_CHECKLIST.md` for the current release gates.
