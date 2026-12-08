# ZEN_TOWN_GAMEPLAY_SOURCE_PACKAGE — Canonical Source Freeze Manifest

- **Project:** Zen Town: Rise and Shine (`zen-town-rise-shine`)
- **Source Version:** `1.0.1-hardened-20261206` (supersedes `1.0.0-source-freeze-20261206`)
- **Repository / Target Branch:** `Zenieverse/Dr.-T` (`feat/zen-town-reddit-game`)
- **Project Directory:** `reddit-games/zen-town-rise-and-shine/`
- **Latest AI Studio Verification:** TypeScript `check` exit `0` · `test:zentown` **17/17 assertions passed** (exit `0`) · root `lint` exit `0` · standalone `npm run build:dev` exit `0`
- **Codespaces Devvit SDK Status:** Not built or tested against Codespaces `@devvit/web/client` or `@devvit/web/server` (unavailable in AI Studio; `build:client` and `build:server` exit `1` here due to missing `@devvit/web`).

---

## 1. File-by-File GitHub Integration Map (`15` Source & Asset Files)

| # | Package Source Path (`ZEN_TOWN_GAMEPLAY_SOURCE_PACKAGE/...`) | Destination Repo Path (`Zenieverse/Dr.-T/...`) | Target Status in `Dr.-T` (`feat/zen-town-reddit-game`) | Bytes | SHA-256 Checksum | Dependencies & Compatibility Considerations |
|---|---|---|---|---:|---|---|
| 1 | `reddit-games/zen-town-rise-and-shine/engine/types.ts` | `reddit-games/zen-town-rise-and-shine/engine/types.ts` | Replaces existing file (diff first) | 6113 | `8e959c9904b78ce56dfe79010948f56757a40e01fe516edbb3408590483ba402` | Pure TypeScript types; zero external imports |
| 2 | `reddit-games/zen-town-rise-and-shine/engine/gameEngine.ts` | `reddit-games/zen-town-rise-and-shine/engine/gameEngine.ts` | Replaces existing file (diff first) | 36369 | `46611f167a1651029564c3f61645ee6748f904502ec80d8bf9dd097b1f8d937c` | Imports `./types`, `./microbizBridge`, `./achievements`; preserves 6 actions, 7 buildings, `+25`/`+5` XP |
| 3 | `reddit-games/zen-town-rise-and-shine/engine/achievements.ts` | `reddit-games/zen-town-rise-and-shine/engine/achievements.ts` | Replaces existing file (diff first) | 3250 | `1368aa743ccc9c40b9e03752a5f047f66af161f7c026116f842396099d68402e` | Imports `./types`; 8 achievements & rank logic |
| 4 | `reddit-games/zen-town-rise-and-shine/engine/microbizBridge.ts` | `reddit-games/zen-town-rise-and-shine/engine/microbizBridge.ts` | Replaces existing file (diff first) | 6473 | `fa3677580a560ec43a482c09410f149a30d525a6dbd9a29b2ae0b00e1629d833` | Imports `./types` only (runtime-independent from `src/services/payflowMath.ts`) |
| 5 | `reddit-games/zen-town-rise-and-shine/ui/ZenTownGame.tsx` | `reddit-games/zen-town-rise-and-shine/ui/ZenTownGame.tsx` | Replaces existing file (merge w/ Codespaces props) | 105834 | `f7df617bc70356191da791ca042b705d1fe713c27f85148092700a74d2c4ec01` | Imports `react`, `lucide-react`, `../engine/*`, `./ZenTownDiorama`, `./soundFx`; zero `@devvit/web` imports; includes `overflow-y-auto` inline launcher, `disabled:text-slate-600`, `redditCommentId` lock on `Post to Reddit`, transient-state resets, `getActionBlockReason` wiring, completed-shift hint gating, and 0-AP outcome callout |
| 6 | `reddit-games/zen-town-rise-and-shine/ui/ZenTownDiorama.tsx` | `reddit-games/zen-town-rise-and-shine/ui/ZenTownDiorama.tsx` | Replaces existing file (diff first) | 17362 | `dbe0282b41c843b34666eafff6c3d0bd26c92e37236d3a3d10b3e7222ff4ee82` | Imports `react`, `../engine/types`; optional `touchedBuildings` and `getActionBlockReason` disable triggers with AP/cash/crate block reasons |
| 7 | `reddit-games/zen-town-rise-and-shine/ui/soundFx.ts` | `reddit-games/zen-town-rise-and-shine/ui/soundFx.ts` | Replaces existing file (diff first) | 1661 | `1ebb6f54f6d88fe49d7a76cc0c719417c153ab593d7449a16a247ab824877d3d` | Browser Web Audio API only |
| 8 | `reddit-games/zen-town-rise-and-shine/server/expressRouter.ts` | `reddit-games/zen-town-rise-and-shine/server/expressRouter.ts` | Replaces existing file (diff first) | 23643 | `549ff814e2167332978b941bea10977e059546e285090cf86b2004269dbdb8ff` | Imports `crypto`, `express`, `@google/genai` (type), `../engine/*`, `./storage`, `./aiService`; preserves `401`/`403` Devvit auth locks, adds `runSerializedForActor` across `/action`, `/complete`, `/share-reddit`, sanitized 500s, and post-comment saveDailyRun retry |
| 9 | `reddit-games/zen-town-rise-and-shine/server/storage.ts` | `reddit-games/zen-town-rise-and-shine/server/storage.ts` | Replaces existing file (diff first) | 15306 | `7262a38a2c905ee4ba625a243f93902436700f923c33b425cb300e2acfbf626c` | Verify `DevvitRedisLike` matches installed `@devvit/web/server` `redis`; `runSerialized()` is process-local only |
| 10 | `reddit-games/zen-town-rise-and-shine/server/aiService.ts` | `reddit-games/zen-town-rise-and-shine/server/aiService.ts` | Replaces existing file (diff first) | 9652 | `537a1c7093a1a225b51ffb48a5cae7b4424a8a29f94a05dedd29fdb397a438ff` | Imports `@google/genai`, `../engine/*`; frozen 0-AP fallback references `Finish Shift & See Outcome` |
| 11 | `reddit-games/zen-town-rise-and-shine/server/devvitEntry.ts` | `reddit-games/zen-town-rise-and-shine/server/devvitEntry.ts` | Replaces existing file (diff carefully) | 5838 | `75c952a92cfef001445443b4b375b828bd080d99e4a067e7d4259f831f288eff` | Imports `express`, `../engine/*`, `./storage`, `./expressRouter`; check `@devvit/web/server` `reddit`/`context` compatibility |
| 12 | `reddit-games/zen-town-rise-and-shine/tests/zenTown.test.ts` | `reddit-games/zen-town-rise-and-shine/tests/zenTown.test.ts` | Replaces existing file (merge/adapt UI check) | 55373 | `af8f12ce215e93242c5706e23b3cbeba32aad3aefcd41248c434ba1fd4091ac1` | Imports `../../../src/services/payflowMath` (monorepo root test parity); 17/17 assertions including 0-AP hint, UI guards, and same-actor/cross-actor concurrency + queue recovery + sanitized errors |
| 13 | `reddit-games/zen-town-rise-and-shine/assets/crest-emblem.jpg` | `reddit-games/zen-town-rise-and-shine/assets/crest-emblem.jpg` | Verify / keep identical binary | 856545 | `a4bf71b27d0e52057ad529476f0d2bff6794e4aa7b4927824ba73d07cd670fe3` | Served via `${assetBase}/crest-emblem.jpg` |
| 14 | `reddit-games/zen-town-rise-and-shine/assets/dawn-hero.jpg` | `reddit-games/zen-town-rise-and-shine/assets/dawn-hero.jpg` | Verify / keep identical binary | 1141548 | `3d3de2c5d1d802670660b09ee1754e97f11c9e114ad8e5e1b858999aba4ec12b` | Served via `${assetBase}/dawn-hero.jpg` |
| 15 | `reddit-games/zen-town-rise-and-shine/assets/mascot-sunny.jpg` | `reddit-games/zen-town-rise-and-shine/assets/mascot-sunny.jpg` | Verify / keep identical binary | 749587 | `b9a73726386f6ebe3ee4cd143ff344a2aba1f3411c8c2e094e0486282e965fa8` | Served via `${assetBase}/mascot-sunny.jpg` |

