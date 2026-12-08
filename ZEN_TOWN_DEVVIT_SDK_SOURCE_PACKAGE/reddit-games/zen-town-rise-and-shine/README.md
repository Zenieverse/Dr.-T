# Zen Town: Rise and Shine

**Build together. Rise together. Make every day count.**

- **Devvit app slug:** `zen-town-rise-shine`
- **Developer:** Zenieverse
- **Parent project:** Dr. T
- **Platform:** Reddit Devvit Interactive Post (`@devvit/web`)
- **Competition:** Reddit Game of the Day Hackathon 2026

## What the game does & who it is for

Zen Town is a cooperative daily town-building strategy game built for Reddit communities, casual daily puzzle fans, and players who enjoy bite-sized 2–5 minute resource strategy. Each UTC date produces one deterministic challenge with a town objective, three event dispatches (positive, neutral, and challenging), and a synthetic small-business vendor invoice. Players sharing the same daily challenge face the same scenario.

Each shift gives a player **4 Action Points (AP)** along with starting Zen Coins (`ZC`, `58–72 ± 3 ZC` by theme, floor `10 ZC` after passive events) and supply crates (`11–15`, floor `2` after events). Choose from six civic actions—`BUILD` (`2 AP`), `INNOVATE` (`2 AP`), and `TRADE`, `SAVE`, `HELP`, `RESTOCK` (`1 AP` each)—while balancing cash and supply crates against five town indicators (`0–100`): **Prosperity, Happiness, Supplies, Sustainability,** and **Innovation**. `SAVE` costs `0` cash and `0` crates (`+12 ZC`) so players can always recover while AP remains. The server validates every rule and calculates the final score.

Finishing a shift records the player's contribution to the shared town (`totalTownXp += round(score / 4)`, `townLevel` advancing every `220 XP`), awards `+25 XP` to targeted buildings and `+5 XP` to every other building (`Lv.1–4`), advances weekly co-op progress toward the `1200`-point goal, and updates personal scores, streaks, five title ranks (`Dawn Apprentice` through `Grand Town Architect`), and eight achievements. Deterministic synergies trigger for today's favored action (`+4` to the daily target metric) plus `RESTOCK -> TRADE`, `INNOVATE -> HELP`, and `SAVE -> BUILD`. A player can complete one shift per UTC day.

## Features

### Seven-screen experience

1. **Home / Morning Briefing** — Read the daily challenge, objective, event dispatches, and town indicators, then launch from one primary daily CTA (`Play Today’s Shift` when AP remains, or `View Today’s Outcome` once complete).
2. **Town / Village Diorama** — Explore the interactive seven-building town—Sunrise Bakery, Lantern Market, Terrace Garden, Solar Workshop, Co-op Credit Vault, Bright Idea Studio, and Dawn Festival Plaza—and the shared weekly milestone.
3. **Play Today / Daily Shift** — Spend AP on civic actions, view indicator previews, and request an optional hint from Sunny.
4. **Ledger / MicroBiz PayFlow** — Review the day's synthetic vendor invoice and cash-flow and sustainability calculations.
5. **Results** — See strategy, cooperation, and MicroBiz results, town contribution, and newly earned achievements.
6. **Ranks / Leaderboards** — View daily, all-time, and streak leaderboards.
7. **Profile / Steward Badges** — View player streaks, rank, and eight achievement badges.

### Daily and community play

- The challenge is generated deterministically from the UTC day, including one event from each of three tones.
- The six actions have different AP, cash, supply, and indicator effects; action sequences can earn deterministic synergies.
- Completed shifts contribute to the shared town indicators, buildings, and weekly community milestone.
- Player profiles track progress, daily streaks, ranks, and achievements.
- A formatted result card can be copied or, inside the Devvit post, shared as a Reddit comment after explicit player confirmation. The implementation permits one Reddit share per completed shift.
- A scheduled daily reset and a moderator menu action for creating a daily post are configured for the Devvit app.
- Optional server-side AI can generate narrative flavor and strategic hints. AI does not determine scores or game rules; deterministic fallback behavior is implemented.

