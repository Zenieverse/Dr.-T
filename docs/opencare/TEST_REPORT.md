# Dr. T OpenCare Network — Test & Conformance Report

**Last verified:** 2026-12-29  
**Overall public static-site status:** PASS — both GitHub Pages sites passed the official Chrome Stage 1 acceptance workflow.  
**Not claimed:** live-provider credential/model round-trip, Cloud Run API/MCP deployment identity or serving revision, iPad manual acceptance, or completed demo recording.

## Official live Chrome Stage 1 — PASS

[Run #6 — OpenCare Live Stage 1 Acceptance](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258) completed successfully on `main` at commit `e678e2eca91da4ebc30f45b5bf7cfc47960308b2`.

- Chrome `159.0.8154.112` was installed and the official Cognizant checker was run against both published GitHub Pages sites.
- Standalone site: https://zenieverse.github.io/Dr.-T/opencare/
- Synthetic partner site: https://zenieverse.github.io/Dr.-T/opencare-partner/
- Both sites passed public discovery-resource checks: required manifest/link/network JSON returned HTTP 200 without redirects.
- Both browser page checks ran and completed.
- Scripted agent/tool workflow checks passed.
- The test verified the visitor key was routed only to the model router, not sent to another provider.
- The optional real-provider request was skipped because `CONFORMANCE_OTARI_API_KEY` was not configured. This run does **not** prove a live provider credential/model round-trip.

Evidence artifact: [Stage 1 report and logs](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680)  
SHA-256: `5280e51260e2d41271379ac5f8d0d61f0510e3ac5dea45b608e218bbf8f2f03f`  
Retention: through 2027-01-28.

## GitHub Pages deployment — PASS

[Deployment workflow run #2](https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848) completed successfully. It configured Pages, prepared the static artifact, uploaded and deployed it, then fetched and parsed both public `agent-manifest.json` files and both `.well-known/nsdeploy.json` resources.

Published URLs:
- https://zenieverse.github.io/Dr.-T/opencare/
- https://zenieverse.github.io/Dr.-T/opencare-partner/

GitHub Pages hosts these static sites only; it does not host the Express API/MCP facade.

## Repository CI — PASS

- [PR #130](https://github.com/Zenieverse/Dr.-T/pull/130) merged to `main`.
- Merge commit: [`15e5b4a`](https://github.com/Zenieverse/Dr.-T/commit/15e5b4aee43a79bf458274cfff000e3f58ffea26).
- [OpenCare post-merge CI run #9](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893) completed successfully.

The original local integration report recorded:
- Standalone and partner network manifest checks: 0 errors, 0 warnings.
- Standalone agent and partner Node tests: 10/10 passed.
- OpenCare integration suite: 16/16 passed.
- Firestore security rules tests: 40/40 passed; `firestore.rules` unchanged.
- AI Safety Lab tests: 61/61 passed.
- TypeScript `tsc --noEmit`: passed.

These local results are recorded from the implementation verification; the linked GitHub workflows are the independently inspectable CI/deployment evidence.

## Documentation CI after release-dossier updates — PASS\n\nAll six documentation-triggered workflows for commits covering the script/subtitles, deployment guide, test report, and Devpost draft completed successfully:\n\n- [ClawOps #88](https://github.com/Zenieverse/Dr.-T/actions/runs/52448079542) and [ChatQuest #291](https://github.com/Zenieverse/Dr.-T/actions/runs/52448079456).\n- [ClawOps #89](https://github.com/Zenieverse/Dr.-T/actions/runs/52448084866) and [ChatQuest #292](https://github.com/Zenieverse/Dr.-T/actions/runs/52448084858).\n- [ClawOps #90](https://github.com/Zenieverse/Dr.-T/actions/runs/52448155491) and [ChatQuest #293](https://github.com/Zenieverse/Dr.-T/actions/runs/52448155535).\n\n## Historical preview-host failures — superseded for static public sites

Earlier Stage 1 runs #3 and #4 against the AI Studio preview URLs failed because anonymous manifest requests were redirected to `/__cookie_check.html` and returned HTML rather than JSON. These failures apply to the preview host. They are not the result for the later GitHub Pages deployment, which passed run #6. Do not attempt to bypass the cookie check in application middleware.

- [Historical run #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271)
- [Historical run #4](https://github.com/Zenieverse/Dr.-T/actions/runs/52441732042)

## Official Devpost media requirements\n\nThe official challenge requires a browser demo video under two minutes with the entrant's own (not AI-generated) explanation, a publicly visible YouTube upload, and one or more website screenshots. It prohibits third-party trademarks and unlicensed copyrighted material in the video. The submission deadline is January 11, 2027 at 16:00 UTC. See the [official challenge page](https://cognizant-agenticweb.devpost.com/) and [capture checklist](./DEVPOST_CAPTURE_CHECKLIST.md).\n\n## Release helper\n\nThe iPad/AI Studio owner-side acceptance checklist is in [AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md](./AI_STUDIO_FINAL_ACCEPTANCE_PROMPT.md). The official Devpost deadline is confirmed as January 11, 2027 at 16:00 UTC: https://cognizant-agenticweb.devpost.com/.\n\n## Remaining verification gates

- [ ] Manual iPad rendering, navigation, and interaction acceptance.
- [ ] Optional controlled live-provider BYOK round-trip, only if judging requires it; keep the key private and temporary.
- [ ] Authenticated Google Cloud verification of the correct project ID, separate Express API/MCP service identity, and serving revision. No Cloud Run deployment or revision is claimed.
- [ ] Narrated demo video under two minutes, using [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) and [DEMO_SUBTITLES.srt](./DEMO_SUBTITLES.srt).
- [ ] Add the video URL, confirm the live challenge deadline, and submit the Devpost entry.

## Safety and scope

OpenCare is non-diagnostic administrative care navigation, not a medical device or autonomous clinical triage tool. Emergency cues halt automated navigation and direct users to local emergency services. Personal identifiers are blocked before partner lookup. The partner directory contains synthetic demonstration fixtures only. Commercial pricing and estimator values are hypotheses, not realized customer results.

See [deployment guide](./DEPLOYMENT.md), [Devpost draft](./DEVPOST_SUBMISSION.md), and [release issue #131](https://github.com/Zenieverse/Dr.-T/issues/131).
