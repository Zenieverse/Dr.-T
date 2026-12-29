# Devpost Submission Draft — Cognizant Open Agentic Web Challenge 2027

> **Submission deadline:** January 11, 2027, 16:00 UTC  
> **Submission gate:** The current candidate host is not yet accepted as public hosting. Complete the live HTTPS/Chrome Stage 1 conformance checks on a genuinely public deployment and replace the demo-video placeholder before submitting.

---

## Project Title
**Dr. T OpenCare Network**

## Tagline
One open web. Many trusted agents. Better coordinated care.

## Links
- **Candidate Dr. T Command Center (NOT YET VERIFIED PUBLIC):** `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare`
- **Candidate Standalone Agentic Site (NOT YET VERIFIED PUBLIC):** `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare/`
- **Candidate Synthetic Partner Directory (NOT YET VERIFIED PUBLIC):** `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/`
- **GitHub Repository:** [Zenieverse/Dr.-T](https://github.com/Zenieverse/Dr.-T) — implementation and OpenCare CI are merged to `main`.
- **Merged CI evidence:** [OpenCare Network CI run #9 — success](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893)
- **Demo Video (< 2 min YouTube):** `[OWNER TO RECORD USING docs/opencare/DEMO_SCRIPT.md]`

## Inspiration
Patients seeking non-emergency, multilingual care often jump across siloed websites to check language support, step-free access, telehealth availability, and operating hours. Meanwhile, proprietary chat widgets lock clinics into single-vendor silos and pool sensitive text centrally. We built **Dr. T OpenCare Network** to test a cleaner alternative using the Cognizant Open Agentic Web (`nsdeploy`) standard: discoverable, consent-gated, privacy-minimized agentic nodes that coordinate without pooling personal records.

## What It Does
- **Conforming Standalone Agentic Site (`/opencare/`):** 7 specialized agents (`opencare_orchestrator`, `health_intake_agent`, `clinical_context_agent`, `safety_sentinel`, `care_navigator`, `resource_discovery_agent`, `consent_guardian`), 9 typed site actions, `.well-known/nsdeploy.json` and `nsdeploy-agent.json`, `bridge/action-bridge.html` (2 public non-PII read actions), and the unchanged official 39-file `runtime/`.
- **Independent Demonstration Partner (`/opencare-partner/`):** A clearly labeled synthetic clinic directory (NOT a real healthcare provider) with 2 agents and 3 read-only bridge-shared actions for cross-site interoperability testing.
- **Dr. T Native Command Center (`?tab=opencare`):** 8 interactive sections spanning Network Overview, Agent Explorer, live CORS Open Web Discovery, Care Coordination (safety screening + delegation trace + consent-gated demo lookup), Trust & Consent (preview, approve, decline, revoke, audit log), browser-only BYOK Model Settings (Otari US/EU, OpenAI, or Gemini OpenAI-compatible), Market Solution (with proposed pricing & interactive estimator), and Impact Dashboard (strictly real local session counts).

## How We Built It
- Official `cognizant-ai-labs/agentic-web` `agentify-website` skill (`build_network.mjs`, `check_partner.mjs`, `serve_site.mjs`, unchanged `runtime/`).
- React 18, TypeScript 5.7, Tailwind CSS v4, and Express 5 static middleware in `server.impl.ts` (strict CORS only on exact public discovery files, `sandbox-worker.js` CSP, `dotfiles: 'allow'`, framing permitted on `/bridge/*`).
- Deterministic safety screening (`OpenCareSafetyEngine`) and data-minimization regex blocking completely outside LLM authority.
- Existing Dr. T modules, routes, and hardened `firestore.rules` preserved untouched.

## Safety, Privacy & Transparency Disclaimers
- Strictly **non-diagnostic** administrative care-navigation software — not a medical device or clinical triage tool.
- **OpenCare Partner Directory (Demo)** uses synthetic fixtures only and is NOT a real healthcare provider.
- Emergency cues halt automated navigation and surface configured local emergency numbers (US/Canada 911, Vietnam 115, UAE 998, UK 999, EU 112).
- Zero personal identifiers are transmitted to partner directories.
- Visitor BYOK API keys stay strictly inside browser `localStorage` and are never sent to Dr. T servers.
- Commercial pricing and estimator numbers are labeled as proposed hypotheses, not realized customer results.

## Verification Status & Remaining Submission Gates
- Official `build_network.mjs --check`: 0 errors, 0 warnings on both sites (recorded local result).
- Official `check_partner.mjs`: PASS (`EXIT 0`) (recorded local result).
- Official `conformance/check_site.mjs --files-only`: PASS on all published-file rules (`S1`, `M1`–`M5`, `L1`, `N1`–`N12`, `F1`, `R1`) for both sites (recorded local result; not the full Chrome check).
- GitHub OpenCare CI: PASS after merge to `main` — locked install, OpenCare integration tests, standalone agent/partner tests, TypeScript check, and production build.
- **Live acceptance update (2026-12-29):** GitHub Actions [run #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271) executed the official Chrome Stage 1 checker against both candidate sites. Both failed at `S1 site.url`: anonymous manifest requests were redirected to `/__cookie_check.html`, returning HTML instead of JSON. The browser-page checks therefore did not run. This is not a public-host PASS.
- **Still required:** establish the true hosting boundary and correct public deployment; verify the serving revision; pass full Chrome Stage 1 on both sites; verify CORS/discovery responses; test BYOK; record the <2 minute narrated demo; then submit this entry on Devpost.


## Release honesty note

Do not paste the candidate URLs into Devpost as verified live demos until the public manifest endpoints return JSON directly and both official Chrome Stage 1 checks pass. The GitHub repository and CI are available now; public interoperability acceptance is still pending. See [the Master Builder Prompt](./MASTER_PROMPT.md), [deployment guide](./DEPLOYMENT.md), and [issue #131](https://github.com/Zenieverse/Dr.-T/issues/131).
