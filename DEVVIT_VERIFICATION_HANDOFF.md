# Zen Town: Rise and Shine — Devvit Verification Handoff

## 1. Current Candidate Identity
- **Repository:** `Zenieverse/Dr.-T`
- **Target Branch:** `feat/zen-town-reddit-game`
- **Project Directory:** `reddit-games/zen-town-rise-and-shine/`
- **Devvit App Slug:** `zen-town-rise-shine`
- **Display Name:** `Zen Town: Rise and Shine`
- **Current Candidate Version:** `1.0.2-devvit-sdk-20261206` *(supersedes `1.0.1-hardened-20261206`)*
- **Current Source Archive:** `public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip` (`30` files: `28` source/asset/doc files + `MANIFEST.json` + `MANIFEST.md`; `0` source/manifest mismatches)
- **Archive Size & SHA-256:** `2,882,787` bytes · `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`

---

## 2. Verification Boundary: AI Studio SDK Builds vs. Live Reddit Runtime

> **Important:** Installing exact locked `@devvit/web@0.15.6` dependencies, passing real-SDK TypeScript checks, passing Vite/esbuild Devvit client & server builds, and passing mocked cross-container Redis HTTP tests in AI Studio confirms SDK compatibility and buildability—it does **not** replace an authorized `devvit playtest` / Reddit WebView runtime test on live Reddit infrastructure.

### Verified in AI Studio (`/app/applet`)
- Exact lockfile install (`npm --prefix reddit-games/zen-town-rise-and-shine ci --no-audit --no-fund`) against `@devvit/web@0.15.6`, `devvit@0.15.6`, `@devvit/redis@0.15.6`, `@devvit/reddit@0.15.6`, `@devvit/client@0.15.6`, `@devvit/server@0.15.6`, and `@devvit/shared-types@0.15.6`.
- Real-SDK TypeScript check (`run check`, `tsc --noEmit` exiting `0`), with handwritten `@devvit/web/client` & `@devvit/web/server` shims removed from `server/devvit.d.ts` and explicit subpath mappings in `tsconfig.json`.
- Real Devvit client & server builds (`run build:client` -> `dist/client/`; `run build:server` -> `dist/server/index.cjs`), schema-validated via `@devvit/shared-types/schemas/config-file.v1.js` `parseAppConfig`, with zero panic stubs and zero secrets/env keys leaked into client output.
- Multi-instance Redis concurrency serialization (`DevvitRedisZenTownStore` atomic `SET ... NX` TTL lease locks `zt:lock:town` and `zt:lock:actor:<actorId>`) tested across two independent store/server instances with interleaved async yields.
- Real `@devvit/reddit@0.15.6` subreddit lookup (`getCurrentSubreddit()` primary, `getCurrentSubredditName()` optional legacy fallback) and `T1`/`T3`-typed `submitComment` return IDs + sanitized `500` error responses in `server/devvitEntry.ts`.
- Full automated suite (`20/20` assertions via `npm run test` & `npm run test:zentown`), root `npm run lint`, root `npm run build:dev` (`0` `@devvit/web` leaks), and local TCP HTTP E2E traversal across standalone + Devvit Express routers.

### Pending Outside AI Studio (Requires Authorized Developer Reddit Account & Devices)
- Authorized `devvit login`, `devvit upload`, `devvit install`, and live `devvit playtest` on an approved `<200`-member test subreddit.
- Live Reddit inline/expanded WebView transitions, scheduler cron execution (`daily-town-sunrise`), moderator menu action (`New Zen Town Daily Post`), live `reddit.submitComment` (`runAs: 'USER'`), and live Devvit Redis cluster behavior.
- Judge subreddit logged-out access clearance verification and physical **iPad Safari** + **Reddit iOS/Android/Desktop** QA.

---

## 3. SDK Versions, Build Commands & Verified Artifacts

- **Locked Package Versions (`package-lock.json`):** `@devvit/web@0.15.6`, `devvit@0.15.6`, `@devvit/shared-types@0.15.6`, `express@^5.0.0`, `react@^18.3.1`, `@google/genai@^1.0.0`, `vite@^6.1.0`, `tailwindcss@^4.0.0`.
- **Entrypoint Confirmation:** `client/game.tsx` is **not missing in error**. `devvit.json` intentionally maps both `post.entrypoints.default` (`inline: true`, `height: "tall"`) and `post.entrypoints.game` (`entry: "index.html"`) to `client/index.html` -> `client/main.tsx`.

