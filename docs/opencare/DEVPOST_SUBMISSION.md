# Devpost Submission Draft — Cognizant Open Agentic Web Challenge 2027

> **Official deadline:** January 11, 2027, 16:00 UTC (8:00 a.m. Pacific), as listed on the [official challenge page](https://cognizant-agenticweb.devpost.com/).
> **Current release status:** Public GitHub Pages deployment and official Chrome Stage 1 acceptance passed. The latest Pages parity/responsive fixes are merged and redeployed; post-merge CI and deployment verification passed. The owner has manually confirmed that both public sites work on iPad. The required human-narrated video, genuine screenshot(s), optional provider test, Cloud Run API/MCP verification (if used), and final Devpost submission remain.

---

## Project Title
**Dr. T OpenCare Network**

## Tagline
One open web. Many trusted agents. Better coordinated care.

## Links
- **Standalone Agentic Site:** https://zenieverse.github.io/Dr.-T/opencare/
- **Synthetic Partner Directory:** https://zenieverse.github.io/Dr.-T/opencare-partner/
- **GitHub Repository:** https://github.com/Zenieverse/Dr.-T
- **AI Studio final acceptance prompt:** [AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md](./AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md)
- **Official Challenge / Submission Portal:** https://cognizant-agenticweb.devpost.com/
- **Official Chrome Stage 1 acceptance — PASS:** https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258
- **Stage 1 evidence artifact:** https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680
- **Latest OpenCare CI after responsive/Pages fixes:** https://github.com/Zenieverse/Dr.-T/actions/runs/52449827526
- **Latest GitHub Pages deployment:** https://github.com/Zenieverse/Dr.-T/actions/runs/52449827590
- **Dr. T Command Center preview (AI Studio; authentication/availability may vary):** https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare
- **Demo Video (< 2 min):** OWNER TO RECORD AND UPLOAD AS A PUBLIC YOUTUBE VIDEO (use [DEMO_SCRIPT.md](./DEMO_SCRIPT.md); timed captions: [DEMO_SUBTITLES.srt](./DEMO_SUBTITLES.srt))
- **Screenshot(s):** OWNER TO CAPTURE REAL WEBSITE SCREENSHOTS using [DEVPOST_CAPTURE_CHECKLIST.md](./DEVPOST_CAPTURE_CHECKLIST.md)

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
- Personal identifiers are blocked before partner lookup.
- The model configuration is designed for browser-side key handling. A complete live-provider credential/model round-trip has not been independently verified.
- Commercial pricing and estimator numbers are proposed hypotheses, not realized customer results.

## Verification
- **Official Chrome Stage 1 acceptance: PASS for BOTH public sites** — https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258
  - Both sites' public discovery JSON returned HTTP 200 without redirects.
  - Both browser page checks ran and completed; scripted agent/tool workflow checks passed.
  - The test verified the visitor key was routed only to the model router, not sent to another provider.
  - The optional real-provider request was skipped because `CONFORMANCE_OTARI_API_KEY` was not configured. This run does not prove a live provider credential/model round-trip.
- **Latest code after Pages/mobile fixes:** [OpenCare CI #13](https://github.com/Zenieverse/Dr.-T/actions/runs/52449827526) passed integration tests, standalone tests, Pages artifact validation, TypeScript, and production build.
- **Latest public deployment:** [GitHub Pages deployment #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52449827590) passed deployment and published discovery-resource verification.
- **Fix PR:** [PR #133](https://github.com/Zenieverse/Dr.-T/pull/133) merged as `5fe9a149213a369d3f79fe2cba6c208f90b5c1ec`.
- **iPad:** Owner manually confirmed both published sites work on iPad. This is not represented as an exhaustive orientation, Split View, or console audit.
- **Evidence artifact:** https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680

## Remaining Before Submission
1. Record a browser demo under two minutes with your own human narration (not AI-generated), using [the demo script](./DEMO_SCRIPT.md).
2. Upload the video to YouTube as **Public** and verify that it plays without signing in.
3. Capture at least one genuine website screenshot; recommended captures are listed in [DEVPOST_CAPTURE_CHECKLIST.md](./DEVPOST_CAPTURE_CHECKLIST.md).
4. If judging requires it, run a controlled BYOK/provider test with a temporary owner-controlled key. Never commit or share the key.
5. If the Express API/MCP facade is part of the submission, verify its Cloud Run project, service, and serving revision with authenticated Google Cloud access. GitHub Pages hosts the static sites, not this API.
6. Add the public YouTube URL and screenshot(s) to this entry, then submit through the [official Devpost portal](https://cognizant-agenticweb.devpost.com/) before January 11, 2027 at 16:00 UTC.

See [test report](./TEST_REPORT.md), [deployment guide](./DEPLOYMENT.md), [master builder prompt](./MASTER_PROMPT.md), and [release issue #131](https://github.com/Zenieverse/Dr.-T/issues/131).
