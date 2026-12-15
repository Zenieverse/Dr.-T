import {
  BUILDINGS,
  CRAFT_RECIPES,
  CRISIS_EVENTS,
  DIFFICULTY_SETTINGS,
  RESOURCE_NODES,
  TECHNOLOGIES,
} from './gameData';
import {
  AfterlightDifficulty,
  AfterlightState,
  BuildingId,
  CampaignEnding,
  CraftRecipeDefinition,
  CrisisChoice,
  DailyProjection,
  LogEntry,
  ResourceInventory,
  TechId,
  WeatherCondition,
  WorkerRole,
} from './types';

export const AFTERLIGHT_STORAGE_KEY = 'afterlight_civilization_save_v1';

const WEATHERS: WeatherCondition[] = [
  'Calm Dawn',
  'Solar Breeze',
  'Heatwave',
  'Ash Squall',
  'Early Frost',
  'Clear Horizon',
];

export const MAX_RESOURCE_CAPACITY = 9999;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function makeLog(day: number, type: LogEntry['type'], message: string): LogEntry {
  return {
    id: `${day}-${type}-${Math.random().toString(36).slice(2, 8)}`,
    day,
    type,
    message,
  };
}

export function canAffordCost(
  inventory: ResourceInventory,
  cost?: Partial<ResourceInventory>
): boolean {
  if (!cost) return true;
  return (Object.keys(cost) as Array<keyof ResourceInventory>).every((key) => {
    const req = cost[key] ?? 0;
    return (inventory[key] ?? 0) >= req;
  });
}

export function applyResourceDelta(
  inventory: ResourceInventory,
  delta: Partial<ResourceInventory>,
  sign: 1 | -1 = 1
): ResourceInventory {
  const next: ResourceInventory = { ...inventory };
  for (const key of Object.keys(delta) as Array<keyof ResourceInventory>) {
    const val = delta[key] ?? 0;
    next[key] = clamp(Math.round((next[key] ?? 0) + val * sign), 0, MAX_RESOURCE_CAPACITY);
  }
  return next;
}

export function computePopulationCapacity(buildings: Record<BuildingId, number>): number {
  return 6 + (buildings.shelter ?? 0) * 4;
}

export function computeEra(
  unlockedTechs: TechId[],
  buildings: Record<BuildingId, number>
): 1 | 2 | 3 {
  if (
    unlockedTechs.includes('photovoltaicGlass') ||
    unlockedTechs.includes('beaconCharter') ||
    buildings.beacon >= 2
  ) {
    return 3;
  }
  if (
    unlockedTechs.includes('charcoalMetallurgy') ||
    buildings.forge >= 1 ||
    buildings.beacon >= 1
  ) {
    return 2;
  }
  return 1;
}

export function createInitialState(
  difficulty: AfterlightDifficulty = 'standard',
  startPlayingImmediately = false
): AfterlightState {
  const cfg = DIFFICULTY_SETTINGS[difficulty];
  return {
    version: 1,
    difficulty,
    phase: startPlayingImmediately ? 'PLAYING' : 'TITLE_MENU',
    day: 1,
    maxDays: cfg.maxDays,
    era: 1,
    weather: 'Calm Dawn',
    actionPoints: 4,
    maxActionPoints: 4,
    population: cfg.startingPopulation,
    peakPopulation: cfg.startingPopulation,
    populationCapacity: 6,
    health: 86,
    hope: 78,
    sicknessLevel: 0,
    resources: {
      food: cfg.startingFood,
      water: cfg.startingWater,
      wood: cfg.startingWood,
      stone: cfg.startingStone,
      metal: cfg.startingMetal,
      purifiedWater: 3,
      charcoal: 2,
      tools: 1,
      medicine: 1,
      solarGlass: 0,
    },
    buildings: {
      shelter: 0,
      waterFilter: 0,
      greenhouse: 0,
      timberMill: 0,
      forge: 0,
      clinic: 0,
      beacon: 0,
    },
    unlockedTechs: [],
    workers: {
      forager: Math.min(3, cfg.startingPopulation),
      lumberjack: Math.max(1, Math.min(2, cfg.startingPopulation - 3)),
      crafter: Math.max(0, cfg.startingPopulation - 5),
      medic: 0,
    },
    activeCrisis: null,
    resolvedCrisisIds: [],
    crisesResolvedCount: 0,
    tutorialStep: 0,
    tutorialCompletedActions: {
      gathered: false,
      crafted: false,
      built: false,
      advancedDay: false,
    },
    scoutCooldown: 0,
    expeditionsCompleted: 0,
    ending: null,
    logs: [
      makeLog(
        1,
        'info',
        `Day 1: ${cfg.startingPopulation} survivors established camp in the overgrown valley. Gather supplies and ignite the Great Solar Beacon.`
      ),
    ],
  };
}

