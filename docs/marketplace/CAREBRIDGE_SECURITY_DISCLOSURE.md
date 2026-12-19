# CareBridge Navigator — Security & Privacy Disclosure

**Date:** 2026-12-18  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Scope of Review:** `apps/carebridge-forge/` (`manifest.yml`, `src/*`, `ui/src/main.ts`, `scripts/*`, `test/*`, `package-lock.json`)  
**Architecture:** Pure Atlassian Forge (`nodejs22.x`) — **zero external fetch permissions**, **zero `api.asApp()` calls**, **zero hardcoded secrets**.

> **Truthfulness Notice:** This disclosure reflects verified code inspection, unit/regression testing, and `npm audit` output performed on 2026-12-18. It does **not** claim third-party penetration testing, SOC 2, ISO 27001, HIPAA certification, or formal GDPR legal certification.

---

## 1. Threat Model & Trust Boundaries

| Boundary | Enforcement Mechanism | Source File |
| --- | --- | --- |
| User authentication context | Every resolver and Rovo action rejects missing or `'anonymous'` account IDs (`AUTH_CONTEXT_REQUIRED`). | `apps/carebridge-forge/src/index.ts`, `src/rovoActions.ts` |
| Atlassian resource authorization | All Jira, JSM, and Confluence REST calls execute via `api.asUser()`. Zero `api.asApp()` calls exist. | `apps/carebridge-forge/src/index.ts` |
| Per-user storage isolation | Forge KVS keys are strictly namespaced as `carebridge:v1:user:<accountId>:workspace`. | `apps/carebridge-forge/src/coreService.ts` |
| External data egress | No `permissions.external.fetch` in `manifest.yml`; zero outbound `fetch()` calls in backend source. | `apps/carebridge-forge/manifest.yml`, `src/*` |
| JSM write confirmation & replay protection | Two-step prepare/confirm flow requiring server-issued UUID token, SHA-256 payload digest match, `accountId` match, `300s` challenge expiry, and `600s` replay tombstone with `keyPolicy: 'FAIL_IF_EXISTS'`. | `apps/carebridge-forge/src/coreService.ts` |
| Rovo write isolation | All 4 Rovo action modules declare `actionVerb: GET` and never invoke `createJsmRequest`. | `apps/carebridge-forge/manifest.yml`, `src/rovoCore.ts` |
| Injection & URL safety | Issue keys (`validateIssueKey`), numeric IDs (`validateNumericId`), CQL queries (`sanitizeSearchQuery`), and Atlassian navigation links (`sanitizeAtlassianOpenUrl`, blocking `//` and non-`*.atlassian.net` hosts) are validated. | `apps/carebridge-forge/src/privacyGuard.ts`, `ui/src/main.ts` |
| HTML escaping (Custom UI) | All dynamic values inserted into Custom UI templates pass through `escapeHtml()` (`&`, `<`, `>`, `"`, `'`). | `apps/carebridge-forge/ui/src/main.ts` |
| Error sanitization | Resolver errors wrap unexpected exceptions in a generic `CAREBRIDGE_FORGE_ERROR` message so raw stack traces and internal details are not leaked to the browser. | `apps/carebridge-forge/src/index.ts` |
| Data minimization & non-diagnostic filter | Deterministic regex checks block common emails, SSN patterns, MRNs, DOBs, lab/diagnostic terms, and prescribing instructions in user input, retrieved source text, and Confluence link audit logs. | `apps/carebridge-forge/src/privacyGuard.ts`, `src/coreService.ts` |

---

## 2. Hardening Fixes Applied During This Audit (Local Workspace)

1. **Confluence audit-log title redaction (`apps/carebridge-forge/src/coreService.ts`):** `linkConfluencePageInForge` now applies `privacySafeSourceText()` to `page.title` **before** persisting the `confluence_linked` entry into `vault.auditLog`, preventing potentially sensitive titles from being written raw into Forge KVS. Verified by a new unit regression test.
2. **Render-time URL sanitization & single-quote escaping (`apps/carebridge-forge/ui/src/main.ts`):** Added `sanitizeOpenTarget()` guards when rendering `data-open-url` buttons for current JSM requests and Confluence pages (matching the existing brief links), and added `'` → `&#39;` escaping to `escapeHtml()`.
3. **Documentation accuracy (`apps/carebridge-forge/README.md`):** Added the previously omitted `search:confluence` scope so the README matches all 9 scopes declared in `manifest.yml`.

