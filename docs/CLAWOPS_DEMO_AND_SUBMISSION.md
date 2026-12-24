# ClawOps — OpenClaw Challenge Round 2 Demo & Submission Runbook

## Current release state

The ClawOps integration and streamed-response hardening are merged into `main`.

- Main commit: `84fae164a20e9d0ad61e99d2f06e2eaf2d1eef98`
- [Main-branch ClawOps Verification](https://github.com/Zenieverse/Dr.-T/actions/runs/51496535789) — PASS
- `npm run test:clawops` — PASS (16/16 static contract assertions)
- `npm run lint` — PASS
- `npm run build:dev` — PASS

These CI results verify repository-level contracts, lint, and build. They do **not** prove that a live OpenClaw Gateway is configured, reachable, or executing tools. Do not submit a recording or claim a live workflow until the real Gateway steps below have been completed.

## Required live setup

Configure these server-side on the Dr. T backend (Cloud Run Secret Manager or the platform's secret facility):

- `CLAWOPS_UI_TOKEN`: generate a long random operator key.
- `OPENCLAW_GATEWAY_URL`: private HTTPS Gateway base URL, without a trailing `/v1`.
- `OPENCLAW_GATEWAY_TOKEN`: OpenClaw Gateway operator token.

Never place the Gateway token in the browser, repository, DEV post, screenshots, or chat. The backend defaults to an allowlist of `main,research,builder,qa`; narrow it with `CLAWOPS_ALLOWED_AGENTS` if fewer agents are deployed. Redirects are rejected, Gateway response bodies are streamed and capped at 64 KiB before parsing, and ClawOps API responses are marked no-store. Do not expose the Gateway publicly. The Gateway Chat Completions endpoint must be explicitly enabled. The bearer token is an operator credential; restrict the Gateway to private ingress and configure dedicated agents with the minimum read-only tools needed for the demo.

Create the configured agents `main`, `research`, `builder`, and `qa`, or remove any agent from the UI that does not exist. Start with read-only repository inspection and test/reporting tools. Do not enable production writes, deployments, clinical workflows, financial actions, or external publishing for the competition demo.

## Live verification sequence

1. Deploy the merged `main` revision to the Dr. T development environment.
2. Confirm the three server-side secrets above are configured and the backend has restarted/redeployed.
3. Open the development app at `?tab=clawops`.
4. Enter the operator key in the UI and select **Check Gateway**. Confirm the response says the authenticated models endpoint responded successfully.
5. Select the `research` agent and run this synthetic, read-only task:

   > Inspect the Dr. T repository's ClawOps integration and its verification workflow. Use your available repository tools to inspect the actual files. Report the files inspected, the exact CI checks visible in the repository, any security limitations, and three evidence-backed next steps. Do not edit files, create issues, publish, deploy, or access patient data.

6. Confirm the agent actually invokes its configured OpenClaw tools. Capture the tool activity/logs in the Gateway and the resulting response. A text response alone is not proof of tool execution.
7. Select `qa` and run a read-only verification task against the documented checks. Capture the real tool output and final report.
8. Verify no files, issues, deployments, or external systems were changed. Use only synthetic/public repository data.
9. Record a 2–3 minute screen demo showing the ClawOps UI, the Gateway status probe, the agent's real tool execution, its findings, and the safety boundary. Do not show tokens, private URLs, personal data, or secrets.

## Demo narration (2–3 minutes)

- **0:00–0:20 — Problem:** Software teams lose time coordinating repository research, implementation readiness, and verification across separate tools.
- **0:20–0:45 — Product:** Show Dr. T's ClawOps tab and explain that the UI is an operator console, while OpenClaw is the agent runtime.
- **0:45–1:10 — Connection:** Show a successful authenticated Gateway status check. Keep all credentials hidden.
- **1:10–1:55 — Real workflow:** Run the read-only repository inspection task. Show actual OpenClaw tool activity in the Gateway logs and the resulting evidence-backed response.
- **1:55–2:25 — Governance:** Explain private Gateway ingress, server-side token handling, read-only tool permissions, and the fact that an operator-triggered agent run is not a separate approval system for dangerous actions.
- **2:25–2:45 — Reproducibility:** Show the public repository, setup guide, and passing CI run.

## DEV submission draft

**Title:** ClawOps: A Human-Governed OpenClaw Operations Console Inside Dr. T

**Track:** Workshop Wonders

**Tags:** `#openclawchallenge`, `#openclaw`, `#ai`, `#devchallenge`

### What I built

ClawOps is an OpenClaw integration inside Dr. T, a multi-agent platform. It gives an operator a dedicated command center to select a configured OpenClaw agent, submit a scoped task, check Gateway connectivity, and review the agent's response. The browser never receives the OpenClaw Gateway token; requests pass through a server-side Express bridge protected by a separate operator key.

### The problem

Engineering work often requires coordinating research, implementation planning, and quality checks across multiple tools. ClawOps provides one operator-facing entry point while leaving tool execution to the OpenClaw runtime and its configured agent permissions.

### Where OpenClaw does the work

OpenClaw is not used merely to generate code for this project. In the live demo, configured OpenClaw agents must use their actual repository/research tools to inspect source files and report evidence. The Dr. T UI sends the task to the Gateway's OpenAI-compatible Chat Completions endpoint; the selected OpenClaw agent performs the work under its configured tool policy and returns the result. The console routes to one selected agent per run; do not describe it as multi-agent delegation unless Gateway activity proves actual agent-to-agent coordination.

**Important:** Keep this description only if the demo proves real tool execution. Do not claim multi-agent coordination unless the Gateway logs show the agents actually coordinating or delegating.

### Architecture

- React console: `src/components/clawops/ClawOpsModule.tsx`
- Express bridge: `src/server/clawops/clawOpsRouter.ts`
- Gateway endpoints: `/v1/models` and `/v1/chat/completions`
- Deep link: `?tab=clawops` or `#clawops`
- Server-side configuration: `CLAWOPS_UI_TOKEN`, `OPENCLAW_GATEWAY_URL`, `OPENCLAW_GATEWAY_TOKEN`

### Safety

The Gateway is kept on private ingress, its operator token remains server-side, and the demo uses dedicated least-privilege agents with read-only tools and synthetic/public repository data. The operator's Execute button authorizes an agent run; it is not a separate approval gate for every external side effect. Dangerous tools must remain disabled for this demo.

### Verification

- ClawOps static contract checks: 16/16 PASS
- `npm run lint`: PASS
- `npm run build:dev`: PASS
- Main-branch CI: [ClawOps Verification run](https://github.com/Zenieverse/Dr.-T/actions/runs/51496535789) — PASS

These checks verify the codebase, not live Gateway connectivity. Add the live Gateway test result and demo recording after completing the setup above.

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
- [ ] The demo video is uploaded and the link works.
- [ ] The DEV post includes the required `#openclawchallenge` tag and one main track.
- [ ] No credentials, private endpoints, patient information, or secrets appear in the post/video.
