# Devpost Submission Draft — Zen Town: Rise and Shine

**Competition:** Reddit Game of the Day 2026 (Nov 11 – Dec 8, 2026)  
**Primary Track:** Best Daily Game  
**Developer:** Zenieverse × Dr. T  

---

## Inspiration

We wanted a daily Reddit game that captures the quiet satisfaction of opening a neighborhood bakery at sunrise—where one player's 2-minute morning shift measurably helps everyone else in the subreddit. **Zen Town: Rise and Shine** combines bite-sized daily puzzle tension (4 Action Points, 3 dynamic events, synergy combos) with practical small-business cash-flow stewardship adapted from Dr. T's **MicroBiz PayFlow** system.

## What It Does

- **Deterministic UTC Daily Seed:** Every subreddit member faces the exact same morning crisis, vendor invoice, and 3 event dispatches each UTC day (`YYYY-MM-DD`), making strategy comparisons and thread discussions genuinely meaningful.
- **6 Strategic Actions & Synergy Combos:** Players spend 4 AP across `BUILD`, `TRADE`, `SAVE`, `HELP`, `INNOVATE`, and `RESTOCK`. Sequencing complementary actions (such as `RESTOCK -> TRADE` or `SAVE -> BUILD`) unlocks deterministic synergy bonuses.
- **Shared Cooperative Town Evolution:** Completing a shift updates the collective town indicators, advances the 7 village buildings from Level 1 to Level 4, progresses the weekly community milestone, and shifts seasonal aesthetics (`Spring Sprouts` through `Lantern Solstice`).
- **MicroBiz PayFlow Cash-Flow Bridge:** Every day includes a real synthetic vendor invoice computed with integer-subunit arithmetic (zero floating-point drift), evaluating working capital ratio, liquidity health, and a `/100` Sustainability Index.
- **One-Tap Reddit Summary Card:** After finalizing a shift, players can post their formatted route and score card directly as a comment on the Interactive Post (with explicit player click confirmation) or copy it with one tap.

## How We Built It

- **Client:** React 18, TypeScript, Tailwind CSS, custom interactive isometric SVG village diorama (`ZenTownDiorama.tsx`), and lightweight Web Audio API sound cues.
- **Game Engine:** Pure deterministic TypeScript engine (`engine/gameEngine.ts`) using FNV-1a + Mulberry32 PRNG and server-authoritative rule validation.
- **Backend & Devvit Integration:** Express v5 API router backed by a concurrency-safe serialized `DevvitRedisZenTownStore` inside Reddit Devvit Interactive Posts (`@devvit/web/server`) and a mutex-locked `FileBackedZenTownStore` inside the Dr. T host workspace.
- **AI Enhancement (Non-Scoring):** Optional server-side `@google/genai` narrative flavor and Sunny strategic advisor (`gemma-4-26b-a4b-it` -> `gemini-4-hydrogen` -> deterministic fallback). AI never modifies scores, leaderboards, or game rules.

## MicroBiz Attribution

Financial precision and invoice sustainability logic in `engine/microbizBridge.ts` is directly modeled on **Dr. T MicroBiz PayFlow** (`src/services/payflowMath.ts`), preserving identical integer-subunit rounding and invoice tax/discount math without introducing external bundle dependencies into Devvit uploads.

## Competition Readiness Checklist

- [x] Dedicated Devvit Interactive Post configuration (`devvit.json`, `post.dir`, `server.entry`, scheduler daily reset, moderator menu action)
- [x] App-root `README.md` inside `/reddit-games/zen-town-rise-and-shine/`
- [x] Automated unit, concurrency (20 parallel players), rollover, MicroBiz parity, and Devvit Redis/scheduler tests passing
- [ ] Live `npx devvit upload` & `<200`-member public test subreddit verification (requires creator's Reddit Devvit CLI authentication outside sandbox)
- [ ] `<1`-minute gameplay demo video recorded (plan ready in `DEMO_AND_VIDEO_PLAN.md`)
