# Afterlight XR — Category & Evidence Plan

**Status date:** 2026-12-25  
**Repository:** Zenieverse/Dr.-T (public)  
**Main implementation:** PR #120 merged; documentation correction PR #121 merged.  
**Build evidence:** GitHub Actions run #68 passed simulation and Android build/APK jobs; PR run #70 passed the same jobs. Main-branch post-merge run #71 passed simulation and Android build/APK jobs.  
**Runtime:** no official PICO emulator or physical PICO Space Pro run verified.

## Current project classification

Afterlight existed as a browser-based game before this PICO submission period. The Android/Kotlin PICO Spatial SDK Stage, seven spatial panels, session integration, original procedural GLB valley and live scene binding are PICO-specific adaptation work.

Do not assume a browser-game source automatically qualifies as an existing mobile-app or XR-game port. The official rules reserve the main track Best/Runner-Up prizes for new Projects only. Request written organizer guidance on whether this adaptation is considered new or existing and which track awards it may enter.

## Award-category proof gates

| Category | Current status | Proof required before selecting |
|---|---|---|
| Best Native Spatial SDK Track | Correct technical track | Project uses PICO Spatial SDK 6.3.4 and Kotlin. Confirm classification with organizer; first/runner-up prizes are new-project only. |
| Native Spatial SDK Honorable Mention — Emulator Project | Potential target; not yet qualified | Install and run on official PICO emulator; real gameplay validation; actual emulator footage in public YouTube demo under 3 minutes. |
| Native Spatial SDK Honorable Mention — Headset Project | Blocked while headset loan pending | Build and deploy on PICO Space Pro; real playthrough; public GitHub repository; actual headset footage; full source/assets/build/run instructions and visible license. |
| Best Use of Frontier Models | Not evidenced | Concrete frontier model contribution, exact provider/model/version, real app behavior, prompts and evaluation; video explains AI usage. |
| Best Use of Agentic Workflow | Not evidenced to prize standard yet | Dated evidence of an AI coding agent performing meaningful work through PICO development workflow; prompts, diffs, CLI outputs, human review and test results. General AI assistance or template generation alone is not enough. |
| Best Mobile App Port | Not a fit on current provenance | Source project would need to be an existing mobile app; current source is a browser game. |
| Best XR Game Port | Not a fit on current provenance | Source project would need to be an existing XR game; current source is a browser game. |
| University Cup | Unknown | Every team member must meet student/researcher requirements. |

## Eligibility and team guardrails

- Vietnam is not listed among eligible countries for an individual Representative.
- A participant based in Vietnam may join as a Non-Eligible Team Member if the team has a real, consenting, authorized Representative who is an Eligible Individual.
- Only eligible team members receive prizes and finale travel.
- Do not invent, borrow or misrepresent an eligible Representative.
- Ask the organizer if project classification is unclear: hello@picospaceprogram.com.

## Confirmed technical evidence

- PR #120 merged: https://github.com/Zenieverse/Dr.-T/pull/120
- PR #120 merge commit: b02fec092dcd4840e1890d216cd4a948503eb631
- Run #68: https://github.com/Zenieverse/Dr.-T/actions/runs/51741048510 — simulation tests, Android unit tests, assembleDebug and APK upload passed.
- PR #121 merged: https://github.com/Zenieverse/Dr.-T/pull/121
- PR #121 run #70: https://github.com/Zenieverse/Dr.-T/actions/runs/51741615606 — simulation and Android build/APK jobs passed.
- Main run #71: https://github.com/Zenieverse/Dr.-T/actions/runs/51742050988 — both jobs passed; artifact ID 17831513652 (currently 30-day retention, expiry 2027-01-24; 90-day workflow update pending).
- Debug APK SHA-256: 1548c4420842f1fbc168a3fb3c871b4bcf336efb5f2777024fa6bbafcf566189.
- Root MIT license exists.
- No runtime emulator/headset evidence yet.

## Submission requirements and remaining gates

- [x] Public repository.
- [x] Root MIT license.
- [x] Kotlin/PICO Spatial SDK source, generated valley asset, build and test instructions.
- [x] CI debug APK artifact.
- [x] Post-merge main CI run #71 passed both jobs.
- [ ] Stable public APK URL or Devpost attachment; preserve exact APK unchanged until winner announcement.
- [ ] Official PICO emulator or Space Pro install/launch.
- [ ] Gameplay acceptance test: gather, crew assignment, construction, crisis, day advancement, ending and restart.
- [ ] Real screenshots from PICO runtime.
- [ ] Public YouTube video under 3 minutes showing actual PICO Platform or official emulator footage.
- [ ] Exact AI tool/model and agent-workflow evidence.
- [ ] Written organizer clarification of project classification.
- [ ] Eligible authorized Representative confirmed.
- [ ] Devpost submission by authorized Representative.

## Model integration — optional future enhancement, not currently implemented

The simulation should remain authoritative and playable offline. If a settlement advisor is added:
1. Define a SettlementAdvisor interface with deterministic fallback.
2. Send only minimized game-state data (day, resource totals, building counts, crew allocation and current crisis); no identifiers or personal data.
3. Treat model output as advice only; never allow it to mutate authoritative game state.
4. Validate output schema and reject invented resource values/actions.
5. Test malformed output, timeouts, missing credentials, offline mode and prompt injection in any user-entered content.
6. Document exact model/provider/version and data sent. Never commit API keys.

This is a proposal only; do not claim model integration until implemented and tested.