export function getDailyProjection(state: AfterlightState): DailyProjection {
  const cfg = DIFFICULTY_SETTINGS[state.difficulty];
  const toolMultiplier = 1 + Math.min(0.6, state.resources.tools * 0.12);
  const cropBonus = state.unlockedTechs.includes('cropRotation') ? 2 : 0;
  const sandBonus = state.unlockedTechs.includes('sandFiltration') ? 2 : 0;
  const hydroWood = state.unlockedTechs.includes('hydroWheel') ? 3 : 0;
  const hydroWater = state.unlockedTechs.includes('hydroWheel') ? 3 : 0;

  const workerFood = Math.round(state.workers.forager * 1.8 * toolMultiplier);
  const workerWater = Math.round(state.workers.forager * 1.4 * toolMultiplier);
  const workerWood = Math.round(state.workers.lumberjack * 2.0 * toolMultiplier);
  const workerStone = Math.round(state.workers.lumberjack * 1.0 * toolMultiplier);
  const workerMetal = Math.round(state.workers.crafter * 1.2 * toolMultiplier);

  const buildingFood = state.buildings.greenhouse * (4 + cropBonus);
  const buildingWater = state.buildings.waterFilter * (4 + sandBonus);
  const buildingWood = state.buildings.timberMill * 3;
  const buildingStone = state.buildings.forge * 2;
  const buildingMetal = state.buildings.forge * 2;

  const weatherFoodMod = state.weather === 'Heatwave' ? -2 : state.weather === 'Early Frost' ? -2 : 0;
  const weatherWaterMod = state.weather === 'Heatwave' ? -3 : 0;

  const foodConsumed = Math.ceil(state.population * 1.0 * cfg.consumptionMultiplier);
  const waterConsumed = Math.ceil(state.population * 1.0 * cfg.consumptionMultiplier);

  const foodNet = workerFood + buildingFood + weatherFoodMod - foodConsumed;
  const waterNet = workerWater + buildingWater + hydroWater + weatherWaterMod - waterConsumed;
  const woodNet = workerWood + buildingWood + hydroWood;
  const stoneNet = workerStone + buildingStone;
  const metalNet = workerMetal + buildingMetal;

  let healthDeltaEstimate = state.buildings.clinic * 4 + state.workers.medic * 2;
  if (state.resources.food + foodNet < 0) healthDeltaEstimate -= 12;
  if (state.resources.water + waterNet < 0) healthDeltaEstimate -= 14;
  if (state.weather === 'Early Frost' && state.buildings.shelter < 2 && state.resources.charcoal < 1) {
    healthDeltaEstimate -= 6;
  }

  let hopeDeltaEstimate = state.unlockedTechs.includes('timberFraming') ? 2 : 0;
  if (foodNet > 0 && waterNet > 0) hopeDeltaEstimate += 2;
  if (state.buildings.shelter >= 2) hopeDeltaEstimate += 1;

  return {
    foodNet,
    waterNet,
    woodNet,
    stoneNet,
    metalNet,
    healthDeltaEstimate,
    hopeDeltaEstimate,
  };
}

export function gatherFromNode(state: AfterlightState, nodeId: string): AfterlightState {
  if (state.phase !== 'PLAYING') return state;
  const node = RESOURCE_NODES.find((n) => n.id === nodeId);
  if (!node) return state;
  if (state.actionPoints < node.energyCost) return state;

  let yieldAmount = node.baseYield;
  if (state.resources.tools > 0) {
    yieldAmount += Math.min(3, Math.ceil(state.resources.tools / 2));
  }
  if (node.resource === 'water' && state.unlockedTechs.includes('sandFiltration')) {
    yieldAmount += 2;
  }
  if (node.resource === 'food' && state.unlockedTechs.includes('cropRotation')) {
    yieldAmount += 2;
  }
  if (node.resource === 'wood' && state.buildings.timberMill > 0) {
    yieldAmount += state.buildings.timberMill;
  }

  const nextResources = applyResourceDelta(state.resources, { [node.resource]: yieldAmount }, 1);
  const nextStep = state.tutorialStep === 0 ? 1 : state.tutorialStep;

  return {
    ...state,
    actionPoints: state.actionPoints - node.energyCost,
    resources: nextResources,
    tutorialStep: nextStep,
    tutorialCompletedActions: {
      ...state.tutorialCompletedActions,
      gathered: true,
    },
    logs: [
      makeLog(state.day, 'gather', `Gathered +${yieldAmount} ${node.resource} at ${node.name}.`),
      ...state.logs,
    ].slice(0, 36),
  };
}

export function canCraftRecipe(state: AfterlightState, recipe: CraftRecipeDefinition): { ok: boolean; reason?: string } {
  if (state.phase !== 'PLAYING') return { ok: false, reason: 'Game paused' };
  if (state.actionPoints < recipe.energyCost) return { ok: false, reason: 'No action points left today' };
  if (recipe.requiredTech && !state.unlockedTechs.includes(recipe.requiredTech)) {
    const tech = TECHNOLOGIES.find((t) => t.id === recipe.requiredTech);
    return { ok: false, reason: `Requires ${tech?.name ?? recipe.requiredTech}` };
  }
  if (recipe.requiredBuilding && state.buildings[recipe.requiredBuilding] < 1) {
    return { ok: false, reason: `Requires ${BUILDINGS[recipe.requiredBuilding].name}` };
  }
  if (!canAffordCost(state.resources, recipe.inputs)) {
    return { ok: false, reason: 'Insufficient materials' };
  }
  return { ok: true };
}

