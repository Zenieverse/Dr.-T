# Devpost Submission Draft — Meta Horizon Creator Competition: Game Build 2026

> **Submission Gate Notice:** All copy below is 100% English and verified strictly against the implemented codebase (`horizon-worlds/afterlight/` + `src/afterlight/`). **Do NOT submit on `https://mhcp-game-build.devpost.com/`** until you have assembled and verified the world in Meta Horizon Studio / Desktop Editor, completed physical mobile QA, published the world **Public**, and replaced the `PENDING` capture placeholders below with real live assets.

---

## Required Submission Fields

### 1. Project Title
**AFTERLIGHT — Rebuild the Last Civilization**

### 2. Selected Genre
**Survival & Resource Management**

### 3. Short Tagline
Lead six survivors from overgrown ruins through escalating valley crises to ignite the Great Solar Beacon in a mobile-first 3D survival strategy game.

### 4. Project Description
Civilization has collapsed, leaving an overgrown valley floor scattered with broken foundations and scarce supplies. In **AFTERLIGHT — Rebuild the Last Civilization**, you command six initial survivors starting on Day 1 with limited rations and four daily Action Points (`AP`). Across a 30-day frontier expedition, you must balance gathering and crafting, construct evolving shelters and clean infrastructure, allocate survivor roles across competing daily needs, research forgotten clean-energy technologies across three eras, weather escalating environmental and council crises, and ignite all three stages of the **Great Solar Beacon**—or endure the 30-day horizon without letting camp Health, Hope, or Population collapse.

### 5. Inspiration
**AFTERLIGHT** was inspired by *An Ultimate Guide to Rebuilding Civilization*—translating the quiet, practical progression of restarting human infrastructure (clean water before metallurgy, metallurgy before glass optics, shelter before winter frost) into a tactile, playable survival sanctuary designed for comfortable mobile play inside Meta Horizon Worlds. Rather than relying on abstract spreadsheets alone, each technological breakthrough visibly transforms the surrounding valley from overgrown ruins into working wind turbines, solar collectors, and an ignited beacon summit.

### 6. Gameplay & Core Loop
- **Five Interconnected Raw Resources:** Gather **Food** (Wild Orchard), **Water** (Clear Spring), **Wood** (Pine Grove), **Stone** (Basalt Ridge), and salvaged **Metal** (Scrap Yard) either by walking into 3D valley triggers (`AfterlightResourceNodeTrigger`) or via one-thumb Camp quick actions (`4 AP/day`).
- **Five Essential Conversions:** Refine raw stream water and timber into **Purified Water** (`+Health`), **Charcoal** (`frost heating & metallurgy`), **Forged Tools** (`harvest yield multiplier`), **Herbal Medicine** (`emergency healing`), and **Solar Glass** (`Era III optics`).
- **Seven Multi-Tier Buildings (`L0–L3`):** Build and upgrade **Shelter Quarter** (*Canvas Lean-To* → *Timber Longhouse* → *Insulated Courtyard*), **Waterworks**, **Solar Greenhouse**, **Timber Mill**, **Salvage Forge**, **Field Clinic**, and the **Great Solar Beacon**—driving `14` scene visibility transitions across three Eras.
- **Four Crew Roles & Live Trade-Offs:** Reassign survivors between **Foragers**, **Timber & Quarry**, **Salvage Crew**, and **Camp Medics** while monitoring live daily net forecasts (`Food Net`, `Water Net`).
- **Eight Technologies Across Three Eras:** Progress from *Slow-Sand Filtration* and *Compost & Crop Rotation* into Era II (*Charcoal Metallurgy*, *Reinforced Timber Framing*, *Botanical Tinctures*, *Hydro-Mechanical Wheel*) and Era III (*Photovoltaic Glass*, *Horizon Beacon Optics*).
- **Seeded Escalating Crises & Three Endings:** Navigate *Silted Wellspring*, *Stranded Valley Travelers*, *Sweeping Ash Squall*, *Valley Fever Outbreak*, *Sudden Valley Freeze*, and *Ration & Charter Vote* (each guaranteed to include a zero-softlock emergency choice) to achieve **FLOURISHING (`Solarpunk Sanctuary`)**, **FRAGILE (`Resilient Citadel`)**, or **COLLAPSE (`Silent Camp` / `Settlement Abandoned`)**, with three difficulty modes (*Solarpunk*, *Frontier*, *Hardship*) and clean one-tap Restart.

