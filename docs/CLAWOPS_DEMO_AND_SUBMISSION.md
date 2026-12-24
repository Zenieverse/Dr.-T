# ClawOps — OpenClaw Challenge Round 2 Demo & Submission Runbook

## Current release state

PR #109 (`hardening/clawops-final-build`) is merged into `main`. The current workspace adds explicit four-state connection diagnostics (`disconnected`, `unauthorized`, `connected`, `operational`), boolean-only `configChecklist` flags, a live **Demo readiness checklist**, and synthetic read-only demo prompt presets. **All four backend secrets (`CLAWOPS_UI_TOKEN`, `OPENCLAW_GATEWAY_URL`, `OPENCLAW_GATEWAY_TOKEN`, `CLAWOPS_ALLOWED_AGENTS`) remain unset in this workspace, so live Gateway integration is still pending.**

Verification commands (see final release report for exact run outputs):

- `npm run test:clawops` (static contract checks + config/diagnostics checks + runtime integration tests with an ephemeral local mock Gateway)
- `npm run lint` (`tsc --noEmit`)
- `npm run build:dev`

These checks verify the repository build, static contracts, and Express bridge logic. They do **not** prove that a live OpenClaw Gateway is configured, reachable, or executing tools. Do not submit a recording or claim a live workflow until the real Gateway steps below have been completed.

## Required live setup

