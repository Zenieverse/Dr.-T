# Zen Town: Rise and Shine — Reconciliation & Standalone Reproduction Guide

> **Scope Warning:** This package exports the verified gameplay, engine, UI, server router, storage, Devvit server bridge, assets, and test suite (`17/17` passing assertions) from `/app/applet`. It has **not** been compiled against the Codespaces `@devvit/web` SDK installation. Inspect the Codespaces repository before applying changes.

---

## 1. Standalone Host Reproduction Configuration (Dr. T / Node.js)

To reproduce the standalone Zen Town game in the parent `Zenieverse/Dr.-T` repository without Devvit:
1. **Static artwork (`public/zen-town/`):** Copy `assets/crest-emblem.jpg`, `assets/dawn-hero.jpg`, and `assets/mascot-sunny.jpg` into `public/zen-town/` (resolved via `assetBase = '/zen-town'` when `runtimeContext="drt_host"`).
2. **Backend API (`server.impl.ts`):** Mount `registerZenTownRoutes(app, getGemini)` from `./reddit-games/zen-town-rise-and-shine/server/expressRouter` (serves `/api/zen-town/*` with `FileBackedZenTownStore`).
3. **Frontend mount (`src/App.tsx`):** Render `<ZenTownGame runtimeContext="drt_host" standalone />` at `/zen-town` (and `<ZenTownGame runtimeContext="drt_host" />` on the `zen-town` tab).
4. **Scripts (root `package.json`):**
   - `npm run dev` — Starts Vite + Express dev server on port `3000` (`tsx server.ts`).
   - `npm run lint` — Runs root TypeScript check (`tsc --noEmit`).
   - `npm run test:zentown` — Executes the 17-assertion Zen Town test suite (`tsx reddit-games/zen-town-rise-and-shine/tests/zenTown.test.ts`).
   - `npm run build` / `npm run build:dev` — Produces standalone Vite client (`dist/`) + esbuild Express server (`dist/server.cjs`).
5. **Security & hygiene:** No `.env`, API keys, `node_modules`, build caches, or generated runtime data files (`.data/`) are packaged.

---

## 2. Protected Devvit Entrypoints (Do Not Overwrite)
Keep Codespaces' authoritative versions of:
- `client/game.tsx` (expanded entrypoint, if present in Codespaces; absent in `/app/applet`)
- `client/main.tsx` (inline/default entrypoint)
- `client/index.html` / `client/game.html` / `client/index.css`
- `devvit.json` (`post.entrypoints.default` & `post.entrypoints.game`, permissions, scheduler, menu)
- `vite.devvit.config.ts`
- `server/devvitRuntimeEntry.ts`
- `server/devvit.d.ts` (AI Studio uses this ambient shim because `@devvit/web` is absent in `/app/applet`; in Codespaces, prefer real `@devvit/web` types and only resolve mismatches)
- `package.json` & `tsconfig.json`

---

## 3. How Packaged Modules Connect to the Devvit Implementation

### 3.1 Client Entrypoint (`client/main.tsx` & `client/game.tsx`) → `ui/ZenTownGame.tsx`
Mount `<ZenTownGame />` in Reddit Devvit mode using this confirmed `ZenTownGameProps` contract:
```tsx
<ZenTownGame
  runtimeContext="reddit_devvit"
  standalone={false}
  webViewMode={webViewMode} // 'inline' on default post view, 'expanded' in game entrypoint
  onRequestExpandedMode={handleRequestExpandedMode} // calls @devvit/web/client requestExpandedMode
  onExitExpandedMode={handleExitExpandedMode}       // calls @devvit/web/client exitExpandedMode
/>
```
**Important checks for Codespaces:**
- Ensure `standalone` is omitted or `false` in Devvit so `New Guest Run` is never rendered on Reddit.
- Confirm `assetBaseOverride` is omitted (so `ZenTownGame.tsx` defaults `assetBase` to `'.'`) or matches `devvit.json` / `vite.devvit.config.ts` static asset output (`dist/client/*.jpg`).
- Switching neighbor handles (`handleSwitchHandle`) and `New Guest Run` (`handleNewGuestRun`) both reset transient UI state (`hint`, `shareMarkdown`, `shareStatusNote`, `copiedSummary`, `highlightedBuilding`) under `mutationInFlightRef`.
- Inline Devvit launcher uses `overflow-y-auto` to avoid clipping in constrained inline iframes, and disabled `Finish Shift & See Outcome` / `Post to Reddit` buttons include accessible `disabled:text-slate-600` contrast.
- At `0 AP` remaining (while `IN_PROGRESS`), `Play Today` displays an above-the-fold `All Action Points spent — ready to see today’s outcome` banner with `Finish Shift & See Outcome`, matching `aiService.ts`'s `0 AP` fallback hint.

