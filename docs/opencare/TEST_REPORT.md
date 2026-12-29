# Dr. T OpenCare Network — Test & Conformance Report

## Environment Notes

- Initial implementation verification was executed inside the AI Studio build container (`linux`, Node.js, TypeScript 5.7.3).
- Official spec repo inspected: `cognizant-ai-labs/agentic-web` at commit `4caf5d049adbaf48714f068f333d973e6ef3db79`.
- **Headless Chrome binary was not installed** in that original build environment (`NO_CHROME_BINARY`); full browser page execution checks still need to be run against the deployed HTTPS URLs on a Chrome-enabled environment.
- The original AI Studio build container had no `.git` directory. The repository workflow was subsequently completed through GitHub and merged to `main`.

## Recorded Local Results

| Check | Result | Notes |
| --- | --- | --- |
| `build_network.mjs --check` (`public/opencare`) | PASS | 0 errors, 0 warnings |
| `build_network.mjs --check` (`public/opencare-partner`) | PASS | 0 errors, 0 warnings |
| `check_partner.mjs` (`partner_directory`) | PASS (EXIT 0) | Cross-origin check against `http://127.0.0.1:8180` |
| `conformance/check_site.mjs --files-only` (`public/opencare`) | PASS on all file checks | `S1`, `M1`–`M5`, `L1`, `N1`–`N12`, `F1`, `R1` PASS; `S2` local HTTP WARN; exits 1 solely because `--files-only` skips Chrome page check |
| `conformance/check_site.mjs --files-only` (`public/opencare-partner`) | PASS on all file checks | `S1`, `M1`–`M5`, `L1`, `N1`–`N12`, `F1`, `R1` PASS; `S2` local HTTP WARN; exits 1 solely because `--files-only` skips Chrome page check |
| Node tests (`public/opencare/tests/*.test.mjs` + `public/opencare-partner/tests/*.test.mjs`) | PASS (10/10) | Covers agents, actions, safety rules, PII refusal, consent version checks, and demo fixture filtering |
| `scripts/test-opencare.ts` | PASS (16/16) | Manifest parity (7 agents + 9 actions + 9 toolbox agents), safety boundaries, PII refusal, consent lifecycle, host wiring, and `.well-known` presence |
| `scripts/test-firestore-security-rules.ts` | PASS (40/40) | `firestore.rules` untouched |
| `scripts/test-ai-safety-lab.ts` | PASS (61/61) | Existing AI Safety Lab untouched |
| TypeScript (`tsc --noEmit`) | PASS (EXIT 0) | Clean type-check across entire repository |
| `lint_applet` & `compile_applet` | Executed in final build turn | See original AI Studio build summary |

## GitHub CI — Verified After Merge

