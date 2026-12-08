# Zen Town: Rise and Shine — Judge-Facing Product Brief

- **Display Name:** Zen Town: Rise and Shine
- **Tagline:** Build together. Rise together. Make every day count.
- **Devvit App Slug:** `zen-town-rise-shine`
- **Repository / Branch / Folder:** `Zenieverse/Dr.-T` · `feat/zen-town-reddit-game` · `reddit-games/zen-town-rise-and-shine/`
- **Developer:** Zenieverse × Dr. T
- **Frozen Candidate:** `1.0.1-hardened-20261206`
- **Canonical Archive:** `public/ZEN_TOWN_GAMEPLAY_SOURCE_PACKAGE.zip` (`2,796,983` bytes · SHA-256 `8cbb195b93dab60a0a052bdc3ed8c0d2aedcf988d992d6b4362ab30a130185f0`)
- **Current Release Status:** **`LOCAL STANDALONE READY — DEVVIT VERIFICATION PENDING`**

---

## 1. Product Summary & Target Player

**Zen Town: Rise and Shine** is a cooperative daily miniature-town strategy game built in TypeScript and React for a shared community thread. Each UTC day generates a deterministic morning scenario—complete with a daily focus indicator, three neighborhood dispatches, and a decimal-exact small-business vendor invoice—so every player starts from the same puzzle seed and contributes toward one shared town.

**Target player:** Casual daily puzzle/strategy players and Reddit community members looking for a 2–5 minute daily turn with meaningful resource trade-offs, approachable small-business cash-flow logic, and visible cooperative progression.

---

## 2. Daily Shift Gameplay Loop

The interface spans seven screens (`Home`, `Town`, `Play Today`, `Ledger`, `Results`, `Ranks`, and `Profile`) organized around a concise daily loop:

1. **Home / Morning Briefing:** Review today’s deterministic UTC challenge title, target objective, Sunny’s morning greeting, three event dispatches (`positive`, `neutral`, `challenging`), the five community indicators, and an expandable `How to Play` summary of the six actions. Launch from a single primary Home action: **`Play Today’s Shift (4 AP)`** while a shift is open, or **`View Today’s Outcome`** once today’s shift is complete.
2. **Play Today:** Spend **4 Action Points (AP)** across six civic actions (`BUILD`, `TRADE`, `SAVE`, `HELP`, `INNOVATE`, `RESTOCK`). Hovering or focusing any action previews indicator deltas directly on the five progress bars; selecting an action validates rules on the server and logs the step and building improvement. Optionally consult **Sunny’s Hint** for tactical guidance.
3. **Town & Ledger:** Inspect the interactive 7-building isometric SVG diorama (**Town**) and review today’s synthetic vendor invoice plus real-time cash and supply metrics (**Ledger**).
4. **Finish Shift & Results:** Once at least one action is taken—highlighted by an explicit status banner when remaining AP reaches `0`—click **Finish Shift & See Outcome**. The server validates completion (`409 ALREADY_SUBMITTED_TODAY` prevents duplicate daily runs), updates personal profile/leaderboards and the collective town, and displays score breakdown, building XP gains, achievements, and the daily summary card.

---

## 3. Core Mechanics: AP, Cash, Crates, Buildings, XP & Progression

- **Starting Daily State:** Deterministic UTC seed (`zen-town:zt-2026.1:YYYY-MM-DD`, FNV-1a + Mulberry32 PRNG) selects one of five challenge themes (starting `58–72 ZC` plus `-3..+3 ZC` deterministic jitter, and `11–15` supply crates) and one positive, one neutral, and one challenging event. Passive event modifiers adjust starting indicators, cash (floor `10 ZC`), and crates (floor `2`).
- **Six Strategic Actions (`4 AP` per shift):**
  - `BUILD` (`2 AP`, `-24 ZC`, `-3` crates → Prosperity `+9`, Happiness `+6`, Supplies `-2`, Sustainability `+4`, Innovation `+7`; targets `Dawn Festival Plaza`).
  - `TRADE` (`1 AP`, `+18 ZC`, `-3` crates → Prosperity `+7`, Happiness `+3`, Supplies `-4`, Sustainability `+1`, Innovation `+2`; targets `Lantern Market`).
  - `SAVE` (`1 AP`, `+12 ZC`, `0` crates → Prosperity `+4`, Happiness `+2`, Supplies `0`, Sustainability `+5`, Innovation `+1`; targets `Co-op Credit Vault`).
  - `HELP` (`1 AP`, `-8 ZC`, `-1` crate → Prosperity `+3`, Happiness `+10`, Supplies `+1`, Sustainability `+5`, Innovation `+2`; targets `Sunrise Bakery`).
  - `INNOVATE` (`2 AP`, `-18 ZC`, `+1` crate → Prosperity `+5`, Happiness `+4`, Supplies `+3`, Sustainability `+8`, Innovation `+12`; targets `Bright Idea Studio`, with `Solar Workshop` also supporting `INNOVATE`).
  - `RESTOCK` (`1 AP`, `-14 ZC`, `+6` crates → Prosperity `-1`, Happiness `+4`, Supplies `+11`, Sustainability `+2`, Innovation `0`; targets `Terrace Garden`).