Reproducible build & test commands:
```bash
npm --prefix reddit-games/zen-town-rise-and-shine ci --no-audit --no-fund
npm --prefix reddit-games/zen-town-rise-and-shine run check
npm --prefix reddit-games/zen-town-rise-and-shine run test
npm run test:zentown
npm run lint
npm --prefix reddit-games/zen-town-rise-and-shine run build
npm run build:dev
```

Verified outputs inside `reddit-games/zen-town-rise-and-shine/`:
- **`dist/client/`:** `index.html`, `./assets/*.css`, `./assets/*.js`, and copied `.jpg` assets (`crest-emblem.jpg`, `dawn-hero.jpg`, `mascot-sunny.jpg`).
- **`dist/server/index.cjs`:** Bundled CommonJS server entry matching `devvit.json -> server.dir` & `server.entry`.

---

## 4. Devvit Entrypoints, Inline/Expanded Mode & Authentication Behavior

- **`client/main.tsx` + `ui/ZenTownGame.tsx`:**
  - Calls `getWebViewMode()`, subscribes via `addWebViewModeListener` (with `removeWebViewModeListener` cleanup) plus `window.addEventListener('focus', syncMode)` in production (`!import.meta.env.DEV`).
  - Passes `runtimeContext="reddit_devvit"`, `standalone={false}`, `webViewMode`, `onRequestExpandedMode`, and `onExitExpandedMode` to `<ZenTownGame />`.
  - Records intended destination tab (`play` / `results` / `town`) in `sessionStorage` (`PENDING_SCREEN_STORAGE_KEY`) immediately before calling `requestExpandedMode(event.nativeEvent, 'game', { title: 'Zen Town: Rise and Shine' })` so a newly mounted `'game'` modal lands on the exact target screen.
  - Logged-out visitors receive `403` on `/auth/session` and `401` across protected endpoints, displaying `Sign in to Reddit to Play Zen Town` with no guest fallback (`New Guest Run` never renders when `runtimeContext === 'reddit_devvit'`).

---

## 5. Redis Lease-Lock Architecture & Documented Boundaries

Inspected `@devvit/redis@0.15.6` (`RedisClient.d.ts` / `RedisClient.js` / `RedisMock.js`):
- **Supported & Used:** Atomic `SET lockKey token { nx: true, expiration }` + `del` (`zt:lock:town` for `getOrCreateTownState`/`updateTownState`/`resetForDailyRollover`, and per-actor queue + `zt:lock:actor:${actorId}` in `withActorLock`). Strict lock acquisition order (`actorLock -> townLock`) prevents deadlock.
- **Explicit Honest Boundaries:**
  1. `@devvit/redis@0.15.6` does not expose Lua `EVAL` for atomic compare-and-delete unlock; cleanup reads and deletes matching tokens (only vulnerable if a container stalls >10s across TTL expiry).
  2. Writes across `zt:town`, `zt:runs:${dayKey}`, `zt:profiles`, and `zt:lb:*` happen sequentially while holding the Redis lease rather than inside one multi-key transaction.
  3. `rateBuckets` in `server/expressRouter.ts` remains per-container process-local.
  4. `POST /api/zen-town/share-reddit` still has no distributed two-phase commit across `reddit.submitComment` and `store.saveDailyRun` (retried once on transient Redis failure; covered by unit tests).

---

## 6. Authorized External Playtest & Device QA Checklist

1. Authenticate and verify ownership in an approved external terminal: `npx devvit --version`, `npx devvit whoami`, `npx devvit list apps`.
2. Optional Gemini narration/hints inside Devvit: `npx devvit settings set geminiApiKey`.
3. With explicit approval, run `npx devvit playtest <approved_subreddit>` (or `npm run upload` + `npx devvit install <approved_subreddit>`).
4. Verify live on Reddit Desktop + Reddit Mobile + physical **iPad Safari**:
   - Logged-out gate (no `"Unreviewed Content"` block for judge access once configured).
   - Logged-in inline launcher -> expanded modal transition (`Play Today’s Shift`, `Inspect Collective Town`, `View Today’s Outcome`) -> `Close` exit -> no `New Guest Run`.
   - Full 4-AP shift -> `Finish Shift & See Outcome` -> reload persistence (`COMPLETED`, `409` duplicate lock) -> explicit-confirm `Post to Reddit` comment.
   - Moderator menu `/internal/menu/create-daily-post` and scheduled `/internal/scheduler/daily-reset`.
