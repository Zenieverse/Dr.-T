# Zen Town: Rise and Shine — Release & Reddit Deployment Handoff

> **Current Candidate Note (`1.0.2-devvit-sdk-20261206`):** This document also preserves the original baseline audit notes (when `@devvit/web@^0.12.4` was initially drafted; current `package.json` / `package-lock.json` declare and lock `0.15.6`). For the verified Devvit SDK candidate (`public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip`, `2,882,787` bytes, SHA-256 `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`), current verdict (**`DEVVIT BUILDS PASS — READY FOR AUTHORIZED REDDIT PLAYTEST`**), and authorized Reddit playtest steps, follow `ZEN_TOWN_RELEASE_STATUS.md`, `ZEN_TOWN_RELEASE_RUNBOOK.md`, and `DEVVIT_VERIFICATION_HANDOFF.md`.

**Developer:** Zenieverse × Dr. T  
**Target GitHub Branch:** `feat/zen-town-reddit-game` (base: `main`)  
**Workspace Folder:** `reddit-games/zen-town-rise-and-shine/`  
**Companion Patch (32 new files, `--binary` verified via `git apply --check`):** `zen-town-new-files.patch`

---

## Audit Blockers Fixed

During the release-readiness audit against current official Reddit Devvit documentation (`@devvit/web@^0.12.4`, `config-file.v1.json`) and Devpost *Reddit Game of the Day 2026* rules, the following genuine deployment blockers were resolved:

1. **Tailwind CSS v4 Missing & Source-Scan Fix (`client/index.css`, `client/main.tsx`, `vite.devvit.config.ts`)**  
   Created `client/index.css` with `@import "tailwindcss";`, `@source "../ui";`, and `@source "../engine";`, imported it in `client/main.tsx`, enabled `@tailwindcss/vite`, and set `root: clientDir` + `base: './'` so Vite outputs `dist/client/index.html`, `./assets/*.css` (~31 kB compiled utilities), `./assets/*.js`, and `./*.jpg` for Devvit WebView iframes.
2. **Official Devvit Manifest Compliance (`devvit.json`)**  
   Updated `server` to `{ "dir": "dist/server", "entry": "index.cjs" }`, `post.entrypoints.default.entry` to `"index.html"`, added `permissions.http` allowlisting `generativelanguage.googleapis.com`, and added `settings.global.geminiApiKey` (`isSecret: true`).
3. **Devvit Server Settings Secret Lookup (`server/devvitRuntimeEntry.ts`, `server/devvit.d.ts`, `server/expressRouter.ts`)**  
   Updated `devvitRuntimeEntry.ts` to read `geminiApiKey` from Devvit `@devvit/web/server` `settings.get('geminiApiKey')` asynchronously with local `process.env.GEMINI_API_KEY` fallback during playtest.
4. **Devvit WebView Proxy Origin Check (`server/expressRouter.ts`, `server/devvitEntry.ts`)**  
   Updated `checkSameOriginIfPresent` to allow `*.devvit.net` / `*.reddit.com` origins in `reddit_devvit` mode while keeping strict same-origin rejection (`403`) on `drt_host`, plus `express.urlencoded({ extended: true })` and `GET /api/zen-town/health`.
5. **Devvit Dependencies & CLI Scripts (`package.json`)**  
   Added `@tailwindcss/vite`, `tailwindcss`, `devvit@^0.12.4`, `@devvit/web@^0.12.4`, and `"playtest"` / `"upload"` scripts.

---

## Exact File Inventory (38 Files Total — Zero Unrelated Files)