export function craftItem(state: AfterlightState, recipeId: string): AfterlightState {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return state;
  const check = canCraftRecipe(state, recipe);
  if (!check.ok) return state;

  let nextResources = applyResourceDelta(state.resources, recipe.inputs, -1);
  nextResources = applyResourceDelta(nextResources, { [recipe.output]: recipe.outputAmount }, 1);

  let nextHealth = state.health;
  let extraNote = '';
  if (recipe.output === 'purifiedWater') {
    nextHealth = clamp(nextHealth + 3, 0, 100);
    extraNote = ' (+3 Health)';
  } else if (recipe.output === 'medicine') {
    nextHealth = clamp(nextHealth + 6, 0, 100);
    extraNote = ' (+6 Health)';
  }

  const nextStep = state.tutorialStep <= 1 ? 2 : state.tutorialStep;

  return {
    ...state,
    actionPoints: state.actionPoints - recipe.energyCost,
    health: nextHealth,
    resources: nextResources,
    tutorialStep: nextStep,
    tutorialCompletedActions: {
      ...state.tutorialCompletedActions,
      crafted: true,
    },
    logs: [
      makeLog(
        state.day,
        'craft',
        `Crafted +${recipe.outputAmount} ${recipe.name}${extraNote}.`
      ),
      ...state.logs,
    ].slice(0, 36),
  };
}

export function useHerbalMedicine(state: AfterlightState): AfterlightState {
  if (state.phase !== 'PLAYING' || state.resources.medicine < 1) return state;
  return {
    ...state,
    health: clamp(state.health + 14, 0, 100),
    hope: clamp(state.hope + 4, 0, 100),
    sicknessLevel: Math.max(0, state.sicknessLevel - 1),
    resources: applyResourceDelta(state.resources, { medicine: 1 }, -1),
    logs: [
      makeLog(state.day, 'craft', 'Administered Herbal Medicine (+14 Health, +4 Hope).'),
      ...state.logs,
    ].slice(0, 36),
  };
}

export function canBuildOrUpgrade(
  state: AfterlightState,
  buildingId: BuildingId
): { ok: boolean; reason?: string; cost?: Partial<ResourceInventory>; nextLevel: number } {
  const def = BUILDINGS[buildingId];
  const currentLevel = state.buildings[buildingId] ?? 0;
  if (currentLevel >= def.maxLevel) {
    return { ok: false, reason: 'Maximum level reached', nextLevel: currentLevel };
  }
  const nextLevel = currentLevel + 1;
  if (def.requiredTech && !state.unlockedTechs.includes(def.requiredTech)) {
    const tech = TECHNOLOGIES.find((t) => t.id === def.requiredTech);
    return { ok: false, reason: `Requires ${tech?.name}`, nextLevel };
  }
  if (def.requiredEra && state.era < def.requiredEra) {
    return { ok: false, reason: `Requires Era ${def.requiredEra}`, nextLevel };
  }
  if (buildingId === 'beacon' && nextLevel === 2 && !state.unlockedTechs.includes('photovoltaicGlass')) {
    return { ok: false, reason: 'Requires Photovoltaic Glass', nextLevel };
  }
  if (buildingId === 'beacon' && nextLevel === 3 && !state.unlockedTechs.includes('beaconCharter')) {
    return { ok: false, reason: 'Requires Horizon Beacon Optics', nextLevel };
  }

  const rawCost = def.upgradeCosts[nextLevel - 1] ?? {};
  const adjustedCost: Partial<ResourceInventory> = { ...rawCost };
  if (state.unlockedTechs.includes('timberFraming')) {
    if (adjustedCost.wood) adjustedCost.wood = Math.max(1, Math.floor(adjustedCost.wood * 0.8));
    if (adjustedCost.stone) adjustedCost.stone = Math.max(1, Math.floor(adjustedCost.stone * 0.85));
  }

  if (state.phase !== 'PLAYING') {
    return { ok: false, reason: 'Game paused', cost: adjustedCost, nextLevel };
  }
  if (!canAffordCost(state.resources, adjustedCost)) {
    return { ok: false, reason: 'Insufficient materials', cost: adjustedCost, nextLevel };
  }
  return { ok: true, cost: adjustedCost, nextLevel };
}

