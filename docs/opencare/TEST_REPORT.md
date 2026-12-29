# Dr. T OpenCare Network — Test & Conformance Report

**Last verified:** 2026-12-29  
**Public static-site status:** PASS — both GitHub Pages sites passed official Chrome Stage 1 acceptance; latest code changes also passed OpenCare CI and a fresh Pages deployment.  
**Not claimed:** live-provider credential/model round-trip, Cloud Run API/MCP deployment identity or serving revision, or completed submission media.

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

## Latest Pages parity and responsive fixes — MERGED

[PR #133](https://github.com/Zenieverse/Dr.-T/pull/133) merged to `main` as `5fe9a149213a369d3f79fe2cba6c208f90b5c1ec`.

- Replaced stale partner discovery URLs with the verified GitHub Pages directory.
- Aligned Command Center discovery and consent defaults with GitHub Pages.
- Fixed standalone/partner cross-navigation.
- Removed conflicting inline consent-review styles so responsive dialog CSS controls stacking, sizing, and scrolling.
- Added safety-output text wrapping and 36px header-link targets.
- Corrected `record_consent_decision` effect metadata to `irreversible`.
- Added regression checks for URL/effect parity and responsive layout.

## Latest CI and deployment — PASS

- [OpenCare CI #13](https://github.com/Zenieverse/Dr.-T/actions/runs/52449827526): OpenCare integration tests, standalone agent/partner tests, Pages artifact validation, TypeScript check, and production build all passed.
- [GitHub Pages deployment #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52449827590): deployment and published discovery-resource verification passed.
- [ChatQuest Live CI #306](https://github.com/Zenieverse/Dr.-T/actions/runs/52449827594): passed; unrelated to OpenCare but triggered by the merge.
- User manually confirmed that both public sites work on iPad. Detailed orientation/Split View and browser-console results are not independently recorded.

## GitHub Pages deployment

[Deployment workflow run #2](https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848) completed successfully. It configured Pages, prepared the static artifact, uploaded and deployed it, then fetched and parsed both public `agent-manifest.json` files and both `.well-known/nsdeploy.json` resources.

Published URLs:
- https://zenieverse.github.io/Dr.-T/opencare/
- https://zenieverse.github.io/Dr.-T/opencare-partner/

GitHub Pages hosts these static sites only; it does not host the Express API/MCP facade.

## Repository CI — PASS

- [PR #130](https://github.com/Zenieverse/Dr.-T/pull/130) merged the original OpenCare implementation.
- [OpenCare post-merge CI run #9](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893) completed successfully.
- The original local integration report recorded 10/10 standalone/partner Node tests, 16/16 OpenCare integration tests, 40/40 Firestore security-rules tests, 61/61 AI Safety Lab tests, and TypeScript `tsc --noEmit` passing. `firestore.rules` remained unchanged.
- The later PR #133 CI run provides the latest independently inspectable test/build evidence after the Pages and responsive fixes.

## Historical preview-host failures — superseded for static public sites

Earlier Stage 1 runs #3 and #4 against the AI Studio preview URLs failed because anonymous manifest requests were redirected to `/__cookie_check.html` and returned HTML rather than JSON. These failures apply to the preview host. They are not the result for the later GitHub Pages deployment, which passed run #6. Do not attempt to bypass the cookie check in application middleware.

- [Historical run #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271)
- [Historical run #4](https://github.com/Zenieverse/Dr.-T/actions/runs/52441732042)

## Official Devpost media requirements

The official challenge requires a browser demo video under two minutes with the entrant's own (not AI-generated) explanation, a publicly visible YouTube upload, and one or more website screenshots. It prohibits third-party trademarks and unlicensed copyrighted material in the video. The submission deadline is January 11, 2027 at 16:00 UTC. See the [official challenge page](https://cognizant-agenticweb.devpost.com/) and [capture checklist](./DEVPOST_CAPTURE_CHECKLIST.md).

## Remaining verification gates

- [ ] Optional controlled live-provider BYOK round-trip, only if judging requires it; keep the key private and temporary.
- [ ] Authenticated Google Cloud verification of the correct project ID, separate Express API/MCP service identity, and serving revision. No Cloud Run deployment or revision is claimed.
- [ ] Human-narrated demo video under two minutes, using [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) and [DEMO_SUBTITLES.srt](./DEMO_SUBTITLES.srt).
- [ ] Capture genuine website screenshot(s), add the public YouTube URL and screenshots to the Devpost entry, and submit before the official deadline.

## Safety and scope

OpenCare is non-diagnostic administrative care navigation, not a medical device or autonomous clinical triage tool. Emergency cues halt automated navigation and direct users to local emergency services. Personal identifiers are blocked before partner lookup. The partner directory contains synthetic demonstration fixtures only. Commercial pricing and estimator values are hypotheses, not realized customer results.

See [deployment guide](./DEPLOYMENT.md), [Devpost draft](./DEVPOST_SUBMISSION.md), and [release issue #131](https://github.com/Zenieverse/Dr.-T/issues/131).
