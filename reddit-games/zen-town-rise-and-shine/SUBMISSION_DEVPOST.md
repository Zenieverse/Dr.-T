# Devpost Submission Draft — Zen Town: Rise and Shine

- **Project Title:** Zen Town: Rise and Shine
- **Tagline:** Build together. Rise together. Make every day count.
- **Competition:** Reddit Game of the Day 2026 (Nov 11 – Dec 8, 2026)
- **Track:** Best Daily Game
- **Developer:** Zenieverse × Dr. T
- **Canonical Devvit App Slug:** `zen-town-rise-shine`

---

## Submission Links (Status Disclosed Honestly)

- **GitHub Source Folder (`feat/zen-town-reddit-game`):**
  `https://github.com/Zenieverse/Dr.-T/tree/feat/zen-town-reddit-game/reddit-games/zen-town-rise-and-shine`
  *(Verified present at commit `40246a7`.)*
- **Devvit App Page (Canonical Slug URL):**
  `https://developers.reddit.com/apps/zen-town-rise-shine`
  *(Canonical Devvit slug; developer portal listing, release state, and judge visibility require manual browser verification.)*
- **Earlier Reddit Test Post (Dec 2, commit `40246a7`):**
  `https://www.reddit.com/r/zen_town_rise_shi_dev/comments/1yajdtb/zen_town_rise_and_shine_20261202_festival_plaza/`
  *(Earlier test post on `r/zen_town_rise_shi_dev` from pre-hardening commit `40246a7`. Current frozen candidate `1.0.1-hardened-20261206` has standalone verification only—`LOCAL STANDALONE READY — DEVVIT VERIFICATION PENDING`—and has not yet been built, deployed, or playtested with the `@devvit/web` SDK.)*
- **Recorded Gameplay Demo Video:**
  `https://youtu.be/EcG4NIuHniQ?si=VIsj3ZZscnZXle_e`
  *(Existing recorded demo documentation; YouTube oEmbed resolves title `"1 December 2026"` by `"Zen Zen"`, while `<60s` duration and public/unlisted visibility require manual verification.)*

### Judge & Browser Access Status (Disclosed Honestly)

- **Current Frozen Candidate (`1.0.1-hardened-20261206`):** Verified standalone only in AI Studio (`17/17` tests against local/mock stores, root TypeScript lint, standalone host build). Genuine `@devvit/web` build, cross-container Redis verification, live `1.0.1-hardened-20261206` Devvit playtest, and physical iPad Safari QA remain **pending** in an external SDK-enabled Devvit environment.
- **Earlier Dec 2 Post Observation (`40246a7`, Safari signed-in):** Reported playable inside the earlier post before the `1.0.1-hardened-20261206` hardening pass.
- **Safari & Chrome (logged-out on earlier post):** Blocked by Reddit interstitial: `"Unreviewed Content — This community has not been reviewed and might contain content inappropriate for certain viewers. View in the Reddit app to continue."`
- **Confirmed Cause:** Automated Reddit platform safety/activity-threshold gate for newly created or low-activity subreddits (and/or private/new `u/devvit-dev-bot` `_dev` playtest subreddit behavior), rather than an error in the Zen Town game build.
- **Remedy & Judge Accessibility:** **Not yet verified** (`PENDING`) — awaiting SDK-enabled Devvit verification of `1.0.1-hardened-20261206`, `r/zen_town_rise_shi_dev` Mod Tools clearance (`Community Type = Public`, `Mature (18+) = Off`, `<200` members), or installation on a cleared `<200`-member public test subreddit.

---

## Inspiration

We wanted a daily Reddit game that captures the quiet satisfaction of opening a neighborhood bakery at sunrise—where one player's 2-minute morning shift measurably helps everyone else in the subreddit. **Zen Town: Rise and Shine** combines bite-sized daily puzzle tension (4 Action Points, 3 dynamic events, synergy combos) with practical small-business cash-flow stewardship modeled on **Dr. T MicroBiz PayFlow**.

## What It Does

- **Deterministic UTC Daily Seed:** Every member of the community faces the same shared morning challenge, vendor invoice, and three event dispatches (`positive`, `neutral`, `challenging`) each UTC day (`YYYY-MM-DD`), making route comparisons meaningful inside post comments.
- **Six Strategic Player Actions (`4 AP` / day):**
  - `BUILD` (`2 AP`) — Expand a shared market stall or solar awning (`-24 ZC`, `-3` crates; boosts Prosperity `+9`, Happiness `+6`, Innovation `+7`, Sustainability `+4`, Supplies `-2`).
  - `TRADE` (`1 AP`) — Convert surplus crates into morning revenue (`+18 ZC`, `-3` crates; boosts Prosperity `+7`, Happiness `+3`, Innovation `+2`, Sustainability `+1`, Supplies `-4`).
  - `SAVE` (`1 AP`) — Strengthen the rainy-day cash buffer (`+12 ZC`; boosts Sustainability `+5`, Prosperity `+4`, Happiness `+2`, Innovation `+1`).
  - `HELP` (`1 AP`) — Lend a hand at Sunrise Bakery or Terrace Garden (`-8 ZC`, `-1` crate; boosts Happiness `+10`, Sustainability `+5`, Prosperity `+3`, Innovation `+2`, Supplies `+1`).
  - `INNOVATE` (`2 AP`) — Introduce solar refrigeration and zero-waste craft upgrades (`-18 ZC`, `+1` crate; boosts Innovation `+12`, Sustainability `+8`, Prosperity `+5`, Happiness `+4`, Supplies `+3`).
  - `RESTOCK` (`1 AP`) — Replenish flour, harvest baskets, and craft kits (`-14 ZC`, `+6` crates; boosts Supplies `+11`, Happiness `+4`, Sustainability `+2`, Prosperity `-1`).
