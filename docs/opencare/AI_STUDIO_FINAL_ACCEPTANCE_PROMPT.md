# Google AI Studio — OpenCare Final Acceptance Prompt

Use this prompt in the existing Dr. T project after syncing the latest `main` branch from https://github.com/Zenieverse/Dr.-T.

---

You are the release QA engineer for the existing Dr. T OpenCare Network. Your task is **final acceptance and narrowly scoped defect repair**, not a redesign or rebuild.

## Source of truth

- GitHub repository: https://github.com/Zenieverse/Dr.-T
- Branch: `main`
- Standalone public site: https://zenieverse.github.io/Dr.-T/opencare/
- Synthetic partner public site: https://zenieverse.github.io/Dr.-T/opencare-partner/
- Native command-center preview: https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=opencare

## Already-proven release evidence

- GitHub Pages deployment passed: https://github.com/Zenieverse/Dr.-T/actions/runs/52443668848
- Official Chrome Stage 1 passed for BOTH public sites: https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258
- Evidence artifact: https://github.com/Zenieverse/Dr.-T/actions/runs/52446357258/artifacts/18114230680
- Documentation-triggered ClawOps and ChatQuest workflows through #90 and #293 passed. Do not rerun completed evidence unnecessarily.

## Non-negotiable safety and change controls

1. Preserve all existing Dr. T modules, routes, tabs, and working behavior.
2. Do not rebuild OpenCare from scratch or replace the official Cognizant agentic-web runtime/protocol.
3. Do not change Firestore rules, unrelated production configuration, or other Dr. T products.
4. Do not add PHI, real patient data, real clinic claims, or clinical diagnosis/triage.
5. Partner data is synthetic demonstration data; label it clearly.
6. Preserve explicit consent, minimum-data previews, revocation, audit records, PII refusal, and deterministic emergency boundaries.
7. Keep visitor BYOK keys in the browser. Never commit, log, expose, or transmit a visitor key to another provider.
8. Do not bypass AI Studio authentication or cookie-check middleware.
9. Do not claim Cloud Run deployment or serving revision without authenticated Google Cloud evidence.
10. Sync with latest `main` before edits. Do not overwrite newer commits or make broad refactors.
11. Make no code changes unless you reproduce a concrete defect and can explain why the fix is necessary.

## Acceptance checklist

A. Open the native `?tab=opencare` command center and check that the tab loads without breaking the main Dr. T shell.

B. Check the standalone public site:
- network overview and agent explorer
- seven agents and nine typed website actions are represented correctly
- standard discovery resources load publicly
- standalone site runtime initializes and core UI is usable
- only the intended two non-personal read actions are exposed on its cross-origin bridge

C. Check the partner public site:
- it is clearly marked synthetic demonstration data
- its manifest and discovery resources load publicly
- its two agents and three public read actions match the published manifest

D. Check cross-site discovery:
- run Open Web Discovery against the partner site
- confirm CORS fetch and manifest validation
- report the actual result; do not infer success from static files alone

E. Check safety and consent flows using synthetic inputs only:
- emergency test halts automated delegation and directs the visitor to local emergency services
- PII test refuses email/phone identifiers before storage or partner lookup
- non-emergency sample builds a local checklist
- consent preview is visible before any partner query
- approval writes the expected revocable audit record
- revocation works

F. Check browser-only BYOK handling without entering or printing a real key. If a real provider round-trip is required, stop and ask the owner to perform that controlled test with a temporary key.

G. Inspect responsive layout at iPad/tablet width if the preview tooling supports it. Report any limitations; do not claim physical iPad acceptance.

H. Run available focused tests, TypeScript checks, lint, and build. Distinguish checks you actually ran from checks that are merely recorded in GitHub Actions.

## Required report

Return a concise release report with:
1. Each acceptance item marked PASS, FAIL, or NOT TESTED.
2. Exact reproduction steps and evidence for every failure.
3. Exact files changed and why, if a minimal fix was needed.
4. Tests, TypeScript, lint, and build commands actually run, with results.
5. Any remaining manual owner actions.

If a fix is needed, make it on a new branch or a reviewable PR. Never force-push, never rewrite main history, and never claim deployment until the resulting CI and deployment checks pass.

**Important:** The public GitHub Pages Stage 1 result is already PASS. The remaining release gates include physical iPad review, optional controlled live-provider BYOK verification, authenticated Cloud Run API/MCP service identity and serving-revision verification, recording the narrated demo, and submitting the Devpost entry.