export function constructOrUpgradeBuilding(
  state: AfterlightState,
  buildingId: BuildingId
): AfterlightState {
  const check = canBuildOrUpgrade(state, buildingId);
  if (!check.ok || !check.cost) return state;

  const def = BUILDINGS[buildingId];
  const nextResources = applyResourceDelta(state.resources, check.cost, -1);
  const nextBuildings = {
    ...state.buildings,
    [buildingId]: check.nextLevel,
  };
  const nextCapacity = computePopulationCapacity(nextBuildings);
  const nextEra = computeEra(state.unlockedTechs, nextBuildings);
  const tierName = def.tierNames[check.nextLevel - 1] ?? def.name;
  const nextHope = clamp(state.hope + (buildingId === 'beacon' ? 12 : 5), 0, 100);
  const nextStep = state.tutorialStep <= 2 ? 3 : state.tutorialStep;

  let nextState: AfterlightState = {
    ...state,
    resources: nextResources,
    buildings: nextBuildings,
    populationCapacity: nextCapacity,
    era: nextEra,
    hope: nextHope,
    tutorialStep: nextStep,
    tutorialCompletedActions: {
      ...state.tutorialCompletedActions,
      built: true,
    },
    logs: [
      makeLog(
        state.day,
        'build',
        `${check.nextLevel === 1 ? 'Constructed' : 'Upgraded'} ${def.name}: ${tierName} (Level ${check.nextLevel}).`
      ),
      ...state.logs,
    ].slice(0, 36),
  };

  nextState = evaluateCampaignOutcome(nextState);
  return nextState;
}

export function canUnlockTech(
  state: AfterlightState,
  techId: TechId
): { ok: boolean; reason?: string } {
  if (state.phase !== 'PLAYING') return { ok: false, reason: 'Game paused' };
  if (state.unlockedTechs.includes(techId)) return { ok: false, reason: 'Already researched' };
  const tech = TECHNOLOGIES.find((t) => t.id === techId);
  if (!tech) return { ok: false, reason: 'Unknown technology' };
  if (tech.prerequisite && !state.unlockedTechs.includes(tech.prerequisite)) {
    const pre = TECHNOLOGIES.find((t) => t.id === tech.prerequisite);
    return { ok: false, reason: `Requires ${pre?.name}` };
  }
  if (!canAffordCost(state.resources, tech.cost)) {
    return { ok: false, reason: 'Insufficient research materials' };
  }
  return { ok: true };
}

export function unlockTechnology(state: AfterlightState, techId: TechId): AfterlightState {
  const tech = TECHNOLOGIES.find((t) => t.id === techId);
  if (!tech) return state;
  const check = canUnlockTech(state, techId);
  if (!check.ok) return state;

  const nextResources = applyResourceDelta(state.resources, tech.cost, -1);
  const nextUnlocked = [...state.unlockedTechs, techId];
  const nextEra = computeEra(nextUnlocked, state.buildings);

  return {
    ...state,
    resources: nextResources,
    unlockedTechs: nextUnlocked,
    era: nextEra,
    hope: clamp(state.hope + 6, 0, 100),
    logs: [
      makeLog(
        state.day,
        'tech',
        `Discovered ${tech.name}${nextEra > state.era ? ` — Civilization entered Era ${nextEra}!` : '.'}`
      ),
      ...state.logs,
    ].slice(0, 36),
  };
}

export function assignWorkerRole(
  state: AfterlightState,
  role: WorkerRole,
  delta: 1 | -1
): AfterlightState {
  if (state.phase !== 'PLAYING') return state;
  const totalAssigned =
    state.workers.forager +
    state.workers.lumberjack +
    state.workers.crafter +
    state.workers.medic;

  const current = state.workers[role];
  if (delta === -1 && current <= 0) return state;
  if (delta === 1 && totalAssigned >= state.population) return state;

  return {
    ...state,
    workers: {
      ...state.workers,
      [role]: current + delta,
    },
  };
}

export function scoutExpedition(state: AfterlightState): AfterlightState {
  if (state.phase !== 'PLAYING' || state.actionPoints < 1 || state.scoutCooldown > 0) {
    return state;
  }

  const roll = (state.day + state.expeditionsCompleted * 3) % 4;
  const reward: Partial<ResourceInventory> =
    roll === 0
      ? { metal: 4, stone: 3 }
      : roll === 1
        ? { food: 5, water: 4 }
        : roll === 2
          ? { wood: 5, metal: 3 }
          : { medicine: 1, charcoal: 3, metal: 2 };

  const newSurvivor =
    state.population < state.populationCapacity && state.hope >= 65 && state.expeditionsCompleted % 2 === 1
      ? 1
      : 0;

  const nextPop = state.population + newSurvivor;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    scoutCooldown: 2,
    expeditionsCompleted: state.expeditionsCompleted + 1,
    population: nextPop,
    peakPopulation: Math.max(state.peakPopulation, nextPop),
    resources: applyResourceDelta(state.resources, reward, 1),
    hope: clamp(state.hope + 3, 0, 100),
    logs: [
      makeLog(
        state.day,
        'info',
        `Scout expedition returned with supplies${newSurvivor ? ' and rescued 1 survivor!' : '.'}`
      ),
      ...state.logs,
    ].slice(0, 36),
  };
}

