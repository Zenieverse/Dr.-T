# Dr. T ClawOps — OpenClaw Challenge Round 2

## Architecture

- React module: `src/components/clawops/ClawOpsModule.tsx`
- Express bridge: `src/server/clawops/clawOpsRouter.ts`
- OpenClaw API: authenticated server-to-server requests to `/v1/models` and `/v1/chat/completions`.
- Deep link: `?tab=clawops` / `#clawops`.

The browser never receives the OpenClaw Gateway token. The backend rejects redirects, limits Gateway response size, marks API responses as no-store, and caps the in-memory run limiter's tracked-client map. The operator key is entered at runtime and held only in component memory; the backend compares it to `CLAWOPS_UI_TOKEN` using a constant-time comparison.

## Required deployment environment

Set these as server-side secrets/environment variables on the Dr. T backend:

- `CLAWOPS_UI_TOKEN`: long random operator key used by the ClawOps console.
- `OPENCLAW_GATEWAY_URL`: private HTTPS base URL of the OpenClaw Gateway (no `/v1` suffix).
- `OPENCLAW_GATEWAY_TOKEN`: OpenClaw Gateway token.

Do not use a public internet endpoint for the Gateway. The OpenClaw OpenAI-compatible Chat Completions endpoint is disabled by default; enable `gateway.http.endpoints.chatCompletions.enabled` in Gateway configuration. Keep Gateway ingress private and use a dedicated least-privilege agent with an explicit tool allowlist. The Gateway bearer token is an operator credential, not a narrow per-user key.

## OpenClaw agent configuration

Create agents `main`, `research`, `builder`, and `qa` in OpenClaw, or remove unavailable agents from the UI. The backend now allowlists these four IDs by default. Set `CLAWOPS_ALLOWED_AGENTS` to a comma-separated subset when fewer agents are configured. Unknown agent IDs are rejected before the Gateway is called.

For the competition build, configure each agent with read-only repository/research tools only. The server also instructs the model to remain read-only, but prompts are not a security boundary: enforce this with the Gateway agent tool allowlist and credentials. Do not enable write tools, publishing, deployments, financial or clinical actions. A separate approval workflow and durable audit trail would be required before expanding scope.

## Verification

- `npm run lint`
- `npm run build:dev`
- `npm run test:clawops`

A successful status probe confirms the authenticated Gateway models endpoint. A successful run confirms that the real Gateway returned an assistant response. Neither should be represented as proof that an external side effect occurred unless the Gateway tool result explicitly confirms it.

## Challenge scope

Track: Workshop Wonders. Use synthetic/sample project data in demos. Submission must include a short screen-recorded demo and explain OpenClaw's meaningful execution role. The NVIDIA OpenShell sponsor award is not targeted from Vietnam because its published country eligibility list excludes Vietnam.
