# Deployment Guide — Reddit Devvit & Dr. T Preview

**Canonical Devvit app slug:** `zen-town-rise-shine`

## Prerequisites

- Node.js 20+
- The canonical app visible to the authenticated Reddit developer account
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
5. Verify the authenticated Devvit account and app ownership:
   ```bash
   npx devvit --version
   npx devvit login --copy-paste
   npx devvit whoami
   npx devvit list apps
   ```
   Devvit CLI **0.13.9 or later** is required to upload new app versions. Run the login command only if `npx devvit whoami` does not already identify the expected account. Confirm the claimed slug and owner in the Developer Portal. Before the first stable version exists, `devvit view` may fail while selecting a latest version; do not treat that failure as proof that the app is unclaimed.
6. *(Optional)* Configure the server-only Gemini API secret in Devvit settings if you want live Gemma 4 / Gemini 4 Hydrogen flavor narration and strategic hints inside Reddit (otherwise the deterministic advisor runs automatically with zero API key):
   ```bash
   npx devvit settings set geminiApiKey
   ```
7. After choosing and approving a subreddit you moderate, start an interactive live playtest there:
   ```bash
   npx devvit playtest <your_test_subreddit_name>
   ```
8. Upload the app package privately only after the canonical slug and account ownership have been verified and upload is explicitly approved:
   ```bash
   npm run upload
   ```
   This script runs `devvit upload --copy-paste`. With no `dev.subreddit` configured (as in the current manifest), Devvit CLI 0.15.6 automatically creates a default playtest subreddit and installs the uploaded app there. There is no upload flag to suppress that behavior, so approve both the upload and this automatic playtest installation before running it.
9. If the upload did not automatically install the app, install it only after the target subreddit and install action are approved:
   ```bash
   npx devvit install <your_test_subreddit_name>
   ```
10. Create the first live interactive challenge post only after the target subreddit and public-post action are confirmed, using the moderator menu action **"New Zen Town Daily Post"** (`/internal/menu/create-daily-post`). Ongoing daily posts are created automatically at `00:00 UTC` via `/internal/scheduler/daily-reset` (`cron: "0 0 * * *"`).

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
