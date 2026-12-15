# AFTERLIGHT — Release Candidate Master Sign-Off Checklist
## Competition: Meta Horizon Creator Competition — Game Build 2026

**Official Competition Schedule (`https://mhcp-game-build.devpost.com/rules` verified):**
- **Entry Period:** November 23, 2026 (10:00 AM PT) – **December 18, 2026 (1:00 PM PT)** *(Dec 19, 2026 4:00 AM Vietnam time)*
- **Judging Window:** December 19, 2026 (10:00 AM PT) – January 15, 2027 (6:00 PM PT)
- **Winner Announcement:** On or before January 22, 2027
- **Eligibility & Prize Track:** Active MHCP member, original English game built with Horizon Create/Studio, Mobile-playable, **Survival & Resource Management** genre, **Public** visibility, first published inside the entry window.

---

## Gate A — Code, Parity & Automated Verification (`PASS — LOCAL` / `PASS — MOCKED`)
- [x] **Core Simulation Parity (`PASS — LOCAL`):** 5 raw resources, 5 crafting conversions, 7 buildings (`L0–L3`), 4 worker roles, 8 technologies (`3 Eras`), deterministic seeded crises with zero-cost fallback choice, `FLOURISHING` / `FRAGILE` / `COLLAPSE` endings, resource cap `9999`, `v1 -> v2` migration.
- [x] **Per-Player & Runtime Safety (`PASS — MOCKED`):** `playerStates` map isolation, `targetPlayerId` Screen Overlay scoping (`Snapshot` & `OpenTab`), exit-save guard, cancelled save debounce on restart/exit, mute gating (`SFX: MUTED`), `Replay Tutorial`, `AfterlightStationTrigger`.
- [x] **Automated Suites Passing:** `npm run test:afterlight` (`9/9` `PASS — LOCAL`), `npm run test:afterlight:horizon` (`13/13` `PASS — MOCKED`), `npm run lint` (`0` errors `PASS — LOCAL`), `npm run build` (`PASS — LOCAL`).
- [ ] **GitHub Sync (`main`):** Base verified on `main` @ `a519dc1179cba6d2052b6314401e357421a4fbdc`; click **GitHub Sync** in Google AI Studio to commit & push Phase 8 source and documentation refinements onto `main`.

## Gate B — Live Horizon Studio / Desktop Editor Validation (`NOT TESTED` / `BLOCKED` — Pending Manual Run)
- **Editor / Studio Version:** `[PENDING]` · **World ID:** `[PENDING]` · **Date:** `[PENDING]` *(Test Horizon Studio and Desktop Editor separately; never assume identical runtime execution without verifying both.)*
- [ ] New **Blank World** created (not a remix/template) titled `AFTERLIGHT — Rebuild the Last Civilization` (`English`, `Max Players: 1`, Mobile enabled)
- [ ] 5 scripts copied from `horizon-worlds/afterlight/` cleanly while Editor closed → `0` compile errors & `0` Console warnings
- [ ] PPV Group `Afterlight` → `CampaignState` created; all `26` `WorldManager` props (including optional `mobileHudEntity`), `14` triggers, & `MobileHUD_Gizmo` (`Screen Overlay`) wired per `docs/AFTERLIGHT_EDITOR_WIRING_MATRIX.md`
- [ ] Full Preview campaign playthrough passed: gather all 5 nodes, craft all 5 recipes, build/upgrade all 7 buildings, assign 4 crew roles, research across 3 Eras, resolve Day 3 crisis, test Mute, Skip & Replay Tutorial, verify exit/re-enter PPV save/load, trigger all 3 endings, verify clean Restart
- [ ] Saved evidence `editor_world_overview.png` + `editor_preview_console.png` under `docs/evidence/afterlight/`

## Gate C — Physical Mobile QA Validation (`NOT TESTED` / `BLOCKED` — Pending Manual Run)
- **Device & OS:** `[PENDING]` · **Horizon App Version:** `[PENDING]`
- [ ] Completed `MOB-01` through `MOB-12` in `docs/AFTERLIGHT_MOBILE_QA.md` inside Meta Horizon app on a physical smartphone (`>= 44px` tap targets, safe areas, legibility, muted play, PPV reload, Beacon Stage 3 ending, Restart)
- [ ] Saved unedited `mob01..mob11` screenshots & continuous `afterlight_mobile_playtest.mp4`

## Gate D — Store Metadata, Cover Art & Public Publication (`PENDING PUBLICATION`)
- **Store Title:** `AFTERLIGHT — Rebuild the Last Civilization`
- **Genre:** `Survival & Resource Management` · **Language:** `English` · **Visibility:** `Public`
- **Short Description:** `Lead six valley survivors after global collapse. Gather resources, craft gear, research clean tech, survive crises, and ignite the Great Solar Beacon.`
- **Cover Art Specification:** `16:9` high-res key visual (`src/assets/images/afterlight_settlement_dawn_1797227477127.jpg` or high-res in-engine valley dawn capture, original Zenieverse artwork, zero external/AI watermark artifacts, clear readable focal Beacon/camp silhouette).
- **Controls Note:** Walk into glowing valley resource nodes, building pads, and stations—or tap the one-handed bottom HUD tabs (`Camp`, `Craft`, `Build`, `Tech`) and `Advance Day`.
- [ ] Published **Public** for the first time before **December 18, 2026 at 1:00 PM PT** & verified public URL loads cleanly on a separate mobile device/account. *(Horizon Public URL: `PENDING — NOT YET PUBLISHED`)*

## Gate E — Devpost Submission & Mandatory Post-Deadline Freeze (`BLOCKED` — Pending Gates B–D)
- [ ] Updated `docs/AFTERLIGHT_DEVPOST_SUBMISSION.md` with verified public Horizon URL, real screenshots, and gameplay video
- [ ] Submitted manually on `https://mhcp-game-build.devpost.com/` before deadline & saved `devpost_submission_receipt.png`
- [ ] **Judging Freeze Active:** Zero edits, republishes, unpublishing, or visibility changes on the submitted Horizon world until winners are announced (~January 22, 2027); any future iteration happens on a separate unpublished copy.
