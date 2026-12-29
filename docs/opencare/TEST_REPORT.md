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
