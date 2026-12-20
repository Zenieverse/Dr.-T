# CareBridge Navigator — Codegeist 2026 Final Submission Pack

**Publisher:** Zenieverse  
**Category:** Apps for Specialized Industries — Healthcare  
**Forge app:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**Code baseline:** `318693ebcdbc9427a5f51f8808740ce6aab93e80` (CareBridge Forge Verification #128 passed)  
**Documentation sync:** `080ec284e90ed1070b0c4840259f20a7640695c0`  
**Submission deadline:** December 22, 2026, 12:00 PM Pacific / December 23, 2026, 3:00 AM Vietnam.

> Submission integrity: This pack distinguishes implemented code and automated checks from live acceptance. Do not claim that an unverified surface, Rovo action, storage behavior, or judge installation path has passed.

## 1. Project summary (Devpost-ready)

CareBridge Navigator is a Forge-native administrative care-navigation workspace for teams coordinating non-emergency follow-ups across Jira Service Management and Confluence.

Healthcare coordination often fragments across service requests, knowledge pages, and task lists. Staff must reconstruct what is known, what someone has recorded, what an AI system merely suggests, and what remains unavailable. CareBridge makes those distinctions explicit in a single continuity brief.

Its central interaction is a strict four-bucket Care Re-entry Brief:

1. **Verified Source Information** — authorized Jira Service Management and Confluence records, with source references kept distinct from generated text.
2. **User-Recorded Information** — administrative tasks entered by an authorized user.
3. **AI-Generated Suggestion — Unconfirmed** — suggestions clearly marked for human review, never presented as verified facts.
4. **Missing or Unavailable Context** — information the app could not retrieve or that has not been recorded.

The Forge app declares Jira issue and global pages, a Jira Service Management portal request-detail panel, Confluence global page and content action, and a Rovo agent with four read-oriented actions. The workflow is designed around data minimization, source provenance, permission-scoped access, explicit human confirmation before any JSM request creation, and privacy-safe navigation.

CareBridge is deliberately **not** a clinical product. It does not diagnose, triage emergencies, prescribe, or recommend treatment. It is for non-emergency administrative coordination only.

## 2. What is technically implemented

- Atlassian Forge app with Jira, Jira Service Management, Confluence, and Rovo modules declared in the manifest.
- Four Rovo action handlers: `summarize-care-context`, `retrieve-care-knowledge`, `summarize-followup-tasks`, and `prepare-care-handoff`.
- Four-bucket provenance model separating verified source records, user-recorded tasks, unconfirmed AI suggestions, and missing context.
- User-scoped administrative task ledger.
- Explicit human confirmation gate for JSM follow-up creation.
- Approval-claim storage with TTL and atomic `FAIL_IF_EXISTS` protection in the implementation.
- URL and output sanitization, prompt redaction, and strict Atlassian-host navigation checks.
- Nine declared Forge scopes with documented justifications; no speculative scope changes in this release.
- No external egress declared for the Forge app.

## 3. Evidence and limitations — state exactly

### Automated engineering evidence

- CareBridge Forge Verification run #128 passed on code commit `318693ebcdbc9427a5f51f8808740ce6aab93e80`.
- The run completed all 10 configured verification steps, including type-check, approval/security tests, UI build, manifest structural validation, and Rovo/function-key constraints.
- The docs-only commit `080ec284e90ed1070b0c4840259f20a7640695c0` synced the release documentation. The CareBridge workflow is path-filtered and did not automatically run on that docs-only commit. Do not cite the unrelated ChatQuest workflow as CareBridge verification.

### Previously observed development behavior

The signed-in development evidence recorded on December 18 includes a rendered Jira global page with the four-bucket brief and Jira/Confluence source references; synthetic JSM request CR2-4 was created and read back with matching request details; the task CB-TASK-TEST-001 was reported by the owner to remain visible after refresh. The JSM portal module was observed mounted, but its inner content and interactions were not demonstrated.

### Current release blocker

Fresh read-only checks on December 20 returned upstream Atlassian HTTP 401 for API authentication. Consequently, the following must be marked **blocked or not yet accepted**, not passed: Jira issue-panel interactions, inner JSM portal-panel interactions, Confluence UI/content action, live Rovo visibility and action invocations, independent task read-back, live approval TTL and concurrency behavior, and judge-accessible installation.

Development deployment and Jira/Confluence development installation were previously confirmed. Production remains on the older baseline and is intentionally gated. No production deployment is authorized by this pack.

## 4. Reviewer test guide

Use a judge-controlled Atlassian Cloud site and synthetic administrative records only.

1. Install the shared Forge app using the owner-provided judge installation link, after the owner has enabled external sharing and verified the link.
2. Open the CareBridge Jira global page. Confirm the four-bucket brief clearly distinguishes source-backed records from user-entered tasks, unconfirmed suggestions, and missing context.
3. Open a synthetic Jira issue and inspect the CareBridge issue panel.
4. Open the matching synthetic JSM portal request and inspect the embedded CareBridge portal panel.
5. Open the CareBridge Confluence global page and invoke the content action on a synthetic administrative checklist.
6. In Rovo, locate CareBridge Care Navigator and invoke each of its four actions. Check that outputs cite accessible source records, state missing information, and do not fabricate clinical guidance.
7. Save a synthetic administrative task, refresh, and verify it persists in the user-scoped task ledger.
8. Exercise approval expiry and concurrent single-use claim behavior with isolated synthetic keys.
9. If testing JSM creation, use a fresh synthetic request and require explicit human confirmation. Never modify CR2-1, CR2-2, or CR2-3.

If a feature is unavailable due to permissions, authentication, product access, or installation configuration, report the exact blocker rather than substituting a mock result.

## 5. Demo script — under five minutes

Record only the real signed-in product UI. If a step is blocked, omit it or show the actual blocker with a clear explanation; never simulate a successful live integration.

- **0:00–0:25 — Problem and product.** “CareBridge Navigator helps care-navigation teams maintain non-emergency administrative continuity across Jira Service Management and Confluence.”
- **0:25–1:25 — Four-bucket brief.** Show the Jira global page. Explain verified sources, user-recorded tasks, unconfirmed AI suggestions, and missing context. Open a source link if it works.
- **1:25–2:05 — Task ledger.** Show the synthetic administrative task and its user-confirmed refresh persistence. Do not show account secrets or personal identifiers.
- **2:05–2:50 — Human approval and privacy.** Explain that a JSM follow-up is never created automatically; show the confirmation gate only if it is available and behaves correctly.
- **2:50–3:40 — Forge integration.** Demonstrate only those Jira/JSM/Confluence surfaces that are live and functional on camera.
- **3:40–4:25 — Rovo.** Invoke only actions that are live and visible. Show source provenance and unconfirmed/missing-context labels.
- **4:25–4:50 — Impact and close.** “CareBridge does not make clinical decisions. It makes administrative continuity more explicit, traceable, and reviewable.”

Upload the finished video publicly to YouTube and verify it is under five minutes before adding the URL to Devpost.

## 6. Submission form copy

**Short tagline:** Non-emergency care coordination with source-grounded context and human-controlled follow-up.

**Problem:** Administrative care coordination is spread across service requests, knowledge pages, and task lists. When context is fragmented, staff can confuse verified records with informal notes or AI-generated suggestions, and important missing information can be overlooked.

**Solution:** CareBridge brings authorized Jira Service Management and Confluence context into a structured continuity brief. It separates source-backed facts, user-recorded administrative tasks, unconfirmed AI suggestions, and missing context. Human confirmation gates any follow-up request creation.

**What makes it different:** CareBridge is built around provenance and safe handoff rather than generic summarization. It makes uncertainty visible, preserves the distinction between records and suggestions, and keeps the product within non-emergency administrative coordination.

**Technology:** Built on Atlassian Forge. Integrates Jira, Jira Service Management, Confluence, and a declared Rovo agent with four reusable read-oriented actions. Access follows Atlassian permissions; the app includes privacy guards, approval controls, and user-scoped task storage.

**Category:** Apps for Specialized Industries.

**Bonus selection:** Best Agents may be selected only if the installed Rovo agent is visible and the judge can invoke its actions. A manifest declaration alone is not proof of working agent eligibility. Do not select Best Atlassian MCP, Teamwork Graph, or Marketplace Published App; those capabilities/submission states are not evidenced.

## 7. Final owner-only release gates

- [ ] Verify the current development integration with valid credentials; do not spend time debugging credentials in the submission narrative.
- [ ] Confirm external judge sharing and obtain a real installation link from Developer Console.
- [ ] Capture genuine signed-in product screenshots; brand graphics are not product screenshots.
- [ ] Record and publish the under-five-minute YouTube demo.
- [ ] Complete every required Devpost field and verify the final submission page before the deadline.
- [ ] Add Best Agents only if live Rovo visibility and invocation are demonstrated.
- [ ] Do not claim Marketplace submission without a real listing or review-ticket URL.
- [ ] Keep production gated unless separately approved.
- [ ] Preserve CR2-1, CR2-2, and CR2-3; synthetic administrative data only.

## 8. Final integrity rule

A polished submission is not worth a false claim. Show the strongest real end-to-end journey available, disclose any configuration limitation precisely, and let the product's provenance model demonstrate why CareBridge is safer and more useful than a generic AI summary.
