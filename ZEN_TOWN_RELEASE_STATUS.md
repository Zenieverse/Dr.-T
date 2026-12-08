# Zen Town: Rise and Shine — Release Status

- **Product:** Zen Town: Rise and Shine
- **Tagline:** Build together. Rise together. Make every day count.
- **Repository:** `Zenieverse/Dr.-T`
- **Target Branch:** `feat/zen-town-reddit-game`
- **Project Directory:** `reddit-games/zen-town-rise-and-shine/`
- **Devvit App Slug:** `zen-town-rise-shine`
- **Current Candidate Version:** `1.0.2-devvit-sdk-20261206` *(supersedes `1.0.1-hardened-20261206`)*
- **Current Candidate Archive:** `public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip` (`2,882,787` bytes · SHA-256 `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`)
- **Prior Baseline Preserved:** `ZEN_TOWN_GAMEPLAY_SOURCE_PACKAGE/` (`1.0.1-hardened-20261206`; note `*.zip` is excluded by `.gitignore`, so the prior ZIP is absent after container resets while its unpacked manifest directory remains intact)

## Release Verdict

**`DEVVIT BUILDS PASS — READY FOR AUTHORIZED REDDIT PLAYTEST`**

---

## Verification Status Matrix

| Check / Gate | Status | Environment / Scope | Evidence & Notes |
| --- | --- | --- | --- |
| Candidate ZIP & manifest integrity | **PASS** | AI Studio (`/app/applet`) | `30` files (`28` source/assets/docs + `MANIFEST.json` + `MANIFEST.md`), `0` mismatches, `2,882,787` bytes, SHA-256 `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`, `unzip -t` clean |
| Real `@devvit/web@0.15.6` install (`npm ci`) | **PASS** | AI Studio (`/app/applet`) | Exact lockfile install added `560` packages (`@devvit/web@0.15.6`, `devvit@0.15.6`, `@devvit/redis@0.15.6`, `@devvit/reddit@0.15.6`, `@devvit/client@0.15.6`, `@devvit/server@0.15.6`, `@devvit/shared-types@0.15.6`) |
| Real-SDK TypeScript check (`run check`) | **PASS** | AI Studio (`tsc --noEmit`) | Exits `0` against real `@devvit/web@0.15.6` client & server declarations (`tsconfig.json` explicit paths; handwritten module shims removed from `server/devvit.d.ts`) |
| Devvit client & server builds (`build:client`, `build:server`) | **PASS** | AI Studio (Vite 6 + esbuild) | Both exit `0`; outputs `dist/client/` (`index.html`, `./assets/*.css`, `./assets/*.js`, `3` `.jpg` assets) and `dist/server/index.cjs` (`5.7mb`, zero esbuild warnings); `0` panic stubs (`serverImportInClientCodePanic` / `clientImportInServerCodePanic`) and `0` secrets leaked |
| Devvit manifest schema check (`devvit.json`) | **PASS** | AI Studio (`parseAppConfig`) | Validated against `@devvit/shared-types/schemas/config-file.v1.js`; `default` & `game` entrypoints (`index.html` -> `client/main.tsx`) and `server.entry` (`dist/server/index.cjs`) all exist |
| Zen Town automated test suite (`run test`, `npm run test:zentown`) | **PASS** | AI Studio (local & Redis/Devvit harness) | `20/20` assertions passing (engine, MicroBiz parity, auth boundaries, same-actor & independent-actor concurrency, two-store & two-server Redis lease locks with async `yieldDelayMs`, share retry/double-failure, UI & `addWebViewModeListener` guards) |
| HTTP E2E verification (Standalone + Devvit mock) | **PASS** | AI Studio (local TCP HTTP) | Full loop (`GET /state`, `POST /action`, `0-AP` hint, `POST /complete`, `409` locks, UTC rollover, logged-out `401`/`403`, Devvit `share-reddit` `403`/`200`/`409`) passed over real Express HTTP |
| Root TypeScript lint & host build (`npm run lint`, `npm run build:dev`) | **PASS** | AI Studio (repo root) | Both exit `0`; root `dist/` bundle grep confirmed `0` `@devvit/web` SDK leaks |
| Cross-container Redis lease locking (`SET ... NX`) | **VERIFIED IN MOCK REDIS** *(live Devvit Redis pending playtest)* | AI Studio + Devvit SDK inspection | `DevvitRedisZenTownStore` uses atomic Redis `SET lockKey token { nx: true, expiration }` (`zt:lock:town`, `zt:lock:actor:<actorId>`); multi-key completion writes remain non-transactional and Lua `EVAL` compare-delete unlock is unavailable in `@devvit/redis@0.15.6` |
| Devvit inline/expanded runtime (`client/main.tsx` + `ZenTownGame.tsx`) | **SDK-WIRED & TESTED** *(live Reddit WebView pending playtest)* | AI Studio (`@devvit/client@0.15.6`) | `client/game.tsx` intentionally unused (`default` & `game` both mount `index.html` -> `client/main.tsx`); reactive `getWebViewMode()` + `addWebViewModeListener` + `focus` sync + `sessionStorage` target-screen handoff wired |
| Authorized Reddit playtest (`devvit playtest` / upload / install) | **PENDING** | Approved `<200`-member subreddit | Requires external Reddit developer login and explicit operator approval; never run in AI Studio |
| Physical iPad Safari & Reddit mobile/desktop QA | **PENDING** | Real devices & Reddit WebView | Viewport scrolling, `>= 44px` touch targets, contrast, and diorama interaction pending physical QA |

