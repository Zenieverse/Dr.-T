# Deployment & Conformance Verification Guide

## 1. Local Verification Commands

Run from the repository root with Bun:

```bash
# Re-check compiled network manifests with the official Cognizant builder
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/opencare/opencare.hocon --manifest public/opencare/agent-manifest.json --check
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/opencare-partner/partner_directory.hocon --manifest public/opencare-partner/agent-manifest.json --check

# Run standalone agent and partner tests
bun test public/opencare/tests public/opencare-partner/tests

# Run Dr. T OpenCare integration suite
bun run test:opencare

# Run repository type-check and production build
bun run lint
bun run build
```

The dedicated GitHub Actions workflow also runs the locked dependency install, OpenCare integration tests, standalone tests, TypeScript check, and `build:dev` on relevant pull requests and pushes to `main`.

## 2. Configured Preview Endpoint (Not Yet Accepted as Public Hosting)

The following is the configured AI Studio preview endpoint, not a confirmed public judging deployment. GitHub's official Stage 1 run found that this preview redirects anonymous requests for static agent files to `/__cookie_check.html`; do not describe it as publicly accessible until that behavior is removed and verified.

- Preview HTTPS origin: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app`
- Standalone agentic site URL: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare/`
- Demo partner directory URL: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/`
- Native Dr. T tab URL: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare`

