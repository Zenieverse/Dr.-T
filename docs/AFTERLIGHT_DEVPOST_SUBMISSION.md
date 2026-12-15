# Devpost Submission Draft — Meta Horizon Creator Competition: Game Build 2026

> **Submission Gate Notice:** All copy below is 100% English and verified against the implemented codebase (`horizon-worlds/afterlight/` + `src/afterlight/`). **Do NOT submit on `https://mhcp-game-build.devpost.com/`** until you have assembled and verified the world in Meta Horizon Desktop Editor, passed physical mobile QA, published the world **Public**, and replaced the `[PENDING ...]` placeholders below with your real live Horizon URL and unedited captures.

---

## Required Submission Fields

### 1. Project Title
**AFTERLIGHT — Rebuild the Last Civilization**

### 2. Selected Genre
**Survival & Resource Management**

### 3. Short Tagline
Guide six survivors from overgrown ruins through escalating valley crises to ignite the Great Solar Beacon in a mobile-first 3D survival strategy game.

### 4. Full English Description (Original Concept & Player Objective)
Civilization has collapsed, leaving an overgrown valley floor scattered with broken foundations and scarce supplies. In **AFTERLIGHT — Rebuild the Last Civilization**, you lead six initial survivors starting on Day 1 with limited rations and four daily Action Points. Your mission across a 30-day frontier campaign is to balance gathering and crafting, construct evolving shelters and renewable infrastructure, allocate survivor roles across competing daily needs, research forgotten clean-energy technologies across three eras, weather escalating environmental and council crises, and ignite all three stages of the **Great Solar Beacon**—or endure the frontier without losing camp health or community hope.

### 5. Core Gameplay Loop & Distinguishing Mechanics
- **Five Interconnected Raw Resources:** Gather **Food** (Wild Orchard), **Water** (Clear Spring), **Wood** (Pine Grove), **Stone** (Basalt Ridge), and salvaged **Metal** (Scrap Yard) either by walking into 3D valley resource triggers (`AfterlightResourceNodeTrigger`) or via one-thumb quick actions.
- **Five Essential Conversions:** Refine raw stream water and timber into **Purified Water** (`+Health`), **Charcoal** (`frost heating & metallurgy`), **Forged Tools** (`harvest yield multiplier`), **Herbal Medicine** (`emergency healing`), and **Solar Glass** (`Era III optics`).
- **Seven Multi-Tier Buildings (`L0–L3`):** Build and upgrade **Shelter Quarter** (Canvas Lean-To → Timber Longhouse → Insulated Courtyard), **Waterworks**, **Solar Greenhouse**, **Timber Mill**, **Salvage Forge**, **Field Clinic**, and the **Great Solar Beacon**—watching the 3D valley transform from ruined stone frames to wind turbines, solar arrays, and an ignited Beacon tower.
- **Four Crew Roles & Real Trade-Offs:** Shift survivors between **Foragers**, **Timber & Quarry**, **Salvage Crew**, and **Camp Medics** while tracking live net daily forecasts (`+Food / +Water`).
- **Eight Technologies Across Three Eras:** Unlock *Slow-Sand Filtration*, *Compost & Crop Rotation*, *Charcoal Metallurgy* (Era II), *Reinforced Timber Framing*, *Botanical Tinctures*, *Hydro-Mechanical Wheel*, *Photovoltaic Glass* (Era III), and *Horizon Beacon Optics*.
- **Seeded Escalating Crises & Three Distinct Endings:** Respond to *Silted Wellspring*, *Stranded Valley Travelers*, *Sweeping Ash Squall*, *Valley Fever Outbreak*, *Sudden Valley Freeze*, and *Ration & Charter Vote* to reach **FLOURISHING (Solarpunk Sanctuary)**, **FRAGILE (Resilient Citadel)**, or **COLLAPSE (Silent Camp / Settlement Abandoned)**—with one-tap clean Restart and three difficulty modes (*Solarpunk*, *Frontier*, *Hardship*).