---

## Verified Capabilities (`1.0.2-devvit-sdk-20261206`)
- Real `@devvit/web@0.15.6` SDK type-checking (`tsconfig.json`), Vite client bundle (`dist/client/`), and esbuild CJS server bundle (`dist/server/index.cjs`), validated with `parseAppConfig(devvit.json)`.
- `DevvitRedditApiLike` aligned to real `@devvit/reddit@0.15.6` (`getCurrentSubreddit()` with fallback, `T1`/`T3` typed `submitComment` return + prefix guard, sanitized `500` responses on `/internal/scheduler/daily-reset` and `/internal/menu/create-daily-post`).
- Cross-container lease locks via `@devvit/redis@0.15.6` `SET ... NX` TTL keys (`zt:lock:town` and `zt:lock:actor:${actorId}`) delegating from `runSerializedForActor` when using `DevvitRedisZenTownStore` (`actorLock -> townLock` lock ordering), verified with concurrent two-instance Redis tests.
- Reactive Devvit inline <-> expanded mode handling in `client/main.tsx` + `sessionStorage` target screen handoff (`PENDING_SCREEN_STORAGE_KEY`) in `ui/ZenTownGame.tsx`.

## Honest Remaining Limitations & Risks
1. **Live Reddit Playtest & Device QA Not Run in AI Studio:** No `devvit upload`, `devvit install`, `devvit playtest`, live Redis cluster verification, or physical iPad Safari / mobile Reddit WebView run can occur in this sandbox.
2. **Redis Lease-Lock Boundaries:** `@devvit/redis@0.15.6` exposes `SET ... NX` + `expiration` and `del`, not Lua `EVAL` compare-and-delete (`get` + `del` has a narrow theoretical race if a container stalls >10s past lease TTL). Completion updates across `zt:town`, `zt:runs:${dayKey}`, `zt:profiles`, and `zt:lb:*` run sequentially inside the lock rather than as an atomic multi-key transaction, and `rateBuckets` in `expressRouter.ts` are per-container in-memory maps.
3. **`share-reddit` Partial-Failure Window:** No distributed two-phase commit spans `deps.reddit.submitComment` and `store.saveDailyRun`. Even with one automatic retry, double Redis failure immediately after posting disables the UI button for the active session while leaving `redditCommentId === null` on reload.
4. **Judge Access Note on Earlier Subreddit Post:** Prior notes on `r/zen_town_rise_shi_dev` (commit `40246a7`) documented a logged-out Reddit `"Unreviewed Content"` interstitial prior to `1.0.1-hardened-20261206` and `1.0.2-devvit-sdk-20261206`; live subreddit clearance for judges must still be verified after authorized upload/playtest.
