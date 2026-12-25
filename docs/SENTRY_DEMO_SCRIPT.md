# Dr. T Sentry Agent Tracing — Demo Script

**Target length:** 3–4 minutes  
**Audience:** Sentry / DEV challenge judges  
**Mode:** development environment with synthetic-only test data  
**Do not record:** real patient information, real camera imagery, credentials, DSN, API keys, or private Sentry organization data.

## Before recording

- Confirm the implementation branch is built and tests are green.
- Confirm Sentry is configured using server-only secrets and privacy controls are verified.
- Use synthetic/non-identifying Health Alert data only.
- Use a synthetic Presage test seam; do not record a real person's face or physiological measurements.
- Ensure at least one actual model request and tool call has completed and appears in Sentry.
- Have the relevant Sentry traces open in a separate tab.
- If any live trace is missing, stop and fix it; do not simulate a Sentry screen.

## Storyboard

### 0:00–0:25 — The problem

“Dr. T contains two existing AI-assisted workflows: Health Alert Mini and Presage Sense. In healthcare-adjacent workflows, a final answer alone is not enough. We need to see which model and tools ran, how long they took, whether they failed, and how to diagnose failures without exporting sensitive health or camera data.”

### 0:25–0:55 — Architecture

Show Dr. T's existing Health Alert Mini and Presage Sense entry points. Explain that the challenge work adds server-side Sentry Agent Tracing around these pre-existing workflows. Show the safe span hierarchy: agent root → tool spans → automatically instrumented Google GenAI model span. State that GenAI inputs/outputs and user information are disabled in Sentry.

### 0:55–1:35 — Health Alert baseline

Run the approved synthetic Health Alert scenario. Show the response and then open its actual Sentry trace. Point to the agent span, deterministic safety/tool spans, Gemini model span, latency and provider-reported token counts. Explain that the deterministic emergency path remains authoritative even if Gemini is unavailable.

### 1:35–2:15 — Presage baseline

Run the approved synthetic Presage path. Show consent/readiness status and the real trace. Point to SDK processing/tool span and optional wellness-reflection model span. Explain that frames, facial landmarks, vitals and notes are not captured in telemetry.

### 2:15–3:00 — Failure and debugging

Trigger only the explicit test-only failure injection. Show the failed tool span and safe error category in Sentry. Explain the actual root cause and the exact fix only after you have observed and implemented it. Run a separate successful synthetic request and show the new successful trace. Do not imply an automatic retry unless one really occurred.

### 3:00–3:35 — Evidence and outcome

Show Sentry AI Agents / Models / Tools views and the evidence log. State only measured latency, tokens, cost and before/after changes. If cost is unavailable, say “not reported by this provider/Sentry view” rather than estimating.

### 3:35–3:55 — Close

“Dr. T uses observability to make the execution path inspectable while deliberately keeping sensitive clinical and camera payloads out of telemetry. The challenge changes are isolated on the Sentry branch; existing Health Alert and Presage product behavior is preserved.”

## Recording checklist

- [ ] Real app run visible
- [ ] Real Sentry trace visible
- [ ] Model and tool spans visible
- [ ] Provider-reported token counts visible
- [ ] Failure trace visible
- [ ] Post-fix successful trace visible
- [ ] Privacy configuration and sanitized event verified
- [ ] No fabricated values, no live PHI, no secrets
- [ ] Video uploaded and URL recorded in `docs/SENTRY_EVIDENCE_LOG.md`