- **Synergy Chains:**
  - Executing the day’s favored action (`challenge.favoredAction`) grants `+4` to today’s target metric.
  - `RESTOCK → TRADE` adds `Prosperity +3`, `Happiness +2`.
  - `INNOVATE → HELP` adds `Sustainability +3`, `Happiness +3`.
  - `SAVE → BUILD` adds `Prosperity +3`, `Innovation +2`.
- **Town & Building Progression:**
  - `totalTownXp` increases by `round(contributionScore / 4)`; `townLevel = 1 + floor(totalTownXp / 220)`, advancing town seasons (`Spring Sprouts`, `Summer Bloom`, `Golden Harvest`, `Lantern Solstice`).
  - All seven buildings gain XP on every completed shift: **`+25 XP`** for buildings touched by your actions and **`+5 XP`** for all other buildings. Building levels scale from `Lv.1` to `Lv.4` (`min(4, 1 + floor(xp / 100))`), with condition status (`Thriving`, `Steady`, or `Needs Care`) derived from shared indicators.
  - Collective town indicators shift gently per participant (`+1` to `+3` on net positive pillars, `-2` to `0` on negative), and `weeklyProgressPoints` advances toward the weekly community milestone (`1200` points default goal).

---

## 4. Daily Objective, Completion & MicroBiz PayFlow Ledger

- **Daily Objective:** Every UTC day defines a target indicator and threshold (`e.g., Supplies 60+`, `Prosperity 62+`, `Innovation 58+`, `Happiness 62+`, or `Sustainability 64+`). Reaching or exceeding that threshold earns the `+45` objective bonus (`+10` otherwise) and unlocks `Morning Objective Met`.
- **Deterministic Score Breakdown:** `contributionScore` = **Strategy** (indicator average, action variety, synergy count, objective bonus) + **Cooperation** (`HELP`/`BUILD`/`SAVE` count and high-happiness/sustainability bonuses) + **MicroBiz Bonus** (net cash-flow check, working-capital ratio `>= 1.2x`, and Sustainability Index).
- **Exact Invoice Arithmetic (`engine/microbizBridge.ts`):** Vendor line items, discounts, civic tax, net cash flow, and working-capital ratio use integer-subunit (cent) math matching Dr. T’s `src/services/payflowMath.ts` with zero floating-point drift.
- **Completion & Sharing:** Completing a shift writes an immutable `COMPLETED` daily record (`409 ALREADY_SUBMITTED_TODAY` on repeat attempt). In **Results**, players can copy a formatted Markdown summary or, inside Devvit, trigger **Post to Reddit** (`confirmedByPlayer: true`, limited to one share per shift). In standalone Dr. T mode only, **`New Guest Run`** lets testers start a fresh server-issued guest session without overwriting completed runs.

---

## 5. Collaborative & Replayable Design

- **Shared Seed, Fair Comparison:** Because every participant faces the exact same scenario, dispatches, and invoice on a given UTC date, route comparisons on **Ranks** (`Today`, `All Time`, `Streaks`) and thread summary cards are directly comparable.
- **Cooperative Lift:** Individual shifts feed one shared community town (indicators, collective treasury balance, 7 building levels, weekly goal percentage, and recent contributors).
- **Return Loops:** Consecutive UTC daily completions build streaks (`Three-Morning Sun` at 3 days, `Weekly Pillar of Zen Town` at 7 days), unlock `8` Steward Achievements, and promote players across `5` titles (`Dawn Apprentice` up to `Grand Town Architect`).

---

## 6. High-Level Technical Architecture

- **Engine (`engine/`):** Zero-UI TypeScript rules (`gameEngine.ts`, `microbizBridge.ts`, `achievements.ts`, `types.ts`) shared identically between standalone Dr. T and Reddit Devvit runtimes.
- **Server (`server/`):** Express v5 router (`expressRouter.ts`) validating all actions and completions server-side, paired with:
  - `FileBackedZenTownStore` + HMAC-SHA256 guest sessions (`drt_host` standalone mode).
  - `DevvitRedisZenTownStore` (`zt:town`, `zt:runs:<dayKey>`, `zt:profiles`, `zt:lb:*`) + Reddit context identity (`reddit_devvit` mode via `devvitEntry.ts` & `devvitRuntimeEntry.ts`).
  - Optional server-only `@google/genai` narrative/hint helper (`aiService.ts`) that falls back cleanly to deterministic tips and never influences scoring.