### 32 New Files
- `public/zen-town/crest-emblem.jpg`
- `public/zen-town/dawn-hero.jpg`
- `public/zen-town/mascot-sunny.jpg`
- `reddit-games/zen-town-rise-and-shine/ARCHITECTURE.md`
- `reddit-games/zen-town-rise-and-shine/DEMO_AND_VIDEO_PLAN.md`
- `reddit-games/zen-town-rise-and-shine/DEPLOYMENT.md`
- `reddit-games/zen-town-rise-and-shine/README.md`
- `reddit-games/zen-town-rise-and-shine/SUBMISSION_DEVPOST.md`
- `reddit-games/zen-town-rise-and-shine/assets/crest-emblem.jpg`
- `reddit-games/zen-town-rise-and-shine/assets/dawn-hero.jpg`
- `reddit-games/zen-town-rise-and-shine/assets/mascot-sunny.jpg`
- `reddit-games/zen-town-rise-and-shine/client/index.css`
- `reddit-games/zen-town-rise-and-shine/client/index.html`
- `reddit-games/zen-town-rise-and-shine/client/main.tsx`
- `reddit-games/zen-town-rise-and-shine/devvit.json`
- `reddit-games/zen-town-rise-and-shine/engine/achievements.ts`
- `reddit-games/zen-town-rise-and-shine/engine/gameEngine.ts`
- `reddit-games/zen-town-rise-and-shine/engine/microbizBridge.ts`
- `reddit-games/zen-town-rise-and-shine/engine/types.ts`
- `reddit-games/zen-town-rise-and-shine/package.json`
- `reddit-games/zen-town-rise-and-shine/server/aiService.ts`
- `reddit-games/zen-town-rise-and-shine/server/devvit.d.ts`
- `reddit-games/zen-town-rise-and-shine/server/devvitEntry.ts`
- `reddit-games/zen-town-rise-and-shine/server/devvitRuntimeEntry.ts`
- `reddit-games/zen-town-rise-and-shine/server/expressRouter.ts`
- `reddit-games/zen-town-rise-and-shine/server/storage.ts`
- `reddit-games/zen-town-rise-and-shine/tests/zenTown.test.ts`
- `reddit-games/zen-town-rise-and-shine/tsconfig.json`
- `reddit-games/zen-town-rise-and-shine/ui/ZenTownDiorama.tsx`
- `reddit-games/zen-town-rise-and-shine/ui/ZenTownGame.tsx`
- `reddit-games/zen-town-rise-and-shine/ui/soundFx.ts`
- `reddit-games/zen-town-rise-and-shine/vite.devvit.config.ts`

### 6 Modified Dr. T Host Integration Files
- `package.json` (`"test:zentown"` script)
- `server.impl.ts` (`registerZenTownRoutes(app, getGemini)`)
- `src/App.tsx` (`/zen-town` standalone route & `zen-town` tab render)
- `src/components/layout/CommandPalette.tsx` (`Zen Town` command entry)
- `src/components/layout/Navbar.tsx` (`Zen Town` nav item)
- `src/types.ts` (`'zen-town'` in `NavigationTab`)

---

## GitHub Branch Synchronization (`feat/zen-town-reddit-game`)

Because this AI Studio container has no `.git` metadata or `GH_TOKEN`, run these commands in your local `Zenieverse/Dr.-T` clone (or external SDK-enabled Devvit environment) after syncing:

```bash
git fetch origin
git checkout -b feat/zen-town-reddit-game origin/main

# Stage ONLY the 38 Zen Town files (exclude .data/, dist/, or unrelated patches)
git add \
  public/zen-town/ \
  reddit-games/zen-town-rise-and-shine/ \
  package.json \
  server.impl.ts \
  src/App.tsx \
  src/components/layout/CommandPalette.tsx \
  src/components/layout/Navbar.tsx \
  src/types.ts

git status --short
git diff --cached --stat
git commit -m "feat(zen-town): add Zen Town: Rise and Shine Reddit Devvit daily game"
git push -u origin feat/zen-town-reddit-game
```

---

## Reddit Devvit Deployment & Submission Commands

```bash
cd reddit-games/zen-town-rise-and-shine
npm install
npm run check
npm test
npm run build

npx devvit login
npx devvit whoami

# Optional server-side AI enrichment secret (game works deterministically without it)
npx devvit settings set geminiApiKey

# Live playtest on your <200-member public test subreddit
npx devvit playtest <your_test_subreddit_name>

# Private upload & subreddit install for judging
npx devvit upload
npx devvit install <your_test_subreddit_name>
```

Open your subreddit moderator menu -> **New Zen Town Daily Post** (`/internal/menu/create-daily-post`) to create the initial daily interactive post.