export function canChooseCrisisOption(
  state: AfterlightState,
  choice: CrisisChoice
): boolean {
  if (!canAffordCost(state.resources, choice.cost)) return false;
  if (
    choice.requiredBuilding &&
    state.buildings[choice.requiredBuilding] < (choice.requiredMinBuildingLevel ?? 1)
  ) {
    return false;
  }
  return true;
}

export function resolveCrisisChoice(state: AfterlightState, choiceId: string): AfterlightState {
  if (state.phase !== 'CRISIS' || !state.activeCrisis) return state;
  const choice = state.activeCrisis.choices.find((c) => c.id === choiceId);
  if (!choice || !canChooseCrisisOption(state, choice)) return state;

  const cfg = DIFFICULTY_SETTINGS[state.difficulty];
  let nextResources = applyResourceDelta(state.resources, choice.cost ?? {}, -1);
  if (choice.outcome.resources) {
    nextResources = applyResourceDelta(nextResources, choice.outcome.resources, 1);
  }

  const rawHealthDelta = choice.outcome.healthDelta ?? 0;
  const scaledHealthDelta =
    rawHealthDelta < 0
      ? Math.round(rawHealthDelta * cfg.crisisSeverityMultiplier)
      : rawHealthDelta;

  const rawHopeDelta = choice.outcome.hopeDelta ?? 0;
  const scaledHopeDelta =
    rawHopeDelta < 0
      ? Math.round(rawHopeDelta * cfg.crisisSeverityMultiplier)
      : rawHopeDelta;

  const nextPop = Math.max(
    0,
    Math.min(
      state.populationCapacity + 2,
      state.population + (choice.outcome.populationDelta ?? 0)
    )
  );

  let nextState: AfterlightState = {
    ...state,
    phase: 'PLAYING',
    resources: nextResources,
    health: clamp(state.health + scaledHealthDelta, 0, 100),
    hope: clamp(state.hope + scaledHopeDelta, 0, 100),
    population: nextPop,
    peakPopulation: Math.max(state.peakPopulation, nextPop),
    activeCrisis: null,
    resolvedCrisisIds: [...state.resolvedCrisisIds, state.activeCrisis.id],
    crisesResolvedCount: state.crisesResolvedCount + 1,
    logs: [makeLog(state.day, 'crisis', choice.outcome.logMessage), ...state.logs].slice(0, 36),
  };

  nextState = rebalanceWorkersToPopulation(nextState);
  nextState = evaluateCampaignOutcome(nextState);
  return nextState;
}

function rebalanceWorkersToPopulation(state: AfterlightState): AfterlightState {
  const total =
    state.workers.forager +
    state.workers.lumberjack +
    state.workers.crafter +
    state.workers.medic;
  if (total <= state.population) return state;

  let excess = total - state.population;
  const w = { ...state.workers };
  for (const role of ['medic', 'crafter', 'lumberjack', 'forager'] as WorkerRole[]) {
    if (excess <= 0) break;
    const cut = Math.min(w[role], excess);
    w[role] -= cut;
    excess -= cut;
  }
  return { ...state, workers: w };
}

function pickNextWeather(nextDay: number): WeatherCondition {
  if (nextDay <= 2) return 'Calm Dawn';
  if (nextDay % 6 === 0) return 'Early Frost';
  if (nextDay % 5 === 0) return 'Ash Squall';
  if (nextDay % 4 === 0) return 'Heatwave';
  if (nextDay % 3 === 0) return 'Solar Breeze';
  return WEATHERS[nextDay % WEATHERS.length];
}

