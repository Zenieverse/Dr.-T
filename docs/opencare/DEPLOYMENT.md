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

## 2. Production Hosting (Cloud Run / Express)

- Public HTTPS origin: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app`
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

## 4. GitHub Release Gate

- OpenCare CI workflow: [`.github/workflows/opencare-ci.yml`](../../.github/workflows/opencare-ci.yml)
- Merged PR: [#130 — OpenCare Network: dedicated CI and release verification](https://github.com/Zenieverse/Dr.-T/pull/130)
- Merge commit: [`15e5b4a`](https://github.com/Zenieverse/Dr.-T/commit/15e5b4aee43a79bf458274cfff000e3f58ffea26)
- Post-merge OpenCare CI: [run #9 — success](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893)

The code and CI workflow are merged to `main`. The remaining gates are deployment confirmation, live HTTPS/Chrome conformance, demo recording, and Devpost submission.