> **Deployment Note:** These local hardening edits are **not yet pushed to `main` or deployed** to the Forge production environment. Run the gated production deploy workflow after pushing if these fixes should be included in the Marketplace-reviewed build.

---

## 3. Known Limitations & Transparent Disclosures

1. **Browser confirmation is UX-level, not cryptographic proof of human gesture:** An authenticated user with JSM create permissions could technically invoke `prepareJsmFollowUpApproval` and `createJsmFollowUpConfirmed` sequentially via Forge bridge calls. Server-side `api.asUser()` authorization, payload binding, and replay protection still apply.
2. **Native `window.confirm()` in Custom UI:** `ui/src/main.ts` uses `window.confirm()` for the final confirmation prompt. Some sandboxed browser contexts can suppress native modals; replacing this with an inline confirmation dialog is tracked as a post-launch UX enhancement.
3. **No automated retention/deletion schedule for Forge KVS workspace vault:** Approval records carry short TTLs (`300s` / `600s`), but per-user workspace tasks and audit logs currently have no automatic expiration. Users and admins must request deletion via the support channel or platform controls.
4. **Unused `write:jira-work` scope candidate:** Current REST calls write solely via `/rest/servicedeskapi/request` (`write:servicedesk-request`). Review removal of `write:jira-work` with authenticated `forge lint` in a future least-privilege pass.
5. **Regex-based privacy guard is defense-in-depth, not guaranteed PHI detection:** Deterministic patterns cannot detect all possible personal identifiers or clinical phrases. Users must never submit real patient or clinical data.
6. **Live Forge runtime storage semantics pending verification:** Custom Entity Store TTL expiry and concurrent `FAIL_IF_EXISTS` contention are verified in automated in-memory unit tests; isolated live-runtime verification remains open.

---

## 4. Dependency Vulnerability Audit (`npm audit --omit=dev`)

Command executed in `apps/carebridge-forge/`: `npm audit --omit=dev --audit-level=low` and `npm ls --all prosemirror-view cheerio css-select css-what glob minimatch` (against locked `package-lock.json`).

- **Summary:** `12` vulnerabilities reported (`0` critical, `5` high, `7` moderate, `0` low).
- **Exact Transitive Chains:**
  - **High (5) — `prosemirror-view@1.41.5` (`GHSA-c8x8-7fp4-3x9w`, paste XSS):** `@forge/bridge@7.4.0` → `@atlaskit/adf-schema@56.7.3` → `@atlaskit/adf-schema-generator@4.0.4` → `@atlaskit/editor-prosemirror@9.0.0` (and `@8.0.3`) → `prosemirror-view@1.41.5`.
  - **Moderate (5) — `css-what@6.2.2` / `css-select@5.2.2` / `cheerio-select@2.1.0` / `cheerio@1.2.0` (`GHSA-4x64-245j-54h4`, `GHSA-2xp8-p559-r942`, `GHSA-9j36-46c5-8qff`):** `@forge/api@8.5.1` → `@forge/manifest@13.9.1` → `cheerio@1.2.0` → `cheerio-select@2.1.0` → `css-select@5.2.2` → `css-what@6.2.2`.
  - **Moderate (2) — `glob@13.0.7` (`GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`) and `minimatch@10.2.6` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`):** `@forge/api@8.5.1` → `@forge/manifest@13.9.1` → `glob@13.0.7` → `minimatch@10.2.6`.
- **Bundle & Runtime Reachability Proof:** Searching the compiled Custom UI bundle (`apps/carebridge-forge/static/carebridge-ui/app.js`) returned **0 matches** for `prosemirror`, `cheerio`, `css-select`, `css-what`, `minimatch`, and `glob(`. CareBridge Custom UI uses plain HTML inputs + `escapeHtml()` (no ProseMirror editor), and Forge backend handlers in `src/` never import manifest/HTML parser tooling.
- **Upgrade Check:** Latest `@forge/bridge@7.5.1` still depends on `@forge/manifest@13.11.0` and `@atlaskit/adf-schema@^56.7.0`. `npm audit fix --force` proposes downgrading `@forge/bridge` to breaking major version `5.8.0`, which is unsafe and rejected. Track upstream Atlassian Forge SDK releases and re-audit on each update.

---

## 5. Privacy & Data Handling References
- Privacy Policy: `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_PRIVACY_POLICY.md`
- Terms of Service: `https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_TERMS_OF_SERVICE.md`
- Security & Support Contact: `https://github.com/Zenieverse/Dr.-T/issues` (do **not** post secrets, tokens, or personal/clinical data in public issues).
