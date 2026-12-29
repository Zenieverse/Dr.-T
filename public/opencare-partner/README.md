# OpenCare Partner Directory (Demonstration Partner)

An independent Open Agentic Web demonstration site built with the official Cognizant AI Labs `agentify-website` skill (`nsdeploy` protocol, unchanged `runtime/`).

> **Important:** This directory contains **synthetic demonstration fixtures only**. It is **not** a real healthcare provider and must never be used for clinical advice, diagnosis, appointment booking, or emergencies.

## Network & Actions
- Network URL: `<origin>/opencare-partner/partner_directory`
- Front agent: `directory_orchestrator`
- Specialist: `accessibility_checker`
- Actions (`read`, shared via `bridge/bridge-actions.js` for non-PII interoperability testing):
  - `get_directory_capabilities`
  - `search_demo_services`
  - `get_service_hours`

## Required Hosting Headers
- `Access-Control-Allow-Origin: *` on `agent-manifest.json`, `partner_directory.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`.
- `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on `runtime/sandbox-worker.js`.
- Do **not** set `X-Frame-Options` or `frame-ancestors` on `bridge/`.

## Rebuild & Check
```bash
node <SKILL_DIR>/scripts/build_network.mjs partner_directory.hocon --manifest agent-manifest.json
node <SKILL_DIR>/scripts/build_network.mjs partner_directory.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```