### Daily rollover and streaks

- The challenge key uses the UTC date, and a scheduled reset task is configured in `devvit.json`.
- A completed daily shift cannot be submitted again for the same UTC date.
- Completing shifts on consecutive UTC days advances the current streak. Missing a day resets the current streak on the next completion while preserving the best streak.
- Weekly co-op progress resets at the start of a new week; collective town and building progression continue.

## How to play

1. Open **Home**, read today's challenge, objective, and event cards, and select **Play Today’s Shift** (or **View Today’s Outcome** after completing today's shift).
2. Visit **Town** to see the shared indicators and community goal.
3. Open **Play Today** (or launch via **Play Today’s Shift**). Tap or click action cards to spend your 4 AP. Check each card's AP cost and expected effects before choosing; the game also tracks your cash and supplies.
4. Try different action sequences. Some combinations earn a synergy bonus, and Sunny can provide an optional strategic hint.
5. Open **Ledger** to review the synthetic invoice and its cash-flow and sustainability effects.
6. Choose **Finish Shift & See Outcome** after taking at least one action. The server validates and records the result; a completed shift cannot be submitted a second time that day.
7. Visit **Results**, **Ranks**, and **Profile** to review your contribution and longer-term progress. Use the share controls only if you want to share a result card.

Navigation uses on-screen buttons and action cards; the interface supports touch and pointer input. This is a daily game, so the challenge changes with the UTC date.

## Why it fits Reddit

- **Delightful UX:** A sunrise theme, interactive miniature-town diorama, clear action cards and indicator previews, optional sound effects with a mute control, and short daily turns make the strategy approachable.
- **Polish:** The same deterministic daily scenario supports fair comparisons. The server validates actions, AP, cash, supplies, duplicate completion, and scoring; persistent community and player progress support return visits.
- **Reddit-y:** Zen Town runs as a Devvit Interactive Post and resolves player identity through Reddit. The game is designed around a shared subreddit town, community leaderboards, and an optional player-confirmed Reddit comment. A moderator menu action and scheduled daily reset support community posting.
- **Daily Content:** A UTC day key drives the daily challenge, events, objective, and invoice scenario. Daily scores and streaks give the community a recurring reason to return.

## Technology and architecture

- **Client:** React 18 and TypeScript, built with Vite; Tailwind CSS v4 and Lucide icons support the responsive interface. The town diorama is an interactive SVG, and sound feedback uses the Web Audio API.
- **Devvit server:** `@devvit/web/server` supplies Reddit, Redis, context, and settings. The Express server is bundled as CommonJS with esbuild.
- **Game engine:** A TypeScript engine creates date-based deterministic challenges, validates actions, calculates results, tracks achievements, and updates the collective town.
- **Persistence:** Devvit Redis stores hosted game state (`DevvitRedisZenTownStore`, using `@devvit/redis` atomic `SET ... NX` TTL lease locks for `zt:lock:town` and `zt:lock:actor:<actorId>` across server containers, while multi-key completion writes inside the lock remain non-transactional). Standalone Dr. T mode uses a mutex-protected file-backed JSON store (`FileBackedZenTownStore`) with process-local per-actor FIFO mutation queuing.
- **Cash-flow bridge:** The daily invoice is synthetic game data; its arithmetic uses integer subunits and is modeled on Dr. T MicroBiz PayFlow calculations.
- **Optional AI:** `@google/genai` supports non-scoring narrative and hints when configured. Without an available client, deterministic fallback content is used.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for additional design details.

### Project structure

- `engine/` — Daily challenge generation, action rules, scoring, invoice calculations, achievements, ranks, and shared types.
- `server/` — Express routes, Devvit and local runtime adapters, persistence, and optional AI services.
- `ui/` — The seven-screen React game, town diorama, and sound feedback.
- `client/` — Devvit Interactive Post client entry point and styles.
- `assets/` — Town artwork.
- `tests/` — Automated game, API, persistence, and integration tests in `zenTown.test.ts`.

## Play the game