Configure these four server-side variables on the Dr. T backend (Cloud Run Secret Manager or the platform's secret facility):

- `CLAWOPS_UI_TOKEN`: generate a long random operator key.
- `OPENCLAW_GATEWAY_URL`: private HTTPS Gateway base URL, without a trailing `/v1`.
- `OPENCLAW_GATEWAY_TOKEN`: OpenClaw Gateway operator token.
- `CLAWOPS_ALLOWED_AGENTS`: optional comma-separated subset of `main,research,builder,qa` matching the agents deployed on the Gateway.

Never place the Gateway token in the browser, repository, DEV post, screenshots, or chat. The backend enforces constant-time SHA-256 operator auth, strips wildcard CORS headers, blocks cross-origin calls, rejects redirects and cloud metadata hosts, limits Gateway responses to 64 KiB via streaming byte counting, redacts echoed credentials, and marks responses `no-store`. Do not expose the Gateway publicly. The Gateway bearer token is an operator credential; restrict ingress to private networking and configure dedicated agents with the minimum read-only tools needed for the demo.

Do not enable repository writes, deployments, clinical workflows, financial actions, or external publishing for the competition demo.

## Live verification sequence

1. Deploy the verified branch/merged revision to the Dr. T development environment.
2. Set the four server-side secrets (`CLAWOPS_UI_TOKEN`, `OPENCLAW_GATEWAY_URL`, `OPENCLAW_GATEWAY_TOKEN`, `CLAWOPS_ALLOWED_AGENTS`) in Cloud Run Secret Manager / deployment secrets and restart the backend. Keep Gateway ingress private (no public tunnels).
3. Open the development app at `?tab=clawops`.
4. Enter the operator key in the UI and select **Check Gateway**. Confirm the status transitions to **`● Connected (/v1/models verified)`**, the **Demo readiness checklist** marks the configured backend values `OK`, and the expected allowlisted agents are listed. (If status shows `● Unauthorized` or `● Disconnected`, fix the exact `Blocker:` shown before recording.)
5. Select a synthetic read-only preset (for example **ClawOps CI & security read (`research`)** or **Synthetic QA summary (`qa`)**) and select **Execute with OpenClaw**:

   > Inspect the Dr. T ClawOps integration and its verification workflow using read-only repository tools. List inspected files, visible CI checks, security limitations, and three next steps. Do not edit files or access patient data.

6. Confirm the UI transitions to **`● Operational (text response only)`** with a real Request ID, model, and finish reason. Keep the **Gateway tool execution logs** checklist item marked `MANUAL` until you inspect actual tool activity in OpenClaw Gateway logs. A text response alone is **not** proof of tool execution.
7. Select `qa` and run the **Synthetic QA summary** preset (synthetic data only) or a read-only verification task. Capture the real Gateway log output and final response.
8. Verify no files, issues, deployments, or external systems were changed. Use only synthetic/public repository data.
9. Record a 2–3 minute screen demo showing the ClawOps UI, the `connected` Gateway status probe, the **Demo readiness checklist**, the agent's real tool execution in Gateway logs, the `operational` text response with Request ID, and the safety boundary. Do not show tokens, private URLs, personal data, or secrets.

## Demo narration (2–3 minutes)

- **0:00–0:20 — Problem:** Software teams lose time coordinating repository research, implementation readiness, and verification across separate tools.
- **0:20–0:45 — Product:** Show Dr. T's ClawOps tab and explain that the UI is a read-only operator console, while OpenClaw is the agent runtime.
- **0:45–1:10 — Connection:** Show a successful authenticated Gateway status check and allowlisted agents. Keep all credentials hidden.
- **1:10–1:55 — Real workflow:** Run the read-only repository inspection task. Show actual OpenClaw tool activity in the Gateway logs and the resulting evidence-backed response and Request ID.
- **1:55–2:25 — Governance:** Explain private Gateway ingress, server-side token handling, read-only tool permissions, and current non-production limitations (in-memory rate limiting, no durable audit log, no separate approval service).
- **2:25–2:45 — Reproducibility:** Show the public repository, setup guide, and passing CI run.

## DEV submission draft

**Title:** ClawOps: A Read-Only OpenClaw Operations Console Inside Dr. T

**Track:** Workshop Wonders

**Tags:** `#openclawchallenge`, `#openclaw`, `#ai`, `#devchallenge`

### What I built

ClawOps is an OpenClaw integration inside Dr. T, a multi-agent platform. It gives an operator a dedicated command center to select an allowlisted OpenClaw agent, submit a scoped read-only task, check Gateway connectivity, and review the agent's response. The browser never receives the OpenClaw Gateway token; requests pass through a hardened server-side Express bridge protected by a separate operator key.

### The problem

Engineering work often requires coordinating research, implementation planning, and quality checks across multiple tools. ClawOps provides one operator-facing entry point while leaving tool execution to the OpenClaw runtime and its configured agent permissions.

### Where OpenClaw does the work

OpenClaw is not used merely to generate code for this project. In the live demo, configured OpenClaw agents must use their actual repository/research tools to inspect source files and report evidence. The Dr. T UI sends the task to the Gateway's OpenAI-compatible Chat Completions endpoint; the selected OpenClaw agent performs the work under its configured tool policy and returns the result.

**Important:** Keep this description only if the demo proves real tool execution. Do not claim multi-agent coordination unless the Gateway logs show the agents actually coordinating or delegating.

### Architecture

- React console: `src/components/clawops/ClawOpsModule.tsx`
- Express bridge: `src/server/clawops/clawOpsRouter.ts`
- Gateway endpoints: `/v1/models` and `/v1/chat/completions`
- Deep link: `?tab=clawops` or `#clawops`
- Server-side configuration: `CLAWOPS_UI_TOKEN`, `OPENCLAW_GATEWAY_URL`, `OPENCLAW_GATEWAY_TOKEN`, `CLAWOPS_ALLOWED_AGENTS`

### Safety & limitations

The Gateway is kept on private ingress, its operator token remains server-side, and the demo uses dedicated least-privilege agents with read-only tools and synthetic/public repository data. The operator's Execute button authorizes an agent run; it is not a separate approval gate for individual tool calls. Rate limiting is currently in-memory per instance, and durable audit logging and a separate approval service are not implemented yet. Dangerous tools must remain disabled for this demo.

### Verification

- `npm run test:clawops`: 21 static + 14 config/diagnostics + 15 runtime integration checks (PASS)
- `npm run lint`: PASS
- `compile_applet`: PASS
- Live Gateway verification: **BLOCKED / PENDING** until server-side OpenClaw secrets and private Gateway are configured.

### Demo

[Insert the 2–3 minute screen-recording URL here.]

### Source code

https://github.com/Zenieverse/Dr.-T

### Disclosures

- OpenClaw is the external agent runtime used by the integration.
- Dr. T is the existing project platform into which this challenge-specific module was added.
- AI assistance was used during development.
- Disclose the actual model provider and any paid services used for the live Gateway demo before publishing.

## Final submission gate

Do not publish until all are true:

- [ ] DEV challenge page still accepts submissions.
- [ ] Live Gateway status probe succeeds.
- [ ] At least one OpenClaw agent demonstrably uses real tools in the recording.
- [ ] Real screenshots and the 2–3 minute demo video are captured and uploaded.
- [ ] The DEV post includes the required `#openclawchallenge` tag and one main track.
- [ ] No credentials, private endpoints, patient information, or secrets appear in the post/video.
