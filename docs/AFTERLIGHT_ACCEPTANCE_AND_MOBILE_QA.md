# AFTERLIGHT — Meta Horizon Editor Acceptance & Real Mobile QA Checklists

> **Important Scope Notice:** Automated Node.js tests (`npm run test:afterlight` `9/9` and `npm run test:afterlight:horizon` `13/13`) verify simulation parity, TypeScript bundling (`esbuild`), and mocked component wiring only. They are **NOT** a substitute for importing into **Meta Horizon Desktop Editor** or testing on a **physical mobile phone** inside the Meta Horizon app. Every table below keeps **Actual Result / Status** open (`[PENDING MANUAL RUN]`) until an engineer runs the physical check.

---

## Part A — Meta Horizon Desktop Editor Acceptance Test Plan (Task 5)

**Environment:** Meta Horizon Desktop Editor (Windows/macOS), local world copy created from `horizon-worlds/afterlight/`, Screen Overlay UI enabled on `AfterlightMobileUI`.

| # | Acceptance Check | Exact Procedure in Editor | Expected Result | Actual Result | Pass / Fail | Notes / Capture |
|---|---|---|---|---|---|---|
| **1** | **World loads in Editor** | Open the assembled `AFTERLIGHT` world in Meta Horizon Desktop Editor and enter **Preview Mode**. | Scene geometry, lighting, spawn platform, and valley landmarks render cleanly with zero missing meshes or blocked spawn paths. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **2** | **Scripts initialize cleanly** | Open the Desktop Editor **Console** panel when Preview Mode starts and player enters the world. | Zero TypeScript compile errors or uncaught runtime exceptions; `AfterlightWorldManager`, triggers, and `AfterlightMobileUI` initialize cleanly. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **3** | **All 5 resource nodes work** | Walk into each `AfterlightResourceNodeTrigger` (`Orchard`, `River`, `Timber`, `Quarry`, `Ruins`) or tap Camp gather controls. | Each node grants its matching resource, deducts `1 AP` (capped at `4 AP/day`), plays feedback SFX/VFX, and updates HUD totals immediately. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **4** | **All 5 crafting conversions work** | Open `Craft` tab and execute *Purify Water*, *Kiln Charcoal*, *Forge Tools*, *Brew Medicine*, and *Cast Solar Glass* (unlocking required buildings/techs first). | Disabled/blocked message appears when prerequisites or inputs are missing; valid crafts deduct inputs and increment crafted outputs cleanly. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **5** | **Buildings construct & upgrade cleanly** | Construct/upgrade all 7 structures (`Shelter`, `Waterworks`, `Greenhouse`, `Timber Mill`, `Forge`, `Clinic`, `Solar Beacon`) across `L0 -> L1 -> L2 -> L3`. | Costs deduct accurately, corresponding 3D geometry groups toggle visible, `buildVfxEntity`/`buildAudioEntity` trigger, and population/yield bonuses apply. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **6** | **Workers assign & shift trade-offs cleanly** | Open `Camp` tab and adjust `Forager`, `Timber & Quarry`, `Salvage`, and `Medic` crew +/- buttons. | Assigned crew never exceeds active population; forecasted `+Food / +Water` net deltas and passive yields reflect role allocations accurately. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **7** | **Technologies unlock across Eras** | Open `Tech` tab and research technologies across Era 1 -> Era 2 -> Era 3 (*Sand Filtration* through *Beacon Charter*). | Era transitions unlock new recipes/buildings (`Forge`, `Clinic`, `Solar Glass`, `Beacon`), and `era2TurbinesGroup` / `era3SolarGridGroup` appear. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **8** | **Crises trigger & resolve** | Advance to **Day 3** (and later crisis days) until a crisis banner appears; choose an option. | `CRISIS` overlay locks action phase cleanly, plays `crisisAudioEntity`, shows choice labels dynamically, and applies exact cost/consequence deltas on tap. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **9** | **World visuals evolve with Era & Beacon** | Inspect the valley from Dawn Overlook at Day 1 (`Era 1`), mid-campaign (`Era 2`), and pre-ignition (`Era 3` + Beacon L1->L3). | Overgrown ruins give way to repaired buildings, wind turbines, solar collectors, and an ignited Beacon flame particle effect. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **10** | **All 3 campaign endings trigger cleanly** | Play or test-trigger: (a) Beacon L3 with high Health/Hope (`FLOURISHING`), (b) Beacon L3 or Day 30 survival with low stats (`FRAGILE`), (c) 0 Hope / 0 Pop / starvation collapse (`COLLAPSE`). | Each path displays the matching victory/collapse overlay, audio sting (`victoryAudioEntity` or `collapseAudioEntity`), and day/crisis scorecard. | `[PENDING MANUAL RUN]` | `[PENDING]` | |
| **11** | **Restart resets world cleanly** | Tap **Play Again** on ending screen or **Pause -> New Difficulty** (`Solarpunk`, `Frontier`, `Hardship`). | Day resets to `1`, resources/workers/buildings reset to starting values, Era 2/3 & building visibility revert to Era 1 ruins, and PPV overwrites cleanly. | `[PENDING MANUAL RUN]` | `[PENDING]` | |

