# Sentry Agent Tracing — Evidence Log

**Branch:** `feat/sentry-agent-tracing-challenge`  
**Status:** EMPTY TEMPLATE — populate only from actual Sentry data and executed tests.

> Never invent trace IDs, timings, token counts, model costs, failure cases, screenshots, or test results. Never put patient, biometric, prompt, completion, frame, or credential data in this file.

## Environment

- Sentry organization / region: Germany (EU) / confirm actual org slug
- Sentry project: `dr-t-agent-tracing` / confirm actual project slug
- SDK version: NOT VERIFIED
- Runtime: Node.js / confirm deployed or local version
- Environment label: `sentry-challenge`
- Trace sample rate during controlled verification: 1.0
- Sensitive GenAI input/output collection disabled: NOT VERIFIED
- Sentry user/IP collection disabled: NOT VERIFIED
- MCP payload collection disabled (if applicable): NOT VERIFIED

## Run ledger

| Run | Agent | Scenario | Trace ID | Model | Input tokens | Output tokens | Latency ms | Cost | Result |
|---|---|---|---|---|---:|---:|---:|---:|---|
| 1 | Health Alert Mini | Synthetic baseline | NOT CAPTURED | — | — | — | — | — | NOT RUN |
| 2 | Presage Sense | Synthetic baseline | NOT CAPTURED | — | — | — | — | — | NOT RUN |
| 3 | Presage Sense | Test-only injected tool failure | NOT CAPTURED | — | — | — | — | — | NOT RUN |
| 4 | Presage Sense | Separate successful run after failure | NOT CAPTURED | — | — | — | — | — | NOT RUN |

## Debugging story

- Observed defect from trace: NOT YET OBSERVED
- Span / operation: —
- Root cause: —
- Code change: —
- Test proving fix: —
- Post-fix trace ID: —
- Measured before/after impact: NOT MEASURED

## Sentry screenshot evidence

| Evidence | File path | Verified redacted | Status |
|---|---|---|---|
| AI Agents overview | — | — | MISSING |
| Health Alert waterfall | — | — | MISSING |
| Presage Sense waterfall | — | — | MISSING |
| Model token details | — | — | MISSING |
| Tool failure span | — | — | MISSING |
| Separate successful run | — | — | MISSING |
| Conversations replay (if available) | — | — | OPTIONAL / NOT CAPTURED |

## Test results

| Command | Exit code | Result / log |
|---|---:|---|
| `bun run test:sentry-agent` | — | NOT RUN |
| `bun run test:presage` | — | NOT RUN |
| `bun run test` | — | NOT RUN |
| `bun run lint` | — | NOT RUN |
| `bun run build:dev` | — | NOT RUN |

## Privacy inspection

- [ ] No prompt or model output content in Sentry
- [ ] No patient identifiers or user identity in Sentry
- [ ] No symptoms, vitals, labs, clinical notes or SBAR content in Sentry
- [ ] No raw camera frames, face landmarks, biometric readings or subjective notes in Sentry
- [ ] No MCP tool arguments/results in Sentry
- [ ] No DSN, API key, auth header, cookie or secret in Sentry or screenshots
- [ ] Screenshot crops checked before publication

## Sign-off

- Implementation commit: —
- Real trace verification: BLOCKED / NOT RUN
- Privacy review: NOT RUN
- Demo recording: NOT RECORDED
- DEV post: NOT PUBLISHED