### 3.2 `ui/ZenTownGame.tsx` ↔ `ui/ZenTownDiorama.tsx`
- `ZenTownGame.tsx` passes: `town`, `activeIndicators`, `highlightedBuilding`, `touchedBuildings`, `onSelectBuilding`, `actionDisabled`, `shiftCompleted`, `getActionBlockReason`, `onViewOutcome`, and `onTriggerAction`.
- Both `touchedBuildings` (`= []`) and `getActionBlockReason` (optional) preserve backward compatibility with any external caller.
- Building triggers on the Town map disable with accurate AP, cash (`ZC`), or supply crate block reasons when unavailable, or show `Shift Completed Today` + `View Today’s Outcome` once completed.

### 3.3 Client API Contract (`ui/ZenTownGame.tsx` → `server/expressRouter.ts`)
`ZenTownGame.tsx` issues relative calls (same-origin inside Devvit WebView):
1. `GET /api/zen-town/state` → Returns `GameSnapshotResponse` (or HTTP `401 UNAUTHENTICATED_SESSION` with Reddit sign-in message).
2. `POST /api/zen-town/action` (`{ actionId, buildingId? }`) → Per-actor serialized (`runSerializedForActor`); returns `{ dailyRun }` or typed rule errors (`400`, `401`, `403`, `409 ALREADY_SUBMITTED_TODAY`).
3. `POST /api/zen-town/complete` (`{}`) → Per-actor serialized and atomically commits inside `updateTownState` (including `getProfile`); updates collective town, building XP (`+25` touched / `+5` untouched), profile, leaderboards, ledger report, and returns `{ dailyRun, player, town, leaderboards, shareMarkdown }`.
4. `POST /api/zen-town/hint` (`{}`) → Returns `{ recommendedAction, hintText, microbizReasoning, source, modelUsed }`. At `0 AP`, deterministic fallback instructs the player to tap `Finish Shift & See Outcome`.
5. `POST /api/zen-town/share-reddit` (`{ confirmedByPlayer: true }`) → Per-actor serialized; posts one comment (`runAs: 'USER'`) via `deps.reddit.submitComment` when `confirmedByPlayer === true` and `dailyRun.redditCommentId === null`.

### 3.4 Authentication Assumptions (`server/expressRouter.ts` & `server/devvitEntry.ts`)
- **Devvit (`platform: 'reddit_devvit'`):**
  - `resolveActor` resolves strictly via `await deps.reddit.getCurrentUsername()` + `deps.context.userId`.
  - If `resolveActor` returns `null`, `resolveActorFromReq()` immediately returns `null` (ignores any `Authorization: Bearer zt1.*` header).
  - `POST /api/zen-town/auth/session` returns HTTP `403` (`GUEST_SESSION_DISABLED_IN_DEVVIT`, `"Sign in to Reddit to continue playing Zen Town."`) and issues no token.
  - All 5 protected routes (`/state`, `/action`, `/complete`, `/hint`, `/share-reddit`) return HTTP `401` (`UNAUTHENTICATED_SESSION`).
- **Standalone / Dr. T Host (`platform: 'drt_host'`):**
  - Mints HMAC-SHA256 `zt1.*` guest tokens via `POST /api/zen-town/auth/session` and accepts `Authorization: Bearer zt1.*`.

### 3.5 Storage, Error Sanitization & Concurrency Limitations (`server/storage.ts` & `server/expressRouter.ts`)
- `expressRouter.ts` uses `runSerializedForActor()` to prevent concurrent same-actor `/action`, `/complete`, and `/share-reddit` races inside a single Node isolate, and returns sanitized `500` error payloads (`STATE_LOAD_FAILED`, `ACTION_FAILED`, `COMPLETE_FAILED`, `HINT_UNAVAILABLE`, `REDDIT_SHARE_FAILED`) so unexpected SDK/Redis exceptions do not leak internal details.
- **External share partial-failure risk:** `/share-reddit` invokes `deps.reddit.submitComment` first and then persists `redditCommentId` via `store.saveDailyRun` (retried once on failure). If Reddit posting succeeds but both Redis write attempts fail or the container crashes in between, the active UI receives `commentId` and locks its button, but a full reload from Redis would still show `redditCommentId === null` and permit a duplicate post on retry.
- `createDevvitZenTownApp()` uses `DevvitRedisZenTownStore(deps.redis)`.
- **Process-local Redis mutex limitation:** `DevvitRedisZenTownStore.runSerialized()` serializes updates inside a single Node isolate (`mutexQueue`) and does **not** provide cross-instance distributed locking across concurrent Devvit server containers. Inspect `@devvit/web/server` Redis docs/types in Codespaces before introducing optimistic transactions (`watch`/CAS).