export function advanceDay(state: AfterlightState): AfterlightState {
  if (state.phase !== 'PLAYING') return state;

  const proj = getDailyProjection(state);
  const rawFoodAfter = state.resources.food + proj.foodNet;
  const rawWaterAfter = state.resources.water + proj.waterNet;

  let nextResources: ResourceInventory = {
    ...state.resources,
    food: Math.max(0, rawFoodAfter),
    water: Math.max(0, rawWaterAfter),
    wood: Math.max(0, state.resources.wood + proj.woodNet),
    stone: Math.max(0, state.resources.stone + proj.stoneNet),
    metal: Math.max(0, state.resources.metal + proj.metalNet),
  };

  let healthDelta = state.buildings.clinic * 4 + state.workers.medic * 2;
  let hopeDelta = state.unlockedTechs.includes('timberFraming') ? 2 : 0;
  const dayNotes: string[] = [];

  if (rawFoodAfter < 0) {
    healthDelta -= 14;
    hopeDelta -= 10;
    dayNotes.push('Food shortage weakened survivors.');
  }

  if (rawWaterAfter < 0) {
    if (nextResources.purifiedWater > 0) {
      const used = Math.min(nextResources.purifiedWater, Math.abs(rawWaterAfter));
      nextResources.purifiedWater -= used;
      dayNotes.push(`Used ${used} Purified Water reserve to cover stream deficit.`);
    } else {
      healthDelta -= 16;
      hopeDelta -= 10;
      dayNotes.push('Water scarcity struck the camp.');
    }
  }

  if (state.weather === 'Early Frost' && state.buildings.shelter < 2) {
    if (nextResources.charcoal > 0) {
      nextResources.charcoal -= 1;
      dayNotes.push('Burned 1 Charcoal to keep shelters warm against frost.');
    } else {
      healthDelta -= 8;
      hopeDelta -= 5;
      dayNotes.push('Cold frost chilled unheated shelters.');
    }
  }

  if (rawFoodAfter >= 4 && rawWaterAfter >= 4) {
    hopeDelta += 2;
  }

  let nextPopulation = state.population;
  if (
    state.population < state.populationCapacity &&
    state.hope >= 70 &&
    state.health >= 70 &&
    rawFoodAfter >= 6 &&
    rawWaterAfter >= 6 &&
    state.day % 3 === 0
  ) {
    nextPopulation += 1;
    dayNotes.push('A wandering survivor joined your thriving settlement (+1 Survivor).');
  }

  const nextDay = state.day + 1;
  const nextWeather = pickNextWeather(nextDay);
  const nextHealth = clamp(state.health + healthDelta, 0, 100);
  const nextHope = clamp(state.hope + hopeDelta, 0, 100);

  // Trigger escalating crisis when eligible
  const eligibleCrisis =
    nextDay >= 3
      ? CRISIS_EVENTS.find(
          (c) => nextDay >= c.minDay && !state.resolvedCrisisIds.includes(c.id)
        ) ?? null
      : null;
  const shouldTriggerCrisis =
    eligibleCrisis !== null && (nextDay === 3 || nextDay % 3 === 0 || nextDay === 10);

  let nextState: AfterlightState = {
    ...state,
    day: nextDay,
    weather: nextWeather,
    actionPoints: state.maxActionPoints,
    population: nextPopulation,
    peakPopulation: Math.max(state.peakPopulation, nextPopulation),
    health: nextHealth,
    hope: nextHope,
    resources: nextResources,
    scoutCooldown: Math.max(0, state.scoutCooldown - 1),
    tutorialStep: 4,
    tutorialCompletedActions: {
      ...state.tutorialCompletedActions,
      advancedDay: true,
    },
    activeCrisis: shouldTriggerCrisis ? eligibleCrisis : null,
    phase: shouldTriggerCrisis ? 'CRISIS' : 'PLAYING',
    logs: [
      makeLog(
        nextDay,
        shouldTriggerCrisis ? 'crisis' : 'info',
        `Day ${nextDay} (${nextWeather}): ${
          dayNotes.length > 0 ? dayNotes.join(' ') : 'Daily production completed cleanly.'
        }`
      ),
      ...state.logs,
    ].slice(0, 36),
  };

  nextState = evaluateCampaignOutcome(nextState);
  return nextState;
}