- **UI (`ui/` & `client/`):** Responsive 7-screen React 18 interface (`ZenTownGame.tsx`), interactive SVG village diorama (`ZenTownDiorama.tsx`), optional Web Audio cues (`soundFx.ts`), and Devvit WebView inline/expanded launcher support (`client/main.tsx`).

---

## 7. Verification Scope: Verified Standalone vs. Unverified Devvit

### Verified in AI Studio (`1.0.1-hardened-20261206`)
- **Automated Tests (`npm run test:zentown`):** `17/17` assertions passing covering deterministic seeds, MicroBiz PayFlow parity, resource recovery (`SAVE` / `RESTOCK` / `TRADE`), all 7 building targets, `20`-player concurrency on collective town state, persistence reload, streaks/Monday weekly reset, Express HTTP endpoints, mock Devvit Redis + auth boundaries (`401`/`403` logged-out rejection), single-isolate per-actor FIFO mutation queuing (`runSerializedForActor`), sanitized `500` errors, one-time `saveDailyRun` retry after `submitComment`, and UI wording/guard invariants.
- **Checks & Archive:** TypeScript `check` (against ambient `server/devvit.d.ts`), root `npm run lint`, standalone host `build:dev`, and frozen archive integrity (`0` manifest mismatches, SHA-256 `8cbb195b93dab60a0a052bdc3ed8c0d2aedcf988d992d6b4362ab30a130185f0`).

### Unverified Outside AI Studio (Pending External Devvit SDK & Reddit Verification)
- **Real `@devvit/web` SDK Compilation:** AI Studio lacks `node_modules/@devvit`; `build:client` and `build:server` (`dist/client/`, `dist/server/index.cjs`) and type-checking against real `@devvit/web/client` & `@devvit/web/server` definitions remain pending in an external SDK-enabled Devvit environment.
- **Cross-Container Redis Atomicity:** Current mutex serialization (`runSerializedForActor`, `DevvitRedisZenTownStore.runSerialized()`) is process-local only; multi-container Redis safety and atomic primitive inspection (`watch`/`multi`/`exec`, conditional `set`, `hIncrBy`) are unverified.
- **`share-reddit` Partial-Failure Window:** No distributed two-phase commit binds `reddit.submitComment` and `store.saveDailyRun`; if both Redis persistence attempts fail after a comment posts, a full reload will see `redditCommentId === null` and permit a duplicate share on retry.
- **Real Reddit & Hardware QA:** Live `1.0.1-hardened-20261206` `devvit playtest` (inline `default` -> expanded `game` entrypoint transitions, `Close` button, scheduler/menu execution, actual `submitComment` sharing, cleared judge subreddit access) and physical iPad Safari / mobile Reddit WebView testing remain pending.

---

## 8. Concise Standalone Demonstration Sequence

> Note: Until external SDK builds and live Reddit playtesting complete, run live judge demonstrations on the **verified standalone Dr. T host** (`http://localhost:3000/zen-town`) and disclose that Reddit-hosted runtime checks are pending.

1. Open **Home** (`http://localhost:3000/zen-town`) and show today’s UTC challenge title, objective, 3 morning dispatches, 5 indicators, and single **`Play Today’s Shift (4 AP)`** CTA.
2. Click **Play Today’s Shift (4 AP)** to enter **Play Today**, hover an action card to show live indicator previews, and optionally click **Sunny’s Hint**.
3. Execute a valid synergy sequence (for example, `RESTOCK` -> `TRADE` -> `HELP` or `SAVE` -> `BUILD`, depending on today’s starting cash/crates and 4 AP budget) and show remaining AP reaching `0`.
4. Open **Town** to click a targeted building in the isometric diorama and **Ledger** to show the exact vendor invoice calculations.
5. Return to **Play Today** (or use the `0-AP` completion banner), click **Finish Shift & See Outcome**, and inspect **Results** (Strategy / Cooperation / MicroBiz breakdown, `+25 XP` vs `+5 XP` building gains, unlocked achievements, and formatted share card).
6. Open **Ranks** and **Profile** to show leaderboard updates, streaks, and `8` Steward Badges (optionally demonstrating standalone-only **New Guest Run** on a test session).
