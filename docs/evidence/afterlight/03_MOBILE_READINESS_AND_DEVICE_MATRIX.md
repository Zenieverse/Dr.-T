# 03 — Mobile Readiness Report & Physical Device Testing Matrix

## 1. Mobile UI Engineering Audit (`VERIFIED` in Code / `NOT TESTED` on Physical Devices)

| Requirement | Implementation in `AfterlightMobileUI.ts` & `AfterlightWorldManager.ts` | Automated Verification |
|---|---|---|
| **Minimum `44px` Touch Targets** | Every `ui.Pressable` created via `actionButton()` enforces `minHeight: 44`, `paddingVertical: 10`, `paddingHorizontal: 12` | **`PASS — MOCKED`** (`54` Pressables audited `>=44px`; phone touch ergonomics `NOT TESTED`) |
| **Safe-Area Spacing** | Root `Screen Overlay` `ui.View` applies `paddingTop: 28`, `paddingBottom: 22`, `paddingLeft: 14`, `paddingRight: 14` to clear notches and bottom home bars | **`PASS — MOCKED`** (Style bounds verified; visual notch fit `NOT TESTED`) |
| **Readable Non-Color Resource & Alert Indicators** | Compact header, net `+Fd / +Wa` forecasts, `[OK]` / `[LOW]` / `[WARN: LOW FOOD]` / `[WARN: LOW WATER]` / `[CRIT: HEALTH]`, plus `[CRAFT]` / `[BUILD]` / `[NEED MATS]` / `[LOCKED]` / `[DONE]` / `[MAX]` tags and `[Camp]` active-tab brackets | **`PASS — MOCKED`** (Text bindings verified; arm's-length phone legibility `NOT TESTED`) |
| **Scrollable Menus** | Each tab body (`Camp`, `Craft`, `Build`, `Tech`) uses `ui.ScrollView({ style: { maxHeight: 220, marginTop: 6 } })` with full-width rows on `Craft`, `Build`, and `Tech` | **`PASS — MOCKED`** (UI tree verified; finger scroll inertia `NOT TESTED`) |
| **Mobile-First Onboarding** | 4-step Tutorial banner (`Skip Tutorial` button + `Pause -> Replay Tutorial` restore) + dynamic `Objective:` banner + blocked-action status hints | **`PASS — MOCKED`** (State transitions verified) |
| **Disconnect / Reconnect State Stability** | Authoritative per-player `playerStates` map + `Afterlight:CampaignState` PPV save (`OnPlayerExitWorld` flush with unentered-player write guard) + in-memory session retention if PPV is absent + `AfterlightRequestSyncEvent` on client mount | **`PASS — MOCKED`** (Harness verified across simulated disconnect/reconnect) |

---

## 2. iOS & Android Physical Device Testing Matrix (`NOT TESTED`)

> Run every row below on real smartphones using the unlisted/preview Horizon build before switching visibility to **Public**. Mark `PASS` or `FAIL` only after physical execution.

| Test ID | Target Device Class | Platform / OS | Scenarios Covered (`docs/AFTERLIGHT_MOBILE_QA.md`) | Expected Outcome | Status | Tester & Date |
|---|---|---|---|---|---|---|
| **DEV-IOS-01** | Modern Notched iPhone *(e.g., iPhone 14/15/16, 390–430pt width)* | iOS (Meta Horizon App) | `MOB-01`..`MOB-05` (Launch, Tutorial, Safe Area vs Dynamic Island & Home Bar, Gather Triggers, Craft) | Zero clipping behind notch/home bar; crisp text; `>=44px` taps; triggers & Craft responsive | **`NOT TESTED`** | `[PENDING]` |
| **DEV-IOS-02** | Modern Notched iPhone | iOS (Meta Horizon App) | `MOB-06`..`MOB-12` (Build/Era 2–3, Crew Workers, Crisis, `SFX: MUTED` audio halt, PPV Exit/Relaunch, Ending/Restart, Video Soak) | Ambient & SFX mute cleanly; PPV restores Day/buildings after app close; smooth FPS | **`NOT TESTED`** | `[PENDING]` |
| **DEV-AND-01** | Compact Android *(360dp width, e.g., Pixel / Galaxy)* | Android (Meta Horizon App) | `MOB-01`..`MOB-05` (Safe Area vs Punch-Hole/Nav Bar, `ScrollView` wrapping on `360px` width, Touch Targets) | No clipped `Craft`/`Build`/`Tech` text labels; smooth scrolling; zero mis-taps | **`NOT TESTED`** | `[PENDING]` |
| **DEV-AND-02** | Compact or Mid-Range Android | Android (Meta Horizon App) | `MOB-06`..`MOB-12` (Full Era Progression, Crisis, Muted Audio, PPV Exit/Relaunch, Victory/Collapse/Restart, Thermal Stability) | Clean PPV persistence across process kill/rejoin; zero crashes over 15–30 min soak | **`NOT TESTED`** | `[PENDING]` |
| **DEV-CROSS-01** | Secondary Non-Owner Tester Device | iOS or Android | Non-owner launch of **Public** Horizon URL | Public world loads cleanly for non-creator account; isolated PPV save created | **`NOT TESTED`** | `[PENDING]` |