export function evaluateCampaignOutcome(state: AfterlightState): AfterlightState {
  if (state.phase === 'VICTORY' || state.phase === 'GAME_OVER') return state;

  // Victory: Great Solar Beacon Level 3 ignited
  if (state.buildings.beacon >= 3) {
    const isFlourishing = state.hope >= 70 && state.health >= 70;
    const ending: CampaignEnding = isFlourishing
      ? {
          id: 'SOLARPUNK_SANCTUARY',
          tier: 'FLOURISHING',
          victory: true,
          title: 'Solarpunk Sanctuary',
          subtitle: 'Flourishing Civilization Reborn at Dawn',
          summary:
            'With the Great Solar Beacon blazing above terraced greenhouses and clean aqueducts, neighboring valleys answered your signal. Humanity begins a thriving sustainable era.',
        }
      : {
          id: 'RESILIENT_CITADEL',
          tier: 'FRAGILE',
          victory: true,
          title: 'Resilient Citadel',
          subtitle: 'Fragile Civilization Sustained Through Hardship',
          summary:
            'Through fierce storms and strained reserves, your settlement ignited the Great Solar Beacon. Survival is secured, though rebuilding health and trust will continue.',
        };

    return {
      ...state,
      phase: 'VICTORY',
      activeCrisis: null,
      ending,
      logs: [
        makeLog(state.day, 'ending', `VICTORY (${ending.tier}) — ${ending.title}: ${ending.subtitle}`),
        ...state.logs,
      ].slice(0, 36),
    };
  }

  // Victory alternative: survive all maxDays with strong settlement
  if (state.day >= state.maxDays && state.health > 0 && state.hope > 0 && state.population > 0) {
    const isFlourishing =
      state.buildings.beacon >= 2 && state.hope >= 75 && state.health >= 75;
    const ending: CampaignEnding = isFlourishing
      ? {
          id: 'SOLARPUNK_SANCTUARY',
          tier: 'FLOURISHING',
          victory: true,
          title: 'Solarpunk Sanctuary',
          subtitle: 'Flourishing Horizon Established',
          summary: `Your thriving valley community endured ${state.maxDays} days with high health, steady hope, and solar infrastructure ready for generations.`,
        }
      : {
          id: 'RESILIENT_CITADEL',
          tier: 'FRAGILE',
          victory: true,
          title: 'Resilient Citadel',
          subtitle: 'Fragile Frontier Survival Achieved',
          summary: `Your community endured ${state.maxDays} days in the valley, surviving storms and scarcity, though the Great Solar Beacon remains unfinished.`,
        };
    return {
      ...state,
      phase: 'VICTORY',
      activeCrisis: null,
      ending,
      logs: [
        makeLog(state.day, 'ending', `VICTORY (${ending.tier}) — ${ending.title}`),
        ...state.logs,
      ].slice(0, 36),
    };
  }

  // Failure states -> COLLAPSE
  if (state.health <= 0 || state.population <= 0) {
    const ending: CampaignEnding = {
      id: 'SILENT_CAMP',
      tier: 'COLLAPSE',
      victory: false,
      title: 'Silent Camp',
      subtitle: 'Settlement Collapse',
      summary:
        'Without sufficient medicine, food, and clean water, the settlement collapsed. Review what ran short and launch a stronger expedition.',
    };
    return {
      ...state,
      phase: 'GAME_OVER',
      activeCrisis: null,
      ending,
      logs: [
        makeLog(state.day, 'ending', `COLLAPSE — ${ending.title}`),
        ...state.logs,
      ].slice(0, 36),
    };
  }

  if (state.hope <= 0) {
    const ending: CampaignEnding = {
      id: 'SETTLEMENT_ABANDONED',
      tier: 'COLLAPSE',
      victory: false,
      title: 'Settlement Abandoned',
      subtitle: 'Social Collapse & Dispersal',
      summary:
        'Repeated crises and harsh rationing broke community trust. Rebuild with steadier shelter upgrades and morale-preserving choices.',
    };
    return {
      ...state,
      phase: 'GAME_OVER',
      activeCrisis: null,
      ending,
      logs: [
        makeLog(state.day, 'ending', `COLLAPSE — ${ending.title}`),
        ...state.logs,
      ].slice(0, 36),
    };
  }

  return state;
}

export function getCurrentObjective(state: AfterlightState): string {
  if (state.buildings.shelter < 1 || state.buildings.waterFilter < 1) {
    return 'Establish Shelter Quarter & Waterworks to stabilize camp capacity and clean water.';
  }
  if (!state.unlockedTechs.includes('charcoalMetallurgy')) {
    return 'Craft Charcoal & research Charcoal Metallurgy to unlock Era II and the Salvage Forge.';
  }
  if (state.buildings.forge < 1 || state.buildings.greenhouse < 1) {
    return 'Construct a Salvage Forge and Solar Greenhouse for sustainable daily production.';
  }
  if (!state.unlockedTechs.includes('photovoltaicGlass')) {
    return 'Research Photovoltaic Glass to enter Era III and craft Solar Glass optics.';
  }
  if (!state.unlockedTechs.includes('beaconCharter')) {
    return 'Research Horizon Beacon Optics and raise Great Solar Beacon toward Stage 3.';
  }
  if (state.buildings.beacon < 3) {
    return `Construct Great Solar Beacon Stage ${state.buildings.beacon + 1}/3 to ignite civilization dawn.`;
  }
  return 'Sanctuary complete — Great Solar Beacon ignited.';
}

export function saveAfterlightState(state: AfterlightState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AFTERLIGHT_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore private-mode storage errors
  }
}

