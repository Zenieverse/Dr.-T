# 02 — Automated Build, Typecheck, Parity & Route Test Logs

All checks below ran directly in the AI Studio workspace against the actual codebase. Automated harness checks verify simulation parity, TypeScript bundling, mocked Horizon API wiring, and local web serving—they are **not** physical Horizon Studio or smartphone verification.

| Check | Command | Result | Scope & Measured Output |
|---|---|---|---|
| **Web Core Engine & Edge Cases** | `npm run test:afterlight` | **`PASS`** (`9/9` groups) | Initial presets, 5 resource nodes, crafting, buildings, workers, tech/Eras, crises, victory/collapse endings, `9999` clamp, corrupt/`v1` save migration |
| **Horizon Integration Parity & Edge Cases** | `npm run test:afterlight:horizon` | **`PASS`** (`13/13` groups) | Compiles all 5 `.ts` scripts via `esbuild` CJS; tests `NetworkEvent`/`LocalEvent`, PPV `v1->v2` migration (`<10KB`), mute + `stop()`, tutorial skip/replay, `AfterlightStationTrigger`, Crisis restart, `getServerPlayer()` guard, `AfterlightRequestSyncEvent`, disconnected handle `safePlayerId()`, no-PPV reconnect preservation, `mobileHudEntity.owner.set()`, safe-area padding (`>=24` top / `>=18` bottom), and `54` `>=44px` Pressables (`1.60ms` 30-day soak) |
| **TypeScript Typecheck** | `npm run lint` (`tsc --noEmit`) | **`PASS`** (`0` errors) | Full repo typecheck |
| **Production Build** | `npm run build` | **`PASS`** | Generates `dist/` Vite bundle (`AfterlightGame` confirmed in `dist/assets/*.js`) and `dist/server.cjs` |
| **Local Web Routes** | `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/?tab=afterlight` & `/afterlight` | **`PASS`** (`HTTP 200`) | Both tab route and standalone route serve HTML (`TITLE_MENU` & `PLAYING` SSR verified via `react-dom/server`) |
| **Live Horizon Studio Import & Runtime** | Meta Horizon Studio GUI + Preview | **`NOT TESTED`** | Requires user Meta account & Horizon Studio access (cannot be assumed identical to Desktop Editor) |
| **Live Desktop Editor Compile & Preview** | Meta Horizon Desktop Editor Script Console | **`NOT TESTED`** | Requires opening Desktop Editor & executing Part A (`11/11`) checklist |
| **Physical Mobile Playtest** | Meta Horizon mobile app (`iOS`/`Android`) | **`NOT TESTED`** | Requires real smartphone + preview/unlisted Horizon world link |
