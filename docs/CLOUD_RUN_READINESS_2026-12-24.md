# Dr. T — Cloud Run Readiness Runbook (2026-12-24)

**Purpose:** finish the authenticated Cloud Run inventory and development deployment checks without changing production or exposing credentials.

## Verified repository facts (2026-12-24)

- Repository: `Zenieverse/Dr.-T`; default branch: `main`.
- Latest ClawOps main commit: `bb35f0ab061ad33144b9ae0d6617a75747fcf608` (runbook synchronized after the hardening merge).
- ClawOps hardening merge: `84fae164a20e9d0ad61e99d2f06e2eaf2d1eef98`.
- Latest ClawOps Verification: [run #17](https://github.com/Zenieverse/Dr.-T/actions/runs/51497057770) — PASS; install, `npm run test:clawops` (16 assertions), `npm run lint`, and `npm run build:dev` all succeeded.
- README deployment endpoints are `ais-dev-4s4jvpipr3mh3mz6x2hpfp` and `ais-pre-4s4jvpipr3mh3mz6x2hpfp` in `asia-southeast1`, project number `393352619239`.
- Firebase app config identifies project ID `gen-lang-client-0611153209`, project number `764082783379`, and development Firestore database ID `ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2`. This is distinct from the README's Cloud Run project number.
- The repository's friction log records anonymous shared-preview requests being redirected to an interactive Google cookie check (HTTP 302). That is an authentication barrier, not evidence that the service is down.
- No authenticated Google Cloud API session was available to this inspection. Live service state, revision, traffic, IAM, Secret Manager bindings, and deployment outcome remain **UNVERIFIED**.

## 1. Resolve the Cloud Run project IDs

Run these read-only commands in the already-authenticated Cloud Shell. They print only project IDs:

```bash
gcloud projects list --filter="projectNumber=393352619239" --format="value(projectId)"
gcloud projects list --filter="projectNumber=764082783379" --format="value(projectId)"
```

If the first lookup returns no result, the active identity may not have project visibility; do not guess a project ID. Confirm the selected account and current project:

```bash
gcloud auth list
gcloud config get-value project
```

## 2. Inventory the documented Cloud Run services (read-only)

After resolving the project ID for project number `393352619239`, set it explicitly:

```bash
export RUN_PROJECT_ID="<project-id-returned-for-393352619239>"
gcloud run services list --project="$RUN_PROJECT_ID" --region=asia-southeast1 --format="table(metadata.name,status.url,status.latestReadyRevisionName)"
```

Expected service names from the documented URLs:
- `ais-dev-4s4jvpipr3mh3mz6x2hpfp`
- `ais-pre-4s4jvpipr3mh3mz6x2hpfp`

Inspect status without dumping environment values:

```bash
for SERVICE in ais-dev-4s4jvpipr3mh3mz6x2hpfp ais-pre-4s4jvpipr3mh3mz6x2hpfp; do
  echo "=== $SERVICE ==="
  gcloud run services describe "$SERVICE" --project="$RUN_PROJECT_ID" --region=asia-southeast1 --format="yaml(status.url,status.latestReadyRevisionName,status.conditions)"
  gcloud run services describe "$SERVICE" --project="$RUN_PROJECT_ID" --region=asia-southeast1 --format="value(spec.template.spec.containers[0].env[].name)"
done
```

Do not paste secret values, bearer tokens, service-account keys, or full unredacted environment output into chat.

## 3. ClawOps live configuration gate (development only)

**Source/CI state:** PASS on `main` at `122fda1eb3e607ef97463ae656859823d81ff7a7`. ClawOps Verification [run #19](https://github.com/Zenieverse/Dr.-T/actions/runs/51499352603) completed successfully: `npm run test:clawops`, `npm run lint`, and `npm run build:dev`. This is a source and build verification only; it does not establish that the current Cloud Run revision contains this commit.

The server-side configuration names required by the merged ClawOps implementation are:

- `CLAWOPS_UI_TOKEN`
- `OPENCLAW_GATEWAY_URL`
- `OPENCLAW_GATEWAY_TOKEN`
- Optional narrowing: `CLAWOPS_ALLOWED_AGENTS` (comma-separated configured agent IDs; backend default allowlist is `main,research,builder,qa`).

The Gateway must use private HTTPS ingress, explicitly enable the OpenAI-compatible Chat Completions endpoint, and expose only dedicated least-privilege read-only agents/tools for the competition demo. Never put the Gateway token in the browser, source repository, demo recording, or chat. Do not enable repository writes, ticket writes, publishing, deployment, financial, or clinical tools in this read-only demo.

After authorized configuration, open the Development URL with `?tab=clawops`, enter the operator key in the UI, and verify **Check Gateway**. Then run the documented read-only research task and verify actual tool invocation in Gateway logs; a model response alone is not evidence of tool execution.

## 4. Promotion and safety gates

- Do not modify `ais-pre-*` or any production Firestore database during this inventory.
- Do not copy development Firebase configuration into staging/production. The production isolation runbook requires dedicated project/database configuration and fail-closed startup.
- Do not expose process-local services as multi-instance safe without completing the documented Cloud Run scaling and shared-state gates.
- Do not bypass the shared preview's interactive authentication proxy to claim anonymous health checks.
- Keep Cloud Run service listing, revision inspection, and environment-variable-name inspection read-only until the project identity and service ownership are confirmed.

## 5. Separate VitalGarden release gate

VitalGarden Round 2 remains **HOLD / NO-GO** for external submission until a real authenticated browser session with a consenting adult and physical webcam demonstrates fresh decoded SmartSpectra measurements (`LIVE_RUNNING`, `authVerified: true`), then captures the genuine screenshots and unedited 2–3 minute video. `LIVE_READY`, SDK initialization, passing CI, or synthetic frames do not satisfy this gate.

## Completion record

**Latest verification update (2026-12-24):** the setup guide was extended in commit `122fda1eb3e607ef97463ae656859823d81ff7a7`; ClawOps Verification run #19 passed all three checks. No Google Cloud resource was created or modified by that commit or CI run. The live GCP inventory and Gateway deployment remain blocked on an authenticated Google Cloud session and authorized infrastructure choices.


| Gate | State on 2026-12-24 |
|---|---|
| Repository source & CI | PASS (`122fda1eb3e607ef97463ae656859823d81ff7a7`; ClawOps Verification run #19) |
| Cloud Run project ID for project 393352619239 | BLOCKED — authenticated project lookup required |
| Cloud Run service inventory / latest ready revisions | NOT VERIFIED |
| ClawOps runtime secrets & private Gateway reachability | NOT VERIFIED |
| Development ClawOps live tool execution | NOT VERIFIED |
| Shared Preview / production mutation | NOT AUTHORIZED / NOT ATTEMPTED |
| VitalGarden physical-camera acceptance | PENDING |

This runbook records known facts and the exact next read-only checks. It does not represent a deployment or a live-service health certification.
