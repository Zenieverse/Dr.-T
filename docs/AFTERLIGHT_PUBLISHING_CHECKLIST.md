# AFTERLIGHT — Meta Horizon Publishing Checklist
## Competition: Meta Horizon Creator Competition — Game Build 2026

**Official Competition Rules (`https://mhcp-game-build.devpost.com/rules`):**
- **Submission Window:** November 23, 2026 (10:00 AM PT) – **December 18, 2026 (1:00 PM PT)**
- **Mandatory Post-Submission Lock Rule:** After **December 18, 2026, 1:00 PM PT**, do **not** update, republish, unpublish, or set the submitted Meta Horizon world to private until competition winners are officially announced (on or before **January 22, 2027**). Any post-submission iteration must happen on a **separate unpublished copy**.

---

### Pre-Publish Gate (Must Be 100% Checked Before Publishing)

1. **Originality, Mechanics & Language**
   - [x] **Original Game Logic & Replayability:** Complete 30-day survival economy (5 raw resources, 5 crafting conversions, 7 buildings `L0–L3`, 8 technologies across 3 Eras, 4 worker roles, seeded consequence engine, 3 difficulty presets, `FLOURISHING` / `FRAGILE` / `COLLAPSE` endings).
   - [x] **Automated Verification Recorded:** Web engine (`npm run test:afterlight` `9/9` `PASS — LOCAL`) and Horizon TS runtime harness (`npm run test:afterlight:horizon` `13/13` `PASS — MOCKED`) pass without errors. *(Mocked harness checks do NOT substitute for live Editor or phone testing.)*
   - [x] **Original Assets & License Compliance:** Custom dawn, storm, survivor portrait, and ignited beacon illustrations created specifically for Afterlight (`src/assets/images/afterlight_*.jpg`), plus custom TypeScript systems (`horizon-worlds/afterlight/`). Zero copied competition templates or third-party unlicensed assets.
   - [x] **100% English In-Game Copy:** Verified all HUD strings, alerts, crises, and UI labels in `horizon-worlds/afterlight/*.ts` and `src/afterlight/` are English.
   - [x] **Selected Genre Match:** `Survival & Resource Management`.

2. **Live Horizon Studio / Desktop Editor & Physical Mobile Sign-Off (`NOT TESTED` / `BLOCKED` — Mandatory Gate)**
   - [ ] **Horizon Scene Import & Assembly:** All 5 scripts from `horizon-worlds/afterlight/` imported cleanly; `Afterlight:CampaignState` PPV created; all `26` `WorldManager` props, `14` triggers, and `1` `Screen Overlay` gizmo wired per `docs/AFTERLIGHT_SCENE_MANIFEST.md` & `docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md`.
   - [ ] **Editor Acceptance Suite Passed (`11/11`):** Every row in `docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md` (Part A) verified inside Meta Horizon Desktop Editor Preview (and independently verified if targeting Horizon Studio).
   - [ ] **Physical Mobile Playtest Passed (`14/14` & `MOB-01`–`MOB-12`):** Complete phone playthrough verified inside the Meta Horizon mobile app per `docs/AFTERLIGHT_ACCEPTANCE_AND_MOBILE_QA.md` (Part B) & `docs/AFTERLIGHT_MOBILE_QA.md`, including PPV leave/rejoin persistence and full campaign -> restart.

3. **Storefront Metadata & Publication**
   - [ ] **Cover Art & Store Screenshots:** Capture clean mobile/world screenshots plus original Afterlight cover art (`afterlight_settlement_dawn` or in-engine valley dawn vista — zero copyrighted external art).
   - [ ] **Horizon World Metadata:**
     - **Title:** `AFTERLIGHT — Rebuild the Last Civilization`
     - **Genre / Category:** `Survival & Resource Management`
     - **Language:** `English`
     - **Visibility / Access:** `Public` (First public release — must NOT have been published publicly prior to November 23, 2026)
   - [ ] **Publish Publicly Before Deadline:** Publish the verified world publicly before **December 18, 2026 at 1:00 PM PT**, copy the live public Horizon Game URL, and confirm it opens from a separate mobile account/device.
   - [ ] **Submit Manually on Devpost:** Paste the live Horizon Game URL and real mobile screenshots into `docs/AFTERLIGHT_DEVPOST_SUBMISSION.md` and submit manually at `https://mhcp-game-build.devpost.com/` before **December 18, 2026 at 1:00 PM PT**.
   - [ ] **Freeze Production World:** Confirm zero edits or republishes occur on the submitted world after publication until judging concludes.
