---
title: Dr. T Agent Observability: Making Healthcare AI Explainable, Traceable & Reliable
published: false
tags: devchallenge, sentrychallenge, ai, agents
---

*This is a submission for the [Sentry Agent Tracing Challenge](https://dev.to/challenges/sentry-2026-12-02).*

## What I Built

Dr. T is an existing multi-agent platform. This entry focuses on two pre-existing workflows: **Health Alert Mini**, a non-diagnostic health-navigation and safety-support workflow, and **Presage Sense**, a consent-based contactless wellness-sensing workflow.

The challenge-period contribution adds Sentry Agent Tracing so developers can inspect real agent runs, model calls, tool execution, latency, provider-reported token usage, and failures. It deliberately excludes patient content, camera frames, face landmarks, biometric measurements, and clinical notes from Sentry telemetry.

## Demo

[Insert a real demo video or working demo URL after verifying it. Do not publish this draft while the link is missing.]

## Code

[Dr. T GitHub repository](https://github.com/Zenieverse/Dr.-T)  
[Challenge branch](https://github.com/Zenieverse/Dr.-T/tree/feat/sentry-agent-tracing-challenge)

## How I Traced My Agent with Sentry

The Node.js server uses `@sentry/node` Agent Tracing and Sentry's Google GenAI instrumentation. Each workflow has an agent-level span; actual operations have tool spans; Google GenAI calls produce model spans with model and provider-reported token metadata. GenAI inputs and outputs, inferred user information, MCP inputs/outputs, and request/error payloads are disabled or scrubbed.

Health Alert's deterministic safety checks remain authoritative. Presage frame processing remains consent-gated and in-memory. The instrumentation is server-side only and is configured with `SENTRY_DSN`, never a browser-exposed variable.

[Replace this paragraph with the exact verified SDK version, actual Sentry project region, and a concise description of the verified trace hierarchy.]

## What the Traces Showed

- **Health Alert baseline:** [trace ID], [actual model], [input tokens], [output tokens], [latency ms], [cost if reported].
- **Presage baseline:** [trace ID], [actual model if invoked], [input tokens], [output tokens], [latency ms], [cost if reported].
- **What went wrong:** [actual failure and Sentry span/error category].
- **Root cause:** [observed root cause].
- **How it was fixed:** [actual code change and regression test].
- **After the fix:** [post-fix trace ID and measured result].
- **Performance comparison:** [sample size, median/p95 if enough samples]. If there is not enough data for a defensible comparison, say so.

Do not use estimates as measured results. If Sentry/provider does not report cost, state that cost was unavailable. If the only failure was an intentional test injection, label it as controlled failure-path verification—not a production incident.

## Traces and Screenshots

[Embed redacted, genuine Sentry screenshots here.]

1. AI Agents overview showing both agents.
2. Health Alert trace waterfall showing the agent, real tool spans, and model span.
3. Presage Sense trace waterfall showing the agent and SDK processing tool span.
4. Model span details with actual model name, token usage, and latency.
5. Controlled failed tool span with safe error classification.
6. A separate successful run after the fix.

All screenshots must be checked for patient data, prompts, completions, tool payloads, camera/biometric data, user identifiers, DSNs, API keys, cookies, and auth headers before publication.

## Bonus

[If genuinely used: explain Conversations replay, a broken tool call discovered, or wasted tokens identified, with trace evidence and measured impact. Otherwise write “Not claimed.”]

<!-- Team submissions: list each teammate's DEV username here. One post per team; maximum four members. -->
<!-- Prior-work disclosure: Health Alert Mini and Presage Sense existed before this challenge. The challenge-period contribution is the Sentry instrumentation, safe tracing configuration, test-only failure path (if implemented), verification, and evidence-backed analysis. -->
<!-- AI tools were used to assist implementation/documentation; entrant reviewed the final code, claims, and evidence. -->

## Final publish gate

- [ ] Exactly one entry for the participant/team; all teammates (if any) are listed by DEV handle.
- [ ] English-language post, based on the official challenge template.
- [ ] Actual agent traces sent to Sentry.
- [ ] Model calls, tool calls, and token usage visible.
- [ ] Trace-backed performance, debugging and fix story.
- [ ] Genuine, redacted Sentry screenshots embedded.
- [ ] Working demo/video included.
- [ ] Judge access instructions included if login is required.
- [ ] Required tag `#sentrychallenge` included.
- [ ] Published before the official deadline.
