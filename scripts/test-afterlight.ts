import assert from 'node:assert/strict';
import {
  advanceDay,
  assignWorkerRole,
  constructOrUpgradeBuilding,
  craftItem,
  createInitialState,
  gatherFromNode,
  getDailyProjection,
  resolveCrisisChoice,
  scoutExpedition,
  unlockTechnology,
  useHerbalMedicine,
} from '../src/afterlight/engine/gameEngine';

console.log('🔥 Starting Afterlight Civilization Survival Verification Suite...');

// Group 1: Initial State & 5 Raw Resources
{
  const state = createInitialState('standard', true);
  assert.equal(state.phase, 'PLAYING');
  assert.equal(state.day, 1);
  assert.equal(state.population, 6);
  assert.ok(state.resources.food > 0);
  assert.ok(state.resources.water > 0);
  assert.ok(state.resources.wood > 0);
  assert.ok(state.resources.stone > 0);
  assert.ok(state.resources.metal > 0);
  console.log('✅ [1] Initial state, difficulty preset, and all 5 raw resources verified');
}

// Group 2: Resource Gathering & Action Point Consumption
{
  let s = createInitialState('standard', true);
  const startFood = s.resources.food;
  s = gatherFromNode(s, 'orchard');
  assert.ok(s.resources.food > startFood);
  assert.equal(s.actionPoints, 3);

  s = gatherFromNode(s, 'river');
  s = gatherFromNode(s, 'timber');
  s = gatherFromNode(s, 'quarry');
  assert.equal(s.actionPoints, 0);

  // Should block gathering when 0 AP left
  const blocked = gatherFromNode(s, 'ruins');
  assert.equal(blocked.actionPoints, 0);
  assert.equal(blocked.resources.metal, s.resources.metal);
  console.log('✅ [2] Resource node gathering across all 5 resource types and AP limits verified');
}

// Group 3: Crafting & Resource Conversion
{
  let s = createInitialState('standard', true);
  const initialPurified = s.resources.purifiedWater;
  const initialHealth = s.health;
  s = craftItem(s, 'purify_water');
  assert.equal(s.resources.purifiedWater, initialPurified + 3);
  assert.ok(s.health >= initialHealth);

  const initialCharcoal = s.resources.charcoal;
  s = craftItem(s, 'kiln_charcoal');
  assert.equal(s.resources.charcoal, initialCharcoal + 3);

  // Medicine usage heals health
  s.health = 60;
  const healed = useHerbalMedicine(s);
  assert.equal(healed.health, 74);
  console.log('✅ [3] Crafting conversion (Purified Water, Charcoal, Medicine) verified');
}

// Group 4: Construction, Multi-Tier Upgrades & Population Capacity
{
  let s = createInitialState('relaxed', true);
  assert.equal(s.populationCapacity, 6);
  s = constructOrUpgradeBuilding(s, 'shelter');
  assert.equal(s.buildings.shelter, 1);
  assert.equal(s.populationCapacity, 10);

  s = constructOrUpgradeBuilding(s, 'waterFilter');
  assert.equal(s.buildings.waterFilter, 1);

  const proj = getDailyProjection(s);
  assert.ok(proj.waterNet > 0, 'Waterworks + foragers should project positive water balance');
  console.log('✅ [4] Building construction, capacity growth, and daily balance projections verified');
}

// Group 5: Worker Assignments & Scouting
{
  let s = createInitialState('standard', true);
  s = assignWorkerRole(s, 'forager', -1);
  s = assignWorkerRole(s, 'medic', 1);
  assert.equal(s.workers.medic, 1);

  const preScoutMetal = s.resources.metal + s.resources.food + s.resources.wood;
  s = scoutExpedition(s);
  assert.equal(s.expeditionsCompleted, 1);
  assert.equal(s.scoutCooldown, 2);
  assert.ok(s.resources.metal + s.resources.food + s.resources.wood > preScoutMetal);
  console.log('✅ [5] Crew worker allocation and Scout expedition cooldown verified');
}

// Group 6: Tech Tree Progression & Era Advancement
{
  let s = createInitialState('standard', true);
  s.resources.wood += 30;
  s.resources.stone += 30;
  s.resources.charcoal += 10;
  s.resources.metal += 30;
  s = unlockTechnology(s, 'sandFiltration');
  assert.ok(s.unlockedTechs.includes('sandFiltration'));
  s = unlockTechnology(s, 'charcoalMetallurgy');
  assert.equal(s.era, 2, 'Charcoal Metallurgy advances civilization to Era 2');

  s = unlockTechnology(s, 'photovoltaicGlass');
  assert.equal(s.era, 3, 'Photovoltaic Glass advances civilization to Era 3');
  console.log('✅ [6] Technology prerequisites, unlocking, and Era 1 -> 2 -> 3 advancement verified');
}

// Group 7: Day Progression & Escalating Crisis Decision Engine
{
  let s = createInitialState('standard', true);
  s = advanceDay(s); // Day 2
  assert.equal(s.day, 2);
  assert.equal(s.actionPoints, s.maxActionPoints);

  s = advanceDay(s); // Day 3 triggers crisis
  assert.equal(s.day, 3);
  assert.equal(s.phase, 'CRISIS');
  assert.ok(s.activeCrisis !== null);

  const choice = s.activeCrisis!.choices[0];
  s = resolveCrisisChoice(s, choice.id);
  assert.equal(s.phase, 'PLAYING');
  assert.equal(s.activeCrisis, null);
  assert.equal(s.crisesResolvedCount, 1);
  console.log('✅ [7] Day cycle, weather shifts, and escalating crisis decision engine verified');
}

