# Zen Town: Rise and Shine

**Build together. Rise together. Make every day count.**

- **Devvit app slug:** `zen-town-rise-shine`
- **Developer:** Zenieverse
- **Parent project:** Dr. T
- **Platform:** Reddit Devvit Interactive Post (`@devvit/web`)
- **Competition:** Reddit Game of the Day Hackathon 2026

## What the game does

Zen Town is a cooperative daily town-building strategy game. Each UTC date produces a deterministic challenge with a town objective, three event dispatches (positive, neutral, and challenging), and a synthetic small-business vendor invoice. Players sharing the same daily challenge face the same scenario.

Each shift gives a player **4 Action Points (AP)**. Choose from six civic actions—`BUILD`, `TRADE`, `SAVE`, `HELP`, `INNOVATE`, and `RESTOCK`—while balancing cash and supply crates against five town indicators: **Prosperity, Happiness, Supplies, Sustainability,** and **Innovation**. Action costs vary: `BUILD` and `INNOVATE` cost 2 AP; the other actions cost 1 AP. The server validates choices and calculates the final score.

Finishing a shift records the player's contribution to the shared town, advances collective buildings and weekly co-op progress, and updates personal progress such as scores, streaks, ranks, and achievements. A player can complete one shift per UTC day.

## Features

### Seven-screen experience

1. **Home / Morning Briefing** — Read the daily challenge, objective, event dispatches, and town indicators.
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

1. Open **Home** and read today's challenge, objective, and event cards.
2. Visit **Town** to see the shared indicators and community goal.
3. Open **Play Today**. Tap or click action cards to spend your 4 AP. Check each card's AP cost and expected effects before choosing; the game also tracks your cash and supplies.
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
- **Persistence:** Devvit Redis stores hosted game state. The Dr. T preview uses a mutex-protected file-backed JSON store.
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

**Existing playable post:** [Play Zen Town on Reddit](https://www.reddit.com/r/zen_town_rise_shi_dev/comments/1yajdtb/zen_town_rise_and_shine_20261202_festival_plaza/)

**Devvit app page:** [zen-town-rise-shine](https://developers.reddit.com/apps/zen-town-rise-shine) (canonical URL for the app slug; page access and details have not been independently verified).

The post is in the private test subreddit **r/zen_town_rise_shi_dev**. The Zen Town app is installed there. **Devvit Admin Helper (`devvit-dev-bot`) v0.0.6** is also installed as the judge/admin access helper.

The subreddit is private, and independent judge access has not been tested. Judges may need to be approved as subreddit members; the organizer and subreddit moderators should confirm the permitted access process. The helper installation does not by itself establish that judges can access the subreddit.

## Development and local setup

### Prerequisites

- Node.js 20 or later
- npm

### Run the project-local checks and client

From `reddit-games/zen-town-rise-and-shine/`:

```bash
npm ci
npm run check
npm run test:zentown
npm run build
npm run dev
```

`npm run dev` starts the project-local Vite client. The build creates the client bundle and Devvit server bundle.

### Run the Dr. T host preview

From the repository root:

```bash
npm run test:zentown
npm run dev
```

The host preview routes are `http://localhost:3000/?tab=zen-town` and `http://localhost:3000/zen-town`.

The automated test suite is in `tests/zenTown.test.ts`. These instructions do not imply that tests were run as part of this README update.

For deployment-specific instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md). Deployment actions are not required to open the existing playable post.

## Project status

**Implemented:** The seven-screen game, deterministic daily challenges, six actions and action validation, scoring, shared-town progress, the synthetic invoice ledger, achievements and leaderboards, Devvit Interactive Post integration, Reddit comment sharing with explicit confirmation, scheduled reset, and moderator menu endpoint are present in the project.

**Existing installation:** The developer reports the linked post is playable. The test subreddit is private; judge access has not been independently tested.

**Planned or needing confirmation:** [DEMO_AND_VIDEO_PLAN.md](./DEMO_AND_VIDEO_PLAN.md) contains a recording storyboard. No gameplay video is linked here because the available video link has not been verified as a Zen Town demo. Judge-access arrangements and the final submission links should be confirmed before submission.

## Credits and acknowledgements

Created by **Zenieverse** as part of the **Dr. T** project. The synthetic invoice and cash-flow calculations in `engine/microbizBridge.ts` are modeled on Dr. T's MicroBiz PayFlow arithmetic. The Reddit experience is built with Devvit.
