# CareBridge Navigator — Marketplace Release Checklist

**Date:** 2026-12-18  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Target Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Codegeist 2026 Deadline (recorded in dossier):** December 22, 2026, 12:00 PM PST

---

## 1. Completed Engineering & Documentation Gates

- [x] Registered Forge App ID committed in `apps/carebridge-forge/manifest.yml` (`ffcf37e7-dc12-4199-9be4-363d7f477cda`).
- [x] Production Forge deployment succeeded on remote `main` (`21ad52b2a26348f2a9cb258d170468f0708862ff`) via [GitHub Actions run 50439172847](https://github.com/Zenieverse/Dr.-T/actions/runs/50439172847) (including `forge lint --non-interactive` and `forge deploy --environment production --non-interactive`).
- [x] Development installation workflow [run 50236303770](https://github.com/Zenieverse/Dr.-T/actions/runs/50236303770) reported Jira and Confluence `Up-to-date`.
- [x] Synthetic JSM request `CR2-4` created and read back (`To Do`); `CR2-1`, `CR2-2`, `CR2-3` preserved unchanged.
- [x] Privacy Policy (`docs/CAREBRIDGE_PRIVACY_POLICY.md`) and Terms of Service (`docs/CAREBRIDGE_TERMS_OF_SERVICE.md`) published on `main`.
- [x] All 7 Marketplace launch documents drafted under `docs/marketplace/`.
- [x] Local hardening applied (`src/coreService.ts` Confluence audit-title redaction, `ui/src/main.ts` render-time URL check + single-quote escaping, `README.md` `search:confluence` scope parity).
- [x] Automated tests expanded (TTL metadata, 5-way atomic `FAIL_IF_EXISTS` contention, task-ledger round-trip/isolation, audit-log redaction, URL/ID validation).
- [x] Brand artwork generated in-session (logo `1:1`, banner `16:9`, 4-bucket workflow illustration `16:9`) — zero Atlassian logos, zero fabricated screenshots; save from chat preview and upload to Partner Portal.
- [x] Dependency audit recorded (`12` transitive advisories via `@forge/bridge`; `0` critical; documented in `CAREBRIDGE_SECURITY_DISCLOSURE.md`).

---

## 2. Official Atlassian Marketplace Requirements (Verified References)

- **Multi-product Jira + Confluence pricing restriction:** Per official Atlassian docs ([Listing Forge apps](https://developer.atlassian.com/platform/marketplace/listing-forge-apps/), [Distribute your apps](https://developer.atlassian.com/platform/forge/distribute-your-apps/)), multi-product compatible Forge apps that require a primary Atlassian product **must be listed as paid apps** — free listings are not supported for that model.
- **Sharing vs. Marketplace:** Apps using Developer Console **Sharing** links cannot be paid apps or carry a Marketplace license while submitted via raw link sharing. Transition cleanly to Marketplace submission in the Partner Portal when ready.
- **Privacy & Security Tab:** Partner Portal requires a public Privacy Policy URL, End User Terms/EULA, DPA posture, support contact (preferably generic partner email, not personal inbox), security questionnaire responses, and textual justifications for all 9 declared scopes (250–5,000 chars each in Partner Portal).
- **Partner Verification:** Complete business/individual identity verification in Partner Portal before review begins; unverified partners stall review queues.
- **Review Timeline:** Atlassian notes Marketplace app reviews commonly take **5–15 business days** depending on queue volume. Because the Codegeist 2026 deadline is **December 22, 2026 (12:00 PM PST)**, target obtaining the official **Marketplace submission review ticket** promptly if claiming the *Best Marketplace Published App* bonus.

---

## 3. Open Items Requiring Account-Owner / Live-Site Action

- [ ] **Sync & redeploy local hardening changes (optional recommended):** Commit/push the local `apps/carebridge-forge/` hardening edits, expanded tests, and `docs/marketplace/` files to GitHub, then re-run `CareBridge Forge Production Deploy — Explicit Release Gate` so production matches the latest source.
- [ ] **Verify `write:jira-work` with `forge lint`:** Confirm whether `write:jira-work` can be safely removed in a least-privilege release.
- [ ] **Decide pricing & multi-product licensing model in Partner Portal:** Confirm whether to add `app.licensing.enabled: true` (Paid via Atlassian) or adjust module product compatibility to satisfy Marketplace free/paid rules.
- [ ] **Verify production site installation & Sharing:** In **Atlassian Developer Console → CareBridge Navigator → Distribution**, confirm production deployment health and configure **Sharing** for Jira + Confluence if evaluators need a pre-Marketplace install link (remember not to commit signed URLs).
- [ ] **Finish live browser acceptance:** Verify inner content/interaction for Jira issue panel, JSM portal panel (`CR2-4`), Confluence global page, Confluence content action, task-ledger read-back (`CB-TASK-TEST-001`), and live Rovo agent (`carebridge-navigator` + all 4 actions).
- [ ] **Verify live Forge storage runtime semantics:** Exercise isolated synthetic keys for Custom Entity Store TTL expiry and concurrent `FAIL_IF_EXISTS` behavior.
- [ ] **Capture 5 genuine signed-in screenshots & demo video (<5 min):** No credentials, tokens, account IDs, or patient data on screen.
- [ ] **Complete Partner Portal profile & listing:** Upload brand logo/banner + 5 real screenshots, paste copy from `CAREBRIDGE_MARKETPLACE_LISTING.md`, paste all 9 scope justifications from `CAREBRIDGE_PERMISSION_JUSTIFICATION.md`, link Privacy Policy & Terms of Service, complete Privacy & Security questionnaire, add support email & SLA, and upload reviewer test guide (`CAREBRIDGE_REVIEWER_TEST_GUIDE.md`).
- [ ] **Submit for Marketplace review & record real review ticket URL:** Only claim Marketplace submission/bonus eligibility once the real review ticket exists.
- [ ] **Update `docs/CAREBRIDGE_RELEASE_STATUS_2026-12-18.md`:** Reconcile its older "production gated" line with verified run `50439172847` (`2026-12-19T03:44:19Z`).
- [ ] **Update `docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md` & Devpost:** Add real screenshots, YouTube URL, verified installation path, and (if submitted) Marketplace review ticket.