### 7. How It Was Built
- **Meta Horizon TypeScript Package (`horizon-worlds/afterlight/`):** Written in clean TypeScript targeting `horizon/core` and `horizon/ui` across five focused modules (`AfterlightTypes.ts`, `AfterlightSimulation.ts`, `AfterlightWorldManager.ts`, `AfterlightInteractables.ts`, `AfterlightMobileUI.ts`) intended for single-player sanctuary worlds (`Max Players: 1`) inside Meta Horizon Studio / Desktop Editor.
- **Spatial Triggers & Audio/VFX Hooks:** Walking into Valley Nodes (`AfterlightResourceNodeTrigger`), Building Pads (`AfterlightBuildingPadTrigger`), and Camp/Research Stations (`AfterlightStationTrigger`) dispatches typed `hz.NetworkEvent` actions, plays mute-aware `AudioGizmo` SFX (`gather`, `craft`, `build`, `warning`, `crisis`, `victory`, `collapse`, looping ambient), fires `ParticleGizmo` bursts, and updates HUD state.
- **Mobile-First Screen Overlay (`horizon/ui`):** Built as a thumb-zone `ui.UIComponent` (`Screen Overlay`) with safe-area padding (`28px` top / `22px` bottom), four compact tabs (`Camp`, `Craft`, `Build`, `Tech`), scrollable panels (`ui.ScrollView`), reactive `[CRAFT]` / `[NEED MATS]` / `[LOCKED]` / `[DONE]` labels, non-color `[WARN]` / `[CRIT]` status badges, `SFX: MUTED` support, and `>= 44px` touch buttons keeping the 3D valley clear.
- **Dual-Parity Development & Harness Verification:** Validated against a standalone browser reference build (`src/afterlight/`) via `9/9` web engine tests (`PASS — LOCAL`) and `13/13` Horizon TypeScript tests running in an `esbuild` + mocked `horizon/core` / `horizon/ui` harness (`PASS — MOCKED`), before live Editor assembly and physical mobile testing.

### 8. Technical Implementation
- **Deterministic Pure Simulation (`AfterlightSimulation.ts`):** Separates game state rules from Horizon engine APIs (`zero DOM`, `zero window`), enforces `MAX_RESOURCE_CAPACITY = 9999`, implements `v1 -> v2` save schema migration (`migrateHorizonCampaign`), and computes snapshots containing live net food/water forecasts and objective guidance.
- **Authoritative State & Recovery (`AfterlightWorldManager.ts`):** Exposes `26` Inspector properties (`2` config, `8` `AudioGizmo`, `1` `ParticleGizmo`, `14` visibility containers, `1` optional `mobileHudEntity` ownership target), isolates per-player `Map<string, AfterlightCampaignState>` state, guards `player.id` reads (`safePlayerId`), skips exit saves for uninitialized handles, and serializes JSON saves under Player Persistent Variable `Afterlight:CampaignState` with a `350ms` debounce.
- **Execution-Context & Mount Sync Safety (`AfterlightMobileUI.ts`):** Detects Default/Server vs Local ownership via `world.getServerPlayer()` vs `world.getLocalPlayer()`, filters snapshots and station tab switches by `targetPlayerId` when running in Local mode, and emits `AfterlightRequestSyncEvent` on client mount so initial HUD state is never lost.

### 9. Challenges
- **Designing Zero-DOM Mobile UI Without Per-Tick Rebuilds:** Custom UI in Horizon cannot rely on React DOM or CSS Grid; we structured `AfterlightMobileUI` around pre-bound `ui.Binding` primitives and `ui.UINode.if` overlays so state updates remain concise and low-overhead on mobile screens.
- **Handling Server vs. Local Custom UI Ownership Safely:** Depending on world setup, `Screen Overlay` scripts can run in Local player ownership or Default server ownership; adding `getServerPlayer()` guards, `mobileHudEntity.owner.set(player)` support, and `AfterlightRequestSyncEvent` handshakes prevented both dropped snapshots and cross-player leaks.
- **Preventing Softlocks & Corrupted Save Failures:** Ensuring late-game crises always remain resolvable required invariant testing for at least one zero-cost choice per crisis, strict `9999` resource clamping, and defensive schema migration for incomplete or absent persistent storage variables.

### 10. Accomplishments
- Built a complete, deterministic 30-day survival-and-civilization engine with `5` raw resources, `5` conversions, `7` three-tier buildings, `8` technologies across `3` eras, `4` crew roles, `6` multi-choice crises, `3` endings, and clean campaign restarts.
- Created an end-to-end Horizon TypeScript module suite (`26` WorldManager props, `14` world triggers, `1` mobile Screen Overlay HUD) verified locally via `npm run lint` (`0` errors), `npm run build`, `9/9` web engine tests (`PASS — LOCAL`), and `13/13` mocked Horizon harness tests (`PASS — MOCKED`).
- Enforced accessible, mobile-first interaction patterns (`54` `>=44px` `Pressable` targets, safe-area insets, non-color `[WARN]`/`[CRIT]` text indicators, Tutorial skip & replay, and full mute gating).