`server.impl.ts` mounts dedicated Express static middleware for `/opencare` and `/opencare-partner` before Vite/SPA fallback with:
1. `302` trailing-slash redirects so relative URLs (`./opencare.network.json`, `./runtime/...`) always resolve.
2. `dotfiles: 'allow'` so `/.well-known/nsdeploy.json` and `/.well-known/nsdeploy-agent.json` are served.
3. `Access-Control-Allow-Origin: *` strictly on exact public discovery files (removed on non-discovery assets).
4. `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on both `runtime/sandbox-worker.js` files.
5. No `X-Frame-Options` or `frame-ancestors` on `/bridge/*` routes.

These are repository implementation expectations; verify the deployed service before treating them as live behavior.

## 3. Post-Deploy External Checks (Still Required)

1. Run the official Stage 1 conformance checker **with Chrome** against BOTH published HTTPS URLs:
   ```bash
   node conformance/check_site.mjs https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare/
   node conformance/check_site.mjs https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/
   ```
2. Verify CORS headers and successful HTTP responses for `agent-manifest.json`, `*.network.json`, `links.json`, and `/.well-known/nsdeploy.json` from a public network.
3. Confirm that the Cloud Run service is serving the merged `main` revision. A GitHub merge or successful build does not itself deploy the service.
4. Record the narrated demo using [DEMO_SCRIPT.md](./DEMO_SCRIPT.md), keeping it under two minutes and clearly identifying the partner directory as synthetic demo data.
5. Complete and submit [DEVPOST_SUBMISSION.md](./DEVPOST_SUBMISSION.md) only after the live conformance checks pass.

## 4. Repeatable Live Acceptance (GitHub Actions)

A manual Chrome-enabled workflow is available at [OpenCare Live Stage 1 Acceptance](../../.github/workflows/opencare-live-stage1.yml).

1. Open the repository's **Actions** tab.
2. Select **OpenCare Live Stage 1 Acceptance** and choose **Run workflow**.
3. Keep the default staging URLs, or replace them with the current published HTTPS URLs if the hosting preview has changed.
4. Start the workflow and inspect both site results. The official Cognizant checker runs against each site in Chrome; JSON reports and stderr logs are retained as a 30-day workflow artifact.
5. The workflow does not receive an API key. Per the official checker documentation, this skips the optional real-provider request while still running the published-file and scripted browser checks. A no-key PASS must not be described as proof of a live provider credential/model request.

### Latest live result (2026-12-29)

- [Run #2](https://github.com/Zenieverse/Dr.-T/actions/runs/52438254769) first identified the failure. [Run #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271) repeated it with a public-manifest preflight and uploaded headers, response body, JSON reports, and stderr logs.
- Both candidate sites returned `FAIL (S1 site.url)`: anonymous `agent-manifest.json` requests received HTTP 302 redirects to `/__cookie_check.html`, followed by HTTP 200 HTML rather than JSON.
- The official checker correctly stopped before browser page checks. The evidence points to an upstream AI Studio / Google Frontend access layer, but the exact hosting boundary and Cloud Run service identity still require authenticated Google Cloud verification.
- This is a hosting/accessibility failure, not evidence of a passing live deployment and not a checker CLI failure. Do not attempt to bypass the cookie check in application middleware.
- Follow-up and release gate: [issue #131](https://github.com/Zenieverse/Dr.-T/issues/131). The [Master Builder Prompt](./MASTER_PROMPT.md) gives the investigation sequence.
- Next: establish the actual public hosting service and identity, publish both sites through a supported public path, then rerun the unchanged Stage 1 checker and require PASS before recording the live demo or claiming public interoperability.

Do not add a personal API key to workflow inputs or commit it. If a real-provider request is required, use a dedicated low-limit conformance key through a GitHub Actions secret named for the provider (for example, `CONFORMANCE_OTARI_API_KEY`) only after reviewing the official checker guidance.

## 5. GitHub Release Gate

- OpenCare CI workflow: [`.github/workflows/opencare-ci.yml`](../../.github/workflows/opencare-ci.yml)
- Merged PR: [#130 — OpenCare Network: dedicated CI and release verification](https://github.com/Zenieverse/Dr.-T/pull/130)
- Merge commit: [`15e5b4a`](https://github.com/Zenieverse/Dr.-T/commit/15e5b4aee43a79bf458274cfff000e3f58ffea26)
- Post-merge OpenCare CI: [run #9 — success](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893)

The code and CI workflow are merged to `main`. The remaining gates are deployment confirmation, live HTTPS/Chrome conformance, demo recording, and Devpost submission.


## 6. Current Release Gate Snapshot

As of 2026-12-29, repository CI is merged and passing, but external public acceptance is **BLOCKED** by the manifest cookie-check redirect. No Cloud Run deployment or serving revision has been verified from the connected GitHub environment. The candidate `ais-pre-...run.app` address must not be represented as an accepted public endpoint. See [Master Builder Prompt](./MASTER_PROMPT.md) and [issue #131](https://github.com/Zenieverse/Dr.-T/issues/131).


### Run #4 confirmation (2026-12-29)

[Run #4](https://github.com/Zenieverse/Dr.-T/actions/runs/52441732042) confirmed the previous result after the manifest preflight URL normalization fix. Chrome and the official checker installed successfully. Both sites pass HTTPS (`S2`) but fail `S1 site.url`: the manifest endpoints receive HTTP 302 redirects to `/__cookie_check.html` and end at HTTP 200 `text/html`, not JSON. Response headers identify `server: Google Frontend` and an AI Studio auth-flow cookie. This is strong evidence of a Google Frontend/auth-layer redirect, while the exact hosting boundary remains unverified. The official checker did not run browser/page checks (`page.ran=false`) because Layer 1 failed. Evidence artifact: [run #4 artifact](https://github.com/Zenieverse/Dr.-T/actions/runs/52441732042/artifacts/18112316261). Issue #131 records the release gate. Do not bypass this redirect in app middleware; a supported public hosting path is still required.


## 7. GitHub Pages deployment — completed (2026-12-29)

The static public-host alternative is now deployed successfully.

- Deployment run: [OpenCare Pages run #2 — SUCCESS](https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848).
- Published OpenCare site: https://zenieverse.github.io/Dr.-T/opencare/
- Published synthetic partner site: https://zenieverse.github.io/Dr.-T/opencare-partner/
- The workflow's final verification fetched and parsed each site's `agent-manifest.json` and fetched each site's `.well-known/nsdeploy.json`; all checks passed.
- This verifies the deployment artifact and public discovery resources from GitHub Actions. It does **not** replace the official Chrome Stage 1 checker or a manual iPad rendering/interaction check.
- The Stage 1 workflow defaults now point to these GitHub Pages URLs (commit [`140aa68`](https://github.com/Zenieverse/Dr.-T/commit/140aa68aa1a4875b2d12c54c5d44f0707b66a82c)). Run it from Actions → OpenCare Live Stage 1 Acceptance → Run workflow. No provider API key is needed for the no-key conformance run.
- GitHub Pages hosts only the static standalone agentic site and partner directory. It does not host Dr. T's Express API/MCP facade. Do not claim Cloud Run deployment or authenticated API availability based on this Pages deployment.


## 8. Official Chrome Stage 1 — GitHub Pages PASS (2026-12-29)

The official live acceptance workflow has now passed against both published static sites.

- [Run #6 — SUCCESS](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258), commit `e678e2eca91da4ebc30f45b5bf7cfc47960308b2`.
- Chrome `159.0.8154.112` installed; official Cognizant checker ran on both targets.
- Standalone: https://zenieverse.github.io/Dr.-T/opencare/ — manifest, links, network JSON and browser page workflow passed.
- Partner demo: https://zenieverse.github.io/Dr.-T/opencare-partner/ — manifest, links, partner network JSON and browser page workflow passed.
- Public discovery files returned HTTP 200 with no redirects. Both `page.ran` values were `true`.
- The optional real-provider check was skipped because `CONFORMANCE_OTARI_API_KEY` was not set. This is a successful no-key Stage 1 acceptance run, not evidence of a live provider API response.
- Evidence artifact: [opencare-live-stage1-evidence](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680), retained 30 days.

### Remaining independent gates

1. Manually verify visual rendering and key interactions on the target iPad/browser.
2. If a live model/provider acceptance is required, run a controlled BYOK/provider test with a dedicated low-limit key; do not commit it or put it in public workflow inputs.
3. Separately verify Cloud Run project ID, service identity, and serving revision using authenticated Google Cloud access. GitHub Pages serves only the static sites, not the Express API/MCP facade.
4. Record the narrated demo under two minutes and submit the Devpost entry before its deadline.

The Stage 1 result closes the public static-site conformance gate; it does not close the Cloud Run API, iPad, real-provider, video, or submission gates.