### 6. How AFTERLIGHT Uses Meta Horizon Studio / Horizon Worlds
- **Modular Server/Client Architecture (`horizon/core` + `horizon/ui`):** Built natively in Horizon TypeScript across five standalone modules under `horizon-worlds/afterlight/` (`AfterlightTypes.ts`, `AfterlightSimulation.ts`, `AfterlightWorldManager.ts`, `AfterlightInteractables.ts`, `AfterlightMobileUI.ts`).
- **World Progression & Spatial Triggers:** Walking into Valley Nodes (`AfterlightResourceNodeTrigger`), Building Pads (`AfterlightBuildingPadTrigger`), and Lab/Council Stations (`AfterlightStationTrigger`) dispatches typed `hz.NetworkEvent` actions and triggers `AudioGizmo` SFX, `ParticleGizmo` bursts, and 14 era/building visibility transitions.
- **Persistent Player Progress (`persistentStorage`):** Saves each player's campaign state cleanly under `Afterlight:CampaignState` with debounced commits, `v1 -> v2` schema migration, and graceful corrupted-save recovery.

### 7. Mobile-First Design & Accessibility
- **Thumb-Zone Screen Overlay HUD:** Compact top status header, clear 4-tab switcher (`Camp`, `Craft`, `Build`, `Tech`), scrollable panels (`ScrollView`), and `>= 44px` tap targets leaving the center 3D valley unobstructed.
- **Non-Color-Only Readability:** Uses explicit text indicators (`[OK]`, `[LOW]`, `[WARN: LOW FOOD]`, `[CRIT: HEALTH]`, `[CRAFT]`, `[NEED MATS]`, `[LOCKED]`, `[DONE]`) so gameplay stays 100% clear even when audio is muted (`SFX: MUTED`).
- **Onboarding & Recoverability:** Includes a 4-step guided Day 1 tutorial that can be skipped or replayed anytime from the Pause menu, plus clear blocked-action hints when AP or prerequisites are missing.

### 8. Build Process & Technical Architecture
- Developed and parity-tested inside a dual TypeScript simulation workspace (`src/afterlight/` web reference build + `horizon-worlds/afterlight/` standalone Horizon package) backed by `9/9` web engine edge-case tests and `13/13` Horizon TypeScript runtime harness checks (`esbuild` compile + mocked `horizon/core` & `horizon/ui` APIs).

### 9. Published Meta Horizon Game URL *(Mandatory Before Submit)*
`[PENDING LIVE PUBLICATION — PASTE PUBLIC META HORIZON WORLD URL HERE]`

### 10. Gameplay Video & Screenshots *(Mandatory Before Submit)*
- **Continuous Gameplay Video:** `[PENDING PHYSICAL MOBILE RECORDING — docs/evidence/afterlight/afterlight_mobile_playtest.mp4]`
- **Screenshot 1 (Launch / Tutorial / HUD):** `[PENDING — mob01_launch.png]`
- **Screenshot 2 (Valley Gathering & Building Upgrade):** `[PENDING — mob06_build_era2.png]`
- **Screenshot 3 (Crisis Decision / Beacon Ignition):** `[PENDING — mob08_crisis.png / mob11_ending_restart.png]`

### 11. Credits & Originality / Asset-Rights Declaration
All TypeScript game systems, survival simulation rules, Horizon UI layouts, and custom reference artwork (`afterlight_settlement_dawn`, `afterlight_survivor_portrait`, `afterlight_crisis_storm`, `afterlight_beacon_victory`) were originally created by **Zenieverse** for **AFTERLIGHT — Rebuild the Last Civilization**. No competition templates, starter remixes, or unlicensed third-party assets are included.

### 12. Known Limitations (Honest Disclosure)
- Horizon scene geometry is assembled directly in Meta Horizon Desktop Editor from `docs/AFTERLIGHT_SCENE_MANIFEST.md`, as Horizon Studio stores binary world geometry locally rather than as external `.ts` assets.
- Designed and tuned primarily as a single-player sanctuary expedition (`Max Players: 1`), while maintaining per-player `persistentStorage` key isolation (`player.id`) so multi-user preview rooms do not collide.

---

## Final Pre-Submit Verification Checklist
- [ ] Horizon world assembled from blank world in Desktop Editor (`11/11` Editor checks passed)
- [ ] Physical smartphone QA completed in Meta Horizon app (`12/12` Mobile checks passed)
- [ ] World published **Public** for the first time before **December 18, 2026 at 1:00 PM PT** (`Dec 19, 2026 4:00 AM Vietnam time`)
- [ ] `[PENDING ...]` fields above replaced with verified live URL, screenshots, and video
- [ ] Devpost entry submitted manually by Zenieverse & confirmation receipt saved (`devpost_submission_receipt.png`)
- [ ] Submitted Horizon world frozen (zero edits/republishes/unpublishing until after winner announcement)