### 11. What Was Learned
- Separating pure deterministic simulation (`AfterlightSimulation.ts`) from engine bindings (`AfterlightWorldManager.ts`) makes automated regression testing, seeded replay checks, and dual-platform parity practical even before live Editor playtesting.
- Explicit defensive programming around Horizon-specific edge cases—such as unconfigured PPVs during early prototypes, disconnecting player `.id` lookups, and `Screen Overlay` ownership context differences—eliminates fragile assumptions prior to importing into the Editor.

### 12. Future Development
- **Live Editor Assembly & Physical Mobile Playtesting:** Import scripts into Meta Horizon Desktop Editor / Studio, assemble the full 3D valley from `docs/AFTERLIGHT_SCENE_MANIFEST.md`, and run physical iOS/Android playtests (`MOB-01`–`MOB-12`) to verify safe-area spacing, scrolling ergonomics, `AudioGizmo.stop()` driver behavior, and PPV round-trip saves.
- **Extended Valley Content (Post-Competition):** Explore additional crisis archetypes, seasonal weather modifiers, and optional milestone landmarks on a separate unpublished copy once judging concludes.

### 13. Published Meta Horizon Game URL *(Mandatory Before Submit)*
`PENDING — NOT YET PUBLISHED`

### 14. Gameplay Video & Screenshots *(Mandatory Before Submit)*
- **Continuous Gameplay Video:** `PENDING — NOT YET CAPTURED` *(Target: `docs/evidence/afterlight/afterlight_mobile_playtest.mp4`)*
- **Screenshot 1 (Launch / Tutorial / HUD):** `PENDING — NOT YET CAPTURED` *(Target: `docs/evidence/afterlight/mob01_launch.png`)*
- **Screenshot 2 (Valley Gathering & Building Upgrade):** `PENDING — NOT YET CAPTURED` *(Target: `docs/evidence/afterlight/mob06_build_era2.png`)*
- **Screenshot 3 (Crisis Decision / Beacon Ignition):** `PENDING — NOT YET CAPTURED` *(Target: `docs/evidence/afterlight/mob08_crisis.png` / `mob11_ending_restart.png`)*

### 15. Credits & Originality / Asset-Rights Declaration
All TypeScript game systems, survival simulation rules, Horizon UI layouts, and custom reference artwork (`afterlight_settlement_dawn`, `afterlight_survivor_portrait`, `afterlight_crisis_storm`, `afterlight_beacon_victory`) were originally created by **Zenieverse** for **AFTERLIGHT — Rebuild the Last Civilization**. No competition starter templates, remixes, or unlicensed third-party assets are included.

### 16. Known Limitations & Verification Disclosure
- Live **Horizon Studio**, live **Horizon Desktop Editor**, and **physical mobile device** runtime tests have **`NOT TESTED`** status until executed directly inside Meta Horizon tools under the creator account.
- Horizon 3D scene geometry is assembled manually inside the Editor following `docs/AFTERLIGHT_SCENE_MANIFEST.md`, as Meta Horizon stores binary world scenes inside the project rather than as external `.ts` assets.
- Tuned and scoped as a single-player sanctuary experience (`Max Players: 1`), while maintaining per-player PPV and event isolation (`targetPlayerId`) to avoid collisions in multi-tester preview rooms.

---

## Final Pre-Submit Verification Checklist
- [ ] Horizon world assembled from a brand-new Blank World (`11/11` Editor checks passed — `NOT TESTED`)
- [ ] Physical smartphone QA completed in Meta Horizon app (`MOB-01`–`MOB-12` passed — `NOT TESTED`)
- [ ] World published **Public** for the first time before **December 18, 2026 at 1:00 PM PT** (`Dec 19, 2026 4:00 AM Vietnam time`) — `PENDING PUBLICATION`
- [ ] `PENDING — NOT YET PUBLISHED` URL and `PENDING — NOT YET CAPTURED` screenshot/video fields replaced with real verified assets
- [ ] Devpost entry submitted manually by Zenieverse & confirmation receipt saved (`docs/evidence/afterlight/devpost_submission_receipt.png`)
- [ ] Submitted Horizon world frozen (zero edits, republishes, or unpublishing until after winner announcement)
