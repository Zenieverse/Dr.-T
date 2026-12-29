# Dr. T OpenCare Network — Test & Conformance Report

## Environment Notes

- Verification executed inside the AI Studio build container (`linux`, Node.js, TypeScript 5.7.3).
- Official spec repo inspected: `cognizant-ai-labs/agentic-web` at commit `4caf5d049adbaf48714f068f333d973e6ef3db79`.
- **Headless Chrome binary not installed** (`NO_CHROME_BINARY`), so full browser page execution checks must be re-run on a Chrome-enabled machine against the deployed HTTPS URLs.
- **No `.git` directory** in `/app/applet`, so creating/pushing branch `feat/opencare-open-agentic-web` must be done from a git-enabled workspace.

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
| `lint_applet` & `compile_applet` | Executed in final build turn | See final summary output |

## Not Yet Run Externally

- Full Chrome Stage 1 page check against deployed HTTPS URLs
- Public HTTPS CORS verification post-deploy
- Live BYOK round-trip test with a judge/owner-supplied API key
- Recording the <2 minute narrated demo video and submitting on Devpost