---

## Part B — Real Mobile Device Playtest Checklist (Task 6)

**Environment:** Physical iOS or Android phone running the **Meta Horizon** mobile app connected to the **unlisted/private test build** (never use simulated browser viewport tests as final mobile sign-off).

**Tester Device Info:**
- Device Model & OS: `[PENDING — e.g., iPhone 15 / iOS 18 or Pixel 8 / Android 15]`
- App Version & Connection: `[PENDING]`
- Date Tested: `[PENDING]`

| # | Mobile QA Criterion | Verification Steps on Physical Phone | Expected Result | Actual Result | Pass / Fail |
|---|---|---|---|---|---|
| **1** | **Open game on phone** | Launch the Horizon world link/preview inside the Meta Horizon mobile app. | World loads reliably into the Dawn Overlook without crashing or stalling on splash. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **2** | **Understand first objective within seconds** | Observe initial HUD, tutorial banner, and objective banner without external hints. | Player immediately understands current Day/Era, `4 AP`, first gathering goal, and where to walk/tap. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **3** | **Gather resources smoothly** | Move avatar with virtual joystick into nearby Orchard/River nodes and also test Camp quick-gather buttons. | Trigger zones activate smoothly as avatar enters; HUD numbers and SFX respond without lag or double-triggers. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **4** | **Build and upgrade buildings cleanly** | Switch to `Build` tab (and step onto a building pad), construct Shelter L1 and Waterworks L1, then upgrade. | Structure costs are legible on phone screen, tap registers cleanly, and new 3D structure appears immediately. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **5** | **Assign workers & understand impact** | In `Camp` tab, shift a survivor from Forager to Timber/Medic and observe net Food/Water forecast. | Crew counts and net `+Food / +Water` indicators update immediately and clearly convey the trade-off. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **6** | **Research technologies** | Switch to `Tech` tab, unlock Era 1 & Era 2 innovations, and verify unlocked status feedback. | Costs and prerequisites are readable, researched techs mark clearly, and dependent buildings/recipes unlock. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **7** | **Resolve crises on mobile** | Trigger Day 3 crisis, read narrative card, and tap one of the decision choices. | Crisis overlay fits within phone safe areas without overflowing edges; unused choice #3 stays hidden; tap resolves cleanly. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **8** | **Complete a full campaign** | Play through Beacon ignition (`VICTORY`) or a collapse test run to verify end-to-end pacing and PPV save/reload mid-run. | Leaving & re-joining restores saved Day/buildings from `Afterlight:CampaignState`; completing campaign displays clean ending scorecard. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **9** | **Restart cleanly** | Tap **Play Again** from Ending or start another difficulty from Pause overlay. | Immediate clean Day 1 reset with no lingering Era 2/3 props, ghost tooltips, or stuck modals. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **10** | **Touch targets & thumb comfort** | Play one-handed and two-handed across `Camp`, `Craft`, `Build`, `Tech`, `Pause`, and `Crisis` screens. | Every button meets `>= 44px` comfortable touch size; zero accidental wrong taps or unreachable corners near notches/home bar. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **11** | **Text readability without squinting** | Inspect top header, resource line, objective line, crisis body, and button labels at normal arm's length. | High contrast (`#FDE68A` / `#FFFFFF` on dark `#0F1720`), clear hierarchy, no clipped or overlapping labels. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **12** | **Loading time & visual clarity** | Measure cold open load duration and inspect screen space reserved for the 3D valley. | Enters playable scene quickly; top HUD + bottom/side controls leave center 3D valley visible while navigating nodes. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **13** | **UI responsiveness** | Rapidly switch tabs (`Camp` / `Craft` / `Build` / `Tech`), dismiss tutorial, and pause/resume. | Panel transitions feel instant (`< 150ms` visual update) with zero frozen states. | `[PENDING MANUAL RUN]` | `[PENDING]` |
| **14** | **Performance & stability** | Play continuously through multiple era transitions and Beacon particle ignition (`15–30 min` soak). | Stable mobile framerate, responsive touch controls, audio plays cleanly, zero thermal stutter or disconnect crashes. | `[PENDING MANUAL RUN]` | `[PENDING]` |