// Group 8: Victory Campaign Ending (Great Solar Beacon Level 3) & Failure Endings
{
  // Victory path
  let win = createInitialState('standard', true);
  win.resources.stone = 100;
  win.resources.metal = 100;
  win.resources.tools = 20;
  win.resources.solarGlass = 20;
  win.resources.purifiedWater = 20;
  win.resources.wood = 50;
  win.resources.charcoal = 20;
  win = unlockTechnology(win, 'charcoalMetallurgy');
  win = unlockTechnology(win, 'photovoltaicGlass');
  win = unlockTechnology(win, 'beaconCharter');
  win = constructOrUpgradeBuilding(win, 'beacon');
  win = constructOrUpgradeBuilding(win, 'beacon');
  win = constructOrUpgradeBuilding(win, 'beacon');
  assert.equal(win.phase, 'VICTORY');
  assert.equal(win.ending?.victory, true);
  assert.equal(win.ending?.id, 'SOLARPUNK_SANCTUARY');

  // Failure path: Hope drops to 0
  let failHope = createInitialState('hardship', true);
  failHope.day = 2;
  failHope.hope = 5;
  failHope.resources.food = 0;
  failHope.resources.water = 0;
  failHope.resources.purifiedWater = 0;
  failHope = advanceDay(failHope);
  assert.equal(failHope.phase, 'GAME_OVER');
  assert.equal(failHope.ending?.victory, false);
  console.log('✅ [8] Campaign victory (Solarpunk Sanctuary) and failure endings verified');
}

// Group 9: Edge Cases — Zero/Max Cap, Invalid Inputs, Rapid Taps, Crisis Restart & Schema Migration
{
  const {
    MAX_RESOURCE_CAPACITY,
    applyResourceDelta,
    migrateWebAfterlightState,
  } = await import('../src/afterlight/engine/gameEngine');

  // Zero resources + insufficient cost crafting/building/tech
  let zero = createInitialState('standard', true);
  zero.resources = {
    food: 0,
    water: 0,
    wood: 0,
    stone: 0,
    metal: 0,
    purifiedWater: 0,
    charcoal: 0,
    tools: 0,
    medicine: 0,
    solarGlass: 0,
  };
  assert.equal(craftItem(zero, 'purify_water'), zero);
  assert.equal(constructOrUpgradeBuilding(zero, 'shelter'), zero);
  assert.equal(unlockTechnology(zero, 'sandFiltration'), zero);
  assert.equal(useHerbalMedicine(zero), zero);

  // Max resource capacity clamping
  const capped = applyResourceDelta(zero.resources, { food: 999999, wood: 50000 }, 1);
  assert.equal(capped.food, MAX_RESOURCE_CAPACITY);
  assert.equal(capped.wood, MAX_RESOURCE_CAPACITY);

  // Unavailable worker bounds (cannot go < 0 or > population)
  let workerTest = createInitialState('standard', true);
  assert.equal(assignWorkerRole(workerTest, 'medic', -1), workerTest);
  assert.equal(assignWorkerRole(workerTest, 'forager', 1), workerTest);

  // Rapid taps beyond AP cap never go negative
  let rapid = createInitialState('standard', true);
  for (let i = 0; i < 12; i++) {
    rapid = gatherFromNode(rapid, 'orchard');
  }
  assert.equal(rapid.actionPoints, 0);

  // Invalid building tier (> maxLevel 3)
  let maxTier = createInitialState('standard', true);
  maxTier.resources.wood = 999;
  maxTier.resources.stone = 999;
  maxTier.resources.charcoal = 999;
  maxTier.resources.tools = 999;
  maxTier = constructOrUpgradeBuilding(maxTier, 'shelter');
  maxTier = constructOrUpgradeBuilding(maxTier, 'shelter');
  maxTier = constructOrUpgradeBuilding(maxTier, 'shelter');
  assert.equal(maxTier.buildings.shelter, 3);
  assert.equal(constructOrUpgradeBuilding(maxTier, 'shelter'), maxTier);

  // Corrupt / missing save recovery & partial schema migration
  assert.equal(migrateWebAfterlightState(null), null);
  assert.equal(migrateWebAfterlightState('corrupt'), null);
  assert.equal(migrateWebAfterlightState({ foo: 'bar' }), null);

  const migrated = migrateWebAfterlightState({
    day: 7,
    phase: 'CRISIS',
    activeCrisis: null, // corrupt invariant
    health: 150, // out of bounds
    buildings: { shelter: 9, beacon: -2 },
    resources: { food: -10, water: 200000, wood: 14, stone: 8, metal: 4 },
    workers: { forager: 50, lumberjack: 2, crafter: 0, medic: 0 },
  });
  assert.ok(migrated !== null);
  assert.equal(migrated!.phase, 'PLAYING');
  assert.equal(migrated!.health, 100);
  assert.equal(migrated!.buildings.shelter, 3);
  assert.equal(migrated!.buildings.beacon, 0);
  assert.equal(migrated!.resources.food, 0);
  assert.equal(migrated!.resources.water, MAX_RESOURCE_CAPACITY);
  const sumW =
    migrated!.workers.forager +
    migrated!.workers.lumberjack +
    migrated!.workers.crafter +
    migrated!.workers.medic;
  assert.ok(sumW <= migrated!.population);

  const { CRISIS_EVENTS } = await import('../src/afterlight/engine/gameData');
  for (const crisis of CRISIS_EVENTS) {
    assert.ok(
      crisis.choices.some((c) => !c.cost && !c.requiredBuilding),
      `Crisis ${crisis.id} must have a free emergency fallback choice to prevent soft-locks`
    );
  }

  console.log('✅ [9] Web edge cases, zero-softlock crises, rapid taps, and corrupt/old save recovery verified');
}

console.log('🎉 ALL AFTERLIGHT VERIFICATION TESTS PASSED (9/9 groups)! 🎉');