**Earlier test post (Dec 2, commit `40246a7`, pre-hardening):** [Play Zen Town on Reddit](https://www.reddit.com/r/zen_town_rise_shi_dev/comments/1yajdtb/zen_town_rise_and_shine_20261202_festival_plaza/)

**Devvit app page:** [zen-town-rise-shine](https://developers.reddit.com/apps/zen-town-rise-shine) (canonical URL for the app slug; page access and details have not been independently verified).

**Recorded gameplay demo video:** https://youtu.be/EcG4NIuHniQ?si=VIsj3ZZscnZXle_e (existing recorded demo documentation; public/unlisted visibility and under-60-second duration have not been independently verified).

The linked earlier post sits in **r/zen_town_rise_shi_dev**, where **Devvit Admin Helper (`devvit-dev-bot`) v0.0.6** is also installed. That earlier post does not represent verification of the current `1.0.2-devvit-sdk-20261206` candidate; live `devvit playtest` and judge subreddit access still require authorized verification on Reddit.

## Development and local setup

### Prerequisites

- Node.js 20 or later
- npm

### Run the project-local checks and client

From `reddit-games/zen-town-rise-and-shine/`:

```bash
npm ci
npm run check
npm test
npm run build
npm run dev
```

`npm run dev` starts the project-local Vite client. `npm run build` creates both the Devvit client bundle (`dist/client/`) and Devvit server CommonJS bundle (`dist/server/index.cjs`).

### Run the Dr. T host preview

From the repository root:

```bash
npm run test:zentown
npm run dev
```

The host preview routes are `http://localhost:3000/?tab=zen-town` and `http://localhost:3000/zen-town`.

The automated test suite is in `tests/zenTown.test.ts` (`20/20` passing assertions).

For deployment-specific instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md). Deployment actions are not required to open the existing playable post.

## Permissions & known limitations

### Configured Devvit permissions (`devvit.json`)
- **Reddit (`scope: "user"`, `asUser: ["SUBMIT_COMMENT"]`):** Resolves authenticated Reddit identity (`reddit.getCurrentUsername()` / `context.userId`), posts daily Interactive Posts via scheduler/moderator menu (`submitCustomPost`), and posts optional user-confirmed result comments (`submitComment`).
- **Redis (`true`):** Persists collective town (`zt:town`), daily challenges (`zt:challenge:<dayKey>`), profiles (`zt:profiles`), daily runs (`zt:runs:<dayKey>`), and leaderboards (`zt:lb:*`), coordinated via `SET ... NX` TTL lease locks (`zt:lock:town`, `zt:lock:actor:<actorId>`).
- **HTTP (`generativelanguage.googleapis.com`) & secret setting (`geminiApiKey`, `isSecret: true`):** Strictly optional server-side narrative flavor and strategic hints via `@google/genai`; deterministic fallbacks run automatically with zero API key.

### Known limitations
- **Authorized Reddit playtest & device QA still pending:** Real `@devvit/web@0.15.6` type-checking (`check`) and production builds (`dist/client/`, `dist/server/index.cjs`) now pass cleanly, and inline/expanded mode handoff (`getWebViewMode`, `addWebViewModeListener`, `requestExpandedMode`, `exitExpandedMode`) is wired in `client/main.tsx` + `ui/ZenTownGame.tsx`; live `devvit playtest`, scheduler/menu triggers, and physical iPad Safari / Reddit WebView QA require an authorized Reddit developer upload/playtest environment.
- **Redis lease-lock boundaries:** `@devvit/redis@0.15.6` supports `SET ... NX` + TTL lease locks (`10s` expiry) without Lua `EVAL` compare-and-delete unlock or a single multi-key transaction across `zt:town`, `zt:runs`, `zt:profiles`, and `zt:lb:*`. Best-effort cleanup reads and deletes matching tokens, and rate-limit buckets (`rateBuckets` in `server/expressRouter.ts`) remain process-local per server container.
- **`share-reddit` partial-failure window:** No distributed transaction binds `reddit.submitComment` and `store.saveDailyRun`. Even with a one-time persistence retry, if both Redis writes fail (or the container terminates) immediately after a comment posts, a full page reload will observe `redditCommentId === null` and permit a duplicate comment on retry.
- **Logged-out judge access on test subreddit:** Earlier observations on `r/zen_town_rise_shi_dev` hit Reddit's automated `"Unreviewed Content"` logged-out interstitial; judge subreddit clearance and access still require moderator verification.

## Hackathon updates (Nov 30 – Dec 7, 2026)

Zen Town: Rise and Shine lives inside the pre-existing `Zenieverse/Dr.-T` repository (whose healthcare, navigation, and original `src/services/payflowMath.ts` modules predate the hackathon window). During the **Nov 11 – Dec 8, 2026** competition window (prior commits `ee842f4`..`40246a7`, baseline candidate `1.0.1-hardened-20261206`, and Devvit SDK candidate `1.0.2-devvit-sdk-20261206`), the following updates were built in `/reddit-games/zen-town-rise-and-shine/`:
- Isolated deterministic UTC daily town-building engine (`engine/gameEngine.ts`), 8 achievements & 5 ranks (`engine/achievements.ts`), and self-contained integer-subunit MicroBiz invoice bridge (`engine/microbizBridge.ts`).
- Seven-screen React + Tailwind CSS v4 interface (`ui/ZenTownGame.tsx`), interactive 7-building isometric SVG diorama (`ui/ZenTownDiorama.tsx`), and Web Audio feedback (`ui/soundFx.ts`), refined to a single primary Home action (`Play Today’s Shift` / `View Today’s Outcome`), `0-AP` completion guidance, and reactive Devvit `inline` <-> `expanded` entrypoint wiring (`client/main.tsx` + `sessionStorage` screen handoff).
- Express v5 backend (`server/expressRouter.ts`), real `@devvit/web@0.15.6` server/Redis/Reddit adapters (`server/devvitEntry.ts`, `server/devvitRuntimeEntry.ts`, `server/storage.ts`), scheduler/moderator menu handlers (`getCurrentSubreddit()` + `submitCustomPost`), cross-container `SET ... NX` Redis lease locks, sanitized error responses, `redditCommentId` save retry, and `20` automated assertions (`tests/zenTown.test.ts`).

## Project status

- **Release status:** **`DEVVIT BUILDS PASS — READY FOR AUTHORIZED REDDIT PLAYTEST`** (candidate `1.0.2-devvit-sdk-20261206`).
- **Implemented & SDK-build verified:** Exact `@devvit/web@0.15.6` / `devvit@0.15.6` `npm ci`, real-SDK TypeScript `check`, `build:client` (`dist/client/`), `build:server` (`dist/server/index.cjs`), `devvit.json` `parseAppConfig` schema validation, root `lint` and `build:dev`, HTTP end-to-end standalone & Devvit gameplay/auth checks, and `20/20` automated assertions (`tests/zenTown.test.ts`).
- **Pending authorized external Reddit & hardware verification:** Live `devvit playtest` on an approved `<200`-member test subreddit, `devvit settings set geminiApiKey` / moderator menu / scheduler trigger verification on Reddit, cleared judge subreddit access, and physical iPad Safari / mobile Reddit WebView QA remain pending outside AI Studio. (The linked `r/zen_town_rise_shi_dev` post reflects an earlier pre-hardening snapshot, not `1.0.2-devvit-sdk-20261206`.)
- **Demo documentation:** [DEMO_AND_VIDEO_PLAN.md](./DEMO_AND_VIDEO_PLAN.md) contains an under-60-second recording plan; `ZEN_TOWN_DEMO_SCRIPT.md` contains a longer 3–5 minute standalone walkthrough (explicitly distinct from the `<60s` Reddit runtime demo requirement). An earlier recorded video is referenced at `https://youtu.be/EcG4NIuHniQ?si=VIsj3ZZscnZXle_e` (visibility, runtime device, and `<60s` duration require manual verification).

## Credits and acknowledgements

Created by **Zenieverse** as part of the **Dr. T** project. The synthetic invoice and cash-flow calculations in `engine/microbizBridge.ts` are modeled on Dr. T's MicroBiz PayFlow arithmetic. The Reddit experience is built with Devvit.
