# Architecture — Zen Town: Rise and Shine

## 1. Dual-Runtime Design & Isolation

**Canonical Reddit Devvit app slug:** `zen-town-rise-shine`

Zen Town lives completely inside `/reddit-games/zen-town-rise-and-shine/` so it builds both:
1. **As a standalone Reddit Devvit Interactive Post (`@devvit/web`)** via `vite.devvit.config.ts` (`publicDir: 'assets'`) and `server/devvitRuntimeEntry.ts`.
2. **As a native module inside the Dr. T platform** via `?tab=zen-town` / `#zen-town` / `/zen-town` and `/api/zen-town/*` mounted on `server.impl.ts`.

Zero unrelated Dr. T modules, Firebase rules, or shared state schemas are altered.

## 2. Server-Authoritative State & Security

- **Deterministic Challenge Generation:** `generateDailyChallenge(dayKey)` hashes `zen-town:zt-2026.1:YYYY-MM-DD` with FNV-1a and feeds Mulberry32 to select the daily theme, 3 balanced events, and MicroBiz vendor invoice.
- **Server-Side Scoring & Duplicate Lock:** All action validation (`applyPlayerAction`) and scoring (`finalizePlayerDay`) execute strictly on the server. Attempting a second completion on the same UTC `dayKey` returns `409 ALREADY_SUBMITTED_TODAY`.
- **Concurrency Safety:**
  - `FileBackedZenTownStore` serializes all reads/writes and collective town updates through a promise mutex queue (`runLocked`) and performs atomic tmp-file renames.
  - `DevvitRedisZenTownStore` uses Redis hashes (`zt:profiles`, `zt:runs:<dayKey>`), sorted sets (`zt:lb:daily:<dayKey>`, `zt:lb:alltime`, `zt:lb:streaks`), and serialized town state updates without `KEYS` scans.
- **Auth & Secret Hygiene:**
  - Inside Devvit, player identity resolves from Reddit via `reddit.getCurrentUsername()` (`isRedditUser: true`).
  - Inside Dr. T host mode, clients receive short-lived HMAC-SHA256 `zt1.*` Bearer tokens from `POST /api/zen-town/auth/session`.
  - `GEMINI_API_KEY` stays strictly server-side; client UI never requests or renders API keys.
  - Posting to Reddit (`POST /api/zen-town/share-reddit`) requires `confirmedByPlayer: true` and locks after one comment per shift (`409 ALREADY_SHARED_ON_REDDIT`).
