# Dr. T OpenCare Network — Deployment & Release Guide

**Status as of 2026-12-29:** Public static sites are deployed on GitHub Pages and both passed the official Chrome Stage 1 acceptance workflow. The separate Express API/MCP Cloud Run identity and serving revision have not been independently verified. The narrated demo recording and final Devpost submission remain owner actions. The official deadline has been checked on the [Devpost challenge page](https://cognizant-agenticweb.devpost.com/): January 11, 2027 at 16:00 UTC.

## Public judging URLs

- Standalone agentic site: https://zenieverse.github.io/Dr.-T/opencare/
- Synthetic partner directory: https://zenieverse.github.io/Dr.-T/opencare-partner/
- Repository: https://github.com/Zenieverse/Dr.-T
- Native Dr. T command-center preview (AI Studio; not the public static hosting origin): https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare

The partner directory contains synthetic demonstration data only. It is not a real healthcare provider.

## Verified deployment and conformance

1. **GitHub Pages deployment — PASS:** [workflow run #2](https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848). The workflow configured Pages, prepared and uploaded the static artifact, deployed it, then fetched and parsed both public agent manifests and both `.well-known/nsdeploy.json` resources.
2. **Official Chrome Stage 1 — PASS for both public sites:** [workflow run #6](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258). Chrome 159 and the official Cognizant checker ran against both GitHub Pages URLs. Public discovery JSON returned HTTP 200 without redirects; both browser page checks ran and completed; scripted agent/tool workflow checks passed.
3. **Evidence artifact:** [Stage 1 evidence](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680), SHA-256 `5280e51260e2d41271379ac5f8d0d61f0510e3ac5dea45b608e218bbf8f2f03f`, retained until 2027-01-28.
4. **OpenCare repository CI — PASS:** [post-merge run #9](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893), following merge of [PR #130](https://github.com/Zenieverse/Dr.-T/pull/130).

The optional real-provider request was skipped because `CONFORMANCE_OTARI_API_KEY` was not configured. Do not claim that the workflow proves a live provider credential/model round-trip.

## Architecture and hosting boundaries

- GitHub Pages serves the static standalone and partner sites.
- GitHub Pages does **not** host the Express API/MCP facade.
- The AI Studio preview origin previously redirected anonymous manifest requests to `/__cookie_check.html`; those failures apply to that preview host and were superseded for static-site conformance by the successful GitHub Pages deployment.
- The Cloud Run project number recorded for the candidate service is `393352619239`; the project ID remains unresolved. The Firebase/Firestore project is separately recorded as `gen-lang-client-0611153209` (project number `764082783379`). Do not assume these are the same project.
- Candidate Cloud Run service names: `ais-dev-4s4jvpipr3mh3mz6x2hpfp` and `ais-pre-4s4jvpipr3mh3mz6x2hpfp`, region `asia-southeast1`. These names/URLs are not proof of a deployed or serving revision.

Do not change traffic, promote production, or claim Cloud Run deployment without authenticated Google Cloud evidence of the correct project, service, and serving revision. Do not bypass the AI Studio cookie check in application middleware.

## Re-running Stage 1

Workflow: [OpenCare Live Stage 1 Acceptance](../../actions/workflows/opencare-live-stage1.yml).

1. Open the repository Actions tab.
2. Select the workflow and choose **Run workflow**.
3. Use the public GitHub Pages URLs above unless the public hosting origin has intentionally changed.
4. Inspect both site results and retain the evidence artifact.
5. If no provider key is configured, the optional live-provider request is skipped. This is expected and must be disclosed.

## Local verification commands

Run from the repository root in an environment with Bun and the official Cognizant agentic-web reference repository available:

```bash
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/opencare/opencare.hocon --manifest public/opencare/agent-manifest.json --check
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/opencare-partner/partner_directory.hocon --manifest public/opencare-partner/agent-manifest.json --check
bun test public/opencare/tests public/opencare-partner/tests
bun run test:opencare
bun run lint
bun run build
```

## Remaining owner-controlled release gates

- [ ] Open both public sites on the iPad and manually verify rendering, navigation, and key interactions.
- [ ] If required by judging, run a controlled BYOK/provider test with a temporary owner-controlled key. Never commit or share the key.
- [ ] Using authenticated Google Cloud access, identify the correct Cloud Run project ID and verify the Express API/MCP service and serving revision. Do not deploy or change traffic until identity is confirmed.
- [ ] Record a narrated demo under two minutes using [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) and [DEMO_SUBTITLES.srt](./DEMO_SUBTITLES.srt). Clearly disclose the synthetic partner directory.
- [ ] Confirm the official challenge deadline on the live challenge page, add the video URL to [DEVPOST_SUBMISSION.md](./DEVPOST_SUBMISSION.md), and submit.

The current project draft records a deadline of January 11, 2027 at 16:00 UTC; confirm it against the official challenge page before relying on it.

## Release references

- [Devpost submission draft](./DEVPOST_SUBMISSION.md)
- [Test and conformance report](./TEST_REPORT.md)
- [Master builder prompt](./MASTER_PROMPT.md)\n- [Google AI Studio final acceptance prompt](./AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md)\n- [Devpost video and screenshot checklist](./DEVPOST_CAPTURE_CHECKLIST.md)
- [Release issue #131](https://github.com/Zenieverse/Dr.-T/issues/131)
