# Devpost Submission Draft — Cognizant Open Agentic Web Challenge 2027

> **Official submission deadline verified:** January 11, 2027, 16:00 UTC (8:00 a.m. Pacific Time). Confirmed on the [official Devpost challenge page](https://cognizant-agenticweb.devpost.com/).
> **Current state:** Both public static sites pass the official Chrome Stage 1 acceptance. The remaining owner-dependent gates are iPad review, optional live-provider BYOK validation, Cloud Run API/MCP identity and revision verification, and the narrated demo video.

---

## Project Title
**Dr. T OpenCare Network**

## Tagline
One open web. Many trusted agents. Better coordinated care.

## Links
- **Standalone Agentic Site:** https://zenieverse.github.io/Dr.-T/opencare/
- **Synthetic Partner Directory:** https://zenieverse.github.io/Dr.-T/opencare-partner/
- **GitHub Repository:** https://github.com/Zenieverse/Dr.-T\n- **AI Studio final acceptance prompt:** [AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md](./AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md)\n- **Official Challenge / Submission Portal:** https://cognizant-agenticweb.devpost.com/
- **Official Chrome Stage 1 acceptance — PASS:** https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258
- **Stage 1 evidence artifact:** https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680
- **GitHub Pages deployment:** https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848
- **Dr. T Command Center preview (AI Studio; hosting/authentication not independently verified):** https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare
- **Demo Video (< 2 min):** [OWNER TO RECORD AND UPLOAD AS A PUBLIC YOUTUBE VIDEO](./DEMO_SCRIPT.md) (timed captions: [DEMO_SUBTITLES.srt](./DEMO_SUBTITLES.srt))\n- **Screenshot(s):** [OWNER TO CAPTURE REAL WEBSITE SCREENSHOTS USING THIS CHECKLIST](./DEVPOST_CAPTURE_CHECKLIST.md)

## Inspiration
Patients seeking non-emergency, multilingual care often jump across siloed websites to check language support, step-free access, telehealth availability, and operating hours. Proprietary chat widgets can lock clinics into single-vendor silos and pool sensitive text centrally. Dr. T OpenCare Network explores a more open approach using the Cognizant Open Agentic Web (`nsdeploy`) standard: discoverable, consent-gated, privacy-minimized agentic nodes that coordinate without pooling personal records.

## What It Does
- **Standalone Agentic Site (`/opencare/`):** 7 specialized agents, 9 typed site actions, public `agent-manifest.json`, `.well-known/nsdeploy.json`, `nsdeploy-agent.json`, and an action bridge exposing 2 non-personal read actions.
- **Independent Demonstration Partner (`/opencare-partner/`):** A clearly labeled synthetic clinic directory (NOT a real healthcare provider) with 2 agents and 3 read-only bridge-shared actions for cross-site interoperability testing.
- **Dr. T Native Command Center (`?tab=opencare`):** Network overview, agent explorer, live CORS discovery, care coordination, deterministic safety screening, consent-gated demo lookup, trust/audit controls, browser-only BYOK model settings, market estimator, and local-session impact dashboard.

## How We Built It
- Official `cognizant-ai-labs/agentic-web` `agentify-website` skill and unchanged official runtime.
- React 18, TypeScript 5.7, Tailwind CSS v4, and Express 5 static middleware.
- Deterministic safety screening (`OpenCareSafetyEngine`) and data-minimization/PII blocking outside LLM authority.
- Existing Dr. T modules, routes, and hardened `firestore.rules` preserved.

## Safety, Privacy & Transparency
- Strictly **non-diagnostic** administrative care-navigation software — not a medical device or clinical triage tool.
- The partner directory uses synthetic fixtures only and is NOT a real healthcare provider.
- Emergency cues halt automated navigation and surface configured local emergency numbers (US/Canada 911, Vietnam 115, UAE 998, UK 999, EU 112).
- No personal identifiers are sent to partner directories.
- Visitor BYOK keys are intended to remain in the visitor's browser and are not sent to Dr. T servers; the full real-provider credential round-trip has not yet been independently verified.
- Commercial pricing and estimator numbers are proposed hypotheses, not realized customer results.

## Verification
- GitHub OpenCare CI after merge: PASS — https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893
- GitHub Pages deployment and post-deploy discovery checks: PASS — https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848
- **Official Chrome Stage 1 acceptance: PASS for BOTH public sites** — https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258
  - Both sites' discovery JSON returned HTTP 200 without redirects.
  - Both browser page checks ran and completed.
  - Scripted agent/tool workflow checks passed.
  - The test verified the visitor key was routed only to the model router, not sent to another provider.
  - The optional real-provider request was skipped because `CONFORMANCE_OTARI_API_KEY` was not configured. This run does not prove a live provider credential/model round-trip.
- Earlier Stage 1 failures on the AI Studio preview host (runs #3 and #4) were superseded by the successful GitHub Pages run; they remain relevant only to that preview host.
- Evidence artifact: https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680

## Remaining Before Submission
1. Manually verify rendering and key interactions on iPad.
2. If required by judging, run a controlled BYOK/provider test with a temporary owner-controlled key; never commit or share the key.
3. Verify the separate Cloud Run Express API/MCP service identity and serving revision using authenticated Google Cloud access. GitHub Pages hosts the static sites, not this API.
4. Record and link a narrated demo under 2 minutes using [the demo script](./DEMO_SCRIPT.md).
5. Record a sub-two-minute browser demo with your own narration (not AI-generated), upload it as a **Public** YouTube video, and capture one or more real website screenshots. Follow [DEVPOST_CAPTURE_CHECKLIST.md](./DEVPOST_CAPTURE_CHECKLIST.md).\n6. Add the public YouTube URL and screenshot(s) to this entry, then submit through the [official Devpost portal](https://cognizant-agenticweb.devpost.com/) before January 11, 2027 at 16:00 UTC.

See [test report](./TEST_REPORT.md), [deployment guide](./DEPLOYMENT.md), [master builder prompt](./MASTER_PROMPT.md), and [release issue #131](https://github.com/Zenieverse/Dr.-T/issues/131).
