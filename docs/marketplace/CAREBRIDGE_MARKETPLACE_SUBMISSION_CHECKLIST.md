# CareBridge Navigator — Marketplace Submission Checklist

**App Name:** CareBridge Navigator — Care Coordination  
**Publisher:** Zenieverse (`Zen Zen`)  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Repository / Synced `main` HEAD:** `https://github.com/Zenieverse/Dr.-T` at **`318693ebcdbc9427a5f51f8808740ce6aab93e80`**  
**CareBridge CI Run:** `CareBridge Forge Verification` run **#128** — [run 50484923311](https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311) (`completed/success`)  
**Partner Portal Distribution URL:** https://developer.atlassian.com/console/myapps/ffcf37e7-dc12-4199-9be4-363d7f477cda/distribution  
**Submission Status:** **NOT SUBMITTED** (no Marketplace listing URL or review ticket URL exists yet)

> **Competition Bonus Requirement:** Codegeist Marketplace bonus requires a **genuine Marketplace listing URL or real review ticket URL**. Do **not** substitute the GitHub repo, install link, or deployment URL.

---

## 1. Documentation & Brand Assets

- [x] **Product description & positioning:** `docs/marketplace/CAREBRIDGE_MARKETPLACE_LISTING.md` (non-emergency administrative scope, zero clinical/diagnostic claims).
- [x] **Feature matrix:** `docs/marketplace/CAREBRIDGE_FEATURE_MATRIX.md`.
- [x] **All 9 Forge scope justifications:** `docs/marketplace/CAREBRIDGE_PERMISSION_JUSTIFICATION.md` (includes `carebridge-approval-claims` Custom Entity Store & `unlicensedAccess`).
- [x] **Security disclosure:** `docs/marketplace/CAREBRIDGE_SECURITY_DISCLOSURE.md` (zero external egress, `12` transitive deps disclosed, `0` reachability in `app.js`).
- [x] **Installation & reviewer guides:** `docs/marketplace/CAREBRIDGE_INSTALLATION_GUIDE.md`, `docs/marketplace/CAREBRIDGE_REVIEWER_TEST_GUIDE.md`.
- [x] **Privacy Policy:** `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_PRIVACY_POLICY.md`.
- [x] **Terms of Service:** `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_TERMS_OF_SERVICE.md`.
- [x] **Support channel:** `https://github.com/Zenieverse/Dr.-T/issues` *(Owner: add dedicated support email & SLA before submission)*.
- [x] **3 brand graphics in `docs/marketplace/assets/`** *(not substitutes for genuine product screenshots)*:
  - `carebridge_marketplace_logo_1797654810999.jpg` (`1:1`, `307,197` B)
  - `carebridge_listing_banner_1797654811567.jpg` (`16:9`, `433,351` B)
  - `carebridge_workflow_overview_1797654811485.jpg` (`16:9`, `389,521` B)

---

## 2. Five Required Genuine Signed-In Screenshots (Owner Must Capture)

Use synthetic administrative data only; crop or hide personal emails, tokens, and raw account IDs.

- [ ] **Screenshot 1 — Jira issue panel:** Inner `CareBridge — Follow-Up Continuity` panel rendered inside `CR2-4` (`https://zenieverse.atlassian.net/browse/CR2-4`).
- [ ] **Screenshot 2 — JSM portal panel:** Inner `CareBridge — Portal Follow-Up Status` panel rendered against `CR2-4` (`https://zenieverse.atlassian.net/servicedesk/customer/portal/2/CR2-4`).
- [ ] **Screenshot 3 — Confluence global page / content action:** `Dr. T — CareBridge Knowledge Hub` or `Link Care Guidance to CareBridge` content action on a synthetic page.
- [ ] **Screenshot 4 — CareBridge administrative summary & verified sources:** Populated 4-bucket Care Re-entry Brief showing verified Jira/Confluence source items, unverified AI banner, and missing-context bucket.
- [ ] **Screenshot 5 — Follow-up task ledger & approval workflow:** Saved synthetic task (`CB-TASK-TEST-001` or new synthetic task) + confirmation-gated JSM follow-up checkbox/prompt (without exposing secrets).

---