- PR [#130](https://github.com/Zenieverse/Dr.-T/pull/130) merged to `main` on 2026-12-29.
- Merge commit: [`15e5b4a`](https://github.com/Zenieverse/Dr.-T/commit/15e5b4aee43a79bf458274cfff000e3f58ffea26).
- Post-merge workflow: [OpenCare Network CI run #9](https://github.com/Zenieverse/Dr.-T/actions/runs/52435880893) — **SUCCESS**.
- Successful stages: checkout, Bun setup, frozen-lockfile dependency installation, `bun run test:opencare`, standalone Bun tests for both agent sites, `bun run lint`, and `bun run build:dev`.

## Not Yet Run Externally

- Full Chrome Stage 1 page check against both deployed HTTPS URLs
- Public HTTPS CORS and discovery-file verification after deployment
- Live BYOK round-trip test with a judge/owner-supplied API key
- Recording the <2 minute narrated demo video and submitting on Devpost

A successful GitHub build verifies the repository code and build pipeline; it does not by itself prove that the latest code is deployed or that the live sites pass browser-based conformance.


## Live Chrome Stage 1 — Latest Result

- [Run #3 — OpenCare Live Stage 1 Acceptance](https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271) ran the official Cognizant checker with Chrome against both candidate URLs.
- Both failed at `S1 site.url`: the manifest request was redirected to `/__cookie_check.html`; the final response was HTML (`text/html`) rather than the expected JSON manifest.
- The checker stopped at this first required failure; browser page checks were not reached. No real-provider request was made because no BYOK/provider key was supplied.
- This result does not prove the app itself is defective or that the underlying Cloud Run service is down. It demonstrates that the tested anonymous public URL did not expose the required manifest directly.
- The workflow's evidence artifact contains preflight headers/body/summary and checker output. See [run #3](https://github.com/Zenieverse/Dr.-T/actions/runs/52439500271), [issue #131](https://github.com/Zenieverse/Dr.-T/issues/131), and [Master Builder Prompt](./MASTER_PROMPT.md).


## Live Chrome Stage 1 — Run #4 (2026-12-29)

- [Run #4](https://github.com/Zenieverse/Dr.-T/actions/runs/52441732042) completed with **FAIL** for both standalone OpenCare and the Partner demo.
- GitHub checkout, Node.js 22 setup, Google Chrome stable installation, and official Cognizant checker retrieval all passed. The corrected manifest URL preflight also ran against the intended paths.
- Both official checks passed HTTPS (`S2`) but failed `S1 site.url`: anonymous requests to the exact `agent-manifest.json` URLs returned HTTP 302 to `/__cookie_check.html`, then HTTP 200 `text/html` rather than JSON. The response headers identify `server: Google Frontend` and an AI Studio auth-flow cookie. This strongly indicates a Google Frontend/auth-layer redirect before the checker receives the manifest; the precise Cloud Run/AI Studio hosting boundary remains unverified.
- Browser/page checks did not run because Layer 1 failed (`page.ran=false`). No real-provider request was made; no BYOK key was supplied. This is not a full Stage 1 pass.
- Evidence artifact: [opencare-live-stage1-evidence](https://github.com/Zenieverse/Dr.-T/actions/runs/52441732042/artifacts/18112316261), retained through 2027-01-28.
- Follow-up recorded in [issue #131](https://github.com/Zenieverse/Dr.-T/issues/131). Do not bypass the cookie check in application middleware; publish through a supported public hosting path and rerun both checks.


## GitHub Pages public deployment — 2026-12-29

- [Pages deployment run #2](https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848) completed **SUCCESS** on `main`.
- All deployment steps passed: Pages configuration, static artifact preparation, artifact upload, Pages deployment, and post-deploy discovery-resource verification.
- The post-deploy job fetched and parsed both public `agent-manifest.json` files and fetched both `.well-known/nsdeploy.json` files successfully:
  - [OpenCare](https://zenieverse.github.io/Dr.-T/opencare/)
  - [Synthetic partner directory](https://zenieverse.github.io/Dr.-T/opencare-partner/)
- The published artifact was 1,038,914 bytes (artifact ID `18110434746`).
- The independent Chrome Stage 1 checker has **not yet been run against these Pages URLs**. The prior Stage 1 failures were against the AI Studio preview URLs and must not be carried forward as Pages results. No full browser conformance pass is claimed yet.
- The Stage 1 workflow defaults were updated in commit [`140aa68`](https://github.com/Zenieverse/Dr.-T/commit/140aa68aa1a4875b2d12c54c5d44f0707b66a82c) to target the published Pages URLs. The connected GitHub tool does not expose workflow_dispatch, so the workflow must be manually started from the Actions UI if a push-triggered run is not created.
- No real-provider request was made; no API key was supplied. Cloud Run deployment identity/revision and BYOK round-trip remain separate, unverified gates.


## Official Chrome Stage 1 — GitHub Pages PASS (2026-12-29)

- [Run #6 — OpenCare Live Stage 1 Acceptance](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258) completed **SUCCESS** on main at commit `e678e2eca91da4ebc30f45b5bf7cfc47960308b2`.
- The workflow installed Chrome `159.0.8154.112`, retrieved the official Cognizant checker, ran the full live checks against both published GitHub Pages sites, and uploaded the evidence artifact.
- **Standalone:** https://zenieverse.github.io/Dr.-T/opencare/ — Stage 1 checks passed; public `agent-manifest.json`, `links.json`, and `opencare.network.json` returned HTTP 200 with no redirects; browser page check ran and completed.
- **Partner demo:** https://zenieverse.github.io/Dr.-T/opencare-partner/ — Stage 1 checks passed; public `agent-manifest.json`, `links.json`, and `partner_directory.network.json` returned HTTP 200 with no redirects; browser page check ran and completed.
- Both browser checks exercised the scripted agent/tool workflow and verified that the visitor key was routed only to the model router, not sent to another provider. The partner directory remains synthetic demo data.
- The optional real-provider request was **not run**: `CONFORMANCE_OTARI_API_KEY` was not configured (`no-key-set`). The checker reports P2 as informational/skipped; this run does not establish a successful live provider credential/model round-trip.
- Evidence artifact: [opencare-live-stage1-evidence](https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680), SHA-256 `5280e51260e2d41271379ac5f8d0d61f0510e3ac5dea45b608e218bbf8f2f03f`, retained until 2027-01-28.
- This supersedes the prior Stage 1 failures against the AI Studio preview host. Those failures remain historically accurate for that host but do not describe the GitHub Pages deployment.
- Still outstanding: manual iPad rendering/interaction acceptance; live provider BYOK test with a controlled key if required; authenticated Cloud Run project/service/revision verification for the separate Express API/MCP facade; narrated demo video; and Devpost submission.
