# Afterlight XR — Category & Evidence Plan

**Repository:** `Zenieverse/Dr.-T` (public)  
**Working branch:** `feat/pico-afterlight-xr-phase2`  
**Phase 1:** merged in PR #114 on 2026-12-24.  
**Current reality:** deterministic Kotlin simulation source exists. The official PICO Spatial SDK Stage application, APK, emulator validation and Space Pro validation are not yet complete. A PICO Space Pro loan application has been submitted; approval and access are pending.

## Target categories and proof gates

| Category | Strategy | Required evidence before claiming |
|---|---|---|
| Headset Project Prize | Primary hardware target | Public source repository; installable APK; successful build and installation on PICO Space Pro; real gameplay validation; public demo video showing the actual app running on PICO Platform; complete build/run instructions and visible appropriate licence. |
| Best Use of Frontier Models | Build an optional in-world settlement advisor that receives a minimized, structured snapshot of current game state and returns player-facing strategic advice. | Actual frontier-model API/model integration; model and version documented; in-app interaction captured; error/offline fallback; prompt and safety tests; no fabricated model output. Core game must remain playable without network/model availability. |
| Best Use of Agentic Workflow | Preserve a reproducible record of agent-assisted development using the actual available tools (Google AI Studio and PICO CLI/agent where available). | Dated prompts, generated diffs/commits, CLI outputs, test reports, human review decisions and a concise workflow explanation. Do not claim a tool was used unless it was. |
| Emulator submission (separate entry, if pursued) | Maintain a separate emulator-tested build and submission package. | Official emulator install/launch evidence and separate Devpost project; it counts separately toward the five-entry limit. Emulator evidence is not headset evidence. |

## Eligibility and provenance guardrails

- Afterlight existed previously as a browser game. Disclose reused game rules, concepts, and assets. Identify newly created PICO spatial code and interactions.
- Do not describe this as an existing XR app port: the source project is a browser game, not a previously released XR title.
- Do not assume the new-project-only first/runner-up awards apply to this adaptation. Confirm category rules before selecting awards.
- University Cup is only relevant if every team member qualifies as a university student or researcher.
- Social virality is a separate promotion effort; use `#PICOSpaceProgram` and the official tracking portal, without artificial engagement.
- The entrant/representative must satisfy the official country and team rules. Vietnam is not on the eligible representative-country list reviewed on 2026-12-24; use only a real, consenting, authorized eligible representative. Never misstate residency or roles.

## Public repository checklist

- [ ] Public repository confirmed at submission time.
- [ ] Add an appropriate open-source licence at repository root and verify it is visible in GitHub About/License metadata.
- [ ] Keep source, assets, build instructions, model disclosures and provenance in the repository.
- [ ] Publish a release only after a genuine APK has been built and tested.
- [ ] Attach a checksum and exact version/build information to the APK release.
- [ ] No credentials, API keys, personal data, or private loan correspondence committed.
- [ ] Include a truthful test/evidence report; distinguish JVM tests, emulator tests and physical Space Pro tests.

## Model integration design (planned, not implemented)

1. The simulation remains deterministic and offline-first.
2. Add a small interface such as `SettlementAdvisor` with a local deterministic fallback and a separately configured remote model implementation.
3. Send only a minimized state snapshot: day, resources, building counts, crew allocation, current crisis and outcome status. Do not send identifiers or personal data.
4. Ask for concise strategic recommendations grounded only in the supplied state; validate response structure and reject invented resource values/actions.
5. Clearly label model-generated advice, show loading/error state, provide retry and deterministic fallback, and never let model output mutate the authoritative simulation state.
6. Test malformed output, timeout, unavailable credentials, prompt injection in any future user-entered text, and offline gameplay.
7. Document exact model/provider/version, data sent, retention assumptions and required user configuration. Never commit secrets.

## Evidence ledger

| Evidence | Status |
|---|---|
| Phase 1 source merged | Confirmed |
| Corrected Phase 1 CI pass | Not yet verified |
| Phase 2 Stage project generated | Pending |
| PICO SDK APIs verified against current docs | Pending |
| JVM tests passing on current main/Phase 2 | Pending |
| APK built | Pending |
| Official emulator install and playthrough | Pending |
| PICO Space Pro loan approved/received | Pending |
| Space Pro install and playthrough | Pending |
| Frontier model integrated and tested | Pending |
| Agentic workflow evidence captured | Pending |
| Public licence and release package | Pending |
| Public demo under three minutes | Pending |
| Authorized eligible representative confirmed | Pending |

This file is a plan and status ledger, not proof that pending work has happened.
