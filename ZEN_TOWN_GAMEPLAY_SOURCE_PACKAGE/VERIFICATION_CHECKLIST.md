# Zen Town: Rise and Shine — Verification Checklist

> **Important:** This portable source package has **not** been compiled against the Codespaces `@devvit/web` SDK installation (`@devvit/web/client` and `@devvit/web/server` are unavailable in `/app/applet`). Complete Parts B and C in Codespaces and an authorized Devvit test subreddit before any Reddit release action.

---

## Part A — Package Integrity & AI Studio Standalone Verification (Completed in `/app/applet`)
- [x] All `15` packaged source/asset paths exist inside `ZEN_TOWN_GAMEPLAY_SOURCE_PACKAGE/` and match `/app/applet` with `0` byte diffs and verified SHA-256 checksums.
- [x] Latest updates verified inside the package:
  - `server/expressRouter.ts`: per-actor serialization (`runSerializedForActor`) on `/action`, `/complete`, and `/share-reddit`; profile lookup moved inside `updateTownState` lock; sanitized `500` error responses and one-time `saveDailyRun` retry after `submitComment`.
  - `server/aiService.ts`: 0-AP fallback hint references `Finish Shift & See Outcome`.
  - `ui/ZenTownDiorama.tsx`: `getActionBlockReason` disables building actions with accurate AP, cash, or crate reasons.
  - `ui/ZenTownGame.tsx`: transient UI resets on `New Guest Run` / `handleSwitchHandle`, `mutationInFlightRef` guard, completed-shift `Sunny’s Hint` gating, zero-AP `Finish Shift & See Outcome` banner, `overflow-y-auto` inline launcher, and `disabled:text-slate-600` button contrast.
  - `tests/zenTown.test.ts`: UI/Diorama guard assertions, 0-AP hint test, and concurrent same-actor/cross-actor `/action`, `/complete`, `/share-reddit` + queue-recovery + sanitized-error test (`17/17`).
- [x] All `5` package docs (`MANIFEST.json`, `MANIFEST.md`, `DEPENDENCY_MAP.md`, `RECONCILIATION_GUIDE.md`, `VERIFICATION_CHECKLIST.md`) exist and are accurate.
- [x] All `10` protected Codespaces files (`devvit.json`, `package.json`, `tsconfig.json`, `vite.devvit.config.ts`, `client/game.tsx`, `client/main.tsx`, `client/index.html`, `client/index.css`, `server/devvitRuntimeEntry.ts`, `server/devvit.d.ts`) are excluded from overwrite.
- [x] Zero API keys, OAuth tokens, `.env` files, `node_modules`, build caches, or user credentials are included.
- [x] AI Studio verification:
  - `npm --prefix reddit-games/zen-town-rise-and-shine run check` (`tsc --noEmit` against `server/devvit.d.ts`): **exit 0**
  - `npm run test:zentown`: **exit 0 — 17/17 assertions passed**
  - `npm run lint`: **exit 0**
  - Root standalone `npm run build:dev`: **exit 0** (`npm --prefix reddit-games/zen-town-rise-and-shine run build:client` and `build:server` fail with exit 1 in AI Studio because `@devvit/web` is absent)
  - Standalone HTTP smoke test against `http://127.0.0.1:3000`: verified `/api/zen-town/*` session, actions, 0-AP hint alignment, shift completion, `409 ALREADY_SUBMITTED_TODAY`, guest reset, and `/ZEN_TOWN_GAMEPLAY_SOURCE_PACKAGE.zip` download.

---

## Part B — Required Verification in GitHub Codespaces (`/workspaces/Dr.-T`)
1. **SDK Type Compatibility:**
   - [ ] Inspect `@devvit/web` (`client` and `server`) types vs `server/devvitEntry.ts`, `server/storage.ts`, `client/main.tsx`, `client/game.tsx`, and `server/devvit.d.ts`.
   - [ ] Run `npm --prefix reddit-games/zen-town-rise-and-shine run check` → expect **exit 0**.
2. **Test Suite:**
   - [ ] Adapt UI check in `tests/zenTown.test.ts` only if `exitExpandedMode` resides in `client/game.tsx`.
   - [ ] Run `npm --prefix reddit-games/zen-town-rise-and-shine run test` → expect **17/17 checks pass, exit 0**.
3. **Production Dual-Entrypoint Client & Server Bundles:**
   - [ ] Run `npm --prefix reddit-games/zen-town-rise-and-shine run build` (`build:client` + `build:server`) → expect **exit 0**.
   - [ ] Verify `dist/client/` contains expected HTML/JS/CSS and JPG assets (`crest-emblem.jpg`, `dawn-hero.jpg`, `mascot-sunny.jpg`) matching `devvit.json`.
   - [ ] Verify `dist/server/index.cjs` builds cleanly and resolves `@devvit/web/server`.
4. **Concurrency & Security Review:**
   - [ ] Review `DevvitRedisZenTownStore.runSerialized()` against `@devvit/web/server` Redis multi-container concurrency patterns.
   - [ ] Confirm `reddit_devvit` mode returns `403 GUEST_SESSION_DISABLED_IN_DEVVIT` on `POST /api/zen-town/auth/session` and `401 UNAUTHENTICATED_SESSION` on `/state`, `/action`, `/complete`, `/hint`, and `/share-reddit` when logged out.

---

## Part C — Required Live Reddit Devvit & Device Checks (Separate Authorization Required)
1. **Logged-Out & Auth Flows (`devvit playtest`):**
   - [ ] Logged-out Reddit visitor sees `Sign in to Reddit to Play Zen Town`.
   - [ ] Signed-in Reddit player sees inline launcher (`Play Today’s Shift`), transitions cleanly to expanded mode (`requestExpandedMode`), and can close back (`exitExpandedMode`).
2. **Full Gameplay Loop in Live Devvit + Redis:**
   - [ ] All 6 actions and 7 building targets update AP, ZC, supply crates, indicators, and action toast/log; Town map disables ineligible actions with exact AP/cash/crate block reasons.
   - [ ] At `0 AP`, `All Action Points spent` banner and Sunny’s 0-AP hint both direct to `Finish Shift & See Outcome`.
   - [ ] Reloading preserves `COMPLETED` state (`0 AP`), disables `Sunny’s Hint`, and blocks duplicate submissions (`409 ALREADY_SUBMITTED_TODAY`).
3. **iPadOS / Mobile & Desktop Visual Check:**
   - [ ] Verify layout, touch targets (`>= 44px`), text contrast, diorama readability, and scrolling on physical iPad Safari and Reddit mobile/desktop.