---

## 2. Included Package Documentation (`5` Docs)
- `MANIFEST.json` — Machine-readable manifest, exact SHA-256 hashes, byte counts, standalone reproduction config, and protected-file exclusions
- `MANIFEST.md` — This canonical package manifest & integration map
- `DEPENDENCY_MAP.md` (5704 bytes, SHA-256 `d43c7ce8871e7aca7da2adf69f7941470d153131f25029e46a5990091745df17`)
- `RECONCILIATION_GUIDE.md` (8302 bytes, SHA-256 `2edcec1ee0ff7d6a355e9646c0f8734eac747e335d0fa070f51ce91f35f01467`)
- `VERIFICATION_CHECKLIST.md` (5512 bytes, SHA-256 `17a2f1fa0b92b4c58407b8ab30b55604fcc24ddd86c1c934682b9b649ac701b3`)

---

## 3. Standalone Host Reproduction Configuration
- **Routes:** `/zen-town` (standalone), `/?tab=zen-town` (hosted tab), `/api/zen-town/*` (Express router mounted in `server.impl.ts`)
- **Static Assets:** Copy `assets/*.jpg` to `public/zen-town/*.jpg`
- **Host Commands:** `npm run dev` (port `3000`), `npm run lint`, `npm run test:zentown` (`17/17`), `npm run build:dev`

---

## 4. Protected Files — Do Not Overwrite
Keep the existing GitHub/Codespaces versions of these `10` protected files (plus root Dr. T host modules):
1. `reddit-games/zen-town-rise-and-shine/devvit.json`
2. `reddit-games/zen-town-rise-and-shine/package.json`
3. `reddit-games/zen-town-rise-and-shine/tsconfig.json`
4. `reddit-games/zen-town-rise-and-shine/vite.devvit.config.ts`
5. `reddit-games/zen-town-rise-and-shine/client/game.tsx`
6. `reddit-games/zen-town-rise-and-shine/client/main.tsx`
7. `reddit-games/zen-town-rise-and-shine/client/index.html`
8. `reddit-games/zen-town-rise-and-shine/client/index.css`
9. `reddit-games/zen-town-rise-and-shine/server/devvitRuntimeEntry.ts`
10. `reddit-games/zen-town-rise-and-shine/server/devvit.d.ts`

---

## 5. Known Limitations
- **Process-local Redis mutex:** `DevvitRedisZenTownStore.runSerialized()` (`server/storage.ts`) serializes `zt:town` read-modify-write operations inside a single Node isolate (`mutexQueue`) and does **not** guarantee cross-instance Redis atomicity across concurrent Devvit containers.
- **Unverified outside AI Studio:** Codespaces `@devvit/web/client` and `@devvit/web/server` builds, live Reddit Devvit post/Redis playtest, and physical iPad Safari testing.
