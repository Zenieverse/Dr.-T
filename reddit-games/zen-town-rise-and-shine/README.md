# Zen Town: Rise and Shine

**Build together. Rise together. Make every day count.**

- **Devvit app slug:** `zen-town-rise-shine`
- **Live Reddit game post:** [Play Zen Town](https://www.reddit.com/r/zen_town_rise_shi_dev/comments/1yajdtb/zen_town_rise_and_shine_20261202_festival_plaza/)
- **Gameplay demo:** [Watch the gameplay demo](https://youtu.be/EcG4NIuHniQ?si=VIsj3ZZscnZXle_e)

**Developer:** Zenieverse  
**Parent Ecosystem:** Dr. T  
**Target Platform:** Reddit Devvit Interactive Post (`@devvit/web`) & Dr. T Web Module  
**Competition Target:** Reddit Game of the Day 2026 — *Best Daily Game*

---

## Overview

**Zen Town: Rise and Shine** is a sunny, cooperative daily miniature-town strategy game built natively for Reddit communities. Every UTC morning brings a deterministic shared town crisis, three morning event dispatches, and a real small-business cash-flow invoice scenario powered by Dr. T's decimal-safe **MicroBiz PayFlow** arithmetic engine.

Each player spends **4 Action Points (AP)** per day choosing among 6 strategic civic actions (`BUILD`, `TRADE`, `SAVE`, `HELP`, `INNOVATE`, `RESTOCK`) to lift 5 town health indicators (**Prosperity**, **Happiness**, **Supplies**, **Sustainability**, **Innovation**) while balancing cash reserves and supply crates. Every finished shift permanently upgrades collective buildings, advances the town's season (`Spring Sprouts` -> `Lantern Solstice`), unlocks achievements, updates daily/all-time/streak leaderboards, and generates a one-tap shareable summary card for the Reddit thread.

---

## How to Play (7 Screens)

1. **Home (`Morning Briefing`):** Inspect today's deterministic seed challenge, community objective threshold, and three morning dispatches (positive, neutral, challenging).
2. **Town (`Village Diorama`):** Explore the interactive 7-building isometric town (`Sunrise Bakery`, `Lantern Market`, `Terrace Garden`, `Solar Workshop`, `Co-op Credit Vault`, `Bright Idea Studio`, `Dawn Festival Plaza`) and weekly cooperative milestone.
3. **Play Today (`Daily Shift`):** Spend 4 AP across 6 actions with live hover indicator previews and synergy combos (`RESTOCK -> TRADE`, `INNOVATE -> HELP`, `SAVE -> BUILD`). Optionally ask Sunny for a server-generated tactical hint.
4. **Ledger (`MicroBiz PayFlow`):** Review today's decimal-safe integer-subunit vendor invoice, working capital ratio, liquidity health, and Sustainability Index (`/100`).
5. **Results:** Finalize your shift once per UTC day to claim deterministic Strategy + Cooperation + MicroBiz scores, advance collective buildings, and share a formatted summary card to the Reddit thread (`runAs: 'USER'`, explicit player confirmation required).
6. **Ranks (`Leaderboards`):** Compare Today's Stewards, All-Time Contributors, and Daily Streak Champions.
7. **Profile (`Steward Badges`):** Track streaks, rank promotion, and 8 unlockable community achievements.

---

## Daily Reset & Streak Mechanics

- **UTC Daily Rollover:** Driven by `00:00 UTC` cron (`/internal/scheduler/daily-reset` in `devvit.json`) and lazy UTC date-key checks. Each UTC day (`YYYY-MM-DD`) generates a deterministic challenge shared by all Redditors in the post.
- **One Shift Per Day:** Duplicate submissions on the same UTC date return `409 ALREADY_SUBMITTED_TODAY`.
- **Streak Rules:** Completing shifts on consecutive UTC days increments `currentStreak`; missing a day resets `currentStreak` to `1` on the next completed shift while preserving `bestStreak`.
- **Weekly Co-op Target:** Weekly progress resets on Monday (`00:00 UTC`), while persistent `townLevel` and `buildings` continue growing across seasons.

---

## Reddit Devvit Integration & Tech Stack

- **Client & build:** React 18 + TypeScript, built with Vite (`vite.devvit.config.ts`); the Devvit server uses `@devvit/web/server` (`createServer`, `getServerPort`, `reddit`, `redis`, `context`, `settings`) and is bundled as CommonJS with esbuild.
- **UI libraries:** Tailwind CSS v4 + Lucide icons.
- **Persistence:** Devvit Redis (`zen_town:town:<day>`, `zen_town:profile:<actorId>`, `zen_town:run:<day>:<actorId>`, `zen_town:lb:*`, `zen_town:share:<day>:<actorId>`) with atomic transaction guards in hosted mode and mutex-protected JSON storage for local Dr. T preview.
- **Reddit Permissions & Menu:** Moderator menu action **"New Zen Town Daily Post"** (`/internal/menu/create-daily-post`) and explicit player-confirmed comment sharing (`asUser: ["SUBMIT_COMMENT"]`, one share per UTC day).
- **Server-Side AI Enrichment (Optional):** Gemma 4 -> Gemini 4 Hydrogen -> deterministic advisor (`generativelanguage.googleapis.com` allowlisted in `devvit.json`, secret stored via `npx devvit settings set geminiApiKey`).

---

## Project Structure (`reddit-games/zen-town-rise-and-shine/`)

- `engine/` — Deterministic daily seed generator (`gameEngine.ts`), integer-subunit MicroBiz bridge (`microbizBridge.ts`), achievements & rank progression (`achievements.ts`), and shared types (`types.ts`).
- `server/` — Express router (`expressRouter.ts`), file-backed & Devvit Redis concurrency-safe stores (`storage.ts`), server-side AI narrative & advisor service (`aiService.ts`), and `@devvit/web/server` entrypoints (`devvitEntry.ts`, `devvitRuntimeEntry.ts`).
- `ui/` — Responsive 7-screen React UI (`ZenTownGame.tsx`), interactive isometric SVG town (`ZenTownDiorama.tsx`), and Web Audio feedback (`soundFx.ts`).
- `client/` — Standalone Devvit Interactive Post client bundle entrypoint (`index.html`, `index.css`, `main.tsx`).
- `assets/` — Visual artwork (`dawn-hero.jpg`, `mascot-sunny.jpg`, `crest-emblem.jpg`).
- `tests/` — Automated unit, concurrency, MicroBiz parity, Express API, and Devvit Redis/scheduler tests (`zenTown.test.ts`).

---

## Local Setup & Playtest

From the Dr. T repo root:
- Run tests: `npm run test:zentown`
- Type-check Devvit workspace: `npx tsc --noEmit -p reddit-games/zen-town-rise-and-shine/tsconfig.json`
- Launch Dr. T preview: `npm run dev` -> `http://localhost:3000/?tab=zen-town` or `http://localhost:3000/zen-town`

From `reddit-games/zen-town-rise-and-shine/`:
- Install dependencies: `npm install`
- Type-check: `npm run check`
- Run the Zen Town test suite: `npm run test:zentown`
- Build the Vite client and Devvit server bundle: `npm run build`
- Launch the local Vite client: `npm run dev`
- If login is needed in Codespaces: `npx devvit login --copy-paste`
- Verify the CLI and authenticated app: `npx devvit --version` (0.13.9+ required for uploads), `npx devvit whoami`, and `npx devvit list apps`; confirm the claimed slug and owner in the Developer Portal. `devvit view` may fail before the first stable version exists.
- Live playtest on an authorized test subreddit: `npm run playtest -- <your_test_subreddit>`
- Private upload after explicit approval: `npm run upload`. With no `dev.subreddit` configured, the CLI automatically creates a default playtest subreddit and installs the app; approve those side effects as well.

See `DEPLOYMENT.md` for full upload, secret setup, and test subreddit steps.
