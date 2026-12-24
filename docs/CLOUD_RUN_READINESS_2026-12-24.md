# Dr. T — Cloud Run Final Readiness Runbook (24 December 2026)

> **Status: HOLD (Repository checks ready; live Cloud Run, ClawOps Gateway, and VitalGarden physical-camera gates remain unverified.)**
>
> Updated on top of merged PR #110 (`ops/cloud-run-readiness-2026-12-24` → `main` at `996ffb3ed809f6d4f28c9451bc3fbe319d7b583b`). Never paste secrets, bearer tokens, service-account keys, or patient data into this document, logs, or chat.

---

## 1. Confirmed Deployment Architecture

- **Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Merged `main` baseline inspected:** `996ffb3ed809f6d4f28c9451bc3fbe319d7b583b` (includes PR #109 ClawOps hardening and PR #110 initial readiness runbook).
- **Application runtime:** Single Node.js/Express 5 full-stack server (`server.ts` → `dist/server.cjs` in production or `server.impl.ts` in dev) serving Vite-built static assets (`dist/`) and SPA deep links (`?tab=...` and `#...`) via `app.get('*all', ...)` with JSON `404` for unknown `/api/*` paths.
- **Port & bind:** `process.env.PORT` (default `3000`) bound to `0.0.0.0`.
- **Container packaging:** **No root `Dockerfile`** exists in the repository (only `aws/lambda/Dockerfile`). Cloud Run currently relies on AI Studio managed builds / Buildpacks rather than a pinned root Dockerfile.
- **Health & readiness endpoints:**
  - `GET /api/health` — liveness/status probe (`HTTP 200`, never exposes secrets or patient data).
  - `GET /api/ready` — readiness probe (`HTTP 200` once startup configuration passes and not draining; `HTTP 503` during startup or `SIGTERM`/`SIGINT` graceful shutdown).
  - Module-specific probes: `/api/cloud/infrastructure-status`, `/api/vitalgarden/status`, `/api/presage/status`, `/api/population-health/health`, `/api/carebridge/status`, `/api/clawops/status` (operator-authenticated).
- **Graceful shutdown & security headers:**
  - Handles `SIGTERM` and `SIGINT` with `httpServer.close()` draining and a 9-second force-exit timer (inside Cloud Run's 10s grace window).
  - Suppresses `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(self), microphone=(self), geolocation=()`, plus sanitized error responses (`400`/`413`/`500`) without leaking stack traces.
  - ClawOps routes (`/api/clawops/*`) strip global wildcard CORS headers, reject cross-origin calls (`403`), enforce `Cache-Control: no-store` and `Referrer-Policy: no-referrer`, and apply per-IP in-memory rate limits.

---

## 2. Project-Number Discrepancy (Confirmed vs. Unresolved)

| Source | Project Number | Project ID | Region / Database | Status |
|---|---|---|---|---|
| `README.md` Cloud Run URLs (`ais-dev-4s4jvpipr3mh3mz6x2hpfp`, `ais-pre-4s4jvpipr3mh3mz6x2hpfp`) | `393352619239` | **UNRESOLVED** (not printed in repo) | `asia-southeast1` | **Unresolved** — requires authenticated `gcloud` lookup |
| `firebase-applet-config.json` (Firebase Web Auth + Firestore) | `764082783379` | `gen-lang-client-0611153209` | Firestore DB `ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2` | **Confirmed in repo config** (dev DB; disallowed in non-dev builds) |
| Local dev container runtime (`K_SERVICE=ais-dev-4s4jvpipr3mh3mz6x2hpfp`) | — | Runtime `GOOGLE_CLOUD_PROJECT` env var **does not match** a valid GCP project ID format (value withheld) | `K_REVISION=ais-dev-4s4jvpipr3mh3mz6x2hpfp-00013-hxq` | **Action required** — inspect and correct `GOOGLE_CLOUD_PROJECT` in runtime secrets without logging its value |

**Do NOT assume `393352619239` and `764082783379` are the same project.** AI Studio hosts managed Cloud Run preview containers (`ais-dev-*`, `ais-pre-*`) in project `393352619239` while binding the workspace Firebase/Firestore app to `gen-lang-client-0611153209` (`764082783379`). Cross-project IAM bindings (`roles/datastore.user`, Secret Manager access, and Cloud Run Admin API visibility) must be verified in authenticated Google Cloud before production promotion.

---

## 3. Required Environment Variables (Names Only — Never Values)

### Core Runtime & Environment Isolation
- `DRT_RUNTIME_ENV` (`development` | `staging` | `production` | `public_judging`) — fail-closed if invalid or mismatched with `VITE_RUNTIME_ENV`
- `VITE_RUNTIME_ENV` (must match `DRT_RUNTIME_ENV`; bare `vite build` without it intentionally fails closed)
- `VITE_FIREBASE_PROJECT_ID`, `VITE_FIRESTORE_DATABASE_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` (mandatory non-dev values; dev DB ID `ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2` and `(default)` are blocked outside `development`)
- `FIRESTORE_DATABASE_ID`, `DRT_CLOUD_REGION`, `DRT_SYNTHETIC_ONLY`, `DRT_SEED_DEMO_ON_EMPTY`
- `POPULATION_GUEST_TOKEN_SECRET` (≥32 chars in Secret Manager outside `development`)
- `DRT_JUDGING_RESET_TOKEN` (≥16 chars outside `development`)
- `GEMINI_API_KEY` (server-side only)

### ClawOps (Read-Only OpenClaw Bridge — Server-Side Only)
- `CLAWOPS_UI_TOKEN` — long random operator key (compared via SHA-256 constant-time digest)
- `OPENCLAW_GATEWAY_URL` — private HTTPS Gateway base URL (no trailing `/v1`, no embedded creds, no query/hash, blocks cloud metadata hosts)
- `OPENCLAW_GATEWAY_TOKEN` — OpenClaw Gateway bearer token (operator credential; never exposed to browser)
- `CLAWOPS_ALLOWED_AGENTS` — optional comma-separated subset of `main,research,builder,qa` (fails closed if set non-empty with zero valid IDs)

### Other Module Secrets (Optional, Server-Side Only)
- `PRESAGE_API_KEY` (VitalGarden / Presage Sense)
- `CMC_API_KEY`, `CMC_API_BASE_URL`, `CMC_ALERT_STORE_MODE` (`firestore` required outside `development`)
- `ATLASSIAN_SITE_URL`, `ATLASSIAN_EMAIL`, `ATLASSIAN_API_TOKEN`, `CAREBRIDGE_DEFAULT_SERVICE_DESK_ID`, `CAREBRIDGE_DEFAULT_REQUEST_TYPE_ID`
- `PAYPAL_ENVIRONMENT`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`
- `HEDERA_NETWORK`, `HEDERA_MODE`, `HEDERA_ACCOUNT_ID`, `HEDERA_PRIVATE_KEY`, `HEDERA_TOPIC_ID`
- `NEBIUS_API_KEY`, `PARALLEL_API_KEY`, `GITHUB_TOKEN`

---

## 4. Build & Test Verification Results (24 December 2026 Readiness Pass)

Executed in `/app/applet` against the repository source with `server.impl.ts` hardening applied:

| Check | Result | Notes |
|---|---|---|
| `npm run test:clawops` | **PASS** | 21/21 static contract, 10/10 config/allowlist, 11/11 ephemeral mock Gateway runtime tests |
| `npm run test:carebridge` | **PASS** | 15/15 CareBridge tests |
| `npm run test:presage` | **PASS** | Exit 0 (SDK runtime tests without live camera/key) |
| `npm run test:vitalgarden` | **PASS** | 14/14 automated test groups (does **not** satisfy physical webcam acceptance) |
| `npx tsx scripts/test-health-alert.ts` | **PASS** | 46/46 passed (0 failed) |
| `npx tsx scripts/test-firestore-security-rules.ts` | **PASS** | 36/36 security rule checks |
| `lint_applet` (`tsc --noEmit`) | **PASS** | 0 errors |
| `compile_applet` | **PASS** | Production client/server bundle compiled |
| Live `GET /api/ready` on running dev PID | **PENDING RESTART** | Running dev server has not restarted since `/server.impl.ts` edit (still returns pre-edit SPA HTML and `X-Powered-By: Express`) |
| Bare `npm run build` (no `VITE_RUNTIME_ENV`) | **EXPECTED FAIL-CLOSED** | `src/config/clientFirebaseValidation.ts` blocks missing `VITE_RUNTIME_ENV` |

*Pre-existing warnings / known non-code gates:* `bun audit` previously flagged transitive advisories in `@grpc/grpc-js`, `body-parser`, `cross-spawn`, `elliptic`, and `protobufjs`; keep dependency upgrades scoped to a separate tested PR.

---

## 5. Deployment Prerequisites & Authenticated Verification Commands

Run in an authenticated Cloud Shell session (never paste secret values or full unredacted env dumps):

```bash
# 1. Resolve the actual GCP project IDs (do not guess)
gcloud auth list
gcloud projects list --filter="projectNumber=393352619239" --format="value(projectId)"
gcloud projects list --filter="projectNumber=764082783379" --format="value(projectId)"

# 2. Inspect Cloud Run services and env var NAMES only
export RUN_PROJECT_ID="<project-id-for-393352619239>"
for SERVICE in ais-dev-4s4jvpipr3mh3mz6x2hpfp ais-pre-4s4jvpipr3mh3mz6x2hpfp; do
  echo "=== $SERVICE ==="
  gcloud run services describe "$SERVICE" --project="$RUN_PROJECT_ID" --region=asia-southeast1 \
    --format="yaml(status.url,status.latestReadyRevisionName,status.traffic,status.conditions)"
  gcloud run services describe "$SERVICE" --project="$RUN_PROJECT_ID" --region=asia-southeast1 \
    --format="value(spec.template.spec.containers[0].env[].name)"
done

# 3. Verify scaling, startup, and readiness probe on a dedicated non-dev target
gcloud run revisions list --service="<service>" --project="$RUN_PROJECT_ID" --region=asia-southeast1 --limit=5
```

Confirm before promoting any non-development Cloud Run revision:
1. `GOOGLE_CLOUD_PROJECT` in runtime config holds a valid GCP project ID (not an API key or unrelated string).
2. Dedicated non-dev Firebase project & Firestore database are configured with `roles/datastore.user` on the runtime service account.
3. Cloud Run scaling matches documented process-local state limits (in-memory ClawOps rate limiters and single-instance guards are not shared across replicas).
4. Both `/api/health` and `/api/ready` return `HTTP 200` on the deployed revision behind authenticated access (note: AI Studio preview URLs return `HTTP 302` to `/__cookie_check.html` for anonymous requests).
5. All 4 ClawOps secrets are bound via Secret Manager if enabling `?tab=clawops` in the target environment.

---

## 6. Rollback Procedure

1. Identify the last known-good revision from `gcloud run revisions list`.
2. Route 100% of traffic back cleanly without deleting data:
   ```bash
   gcloud run services update-traffic "<SERVICE>" \
     --project="$RUN_PROJECT_ID" \
     --region=asia-southeast1 \
     --to-revisions="<LAST_GOOD_REVISION>=100"
   ```
3. Verify `GET /api/health` and `GET /api/ready` return `HTTP 200` and confirm `status.traffic` shows `100` on the rolled-back revision.
4. Keep `firestore.rules` rollback separate; never delete Firestore collections during an application rollback.

---

## 7. Outstanding Blockers & Release Gates

| Gate | Status | Required Evidence Before GO |
|---|---|---|
| Repository code, hardening & automated tests | **PASS** *(local workspace)* | Push to `ops/cloud-run-readiness-2026-12-24` or follow-up PR with valid GitHub credentials (container `GITHUB_TOKEN` returns HTTP `401`) |
| Project ID lookup for `393352619239` & `GOOGLE_CLOUD_PROJECT` fix | **BLOCKED** | Authenticated `gcloud projects list` output + verified Secret Manager / runtime env var names |
| Live Cloud Run revision, IAM & Secret Manager audit | **BLOCKED** | Read-only `gcloud run services describe` evidence |
| Non-dev Firebase isolation & `VITE_RUNTIME_ENV=production` build | **BLOCKED** | Dedicated non-dev Firebase config + passing production build |
| ClawOps live OpenClaw Gateway & read-only tool invocation | **BLOCKED** | All 4 secrets set, `/v1/models` OK, real `/v1/chat/completions` + Gateway tool logs (no durable audit log or separate approval service exists yet) |
| VitalGarden R2 physical webcam acceptance | **HOLD / BLOCKED** | Signed-in desktop browser, explicit consent, real webcam, `authVerified: true`, fresh decoded SmartSpectra v3.4.0 metrics (`LIVE_RUNNING`, distinct from `LIVE_READY`), 6 genuine screenshots, and 2–3 min demo video |
| Shared Preview / production promotion | **HOLD — NOT AUTHORIZED** | All applicable gates above passing + human sign-off |

**Decision: HOLD.** Do not promote to production or claim final competition acceptance until the cloud identity, live Gateway, and physical-camera gates above are evidenced with authenticated outputs.
