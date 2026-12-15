# 04 — Screenshot Capture Plan, Gameplay Video Plan & Devpost Link Register

## 1. Required Screenshot Capture Plan (`BLOCKED` / `NOT TESTED`)

Save unedited captures into `docs/evidence/afterlight/` using these exact filenames:

| Capture File | Environment | Exact Moment to Capture | Status |
|---|---|---|---|
| `editor_world_overview.png` | Horizon Studio / Desktop Editor | 3D Valley hierarchy + `Camp_Hearth_Plaza`, 5 nodes, 7 building plots, Beacon Ridge visible | **`NOT TESTED`** |
| `editor_preview_console.png` | Horizon Studio / Desktop Editor | Preview Mode running with Script Console showing `0` compile or runtime errors | **`NOT TESTED`** |
| `mob01_launch.png` | Physical Phone (Meta Horizon App) | Spawn at `Spawn_Dawn_Overlook` with Day `1/30` HUD + valley unobstructed | **`NOT TESTED`** |
| `mob02_tutorial.png` | Physical Phone | Tutorial `1/4` banner visible (and Pause `Replay Tutorial` check) | **`NOT TESTED`** |
| `mob03_hud_layout.png` | Physical Phone | Screen Overlay showing notch/home-bar safe-area clearance & `[Camp]` active tab | **`NOT TESTED`** |
| `mob05_gather_craft.png` | Physical Phone | Walking into Orchard/Spring trigger + `Craft` tab *Purified Water* `[CRAFT]` | **`NOT TESTED`** |
| `mob06_build_era2.png` | Physical Phone | Constructed Shelter/Waterworks/Forge + visible Era 2 Wind Turbines | **`NOT TESTED`** |
| `mob08_crisis.png` | Physical Phone | Day 3 `Silted Wellspring` Crisis overlay with clear non-overflowing buttons | **`NOT TESTED`** |
| `mob09_muted.png` | Physical Phone | `SFX: MUTED` active with `[WARN]`/`[OK]` non-color HUD alert line visible | **`NOT TESTED`** |
| `mob10_ppv_reload.png` | Physical Phone | Restored Day 4+ settlement immediately after leaving & rejoining world | **`NOT TESTED`** |
| `mob11_ending_restart.png` | Physical Phone | `FLOURISHING` Solar Beacon Ignition overlay + `Play Again` clean Day 1 reset | **`NOT TESTED`** |
| `horizon_public_listing.png` | Horizon Worlds Public Storefront | Live Public listing showing Title, `Survival & Resource Management`, `English`, Cover Art | **`BLOCKED`** |
| `devpost_submission_receipt.png` | Devpost Submission Confirmation | Final submitted entry receipt on `https://mhcp-game-build.devpost.com/` | **`BLOCKED`** |

---

## 2. Continuous Gameplay Video Recording Plan (`NOT TESTED`)

- **Target Filename:** `docs/evidence/afterlight/afterlight_mobile_playtest.mp4`
- **Format:** Unedited screen recording from a physical iOS or Android phone (`1080p` portrait/landscape matching mobile play orientation, `3–5 minutes`).
- **Required Sequence:**
  1. Launch AFTERLIGHT from Meta Horizon mobile app (`Day 1/30`, Dawn Overlook).
  2. Dismiss Tutorial -> walk avatar into Resource Node Triggers (`Orchard`, `Spring`) -> verify HUD & SFX/VFX.
  3. Open `Craft` (`Purified Water`), `Build` (`Shelter Quarter` / `Waterworks`), and `Camp` (`workers +/-`).
  4. Walk into `Station_ResearchBench` (`Tech` auto-open) -> unlock Era II innovation -> show 3D valley evolution.
  5. Advance to Day 3 Crisis -> resolve decision cleanly -> demonstrate `SFX: MUTED` visual alert clarity.
  6. Exit & rejoin world to prove `Afterlight:CampaignState` persistence, then show Beacon ignition / clean `Restart`.

---

## 3. Devpost Link Register

| Link Field | Value | Verification Status |
|---|---|---|
| **Source Code — GitHub** | `https://github.com/Zenieverse/Dr.-T` *(Tree: `https://github.com/Zenieverse/Dr.-T/tree/main/horizon-worlds/afterlight`)* | **`VERIFIED`** *(Last synced `main` @ `a519dc1179cba6d2052b6314401e357421a4fbdc`; Phase 8 refinements staged for GitHub Sync)* |
| **Horizon Studio Game (Public URL)** | `PENDING — NOT YET PUBLISHED` | **`PENDING PUBLICATION`** *(Blocked on Studio/Editor assembly, mobile QA & Public publish)* |
| **Dr. T Browser Version** | `NOT DEPLOYED` *(Public unauthenticated production URL does not exist yet; see `05_WEB_DEPLOYMENT_PLAN.md`. Authenticated AI Studio Shared Preview: `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/afterlight`)* | **`BLOCKED`** *(Requires public unauthenticated deploy & external browser check)* |
