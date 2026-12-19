# CareBridge Navigator — Marketplace Submission Checklist

**App Name:** CareBridge Navigator — Care Coordination  
**Publisher:** Zenieverse (`Zen Zen`)  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Submission Status:** **NOT SUBMITTED** (No Partner Portal listing or review ticket exists yet)

---

## 1. Documentation & Artwork Checklist

- [x] **Product description & positioning:** Ready in `docs/marketplace/CAREBRIDGE_MARKETPLACE_LISTING.md` (non-emergency administrative scope, zero clinical/diagnostic claims).
- [x] **Feature matrix:** Ready in `docs/marketplace/CAREBRIDGE_FEATURE_MATRIX.md`.
- [x] **All 9 Forge scope justifications:** Ready in `docs/marketplace/CAREBRIDGE_PERMISSION_JUSTIFICATION.md` (covers all 9 declared scopes + Custom Entity Store `carebridge-approval-claims`).
- [x] **Security disclosure & zero-egress posture:** Ready in `docs/marketplace/CAREBRIDGE_SECURITY_DISCLOSURE.md` (includes 12 transitive dependency audit details and `0` reachability in `app.js`).
- [x] **Installation guide:** Ready in `docs/marketplace/CAREBRIDGE_INSTALLATION_GUIDE.md`.
- [x] **Reviewer test guide:** Ready in `docs/marketplace/CAREBRIDGE_REVIEWER_TEST_GUIDE.md` (reconciled to `68884e0d` + local hardening).
- [x] **Privacy Policy URL:** `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_PRIVACY_POLICY.md`
- [x] **Terms of Service URL:** `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_TERMS_OF_SERVICE.md`
- [x] **Support channel:** `https://github.com/Zenieverse/Dr.-T/issues` *(Owner: add dedicated partner support email & SLA before submission)*.
- [x] **Brand artwork (3 JPGs in `docs/marketplace/assets/`):**
  - `carebridge_marketplace_logo_1797654810999.jpg` (`1:1`, `307,197` bytes)
  - `carebridge_listing_banner_1797654811567.jpg` (`16:9`, `433,351` bytes)
  - `carebridge_workflow_overview_1797654811485.jpg` (`16:9`, `389,521` bytes)
  - *(Note: brand graphics are **not** substitutes for genuine signed-in product screenshots.)*

---

## 2. Missing Evidence Required Before Submission

- [ ] **5 genuine signed-in product screenshots** (synthetic administrative data only; hide emails, tokens, and account IDs):
  1. Jira global page (`Dr. T — CareBridge Navigator`) showing the populated 4-bucket Care Re-entry Brief.
  2. Jira issue panel (`CareBridge — Follow-Up Continuity`) rendered inside `CR2-4` (or a reviewer sandbox issue).
  3. JSM customer portal request detail panel (`CareBridge — Portal Follow-Up Status`) showing inner status content on `CR2-4`.
  4. Confluence global page (`Dr. T — CareBridge Knowledge Hub`) or content action (`Link Care Guidance to CareBridge`) linking a synthetic checklist page.
  5. Rovo agent (`CareBridge Care Navigator`) returning a grounded action result with provenance and unverified-output notice.
- [ ] **Demo video (<5 minutes, public or unlisted YouTube):** Record end-to-end synthetic workflow using `docs/marketplace/CAREBRIDGE_MARKETPLACE_LISTING.md` Section 5 outline.

---

## 3. Licensing, Compatibility & Scope Owner Decisions

- [ ] **Multi-product Jira + Confluence pricing model (Owner Decision):** Multi-product Forge apps declaring a required product must be listed as **Paid via Atlassian**. Confirm and approve adding `app.licensing.enabled: true` and `app.compatibility` (`jira.required: true`, `confluence.required: false`) to `apps/carebridge-forge/manifest.yml` — then validate with `forge lint`.
- [ ] **`write:jira-work` least-privilege check (Owner Decision):** Test removal on a separate branch with authenticated `forge lint` + dev deploy + synthetic JSM write verification before altering production scopes.
- [ ] **Deploy latest verified commit to production (Explicit Approval Required):** Current production runs `21ad52b2` (`50439172847`), not `68884e0d` or the local hardening fixes.

---

## 4. Exact Partner Portal Submission Steps (Owner Only)

1. Open Atlassian Developer Console: `https://developer.atlassian.com/console/myapps/` → select **CareBridge Navigator** (`ffcf37e7-dc12-4199-9be4-363d7f477cda`).
2. Complete Partner identity verification and configure a dedicated support email + SLA window.
3. Under **Distribution**, transition from raw Sharing link to **Marketplace listing** (after approving paid multi-product licensing if applicable).
4. Copy listing name, summary, description, FAQ, and pricing tier from `docs/marketplace/CAREBRIDGE_MARKETPLACE_LISTING.md`.
5. Complete **Privacy & Security** tab: link Privacy Policy & Terms, note zero external egress (`Runs on Atlassian`), and paste all 9 scope justifications from `docs/marketplace/CAREBRIDGE_PERMISSION_JUSTIFICATION.md`.
6. Paste reviewer instructions from `docs/marketplace/CAREBRIDGE_REVIEWER_TEST_GUIDE.md` (explicitly noting synthetic-only data and protecting `CR2-1`, `CR2-2`, `CR2-3`).
7. Upload the 3 brand graphics from `docs/marketplace/assets/` + the **5 genuine signed-in screenshots** + demo video URL.
8. Submit for Atlassian Marketplace review and record the **real review ticket URL** before updating Devpost.
9. **Billing warning:** Always test paid builds on a development/staging environment to avoid live-site charges.