## 3. Under-5-Minute Demo Video Shot List & Script (Owner Must Record)

Record real signed-in interactions only. Do **not** hide authentication errors or fake integrations. Upload as Public or Unlisted YouTube (`< 5:00`).

| Time | Scene | Spoken Script / Key Callout |
| --- | --- | --- |
| `0:00–0:35` | Title + Jira Global Page disclaimer | *"CareBridge Navigator is a non-emergency administrative care-navigation app on Atlassian Forge. It never diagnoses, triages emergencies, or sends data outside Atlassian."* |
| `0:35–1:30` | Jira Global Page (`Dr. T — CareBridge Navigator`) & 4-bucket brief | Show Bucket 1 (verified JSM/Confluence sources), Bucket 2 (user-recorded tasks), Bucket 3 (unconfirmed AI suggestion), Bucket 4 (missing/unavailable context). Click a safe `Source` link. |
| `1:30–2:15` | Jira Issue Panel & JSM Portal Panel on `CR2-4` | Show inner panels loading on synthetic `CR2-4` (noting `CR2-1`–`CR2-3` are untouched fixtures). |
| `2:15–3:00` | Task ledger & Privacy Guard | First enter `patient@example.invalid` → show `DATA_MINIMIZATION_BLOCKED`. Then save a clean synthetic administrative task, refresh, and confirm persistence. |
| `3:00–3:40` | Confluence Global Page & Content Action | Open a synthetic checklist page, trigger `⋯ → Link Care Guidance to CareBridge`, click **Link Guidance to CareBridge**, show sanitized confirmation notice. |
| `3:40–4:25` | Rovo Agent (`CareBridge Care Navigator`) | Run read-only actions (`summarize-care-context`, `retrieve-care-knowledge`), showing source provenance, unverified banner, and zero automatic writes. |
| `4:25–4:50` | Confirmation-gated JSM follow-up workflow | Show unchecked checkbox blocked, then cancel confirmation dialog (`Request not created`), highlighting `300s`/`600s` single-use approval protection. |

- [ ] **Video recorded & uploaded (`< 5:00`, genuine product UI only)**

---

## 4. Owner Decisions & Repository Hygiene Gates

- [ ] **Rotate Atlassian dev token:** Update `ATLASSIAN_EMAIL` & `ATLASSIAN_API_TOKEN` in AI Studio Settings → Secrets and verify `/api/carebridge/atlassian/verify` passes (currently HTTP `401`/`403`).
- [ ] **Paid multi-product licensing decision:** Decide on `app.licensing.enabled: true` + `app.compatibility` (`jira.required: true`, `confluence.required: false`) and test via `forge lint` on dev before changing manifest.
- [ ] **`write:jira-work` least-privilege check:** Run authenticated `forge lint` on a separate branch before removing.
- [ ] **Separate `.data/population-health-state.json` hygiene commit:** Untrack/gitignore or pseudonymize the `11` pre-existing `@gmail.com` actor/recorder strings in `$.consents[].recordedBy` and `$.auditLogs[].actorId`.
- [ ] **Production deploy gate:** Keep production on `21ad52b2` until explicit owner approval after dev acceptance.

---

## 5. Exact Partner Portal Submission Steps (Do NOT Submit Without Approval)

1. Open **Distribution:** https://developer.atlassian.com/console/myapps/ffcf37e7-dc12-4199-9be4-363d7f477cda/distribution.
2. Complete Partner identity verification, support email, and SLA.
3. Configure licensing tier & compatibility (once decided; test paid builds only on staging/dev).
4. Paste copy from `CAREBRIDGE_MARKETPLACE_LISTING.md`, all 9 scope justifications from `CAREBRIDGE_PERMISSION_JUSTIFICATION.md`, and reviewer instructions from `CAREBRIDGE_REVIEWER_TEST_GUIDE.md`.
5. Link Privacy Policy & Terms of Service; confirm zero external egress (`Runs on Atlassian`).
6. Upload the 3 brand graphics from `docs/marketplace/assets/`, all **5 genuine signed-in screenshots**, and the `< 5:00` demo video URL.
7. Submit **only after explicit owner sign-off** and record the **real review ticket URL**.