- **Five Town Indicators & Balance:** Every action updates **Prosperity**, **Happiness**, **Supplies**, **Sustainability**, and **Innovation** (`0–100`), with live hover/focus previews, daily focus matches, and deterministic chain synergies (`RESTOCK -> TRADE`, `INNOVATE -> HELP`, `SAVE -> BUILD`).
- **Shared Cooperative Progression:** Finishing a shift updates collective town indicators, advances the 7 village buildings (`Sunrise Bakery`, `Lantern Market`, `Terrace Garden`, `Solar Workshop`, `Co-op Credit Vault`, `Bright Idea Studio`, `Dawn Festival Plaza`) from Level 1 to Level 4, advances collective Town XP and seasons (`Spring Sprouts` through `Lantern Solstice`), tracks UTC daily streaks and 8 achievements, and updates Daily, All-Time, and Streak leaderboards.
- **MicroBiz Cash-Flow Integration:** Each day includes a synthetic vendor invoice evaluated using integer-subunit arithmetic (preventing floating-point drift), reporting working capital ratio, liquidity status, and a `/100` Sustainability Index.
- **Player-Confirmed Thread Summary Card:** After finalizing a shift (`409` duplicate-submission protection per UTC day), players can copy their summary or explicitly confirm posting it as a Reddit comment (`asUser: ["SUBMIT_COMMENT"]`, locked to one share per shift).
- **Implemented vs. Optional Features:** Core gameplay, deterministic seeds, MicroBiz arithmetic, leaderboards, achievements, and Redis persistence run with zero external AI calls. Server-side narrative flavor and tactical advice in `Sunny's Hint` (`gemma-4-26b-a4b-it` -> `gemini-4-hydrogen`) are strictly optional enhancements and never alter scoring, leaderboards, or game outcomes when no `geminiApiKey` secret is configured.

## How We Built It

- **Client UI:** React 18, TypeScript, Tailwind CSS v4, Lucide icons, Vite (`vite.devvit.config.ts`), a custom interactive isometric SVG village diorama (`ZenTownDiorama.tsx`), and lightweight Web Audio cues (`soundFx.ts`).
- **Deterministic Game Engine (`engine/gameEngine.ts`):** FNV-1a + Mulberry32 PRNG keyed on UTC `YYYY-MM-DD`, paired with strict server-authoritative action, cash, crate, and AP validation.
- **Devvit Server & Persistence:** Express v5 router (`server/expressRouter.ts`) bundled as CommonJS (`dist/server/index.cjs`) for `@devvit/web/server` (`createServer`, `getServerPort`, `reddit`, `redis`, `context`, `settings`), featuring single-isolate per-actor FIFO mutation queuing (`runSerializedForActor`), process-local serialization in `DevvitRedisZenTownStore.runSerialized()`, and mutex-locked `FileBackedZenTownStore` for standalone mode, plus a `00:00 UTC` daily reset cron (`/internal/scheduler/daily-reset`) and moderator menu action (`/internal/menu/create-daily-post`).

## Challenges We Ran Into

- **Concurrent Community State:** Protecting shared daily town increments and per-day submission locks with process-local FIFO queues (`FileBackedZenTownStore` and single-isolate `runSerializedForActor` / `DevvitRedisZenTownStore.runSerialized()`), while leaving cross-container Devvit Redis atomicity pending `@devvit/web/server` SDK primitive verification in an external SDK-enabled environment.
- **Devvit WebView Proxy & Secret Constraints:** Handling Reddit/Devvit proxy `Origin` headers safely on API routes and reading server-side Gemini secrets asynchronously through `@devvit/web` app settings rather than client environment variables.
- **Dual-Mode Asset & CSS Bundling:** Ensuring Vite emits self-contained relative `./assets/*` styles (with Tailwind v4 `@source` directives across `../ui` and `../engine`) and relative `./*.jpg` imagery inside Reddit Interactive Post iframes while preserving Dr. T host compatibility.

## Accomplishments We're Proud Of

