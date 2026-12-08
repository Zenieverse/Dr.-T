# Zen Town: Rise and Shine — Dependency Map

## 1. Confirmed Internal Import Graph (Verified in `/app/applet`)

### Engine Layer (`engine/`)
- `engine/types.ts`
  - Imports: *none* (pure TypeScript interfaces and union types)
- `engine/achievements.ts`
  - Local imports: `./types`
  - External imports: *none*
- `engine/microbizBridge.ts`
  - Local imports: `./types`
  - External imports: *none* (mirrors `src/services/payflowMath.ts` precision using integer subunits without importing `src/`)
- `engine/gameEngine.ts`
  - Local imports: `./types`, `./microbizBridge`, `./achievements`
  - External imports: *none*

### UI Layer (`ui/`)
- `ui/soundFx.ts`
  - Local imports: *none*
  - External imports: *none* (browser `AudioContext` / `webkitAudioContext` only)
- `ui/ZenTownDiorama.tsx`
  - Local imports: `../engine/types`
  - External imports: `react`
  - Optional props: `highlightedBuilding`, `onSelectBuilding`, `onTriggerAction`, `actionDisabled`, `shiftCompleted`, `onViewOutcome`, `touchedBuildings`, `getActionBlockReason`
- `ui/ZenTownGame.tsx`
  - Local imports: `../engine/types`, `../engine/gameEngine` (`INDICATOR_META`), `./ZenTownDiorama`, `./soundFx`
  - External imports: `react`, `lucide-react`
  - Asset paths expected at runtime: `${assetBase}/crest-emblem.jpg`, `${assetBase}/dawn-hero.jpg`, `${assetBase}/mascot-sunny.jpg` (where `assetBase` defaults to `'.'` in `reddit_devvit` and `'/zen-town'` in `drt_host`)
  - **UI Isolation Guarantee:** Zero imports of `@devvit/web/*`, `vite`, Node built-ins, or Dr. T root `src/`.

### Server Layer (`server/`)
- `server/storage.ts`
  - Local imports: `../engine/types`, `../engine/gameEngine`
  - Node built-ins: `fs`, `path`, `node:async_hooks` (used only by `FileBackedZenTownStore`; `DevvitRedisZenTownStore` uses the injected `DevvitRedisLike` client)
  - Note for Devvit server bundle: Because `server/devvitRuntimeEntry.ts` bundles via `esbuild --platform=node`, `fs`/`path`/`node:async_hooks` resolve cleanly even though `DevvitRedisZenTownStore` is used at runtime.
- `server/aiService.ts`
  - Local imports: `../engine/types`, `../engine/gameEngine`
  - External imports: `@google/genai` (`GoogleGenAI`, `Type`)
- `server/expressRouter.ts`
  - Local imports: `../engine/gameEngine`, `../engine/achievements`, `../engine/types`, `./storage`, `./aiService`
  - Node built-ins: `crypto`
  - External imports: `express`, `@google/genai` (type-only import)
- `server/devvitEntry.ts`
  - Local imports: `../engine/gameEngine`, `./storage`, `./expressRouter`
  - External imports: `express`, `@google/genai` (type-only import)

### Tests (`tests/`)
- `tests/zenTown.test.ts`
  - Local imports: `../engine/gameEngine`, `../engine/types`, `../engine/microbizBridge`, `../server/storage`, `../server/expressRouter`, `../server/devvitEntry`, `../server/aiService`
  - Node built-ins: `node:assert/strict`, `fs`, `os`, `path`, `node:url`, `http`
  - External imports: `express`
  - **Monorepo Root Test-Only Import:** `../../../src/services/payflowMath` (`calculateInvoiceTotals`). Present in the parent `Zenieverse/Dr.-T` repository; not needed by runtime Devvit code.

---

## 2. Runtime vs. Standalone Dependencies & Configuration

| Dependency / Config | Used In Reddit Devvit Runtime? | Used In Standalone Dr. T Host? | Notes |
| :--- | :--- | :--- | :--- |
| `react`, `react-dom`, `lucide-react` | Yes (client UI) | Yes | Installed in root & subproject `package.json` |
| `tailwindcss`, `@tailwindcss/vite` | Yes (CSS build) | Yes | Configured via `client/index.css` & `vite.devvit.config.ts` / root `vite.config.ts` |
| `express`, `@google/genai` | Yes (server bundle) | Yes | `@google/genai` optional at runtime (deterministic fallback if unconfigured) |
| `@devvit/web` (`client` & `server`) | Yes (host entrypoints) | No (mocked in tests via `InMemoryDevvitRedis` & `DevvitRedditApiLike`) | Owned by Codespaces `client/main.tsx`, `client/game.tsx`, `server/devvitRuntimeEntry.ts` |
| `src/services/payflowMath.ts` | **No** | Test parity check only (`tests/zenTown.test.ts`) | Exists at `Dr.-T` repo root; omitted from package by design |
| `public/zen-town/*.jpg` | **No** (Devvit uses `assets/*.jpg` copied to `dist/client`) | Yes (`/zen-town/*.jpg`) | Byte-for-byte identical copies of `assets/*.jpg` |
| `registerZenTownRoutes(app, getGemini)` | **No** (`createDevvitZenTownApp`) | Yes (`server.impl.ts` port 3000) | Standalone mounts routes at `/api/zen-town/*` with `FileBackedZenTownStore` |
| `window.sessionStorage` (`zt1.*` token) | **No** (`runtimeContext === 'reddit_devvit'` ignores) | Standalone `drt_host` only | Strictly disabled in `reddit_devvit` |
| `New Guest Run` button | **No** (`standalone` must be `false`) | Standalone `drt_host` only | Gated by `runtimeContext === 'drt_host' && standalone` |

---

## 3. Protected Codespaces Integration Points (Require Codespaces Inspection)
The following files exist in the Codespaces repository and **must be inspected directly in Codespaces** before merging:
- `client/main.tsx` and `client/game.tsx` — Verify how `webViewMode`, `onRequestExpandedMode`, `onExitExpandedMode`, and `standalone={false}` are passed to `<ZenTownGame />`.
- `devvit.json` & `vite.devvit.config.ts` — Verify dual `default` and `game` entrypoint HTML targets (`dist/client`).
- `server/devvitRuntimeEntry.ts` — Verify how `@devvit/web/server` `redis`, `reddit`, `context`, and `settings` are wired to `createDevvitZenTownApp`.
- Real `node_modules/@devvit/web` type definitions — Verify `DevvitRedisLike` in `server/storage.ts` and `DevvitRedditApiLike` / `DevvitContextLike` in `server/devvitEntry.ts` type-check cleanly without AI Studio's ambient `server/devvit.d.ts` shim.
