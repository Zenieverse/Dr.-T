# Deployment Guide — Reddit Devvit & Dr. T Preview

## Prerequisites

- Node.js 20+
- A Reddit developer account logged in via the Devvit CLI (`npx devvit login`)
- A public test subreddit with **fewer than 200 members** (per Reddit Game of the Day 2026 Devpost rules)

---

## Option A: Deploy to Reddit Devvit Interactive Post (Exact Checklist)

1. Navigate into the isolated game workspace:
   ```bash
   cd reddit-games/zen-town-rise-and-shine
   ```
2. Install standalone Devvit workspace dependencies (`@devvit/web`, `devvit`, `@tailwindcss/vite`, etc.):
   ```bash
   npm install
   ```
3. Verify TypeScript & automated unit/integration tests:
   ```bash
   npm run check
   npm test
   ```
4. Build the Devvit client (`dist/client/`) and CJS server (`dist/server/index.cjs`):
   ```bash
   npm run build
   ```
5. Authenticate with Reddit Devvit CLI and verify your logged-in developer handle:
   ```bash
   npx devvit login
   npx devvit whoami
   ```
6. *(Optional)* Configure the server-only Gemini API secret in Devvit settings if you want live Gemma 4 / Gemini 4 Hydrogen flavor narration and strategic hints inside Reddit (otherwise the deterministic advisor runs automatically with zero API key):
   ```bash
   npx devvit settings set geminiApiKey
   ```
7. Start an interactive live playtest session on your `<200`-member public test subreddit:
   ```bash
   npx devvit playtest <your_test_subreddit_name>
   ```
8. Upload the app package (for hackathon judging, upload privately / install on your `<200`-member test subreddit rather than publishing broadly to the public catalog):
   ```bash
   npx devvit upload
   npx devvit install <your_test_subreddit_name>
   ```
9. Create the first live interactive challenge post in your test subreddit using the moderator menu action **"New Zen Town Daily Post"** (`/internal/menu/create-daily-post`). Ongoing daily posts are created automatically at `00:00 UTC` via `/internal/scheduler/daily-reset` (`cron: "0 0 * * *"`).

---

## Option B: Run Inside Dr. T Full-Stack Server

From the Dr. T repository root:

```bash
npm run test:zentown
npm run dev
```

Open:
- Full Dr. T host view: `http://localhost:3000/?tab=zen-town`
- Standalone full-bleed capture view: `http://localhost:3000/zen-town`