- Zero-dependency, decimal-exact MicroBiz cash-flow math (`engine/microbizBridge.ts`) running identically inside both Devvit and Dr. T.
- A readable, responsive 7-screen daily loop (`Home`, `Town`, `Play Today`, `Ledger`, `Results`, `Ranks`, `Profile`) launching from a single primary Home action (`Play Today’s Shift` / `View Today’s Outcome`), accessible progress indicators, first-time walkthrough guidance, and one-tap summary sharing.
- Clean separation inside `reddit-games/zen-town-rise-and-shine/` with zero disruption to existing Dr. T modules.

## What We Learned

- Keeping deterministic rules, validation, and scoring strictly on the server—with optional AI restricted to non-scoring narrative flavor—makes daily community competition fair and resilient even with no API key configured.
- Designing 4-AP shifts around resource replenishment, trade turnover, and sustainability trade-offs gives casual 2-minute daily runs genuine strategic depth.

## What's Next

- Expand seasonal town milestones, weekly cooperative quests, and themed MicroBiz invoice scenarios after judging completes.
- Pursue public Devvit catalog review only after the hackathon judging period ends, following Reddit's guidance to keep entries private/test-ready during evaluation.

## Built With

`reddit-devvit` · `typescript` · `react` · `vite` · `tailwindcss` · `express` · `redis` · `node.js` · `google-gemini`

---

## Pre-Existing Code & Competition-Period Development Disclosure

- **Pre-Existing Platform Code:** **Zen Town: Rise and Shine** is hosted inside the **Zenieverse/Dr.-T** repository, whose core healthcare, navigation, and **MicroBiz PayFlow** (`src/services/payflowMath.ts`) modules predate this competition.
- **Competition-Period Work (Nov 30 – Dec 6, 2026, within the Nov 11 – Dec 8, 2026 window):** All files in `reddit-games/zen-town-rise-and-shine/` and `public/zen-town/`—including the deterministic daily game engine, MicroBiz arithmetic port, 7-screen React UI, interactive isometric diorama, Devvit Redis adapter, scheduler/menu server handlers, concurrency hardening, and automated test suite—were built during the competition period (`ee842f4`..`40246a7` and frozen candidate `1.0.1-hardened-20261206`).

---

## Judge Instructions (Copy-Ready for the Reddit Test Post)

> **Welcome to Zen Town: Rise and Shine** (`2–4 minutes` per daily shift)  
> 1. **What to do:** Sign in to Reddit and tap **Play Today’s Shift (4 AP)** on the morning briefing to open today’s shared daily scenario.  
> 2. **Objective:** Spend your **4 Action Points** across six civic actions (`BUILD`, `TRADE`, `SAVE`, `HELP`, `INNOVATE`, `RESTOCK`) while managing Zen Coins and supply crates to reach today’s highlighted indicator goal (visible at the top of **Play Today**).  
> 3. **How to finish:** Once you have taken at least one action (and when remaining AP reaches `0`), tap **Finish Shift & See Outcome**.  
> 4. **After completion:** Inspect your Strategy / Cooperation / MicroBiz breakdown, `+25 XP` building upgrades, unlocked badges, and shared town lift on **Results**, **Town**, **Ranks**, and **Profile**. You may optionally copy your summary card or explicitly tap **Post to Reddit** once per day; tomorrow at `00:00 UTC`, a new challenge arrives to continue your streak.

---

## Pre-Submission Verification Checklist

- [x] Dedicated Devvit Interactive Post configuration (`devvit.json`, `post.dir`, `server.entry`, scheduler daily reset, moderator menu action)
- [x] Standalone verification of `1.0.1-hardened-20261206` (`17/17` tests, root lint, standalone host build, frozen ZIP checksum) — **`LOCAL STANDALONE READY — DEVVIT VERIFICATION PENDING`**
- [ ] Run `@devvit/web` SDK type-check, `npm run build` (`dist/client/`, `dist/server/index.cjs`), and cross-container Redis atomicity verification in a SDK-enabled environment
- [ ] Run authorized live `devvit playtest` of `1.0.1-hardened-20261206` and physical iPad Safari + Reddit WebView QA (superseding the earlier `40246a7` test post)
- [ ] Confirm `https://developers.reddit.com/apps/zen-town-rise-shine` displays the intended app listing and test version
- [ ] Resolve logged-out `"Unreviewed Content"` judge access blocker on `r/zen_town_rise_shi_dev` / post `1yajdtb` (verify `Public`, `18+ Off`, `<200` members in Mod Tools; check `dr-admin-approve` or an established `<200`-member public subreddit; retest logged-out Safari & Chrome) — **judge accessibility not yet verified**
- [ ] Record/verify a qualifying **`< 60s`** Devvit runtime video on the intended device/platform (and do **not** submit any longer standalone walkthrough as a qualifying Reddit runtime video)
- [ ] Submit final form & screenshots on Devpost before **December 8, 2026 (6:00 PM PST)**