export function migrateWebAfterlightState(raw: unknown): AfterlightState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.day !== 'number' || !Number.isFinite(r.day) || !r.resources || typeof r.resources !== 'object') {
    return null;
  }

  const difficulty: AfterlightDifficulty =
    r.difficulty === 'relaxed' || r.difficulty === 'hardship' || r.difficulty === 'standard'
      ? r.difficulty
      : 'standard';
  const base = createInitialState(difficulty, true);

  const rRes = r.resources as Record<string, unknown>;
  const resources: ResourceInventory = { ...base.resources };
  for (const key of Object.keys(base.resources) as Array<keyof ResourceInventory>) {
    const val = rRes[key];
    resources[key] =
      typeof val === 'number' && Number.isFinite(val)
        ? clamp(Math.round(val), 0, MAX_RESOURCE_CAPACITY)
        : base.resources[key];
  }

  const rBld = (r.buildings && typeof r.buildings === 'object' ? r.buildings : {}) as Record<string, unknown>;
  const buildings = { ...base.buildings };
  for (const key of Object.keys(base.buildings) as BuildingId[]) {
    const val = rBld[key];
    buildings[key] =
      typeof val === 'number' && Number.isFinite(val)
        ? clamp(Math.round(val), 0, BUILDINGS[key].maxLevel)
        : 0;
  }

  const validTechIds = new Set(TECHNOLOGIES.map((t) => t.id));
  const unlockedTechs: TechId[] = Array.isArray(r.unlockedTechs)
    ? Array.from(
        new Set(
          r.unlockedTechs.filter((id): id is TechId => typeof id === 'string' && validTechIds.has(id as TechId))
        )
      )
    : [];

  const populationCapacity = computePopulationCapacity(buildings);
  const population =
    typeof r.population === 'number' && Number.isFinite(r.population)
      ? clamp(Math.round(r.population), 0, populationCapacity + 4)
      : base.population;

  const rWrk = (r.workers && typeof r.workers === 'object' ? r.workers : {}) as Record<string, unknown>;
  const workers: Record<WorkerRole, number> = {
    forager: typeof rWrk.forager === 'number' && Number.isFinite(rWrk.forager) ? Math.max(0, Math.round(rWrk.forager)) : 0,
    lumberjack: typeof rWrk.lumberjack === 'number' && Number.isFinite(rWrk.lumberjack) ? Math.max(0, Math.round(rWrk.lumberjack)) : 0,
    crafter: typeof rWrk.crafter === 'number' && Number.isFinite(rWrk.crafter) ? Math.max(0, Math.round(rWrk.crafter)) : 0,
    medic: typeof rWrk.medic === 'number' && Number.isFinite(rWrk.medic) ? Math.max(0, Math.round(rWrk.medic)) : 0,
  };
  const totalW = workers.forager + workers.lumberjack + workers.crafter + workers.medic;
  if (totalW > population) {
    let excess = totalW - population;
    for (const role of ['medic', 'crafter', 'lumberjack', 'forager'] as WorkerRole[]) {
      const cut = Math.min(workers[role], excess);
      workers[role] -= cut;
      excess -= cut;
    }
  }

  const validPhases = new Set(['TITLE_MENU', 'PLAYING', 'PAUSED', 'CRISIS', 'VICTORY', 'GAME_OVER']);
  let phase =
    typeof r.phase === 'string' && validPhases.has(r.phase)
      ? (r.phase as AfterlightState['phase'])
      : 'PLAYING';
  if (phase === 'CRISIS' && (!r.activeCrisis || typeof r.activeCrisis !== 'object')) {
    phase = 'PLAYING';
  }

  return {
    ...base,
    version: 1,
    difficulty,
    phase,
    day: clamp(Math.round(r.day), 1, base.maxDays),
    era: computeEra(unlockedTechs, buildings),
    weather: typeof r.weather === 'string' ? (r.weather as WeatherCondition) : base.weather,
    actionPoints:
      typeof r.actionPoints === 'number' && Number.isFinite(r.actionPoints)
        ? clamp(Math.round(r.actionPoints), 0, base.maxActionPoints)
        : base.maxActionPoints,
    population,
    peakPopulation:
      typeof r.peakPopulation === 'number' && Number.isFinite(r.peakPopulation)
        ? Math.max(population, Math.round(r.peakPopulation))
        : population,
    populationCapacity,
    health:
      typeof r.health === 'number' && Number.isFinite(r.health)
        ? clamp(Math.round(r.health), 0, 100)
        : base.health,
    hope:
      typeof r.hope === 'number' && Number.isFinite(r.hope)
        ? clamp(Math.round(r.hope), 0, 100)
        : base.hope,
    resources,
    buildings,
    unlockedTechs,
    workers,
    activeCrisis: (phase === 'CRISIS' ? r.activeCrisis : null) as AfterlightState['activeCrisis'],
    resolvedCrisisIds: Array.isArray(r.resolvedCrisisIds)
      ? r.resolvedCrisisIds.filter((id): id is string => typeof id === 'string')
      : [],
    crisesResolvedCount:
      typeof r.crisesResolvedCount === 'number' && Number.isFinite(r.crisesResolvedCount)
        ? Math.max(0, Math.round(r.crisesResolvedCount))
        : 0,
    tutorialStep:
      typeof r.tutorialStep === 'number' && Number.isFinite(r.tutorialStep)
        ? clamp(Math.round(r.tutorialStep), 0, 4)
        : 0,
    scoutCooldown:
      typeof r.scoutCooldown === 'number' && Number.isFinite(r.scoutCooldown)
        ? Math.max(0, Math.round(r.scoutCooldown))
        : 0,
    expeditionsCompleted:
      typeof r.expeditionsCompleted === 'number' && Number.isFinite(r.expeditionsCompleted)
        ? Math.max(0, Math.round(r.expeditionsCompleted))
        : 0,
    ending: (r.ending && typeof r.ending === 'object' ? r.ending : null) as AfterlightState['ending'],
    logs: Array.isArray(r.logs) && r.logs.length > 0 ? (r.logs as LogEntry[]).slice(0, 36) : base.logs,
  };
}

export function loadAfterlightState(): AfterlightState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(AFTERLIGHT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return migrateWebAfterlightState(parsed);
  } catch {
    return null;
  }
}

export function clearAfterlightState(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(AFTERLIGHT_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}
