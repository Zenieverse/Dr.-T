# Deployment & Conformance Verification Guide

## 1. Local Verification Commands

```bash
# Re-check compiled network manifests with official Cognizant builder
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/opencare/opencare.hocon --manifest public/opencare/agent-manifest.json --check
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/opencare-partner/partner_directory.hocon --manifest public/opencare-partner/agent-manifest.json --check

# Run standalone Node unit tests (10/10)
node --test "public/opencare/tests/*.test.mjs" "public/opencare-partner/tests/*.test.mjs"

# Run Dr. T OpenCare TypeScript verification suite
npm run test:opencare

# Build production bundle (Vite copies public/opencare* into dist/opencare*)
npm run build
```

## 2. Production Hosting (Cloud Run / Express)

- Public HTTPS origin: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app`
- Standalone agentic site URL: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare/`
- Demo partner directory URL: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/`
- Native Dr. T tab URL: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare`

`server.impl.ts` mounts dedicated Express static middleware for `/opencare` and `/opencare-partner` before Vite/SPA fallback with:
1. `302` trailing-slash redirects so relative URLs (`./opencare.network.json`, `./runtime/...`) always resolve.
2. `dotfiles: 'allow'` so `/.well-known/nsdeploy.json` and `/.well-known/nsdeploy-agent.json` return HTTP `200`.
3. `Access-Control-Allow-Origin: *` strictly on exact public discovery files (removed on non-discovery assets).
4. `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on both `runtime/sandbox-worker.js` files.
5. No `X-Frame-Options` or `frame-ancestors` on `/bridge/*` routes.

## 3. Post-Deploy External Checks (Required Owner Steps)

1. Run full official Stage 1 conformance checker **with Chrome** against BOTH published HTTPS URLs:
   ```bash
   node conformance/check_site.mjs https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare/
   node conformance/check_site.mjs https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/
   ```
2. Verify CORS headers and HTTP `200` on `agent-manifest.json`, `*.network.json`, `links.json`, and `/.well-known/nsdeploy.json` from a public network.
3. Publish branch `feat/opencare-open-agentic-web` / PR to `https://github.com/Zenieverse/Dr.-T` from a git-enabled workstation (this container has no `.git` directory).
