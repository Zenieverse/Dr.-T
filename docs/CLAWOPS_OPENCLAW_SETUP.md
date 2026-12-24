# Dr. T ClawOps — OpenClaw Challenge Round 2

## Architecture

- React module: `src/components/clawops/ClawOpsModule.tsx`
- Express bridge: `src/server/clawops/clawOpsRouter.ts`
- OpenClaw API: authenticated server-to-server requests to `/v1/models` and `/v1/chat/completions`.
- Deep link: `?tab=clawops` / `#clawops`.

The browser never receives the OpenClaw Gateway token. The backend strips global wildcard CORS headers, blocks cross-origin calls, enforces constant-time SHA-256 operator key verification (`CLAWOPS_UI_TOKEN`), rejects redirects, blocks cloud metadata endpoints, enforces a streaming 64 KiB Gateway response byte cap, redacts echoed credentials, marks API responses `no-store`, and caps in-memory rate-limit maps. The operator key is entered at runtime and held only in React component memory.

## Required deployment environment

Set these as server-side secrets/environment variables on the Dr. T backend:

- `CLAWOPS_UI_TOKEN`: long random operator key used by the ClawOps console.
- `OPENCLAW_GATEWAY_URL`: private HTTPS base URL of the OpenClaw Gateway (no `/v1` suffix).
- `OPENCLAW_GATEWAY_TOKEN`: OpenClaw Gateway token.
- `CLAWOPS_ALLOWED_AGENTS`: optional comma-separated allowlist (defaults to `main,research,builder,qa`; fails closed if explicitly set with no valid agent IDs).

Do not use a public internet endpoint for the Gateway. The OpenClaw OpenAI-compatible Chat Completions endpoint is disabled by default; enable `gateway.http.endpoints.chatCompletions.enabled` in Gateway configuration. Keep Gateway ingress private and use a dedicated least-privilege agent with an explicit tool allowlist. The Gateway bearer token is an operator credential, not a narrow per-user key.

## OpenClaw agent configuration & governance boundaries

Create agents `main`, `research`, `builder`, and `qa` in OpenClaw, or set `CLAWOPS_ALLOWED_AGENTS` to the exact deployed subset. Unknown agent IDs are rejected before the Gateway is called, and `/api/clawops/status` returns the enabled allowlist so the UI disables unavailable agents.

For the competition build, configure each agent with **read-only repository/research tools only**. Prompts are **not** a security boundary — enforce read-only scope through the Gateway agent tool allowlist and credentials. Do not enable write tools, publishing, deployments, financial actions, or clinical actions.

**Current non-production limitations (must be addressed before production write scope):**
- In-memory rate limiting is single-instance only (not shared across Cloud Run replicas).
- No durable audit logging store is implemented yet.
- No separate human approval service sits between operator execution and individual tool calls.

## Runtime states & readiness checklist

`/api/clawops/status` and `/api/clawops/run` report four distinct connection states without exposing secrets, Gateway URLs, or fabricated success states:

- **`disconnected`**: Gateway config is missing/invalid, `CLAWOPS_ALLOWED_AGENTS` contains no valid agent IDs, or the Gateway cannot be reached (returns an exact non-secret `blocker` string).
- **`unauthorized`**: The backend rejected `X-ClawOps-Key` (`HTTP 401`) or the Gateway rejected `OPENCLAW_GATEWAY_TOKEN` (`HTTP 401`/`403`).
- **`connected`**: Authenticated `/v1/models` succeeded (`HTTP 200`, valid JSON) and at least one allowlisted agent is active; `/v1/chat/completions` has not been verified yet.
- **`operational`**: Authenticated `/v1/chat/completions` returned HTTP `200` with assistant text (`chatCompletionsVerified: true`, `toolExecutionVerified: false`).

`/api/clawops/status` also returns boolean-only `configChecklist` flags so the **Demo readiness checklist** in the UI reflects actual backend state. **Gateway tool execution logs** always remain a manual check because a text response alone does not prove tool invocation.

## Verification

- `npm run test:clawops`
- `npm run lint`
- `npm run build:dev`

A successful status probe confirms the authenticated Gateway models endpoint. A successful run confirms that the real Gateway returned an assistant text response (`toolExecutionVerified: false`). Neither proves tool invocation or external side effects — verify actual tool execution in OpenClaw Gateway logs.

## Challenge scope

Track: Workshop Wonders. Use synthetic/sample project data in demos. Submission must include a short screen-recorded demo and explain OpenClaw's meaningful execution role. The NVIDIA OpenShell sponsor award is not targeted from Vietnam because its published country eligibility list excludes Vietnam.
