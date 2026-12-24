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


## Provisioning checklist — values must be generated, not guessed

The four ClawOps entries are **three required runtime values plus one optional allowlist**. There is no valid Gateway URL or Gateway token until a real Gateway has been deployed and onboarded.

### Values and their source

| ClawOps setting | How to obtain it |
| --- | --- |
| `CLAWOPS_UI_TOKEN` | Generate a new random operator secret on a trusted admin workstation or in Cloud Shell. Do not reuse the Gateway token. |
| `OPENCLAW_GATEWAY_URL` | Use the HTTPS origin of the deployed Gateway reverse proxy, with no `/v1` suffix. This depends on the chosen private-network/TLS design and DNS name. |
| `OPENCLAW_GATEWAY_TOKEN` | Generate during official OpenClaw onboarding, or configure a fresh random token in the Gateway. Retrieve it only on the VM and transfer it directly into Secret Manager. |
| `CLAWOPS_ALLOWED_AGENTS` | Optional non-secret value: `main,research,builder,qa`. It is already the backend default; setting it explicitly is useful for deployment clarity. |

**A model-provider credential is also required by OpenClaw onboarding** (for example, the user's own supported model-provider API key or OAuth setup). It is separate from the four ClawOps settings and must be stored only in the Gateway's protected configuration. Do not put it in the Dr. T backend.

### Recommended hosting topology

Use a dedicated Debian 12 Compute Engine VM for the persistent Gateway, separate from the Dr. T Cloud Run service. Keep TCP 18789 closed to the public Internet. The official GCP guide recommends SSH-based administration and explicitly warns against publicly exposing the Gateway port. The Gateway's own Docker setup creates a token in its protected `.env` during onboarding.

Official deployment references:
- GCP VM: https://docs.openclaw.ai/platforms/gcp
- Docker VM runtime: https://docs.openclaw.ai/install/docker-vm-runtime
- Docker install/onboarding: https://docs.openclaw.ai/install/docker

**Important network dependency:** the Dr. T Cloud Run backend must reach the Gateway over authenticated HTTPS. A laptop-only SSH tunnel is suitable for administration but is not a backend-to-backend production connection. Before entering `OPENCLAW_GATEWAY_URL`, establish a private Cloud Run-to-VM route and a TLS certificate whose hostname is trusted by the Dr. T runtime. Do not solve this by opening port 18789 to `0.0.0.0/0`, disabling TLS verification, or embedding a self-signed-certificate bypass.

### Generate the operator key safely

Run this in an authenticated, trusted Cloud Shell session. It prints a fresh value once; capture it directly into Secret Manager rather than pasting it into chat, GitHub, or a browser console:

```bash
python3 -c 'import secrets; print(secrets.token_urlsafe(48))'
```

Generate a separate Gateway token during OpenClaw onboarding. Never reuse the operator key as the Gateway token.

### Deployment gate

Do not mark the integration live until all of these have been demonstrated:
1. Gateway VM is running and persistent storage is protected.
2. Gateway Chat Completions endpoint is enabled.
3. Gateway agents exist and have read-only tool allowlists; prompts alone are not a security control.
4. Cloud Run reaches the Gateway through private networking and trusted HTTPS.
5. The three required values are bound to the **development** Cloud Run service from Secret Manager (not plain-text source or client-side config); optional allowlist is set to the actual deployed agents.
6. The service is redeployed/restarted, **Check Gateway** succeeds, and Gateway logs prove a real read-only tool invocation.
7. No secret values appear in logs, screenshots, GitHub, the DEV post, or this chat.

No infrastructure, secret, or runtime change is implied by this checklist. It is a safe provisioning guide; live provisioning still requires an authenticated Google Cloud session, billing/permission confirmation, a model-provider credential, and a trusted DNS/TLS/private-connectivity design.
