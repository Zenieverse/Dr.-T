# Zen Town: Rise and Shine — Release Verification Runbook

- **Repository:** `Zenieverse/Dr.-T`
- **Target Branch:** `feat/zen-town-reddit-game`
- **Project Directory:** `reddit-games/zen-town-rise-and-shine/`
- **Devvit App Slug:** `zen-town-rise-shine`
- **Current Candidate:** `1.0.2-devvit-sdk-20261206` *(supersedes `1.0.1-hardened-20261206`)*
- **Current Archive:** `public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip` (`2,882,787` bytes · SHA-256 `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`)

> Local SDK installation, TypeScript checks, production Devvit client/server builds, `20/20` tests, and HTTP E2E checks have all passed in AI Studio. Complete **authorized external Reddit playtest & physical device QA** (Steps 6–8) only in an authorized developer environment.

---

## Stop Conditions (Halt Immediately If Any Trigger Fires)

1. **Checksum or Archive Mismatch:** `public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip` differs from `2,882,787` bytes / SHA-256 `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`, or `unzip -t` fails.
2. **Failed Checks, Tests, Lint, or Builds:** Any failure in `npm --prefix reddit-games/zen-town-rise-and-shine run check`, `run test`, root `npm run test:zentown`, root `npm run lint`, `npm --prefix reddit-games/zen-town-rise-and-shine run build`, or root `npm run build:dev`.
3. **Unapproved External Action:** Never run `devvit playtest`, `devvit upload`, `devvit install`, or Reddit posting actions without explicit operator authorization.

---

## Operator Verification Sequence

### Step 1 — Verify Repository, Branch & Clean Workspace
```bash
pwd
git branch --show-current
git status --short --branch
```

### Step 2 — Verify Candidate Archive Integrity
```bash
wc -c public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip
sha256sum public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip
unzip -t public/ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE.zip
```
Expected size: `2882787` bytes. Expected SHA-256: `c60d5aa946a1162c27200925ffdee3360bf0b1f8280a2ecbb02a39a8b91b9b72`. *(Note: `*.zip` is excluded by `.gitignore` when cloning cleanly from git; regenerate or transfer from `ZEN_TOWN_DEVVIT_SDK_SOURCE_PACKAGE/` if needed.)*

### Step 3 — Verify Locked SDK Install & Devvit Config Files
Confirm exact lockfile packages (`@devvit/web@0.15.6`, `devvit@0.15.6`) and intact integration files (`devvit.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.devvit.config.ts`, `client/main.tsx`, `client/index.html`, `client/index.css`, `server/devvitRuntimeEntry.ts`, `server/devvit.d.ts`):
```bash
npm --prefix reddit-games/zen-town-rise-and-shine ci --no-audit --no-fund
npm --prefix reddit-games/zen-town-rise-and-shine ls @devvit/web devvit
```

### Step 4 — Re-Run Real-SDK Checks, Builds, Tests & Root Lint
```bash
npm --prefix reddit-games/zen-town-rise-and-shine run check
npm --prefix reddit-games/zen-town-rise-and-shine run test
npm run test:zentown
npm run lint
npm --prefix reddit-games/zen-town-rise-and-shine run build
npm run build:dev
```
Confirm generated `dist/client/` (`index.html`, `./assets/*.css`, `./assets/*.js`, `3` `.jpg` assets) and `dist/server/index.cjs` contain zero `serverImportInClientCodePanic`/`clientImportInServerCodePanic` stubs and zero secrets.

### Step 5 — Confirm Two-Instance Redis & Auth Guarantees
Included in `tests/zenTown.test.ts` (`20/20` passing):
- Shared `InMemoryDevvitRedis` with `SET ... NX` TTL lease locks across two independent `DevvitRedisZenTownStore` instances and two independent `createDevvitZenTownApp` servers (`yieldDelayMs: 4`).
- Duplicate `share-reddit` prevention, single-failure save retry recovery, and documented double-failure behavior.
- Logged-out `401`/`403` enforcement in `reddit_devvit` mode.

### Step 6 — Authorized Reddit Playtesting (Separate Approval Required)
1. `npx devvit --version`, `npx devvit whoami`, `npx devvit list apps`
2. *(Optional)* `npx devvit settings set geminiApiKey`
3. With approval: `npx devvit playtest <approved_subreddit>` (or `npm run upload` + `npx devvit install <approved_subreddit>`)
4. Test `/internal/menu/create-daily-post`, `/internal/scheduler/daily-reset`, logged-out visitor view, inline -> expanded launch -> `Close` exit, 4-AP shift -> `Finish Shift & See Outcome` -> reload `COMPLETED` + `409` guard, and `Post to Reddit` comment creation.

### Step 7 — Physical iPad Safari & Mobile/Desktop Reddit WebView QA
Test live Devvit post on physical **iPad Safari**, **Reddit mobile app**, and **desktop browser**:
- Smooth `overflow-y-auto` inline/expanded scrolling, no clipped CTAs or horizontal overflow.
- `>= 44px` touch targets, legible disabled buttons (`disabled:text-slate-600`), interactive diorama buildings, `0-AP` banner, and Sunny advisor parity.

### Step 8 — Record Live Playtest Evidence & Final Promotion Decision
Record tested devices, subreddit/post URLs, and playtest logs before marking live Reddit runtime verified.
