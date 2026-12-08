# Zen Town: Rise and Shine — Demo Narration Script (3–5 Minutes)

- **Target Runtime:** ~3 minutes 45 seconds – 4 minutes 30 seconds
- **Environment Shown:** Verified standalone Dr. T host build (`http://localhost:3000/zen-town`), frozen candidate `1.0.1-hardened-20261206`
- **Important Disclosure:** This walkthrough demonstrates the standalone web runtime verified in AI Studio (`17/17` tests passing). It does **not** depict real Reddit Devvit SDK compilation, multi-container Redis testing, or live Reddit WebView playtesting, all of which remain pending in an external SDK-enabled Devvit environment.

---

## Segment 1 — Introduction to Zen Town (`0:00 – 0:30`)

**On screen:** Open `http://localhost:3000/zen-town` on the **Home** tab showing the top resource bar (`AP 4/4`, Zen Coins, supply crates, mute toggle) and the hero sunrise banner.

**Narration:**
> "Welcome to **Zen Town: Rise and Shine**—a cooperative daily miniature-town strategy game built in TypeScript and React, designed around the tagline *Build together, rise together, make every day count.*
> Every UTC day generates one shared deterministic scenario for the entire community. In about two to five minutes, you manage limited Action Points, working cash, and supply crates, then contribute your shift score directly into a shared neighborhood town."

---

## Segment 2 — Home Screen & Daily Objective (`0:30 – 1:05`)

**On screen:** Scroll smoothly through **Home**: point out the morning hero banner, the single primary CTA button (**Play Today’s Shift (4 AP)**), the five community indicators (`Prosperity`, `Happiness`, `Supplies`, `Sustainability`, `Innovation`), expandable **How to Play**, Sunny’s welcome card, **Today’s Morning Dispatches**, and the collective progress strip at the bottom.

**Narration:**
> "On the Home screen, today’s briefing lays out the exact UTC challenge, target threshold, and three morning dispatches—always one positive, one neutral, and one challenging event—that shape our starting resources.
> Below the hero banner, the five indicators explain what a balanced town needs, and players can expand *How to Play* to inspect all six actions before spending a point.
> Notice there’s one clear primary call to action on Home: **Play Today’s Shift** with our 4 Action Points."

---

## Segment 3 — Starting Today’s Shift (`1:05 – 1:35`)

**On screen:** Click **Play Today’s Shift (4 AP)** to transition to the **Play Today** tab. Briefly highlight the challenge objective tracker (`Progress: current / target`), the optional `First-time walkthrough`, and **Sunny’s Hint**.

**Narration:**
> "Clicking **Play Today’s Shift** takes us straight into today’s shift with 4 Action Points, today’s starting Zen Coins, and supply crates.
> Each action card displays its AP cost, cash and crate delta, target town building, and base indicator effects. Let’s also tap **Sunny’s Hint** to see our tactical advisor’s recommendation—backed by deterministic fallback logic when no external AI key is active, and never altering scoring."

---

## Segment 4 — Performing Meaningful Actions (`1:35 – 2:25`)

**On screen:** Hover over `RESTOCK` or `BUILD` so the live delta preview (`+` / `-`) appears on **Your Shift Indicators** on the right. Execute a real multi-step sequence across the `4 AP` budget (for example, `RESTOCK` (`1 AP`), followed by `TRADE` (`1 AP`) to trigger the `Supply-to-Market` synergy, plus `BUILD` (`2 AP`) or `HELP` + `SAVE` depending on cash/crates). Point out cards disabling automatically with clear reasons (`Needs 2 AP`, `Needs 24 ZC`, `Needs 3 crates`) as resources change.

**Narration:**
> "Hovering any card previews its indicator impact live on the gauges. Let’s start with **RESTOCK** (`1 AP`, `-14 ZC`) to bring in `+6` crates and lift Supplies. Every click is validated by the Express backend in real time—never just client state—and logged in **Today’s Shift Log** alongside its target building.
> Next, choosing **TRADE** (`1 AP`, `-3` crates) converts stocked goods into `+18 ZC` and triggers a deterministic **Supply-to-Market** synergy bonus.
> Notice how action cards automatically lock with explicit AP, cash, or crate reasons if we run short—no guesswork. With our remaining 2 AP, let’s invest in **BUILD** (or **SAVE** + **HELP**) to push today’s goal forward until all 4 AP are spent."

---

## Segment 5 — Resource Spending, Town Diorama & Ledger (`2:25 – 3:10`)

**On screen:** Open the **Town** tab, click one or two buildings (such as **Lantern Market** or **Terrace Garden**) in the interactive SVG diorama to inspect steward info and level/XP, then open the **Ledger** tab to show the **MicroBiz PayFlow Bridge** daily vendor invoice.

**Narration:**
> "Before finalizing, let’s check the **Town** tab—our interactive seven-building isometric diorama. Actions we just took highlight the specific shops we improved, like **Terrace Garden** and **Lantern Market**.
> Next, on the **Ledger** tab, today’s synthetic vendor invoice shows decimal-exact MicroBiz arithmetic using integer subunits—calculating co-op discounts, civic tax, net cash flow, working-capital ratio, and a Sustainability Index."

---

## Segment 6 — Completing the Shift & Seeing the Outcome (`3:10 – 3:55`)

**On screen:** Return to **Play Today**, point out the zero-AP banner (`All Action Points spent — ready to see today’s outcome`), click **Finish Shift & See Outcome**, and review **Results** (score breakdown, objective badge, Resources Earned & Spent, `+25 XP` touched vs `+5 XP` untouched buildings, Newly Unlocked Achievements, and the **Share Daily Summary Card**).

**Narration:**
> "At `0` AP, the banner prompts us directly to **Finish Shift & See Outcome**. Clicking it finalizes our run on the server, blocks duplicate daily submissions (`409`), and opens **Results**.
> Here we see our full breakdown—Strategy, Cooperation, and MicroBiz Bonus—alongside exact opening-to-closing cash and crate changes. The buildings we directly worked on earn **`+25 XP`**, while every other building in town still advances **`+5 XP`**.
> On the right, **Share Daily Summary Card** lets players copy a formatted recap; when deployed inside Reddit Devvit, **Post to Reddit** requires explicit player confirmation and locks after one share per shift. In this standalone host preview only, **New Guest Run** also lets testers start a fresh server-issued session without affecting completed runs."

---

## Segment 7 — Next Daily Visit & Collaborative Town Concept (`3:55 – 4:25`)

**On screen:** Click briefly through **Ranks** (`Today`, `All Time`, `Streaks`) and **Profile** (`Steward Achievements`), then return to **Home** showing **View Today’s Outcome**.

**Narration:**
> "Switching to **Ranks** and **Profile** shows today’s server-scored leaderboard, all-time totals, streaks, rank titles, and eight Steward Badges.
> Returning to **Home**, the primary button now reads **View Today’s Outcome**—today’s shift is safely recorded. Tomorrow at `00:00 UTC`, a fresh deterministic seed, new dispatches, and a new invoice arrive so neighbors can return, maintain streaks, and keep leveling Zen Town together.
> Again, this capture demonstrates the verified standalone build; genuine Devvit SDK compilation, cross-container Redis checks, live Reddit playtesting, and iPad Safari QA remain queued as the next release gates in an external SDK-enabled Devvit environment."
