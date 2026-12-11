# Dr. T — CMC Production Hardening Guide

**Scope:** Production-readiness hardening across CI build pipeline, shared responsive navigation header, and durable multi-instance Cloud Firestore Smart Alert persistence for **Dr. T – CMC Market Intelligence Agent** (`cmc-intelligence`).

---

## 1. CI Production Build Repair (`.github/workflows/chatquest-live.yml`)

### Root Cause
`vite.config.ts` invokes `resolveAndValidateClientFirebaseConfig()` (`src/config/clientFirebaseValidation.ts`), which **intentionally fails closed** when `VITE_RUNTIME_ENV` is unset or when non-dev `VITE_FIREBASE_*` configuration values are missing. GitHub Actions workflow `ChatQuest Live CI` ran bare `bun run build` without CI secrets, causing `Production build` to exit non-zero even though code compiled cleanly.

### Solution
* Unconditionally execute `bun run build:dev` (`VITE_RUNTIME_ENV=development vite build --mode development && esbuild ...`) in CI to verify bundling and server artifacts without fake credentials.
* Run `bun run build` inside a secret-gated `Production build` step when GitHub Actions secrets are configured, and otherwise assert that bare `bun run build` still fails closed (`Dr. T Frontend Config BLOCKED`).

### Required GitHub Actions Secrets for Full Production CI Build
Configure these repository/environment secrets (never reuse development database IDs):
* `VITE_FIREBASE_PROJECT_ID`
* `VITE_FIRESTORE_DATABASE_ID`
* `VITE_FIREBASE_API_KEY`
* `VITE_FIREBASE_APP_ID`
* `VITE_FIREBASE_MESSAGING_SENDER_ID`
* Optional: `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`
* Runtime-only server secrets (set on Cloud Run, never baked into Vite client bundles): `CMC_API_KEY`, `GEMINI_API_KEY`, `POPULATION_GUEST_TOKEN_SECRET`, `DRT_FIREBASE_PROJECT_ID` / `GOOGLE_CLOUD_PROJECT`, `FIRESTORE_DATABASE_ID`

---

## 2. Shared Dr. T Responsive Header (`src/components/layout/Navbar.tsx`)

### Root Cause
Desktop quick-action buttons (`Search or ask...`, `Birthday`, `Live Voice`, `Featured Video`, `Guided Tour`, `Language`, `Guest Mode`, `Notifications`) shared a single uncollapsible row alongside the brand identity, overflowing past `768px` and `390px`.

### Solution
* Preserved full `xl:` (`>= 1280px`) desktop controls and layout.
* Converted brand container to semantic `<button type="button" aria-label="Dr. T Home">` and collapsed non-essential action triggers below `xl` into an accessible Quick Actions menu (`#drt-header-actions-menu` with `aria-expanded`, `aria-controls`, and `Escape` close support).
* Hardened tab buttons and language selector for keyboard focus rings, `aria-current="page"`, and `overflow-x-auto` containment inside `<nav aria-label="Dr. T Primary Navigation">`.

---

## 3. Durable Multi-Instance CMC Alert Persistence (`src/server/cmc/cmcAlertStore.ts`)

### Required Configuration (`CMC_ALERT_STORE_MODE`)
* Supported values: `firestore` (durable Firestore REST v1), `memory` (dev/test in-memory only), `file` (dev-only JSON file storage).
* Production setting (mandatory outside `development`):
  ```env
  CMC_ALERT_STORE_MODE=firestore
  ```
* **Fail-Closed Validation (`resolveCmcAlertStoreMode` in `src/server/runtimeEnvironment.ts`):**
  * When `DRT_RUNTIME_ENV` is `production` (as well as `staging` or `public_judging`), `CMC_ALERT_STORE_MODE=firestore` is required at startup (`server.impl.ts`) and alert-store initialization (`createCmcAlertRepository()`). Missing values, `memory`, `file`, and any invalid mode throw `ProductionConfigurationError` cleanly with non-sensitive messages before serving requests.
  * In `development`, `firestore`, `memory` (`CmcMemoryAlertRepository`), and `file` (`CmcAlertStore`) are supported explicitly, and the active non-sensitive adapter status (`mode`, `backend`, `durableAcrossRestarts`, `multiInstanceSafe`, `collection`) is reported at `GET /api/cmc/status` without exposing credentials or file paths.
  * Firestore outages (`503`, `403`, missing ADC token, timeout) always fail closed with HTTP `503` and **never** fall back to `memory` or `file` storage.

### Architecture
* **Collection:** `cmc_market_alerts` (documented in `firebase-blueprint.json`, rules in `firestore.rules`)
* **Repository:** `CmcFirestoreAlertRepository` via Cloud Firestore REST v1 (`documents:runQuery`, atomic `POST ?documentId=...`, field-masked `PATCH` with `updateMask.fieldPaths` and `currentDocument.updateTime` optimistic concurrency).
* **Authorization & Tenant Isolation (`src/server/cmc/cmcRouter.ts`):**
  * All alert endpoints (`GET/POST/PATCH/DELETE/evaluate` on `/api/cmc/alerts*`) require a verified Firebase Bearer UID (`401`) when `DRT_RUNTIME_ENV` is `production`, `staging`, or `public_judging`.
  * Every read/write scopes by `ownerUid` (`403 FORBIDDEN` on cross-owner update/delete).
* **Idempotency & Concurrency:**
  * `POST /api/cmc/alerts` accepts `Idempotency-Key` header or `idempotencyKey` body field and deduplicates retries atomically (`409 ALREADY_EXISTS` resolution).
  * `evaluateActiveAlerts` writes only evaluation telemetry fields (`lastEvaluatedAt`, `lastMeasuredValue`, `evaluationCount`, `lastEvaluationSummary`, `lastTriggeredAt`, `updatedAt`) with `updateTime` retry logic so concurrent `enabled` toggles on another instance are never overwritten.

### Legacy Data Migration (`scripts/migrate-cmc-alerts.ts`)
Migrates `.data/cmc-intelligence-alerts.json` to Firestore without mutating or deleting the source JSON file:

```bash
# 1. Dry-run preview (default, zero writes)
npm run migrate:cmc-alerts -- --owner-uid <firebase-uid>

# 2. Apply idempotent migration (skips existing rules cleanly on re-run)
npm run migrate:cmc-alerts -- --owner-uid <firebase-uid> --confirm-migrate
```

*(For local dev-workspace rules without per-user Firebase UIDs, pass `--allow-workspace-owner`.)*
