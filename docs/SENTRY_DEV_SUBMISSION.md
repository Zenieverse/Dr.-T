# Dr. T Agent Observability — DEV Challenge Submission Draft

> Draft only. Replace every bracketed field with verified evidence. Do not publish while any required trace, screenshot, or demo is missing.

## Title

**Dr. T Agent Observability: Making Healthcare AI Explainable, Traceable & Reliable**

## What it does

Dr. T is an existing multi-agent platform. This entry focuses on two pre-existing workflows: Health Alert Mini, a non-diagnostic health-navigation and safety-support workflow, and Presage Sense, a consent-based contactless wellness-sensing workflow.

The challenge-period work adds Sentry Agent Tracing so developers can inspect real agent runs, model calls, tool execution, latency, provider-reported token usage, and failures. It deliberately excludes patient content, camera frames, face landmarks, biometric measurements, and clinical notes from Sentry telemetry.

## How it works

The Node.js server uses Sentry Agent Tracing and the Google GenAI integration. Each workflow has an agent-level span; actual operations have tool spans; Google GenAI calls create model spans with model and token metadata. Inputs and outputs are disabled in Sentry. Health Alert's deterministic safety checks remain authoritative. Presage frame processing remains consent-gated and in-memory.

**Repository:** https://github.com/Zenieverse/Dr.-T  
**Challenge branch:** https://github.com/Zenieverse/Dr.-T/tree/feat/sentry-agent-tracing-challenge

## What the traces showed

- Health Alert baseline: [trace ID], [model], [input tokens], [output tokens], [latency ms], [cost if reported].
- Presage baseline: [trace ID], [model if invoked], [input tokens], [output tokens], [latency ms], [cost if reported].
- Failure: [actual tool/span and safe error category].
- Root cause: [observed root cause].
- Fix: [actual code change].
- Post-fix: [trace ID and measured result].
- Performance comparison: [measured sample size, median/p95 where statistically meaningful]. If no statistically defensible comparison exists, say so.

## What went wrong and how it was fixed

[Describe only a real defect observed in Sentry. Include the trace screenshot, relevant span, root cause, code fix, regression test, and post-fix trace. If the controlled failure was only a test injection and did not reveal a product defect, label it honestly as a controlled failure-path verification—not a production bug.]

## Screenshots

1. [Sentry AI Agents overview]
2. [Health Alert trace waterfall]
3. [Presage Sense trace waterfall]
4. [Model span with actual token usage]
5. [Failed tool span and safe error category]
6. [Separate successful run after fix]

## Demo

[Video URL or working demo URL]

Judge instructions:
1. Open [public working demo URL].
2. Select the synthetic Health Alert Mini scenario.
3. Run the synthetic Presage Sense scenario (test mode only).
4. See [instructions for the associated Sentry screenshots/traces]. Do not provide private Sentry credentials.

## Bonus

[If used: explain Conversations replay, a genuinely broken tool call discovered, or wasted tokens found. Include the trace and measured improvement. Otherwise state “Not claimed.”]

## Prior work and AI disclosure

Health Alert Mini and Presage Sense existed in the Dr. T repository before this challenge. The challenge-period contribution is the Sentry instrumentation, safe tracing configuration, test-only failure path (if implemented), verification, and this evidence-backed write-up. Repository and prior-work credit: https://github.com/Zenieverse/Dr.-T.

AI tools were used to assist implementation and documentation; all claims, code, test outcomes, and evidence must be reviewed and verified by the entrant.

## Tags

`#sentrychallenge #devchallenge #ai #agents`

---

## Final publish gate

- [ ] Exactly one entry for the participant/team
- [ ] English-language post
- [ ] Actual agent traces sent to Sentry
- [ ] Model calls, tool calls, and token usage visible
- [ ] Real performance metrics and honest cost reporting
- [ ] Actual debugging/fix narrative supported by traces
- [ ] Redacted Sentry screenshots embedded
- [ ] Working demo/video included
- [ ] Judge access instructions included if login is required
- [ ] Required challenge tag `#sentrychallenge`
- [ ] Published before the official deadline
