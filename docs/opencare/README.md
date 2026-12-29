# Dr. T OpenCare Network

**Tagline:** One open web. Many trusted agents. Better coordinated care.

Built inside **Dr. T by Zenieverse** for the **Cognizant Open Agentic Web Challenge 2027** (deadline: January 11, 2027, 16:00 UTC) using the official [`cognizant-ai-labs/agentic-web`](https://github.com/cognizant-ai-labs/agentic-web) specification and `nsdeploy` protocol.

## What Is Included

| Surface | Path | Description |
| --- | --- | --- |
| Dr. T Native Tab | `?tab=opencare` / `#opencare` | 8-section React Command Center: Network Overview, Agent Explorer, Open Web Discovery, Care Coordination, Trust & Consent, Model Settings (BYOK), Market Solution, Impact Dashboard |
| Standalone Agentic Site | `/opencare/` (`public/opencare/`) | Self-contained `nsdeploy` site with 7 specialized agents, 9 declared website actions, `.well-known/nsdeploy*.json`, `bridge/action-bridge.html`, and untouched official `runtime/` |
| Demonstration Partner Site | `/opencare-partner/` (`public/opencare-partner/`) | Independent synthetic demonstration clinic directory (explicitly NOT a real healthcare provider) with 2 agents and 3 read-only bridge-shared actions |
| Express Static Middleware | `server.impl.ts` | Serves public discovery files with `Access-Control-Allow-Origin: *`, enforces `sandbox-worker.js` CSP, allows dotfiles for `/.well-known/`, and permits framing strictly under `/bridge/*` |

## Documentation Index

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — System & 7-agent network Mermaid diagrams, protocol conformance mapping
- [`SECURITY_AND_CONSENT.md`](./SECURITY_AND_CONSENT.md) — Deterministic safety boundaries, PII blocking, consent lifecycle, BYOK privacy
- [`ACTIONS_API.md`](./ACTIONS_API.md) — All 9 OpenCare actions and 3 partner directory actions with effects and bridge exposure
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — Local verification, Cloud Run hosting headers, and public HTTPS checks
- [`TEST_REPORT.md`](./TEST_REPORT.md) — Recorded local conformance and automated test evidence
- [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md) — <2 minute narrated browser walkthrough script for judging video
- [`DEVPOST_SUBMISSION.md`](./DEVPOST_SUBMISSION.md) — Complete Devpost submission draft (honestly flagging external owner actions)

## Honest Scope Notice

Dr. T OpenCare Network is a non-diagnostic care-navigation coordination system. **OpenCare Partner Directory (Demo)** uses synthetic fixtures only and is not a real healthcare provider. For emergencies, contact local emergency services immediately (e.g., 911 in the US/Canada, 115 in Vietnam, 112 in the EU/UK).
