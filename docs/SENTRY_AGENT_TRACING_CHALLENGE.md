# Dr. T Agent Observability — Sentry Agent Tracing Challenge

**Challenge branch:** `feat/sentry-agent-tracing-challenge`  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**Scope:** Health Alert Mini + Presage Sense only  
**Challenge:** https://dev.to/challenges/sentry-2026-12-02  
**Status:** Implementation handoff and verification plan. This document is not evidence that instrumentation or traces have already been produced.

## 1. Challenge requirements (hard gates)

The DEV challenge requires one published post using the challenge template and `#sentrychallenge`, a working agent instrumented with Sentry Agent Tracing, real model-call/tool-call/token-usage traces, a trace-based explanation of latency/tokens/cost and a real failure/debug/fix story, Sentry screenshots, and a video or working demo. If login is required, give judges safe testing instructions. One entry per person/team; team size is at most four. See the official [challenge page](https://dev.to/challenges/sentry-2026-12-02) and [contest-specific rules](https://dev.to/page/sentry-2026-12-02-contest-rules).

**Do not publish until every required evidence item is real and captured.** No invented trace IDs, token counts, cost, timings, screenshots, failures, fixes, or CI results.

## 2. Existing repository facts inspected on `main`

- Node/TypeScript server entry: `server.ts`; it loads `dist/server.cjs` for the built runtime or dynamically imports `server.impl.ts` in development.
- Server bundle command is in `package.json`: `esbuild server.impl.ts --bundle --platform=node --format=cjs ...`.
- Google GenAI client is `@google/genai`; the server constructs `GoogleGenAI` in `server.impl.ts`.
- Health Alert core is `src/server/healthAlertService.ts`; MCP tools/orchestration are in `src/server/healthAlertMcpServer.ts`.
- Presage Sense server adapter is `src/server/presageServerService.ts`; it calls SmartSpectra for frame processing and Google GenAI for optional wellness reflection.
- Existing tests include `scripts/test-health-alert.ts` and `scripts/test-presage-sense.ts`; package scripts include `test`, `test:presage`, `lint`, and `build:dev`.
- `package.json` uses Bun's `bun.lock` (not `package-lock.json`).
- This challenge branch already contains **starter instrumentation edits**: `@sentry/node` in `package.json`, early server initialization and privacy scrubbing in `server.ts`, reusable wrappers in `src/server/sentryAgentTracing.ts`, initial Health Alert/Presage agent and tool spans, and a no-DSN helper smoke test. These changes have been committed remotely but are **not yet build- or runtime-verified**. The lockfile currently does not contain `@sentry/node`; run `bun install` in AI Studio and commit the resulting `bun.lock` update.

Preserve the existing product, routes, safety logic, consent gates, Firestore behavior, and all other Dr. T modules. Do not add a new top-level navigation tab. Add only the minimum development-only observability surface if a UI is needed.

## 3. Architecture and instrumentation target

Use Sentry's Node SDK and its first-party Google GenAI integration. Sentry's JavaScript SDK supports Google GenAI auto-instrumentation from SDK 11.0.0; it records model, token usage, and latency. The official docs specify that AI input/output capture is enabled by default, so explicitly disable it.

### Sentry initialization

1. Add `@sentry/node` at a current compatible v11 release (the current docs show 11.29.0; check the registry and pin the resolved version). Keep `bun.lock` in sync using the repository's Bun workflow.
2. Initialize Sentry in the earliest server bootstrap point, before importing/loading `server.impl.ts` or `@google/genai`. Because the project bundles the server, verify that instrumentation initializes before the Google GenAI module is loaded in both dev and built runtimes.
3. Use server-only `SENTRY_DSN`; never use `VITE_SENTRY_DSN`, expose the DSN in client bundles, or commit secrets.
4. Enable tracing at 100% only for controlled challenge verification. Configure a lower rate or disable tracing outside the challenge environment as appropriate.
5. Configure privacy explicitly:
   - `dataCollection: { userInfo: false, genAI: { inputs: false, outputs: false }, mcp: { inputs: false, outputs: false } }` where supported by the pinned SDK.
   - Set `sendDefaultPii: false` if supported by the selected v11 release.
   - Do not call `Sentry.setUser` with patient, clinician, account, or device identity.
   - Do not capture request/response bodies, prompts, completions, tool arguments/results, raw camera frames, face landmarks, biometric values, lab values, symptoms, or clinical notes.
   - Confirm privacy behavior by inspecting actual Sentry events, not only by reading configuration.
6. Add a safe health/readiness diagnostic that reports only whether Sentry is enabled and the environment. Never return the DSN or credentials.

### Trace hierarchy

Use Sentry's standard span names and attributes. Keep model spans and tool spans as siblings beneath the agent run; do not wrap a tool call inside a model span.

```text
invoke_agent dr-t.health-alert
  ├─ execute_tool health_alert.validate_intake
  ├─ execute_tool health_alert.deterministic_triage
  ├─ execute_tool health_alert.safety_escalation
  ├─ chat <actual Gemini model>              [auto-instrumented]
  └─ execute_tool health_alert.build_sbar

invoke_agent dr-t.presage-sense
  ├─ execute_tool presage.consent_check
  ├─ execute_tool presage.sdk_readiness
  ├─ execute_tool presage.process_frame      [no frame/metric payload]
  └─ chat <actual Gemini model>              [auto-instrumented, optional reflection]
```

Use `gen_ai.invoke_agent`, `gen_ai.execute_tool`, and the automatic Google GenAI `gen_ai.chat`/generation spans. Required attributes include `gen_ai.operation.name`, `gen_ai.agent.name` or `gen_ai.tool.name`, `gen_ai.provider.name = google`, and the actual model identifier where applicable. Set an error status and low-cardinality `error.type` when an operation fails. Add only safe low-cardinality operational attributes such as module, route template, SDK readiness enum, consent boolean, outcome category, and duration.

### Health Alert safety invariants

- Instrument the existing execution path; do not rewrite triage or MCP semantics.
- Deterministic red-flag and emergency escalation must run independently of Gemini success.
- Model output must never lower a deterministic emergency tier.
- Do not attach intake or any patient data to spans, tags, breadcrumbs, logs, exception messages, or Sentry context.
- Do not change the existing consent/de-identification validation.

### Presage Sense privacy and lifecycle invariants

- Keep existing explicit camera consent and native-session lifecycle guards.
- Frame buffers must remain in memory only for SmartSpectra FFI; never serialize, log, persist, or attach them to Sentry.
- Never attach decoded physiological metrics, facial landmarks, or user notes to Sentry.
- Trace only operational metadata: processing duration, frame dimensions if judged safe, SDK installed/ready state, accepted/rejected boolean, validation/error category, and consent state.
- Do not create fake metrics or synthetic production output. Synthetic frames may be used only in isolated tests.
- Do not alter the existing wellness-only disclaimer or turn Presage into a diagnostic system.

## 4. AI Studio implementation prompt

Open the existing Dr. T repository in Google AI Studio, sync the GitHub branch `feat/sentry-agent-tracing-challenge`, and paste the complete prompt below. Work only on that branch.

---

### MASTER PROMPT — IMPLEMENT THE SENTRY AGENT TRACING CHALLENGE

You are the senior TypeScript/Node.js observability engineer working inside the existing GitHub repository `Zenieverse/Dr.-T`, branch `feat/sentry-agent-tracing-challenge`. This is a real production codebase, not a greenfield demo. The challenge scope is ONLY the existing Health Alert Mini and Presage Sense agents. Preserve all other tabs/modules and all existing clinical safety, consent, privacy, Firestore, authentication, and release behavior.

**Objective:** deliver meaningful Sentry Agent Tracing for actual executions, with model calls, tool calls, token usage, errors, and latency visible in Sentry. Create an evidence-backed debugging story and a development-only demo. Do not fabricate results.

**Repository-specific facts:** `server.ts` bootstraps either the bundled `dist/server.cjs` or dynamically imports `server.impl.ts`; `server.impl.ts` constructs `GoogleGenAI`; Health Alert logic is in `src/server/healthAlertService.ts` and `src/server/healthAlertMcpServer.ts`; Presage logic is in `src/server/presageServerService.ts`; existing test scripts are `test`, `test:presage`, `lint`, and `build:dev`. Bun lockfile is `bun.lock`.

**Implementation tasks:**

1. Inspect the current branch and all exact call sites before editing. Confirm package manager, Bun version, server entry points, health-alert routes, MCP dispatch, Presage routes, and existing tests. Do not assume paths or invent routes.
2. Verify the existing `@sentry/node` dependency in `package.json`; if compatible, keep it and run `bun install` to update `bun.lock`. If the resolved package version differs, record the actual resolved version. Do not install a browser SDK or create duplicate dependencies.
3. Inspect and verify the existing Sentry initialization in `server.ts`. Keep initialization before `server.impl.ts` and `@google/genai` load, for both development and built runtime. Confirm the build externalizes `@sentry/node` so the bootstrap and helper share one SDK client. Use only server-side `SENTRY_DSN`. Sentry must remain inert when no DSN is configured.
4. Enable Sentry tracing in challenge/test mode. Enable the built-in Google GenAI instrumentation (available in Sentry Node SDK >=11.0.0) and verify that real calls to `models.generateContent` produce model spans and provider-reported token counts. Do not manually duplicate auto-generated model spans or token counts.
5. Explicitly disable GenAI input/output collection and user identity/IP collection. Disable MCP inputs/outputs if the selected SDK exposes MCP data collection. No patient data, prompts, completions, tool arguments/results, camera frames, face landmarks, vitals, labs, symptoms, notes, user IDs, or secrets may be sent to Sentry. Keep model name, token totals, latency, status, and safe operational metadata. Inspect real Sentry events to verify redaction.
6. Inspect and reuse `src/server/sentryAgentTracing.ts`; do not create a duplicate helper. Strengthen it if needed. The helper must provide:
   - `invoke_agent <agent-name>` root spans;
   - `execute_tool <tool-name>` child spans;
   - safe attributes and low-cardinality error categories;
   - no-op behavior when Sentry is disabled.
   Use the SDK's documented span API, preserve active trace context, mark failed spans as errors, and never swallow the application's original error or change response semantics.
7. Verify and complete the existing Health Alert Mini spans in `src/server/healthAlertService.ts` and `src/server/healthAlertMcpServer.ts`. Ensure the root agent span surrounds the real request flow and child tool spans wrap real deterministic triage, safety escalation, explanation, clinician-prep, and follow-up calls where executed. Do not create phantom tool calls. Keep the deterministic emergency path authoritative and independent of the model.
8. Instrument the real Presage Sense flow. Add an agent span around consent/readiness/process/reflection orchestration and tool spans around actual SDK readiness and frame-processing calls. Keep frame bytes, metrics, facial data, and subjective notes out of telemetry. Gemini wellness reflection should appear as an automatically instrumented model span when invoked.
9. Use the existing application conversation/session ID only if it is already opaque and non-identifying. Otherwise generate a random UUID for a single operation and reuse it only where a real conversation continuity exists. Never derive IDs from patient identifiers. Do not call `setUser`.
10. Add a development-only observability diagnostics surface within the existing Health Alert Mini/Presage interface only if it can be done without a new top-level tab. It must show honest status (enabled/disabled), last synthetic run result, safe correlation ID, and instructions for opening Sentry AI Agents/Traces/Conversations. No fake trace data or fabricated success.
11. Add a synthetic-only failure injection path guarded by an explicit server-side development/test flag. It must be impossible to activate in production. Inject a deterministic transient failure at a real Presage tool boundary (not into camera hardware, patient data, or the live SDK). Capture the failed tool span, safe error category, and safe user-facing fallback. Then run a separate successful synthetic test to show recovery. Do not implement automatic retry unless the existing production logic already retries; do not claim a retry if none exists.
12. Add tests that verify:
    - Sentry disabled/no DSN path is safe and behavior unchanged;
    - Sentry initialization happens before Google GenAI import/use;
    - Health Alert agent/tool spans are created on actual calls;
    - Google GenAI auto instrumentation is not duplicated and captures model/token metadata;
    - Presage agent/tool spans and error status;
    - synthetic failure injection is test-only and disabled in production;
    - no raw input/output/patient/camera/biometric data in any emitted Sentry attributes;
    - emergency precedence remains unchanged under model failure;
    - consent and native SDK lifecycle guards remain unchanged;
    - no exception is silently swallowed and no duplicate spans appear.
13. Add/extend scripts using the repo's existing TSX test conventions. Use a mocked Sentry transport or SDK test seam for unit tests; separately verify real traces by running actual synthetic requests with the Sentry DSN configured. Never use actual patient data.
14. Add scripts/commands only if valid for this repository. Run, in order, focused new tests, `bun run test:presage`, `bun run test`, `bun run lint`, and `bun run build:dev`. Report exact outcomes and failures. Do not edit tests merely to force green.
15. Add evidence docs and screenshots checklist. The evidence log must start empty and be populated only after real Sentry verification. Include real trace IDs, model names, token counts, latency, cost only if Sentry actually supplies it, failure/error, diagnosis, fix, and post-fix trace. Do not claim performance improvement unless before/after data supports it.
16. Update only challenge docs and the relevant code. Do not deploy production. Do not merge to `main`. Do not add unrelated tabs or change product behavior.

**Acceptance gate:** implementation is not complete until actual Sentry events show (a) an agent root span, (b) a Google GenAI model span with provider-reported token usage, (c) real tool spans, and (d) a controlled failure span; privacy inspection confirms no sensitive payloads; all applicable tests/build pass; and the evidence log contains actual screenshots/IDs. If Sentry credentials are not configured, finish code/tests/docs but mark live trace verification BLOCKED, not PASS.

At completion, return a concise changed-file list, exact commands/results, unresolved risks, the branch/commit, and a checklist of actions that still require the account owner (SENTRY_DSN setup, real Sentry screenshots, demo recording, DEV publication).

---

## 5. Verification commands

Run using Bun from the repository root:

```bash
bun install
bun run test:sentry-agent
bun run test:presage
bun run test
bun run lint
bun run build:dev
```

If the implementation uses a different focused test script, update this document to the exact script actually committed. Do not report a command as passed unless it was executed and its exit code was zero. Run a real synthetic request with the Sentry DSN only after the no-PHI data path has been reviewed.

## 6. Evidence and demo

Use `docs/SENTRY_EVIDENCE_LOG.md` and `docs/SENTRY_DEMO_SCRIPT.md`. Capture Sentry screenshots showing:
- AI Agents overview with the two named agents;
- Health Alert trace waterfall (agent + actual tool + model spans);
- Presage Sense trace waterfall;
- model details including model name, input/output token counts and latency;
- controlled failure tool span and error classification;
- a separate successful post-failure run;
- Conversations view only if the application has a genuine stable conversation ID.

Redact DSN, auth headers, cookies, user identifiers, and all clinical/biometric payloads before adding screenshots to the public repo or DEV post.

## 7. Data residency

The Sentry organization was being configured for Germany/EU. Keep the Sentry region selected at organization creation; do not try to migrate or change it via application code. This region choice does not itself establish legal compliance. Continue to send operational metadata only, and keep clinical records in their existing authorized systems and regions.

## 8. Submission rule

Prepare exactly one DEV entry. Do not publish until actual trace screenshots and a working demo/video are available. Use the challenge-provided template and include `#sentrychallenge`. The draft is in `docs/SENTRY_DEV_SUBMISSION.md`.
