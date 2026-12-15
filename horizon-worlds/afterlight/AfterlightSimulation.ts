import {
  AfterlightCampaignState,
  AfterlightHorizonDifficulty,
  AfterlightSnapshotPayload,
  HorizonBuildingKey,
  HorizonCrisisChoice,
  HorizonCrisisEvent,
  HorizonEnding,
  HorizonResourceInventory,
  HorizonTechId,
  HorizonWorkerRole,
} from './AfterlightTypes';

export interface HorizonCraftRecipe {
  id: string;
  name: string;
  output: keyof HorizonResourceInventory;
  outputAmount: number;
  inputs: Partial<HorizonResourceInventory>;
  requiredBuilding?: HorizonBuildingKey;
  requiredTech?: HorizonTechId;
  energyCost: number;
}

export interface HorizonBuildingMeta {
  id: HorizonBuildingKey;
  name: string;
  tierNames: [string, string, string];
  maxLevel: number;
  requiredTech?: HorizonTechId;
  requiredEra?: 1 | 2 | 3;
  summary: string;
  upgradeCosts: Array<Partial<HorizonResourceInventory>>;
}

export interface HorizonTechMeta {
  id: HorizonTechId;
  name: string;
  era: 1 | 2 | 3;
  cost: Partial<HorizonResourceInventory>;
  prerequisite?: HorizonTechId;
  effectSummary: string;
}

export const HORIZON_DIFFICULTY_CFG: Record<
  AfterlightHorizonDifficulty,
  {
    startingFood: number;
    startingWater: number;
    startingWood: number;
    startingStone: number;
    startingMetal: number;
    startingPopulation: number;
    consumptionMult: number;
    crisisMult: number;
    maxDays: number;
  }
> = {
  relaxed: {
    startingFood: 26,
    startingWater: 28,
    startingWood: 22,
    startingStone: 14,
    startingMetal: 8,
    startingPopulation: 6,
    consumptionMult: 0.85,
    crisisMult: 0.75,
    maxDays: 36,
  },
  standard: {
    startingFood: 18,
    startingWater: 20,
    startingWood: 16,
    startingStone: 10,
    startingMetal: 5,
    startingPopulation: 6,
    consumptionMult: 1.0,
    crisisMult: 1.0,
    maxDays: 30,
  },
  hardship: {
    startingFood: 14,
    startingWater: 15,
    startingWood: 12,
    startingStone: 7,
    startingMetal: 3,
    startingPopulation: 5,
    consumptionMult: 1.2,
    crisisMult: 1.25,
    maxDays: 28,
  },
};

export const HORIZON_NODE_YIELDS: Record<
  'orchard' | 'river' | 'timber' | 'quarry' | 'ruins',
  { resource: 'food' | 'water' | 'wood' | 'stone' | 'metal'; baseYield: number; name: string }
> = {
  orchard: { resource: 'food', baseYield: 4, name: 'Wild Orchard' },
  river: { resource: 'water', baseYield: 4, name: 'Clear Spring' },
  timber: { resource: 'wood', baseYield: 4, name: 'Pine Grove' },
  quarry: { resource: 'stone', baseYield: 3, name: 'Basalt Ridge' },
  ruins: { resource: 'metal', baseYield: 2, name: 'Scrap Yard' },
};

export const HORIZON_CRAFT_RECIPES: HorizonCraftRecipe[] = [
  {
    id: 'purify_water',
    name: 'Purified Water',
    output: 'purifiedWater',
    outputAmount: 3,
    inputs: { water: 3, wood: 1 },
    energyCost: 1,
  },
  {
    id: 'kiln_charcoal',
    name: 'Kiln Charcoal',
    output: 'charcoal',
    outputAmount: 3,
    inputs: { wood: 3 },
    energyCost: 1,
  },
  {
    id: 'forge_tools',
    name: 'Forged Tools',
    output: 'tools',
    outputAmount: 2,
    inputs: { metal: 2, charcoal: 2 },
    requiredBuilding: 'forge',
    requiredTech: 'charcoalMetallurgy',
    energyCost: 1,
  },
  {
    id: 'herbal_medicine',
    name: 'Herbal Medicine',
    output: 'medicine',
    outputAmount: 2,
    inputs: { food: 2, purifiedWater: 2 },
    requiredTech: 'botanicalTinctures',
    energyCost: 1,
  },
  {
    id: 'solar_glass',
    name: 'Solar Glass',
    output: 'solarGlass',
    outputAmount: 2,
    inputs: { stone: 3, metal: 2, charcoal: 2 },
    requiredBuilding: 'forge',
    requiredTech: 'photovoltaicGlass',
    energyCost: 1,
  },
];

export const HORIZON_BUILDINGS: Record<HorizonBuildingKey, HorizonBuildingMeta> = {
  shelter: {
    id: 'shelter',
    name: 'Shelter Quarter',
    tierNames: ['Canvas Lean-To', 'Timber Longhouse', 'Insulated Courtyard'],
    maxLevel: 3,
    summary: '+4 Survivor capacity per level and storm shelter.',
    upgradeCosts: [
      { wood: 6, stone: 3 },
      { wood: 10, stone: 7, charcoal: 2 },
      { wood: 14, stone: 12, tools: 2 },
    ],
  },
  waterFilter: {
    id: 'waterFilter',
    name: 'Waterworks',
    tierNames: ['Sand Cistern', 'Aqueduct Filter', 'Hydro-Mill Station'],
    maxLevel: 3,
    summary: '+4 daily Water per level and cleaner supply.',
    upgradeCosts: [
      { wood: 5, stone: 4 },
      { wood: 8, stone: 8, metal: 2 },
      { stone: 12, metal: 5, tools: 2 },
    ],
  },
  greenhouse: {
    id: 'greenhouse',
    name: 'Solar Greenhouse',
    tierNames: ['Terrace Plots', 'Glass Conservatory', 'Hydroponic Biodome'],
    maxLevel: 3,
    summary: '+4 daily Food per level.',
    upgradeCosts: [
      { wood: 6, water: 4 },
      { wood: 9, stone: 6, metal: 2 },
      { wood: 10, solarGlass: 2, tools: 2 },
    ],
  },
  timberMill: {
    id: 'timberMill',
    name: 'Timber Mill',
    tierNames: ['Sawhorse Yard', 'Water-Powered Mill', 'Precision Joinery'],
    maxLevel: 3,
    summary: '+3 daily Wood per level and +1 timber node yield.',
    upgradeCosts: [
      { wood: 6, stone: 2 },
      { wood: 8, stone: 6, metal: 3 },
      { wood: 12, metal: 6, tools: 2 },
    ],
  },
  forge: {
    id: 'forge',
    name: 'Salvage Forge',
    tierNames: ['Field Anvil', 'Brick Smelter', 'Solar Foundry'],
    maxLevel: 3,
    requiredTech: 'charcoalMetallurgy',
    summary: '+2 Stone & +2 Metal daily per level; unlocks Tools & Solar Glass.',
    upgradeCosts: [
      { stone: 8, charcoal: 2, metal: 2 },
      { stone: 12, metal: 5, charcoal: 4 },
      { stone: 14, metal: 8, solarGlass: 2 },
    ],
  },
  clinic: {
    id: 'clinic',
    name: 'Field Clinic',
    tierNames: ['Herb Tent', 'Timber Apothecary', 'Sanctuary Infirmary'],
    maxLevel: 3,
    requiredTech: 'botanicalTinctures',
    summary: 'Restores +4 Health per day per level.',
    upgradeCosts: [
      { wood: 7, purifiedWater: 3 },
      { wood: 10, stone: 6, medicine: 2 },
      { stone: 10, medicine: 3, solarGlass: 2 },
    ],
  },
  beacon: {
    id: 'beacon',
    name: 'Great Solar Beacon',
    tierNames: ['Stone Plinth', 'Copper Array Tower', 'Ignited Sanctuary Beacon'],
    maxLevel: 3,
    requiredEra: 2,
    summary: 'Reach Level 3 to reunite the valley and win the campaign.',
    upgradeCosts: [
      { stone: 14, metal: 6, tools: 2 },
      { stone: 18, metal: 10, solarGlass: 3 },
      { stone: 22, metal: 14, solarGlass: 5, purifiedWater: 4 },
    ],
  },
};

export const HORIZON_TECHNOLOGIES: HorizonTechMeta[] = [
  {
    id: 'sandFiltration',
    name: 'Slow-Sand Filtration',
    era: 1,
    cost: { stone: 5, wood: 4 },
    effectSummary: '+2 Water node yield & +2 daily Waterworks efficiency.',
  },
  {
    id: 'cropRotation',
    name: 'Compost & Crop Rotation',
    era: 1,
    cost: { food: 6, water: 5 },
    effectSummary: '+2 Food node yield & +2 daily Greenhouse output.',
  },
  {
    id: 'charcoalMetallurgy',
    name: 'Charcoal Metallurgy',
    era: 1,
    cost: { wood: 8, stone: 6, charcoal: 2 },
    effectSummary: 'Enters Era II. Unlocks Salvage Forge and Forged Tools.',
  },
  {
    id: 'timberFraming',
    name: 'Reinforced Timber Framing',
    era: 2,
    cost: { wood: 10, stone: 8, tools: 1 },
    prerequisite: 'charcoalMetallurgy',
    effectSummary: '-20% Wood & -15% Stone build costs; +2 Hope daily.',
  },
  {
    id: 'botanicalTinctures',
    name: 'Botanical Tinctures',
    era: 2,
    cost: { food: 8, purifiedWater: 4 },
    prerequisite: 'cropRotation',
    effectSummary: 'Unlocks Herbal Medicine crafting and Field Clinic.',
  },
  {
    id: 'hydroWheel',
    name: 'Hydro-Mechanical Wheel',
    era: 2,
    cost: { wood: 10, metal: 5, tools: 2 },
    prerequisite: 'sandFiltration',
    effectSummary: 'Adds +3 Wood and +3 Water passively each day.',
  },
  {
    id: 'photovoltaicGlass',
    name: 'Photovoltaic Glass',
    era: 3,
    cost: { stone: 12, metal: 8, charcoal: 4 },
    prerequisite: 'charcoalMetallurgy',
    effectSummary: 'Enters Era III. Unlocks Solar Glass & Beacon Stage 2.',
  },
  {
    id: 'beaconCharter',
    name: 'Horizon Beacon Optics',
    era: 3,
    cost: { metal: 10, solarGlass: 3, tools: 2 },
    prerequisite: 'photovoltaicGlass',
    effectSummary: 'Unlocks Great Solar Beacon Ignition (Stage 3 Victory).',
  },
];

export const HORIZON_CRISIS_EVENTS: HorizonCrisisEvent[] = [
  {
    id: 'silted_wellspring',
    title: 'Silted Wellspring',
    category: 'environment',
    minDay: 3,
    severity: 'Moderate',
    description: 'Mudslides clouded the valley stream, risking waterborne illness.',
    choices: [
      {
        id: 'use_purified',
        label: 'Distribute Purified Reserves',
        summary: 'Spend 3 Purified Water (+4 Health, +6 Hope).',
        cost: { purifiedWater: 3 },
        outcome: { healthDelta: 4, hopeDelta: 6, logMessage: 'Purified reserves kept everyone healthy.' },
      },
      {
        id: 'build_weir',
        label: 'Dredge with Timber & Stone',
        summary: 'Spend 4 Wood & 3 Stone (+5 Water, +4 Hope).',
        cost: { wood: 4, stone: 3 },
        outcome: { resources: { water: 5 }, hopeDelta: 4, logMessage: 'Stone weir restored fresh water flow.' },
      },
      {
        id: 'boil_emergency',
        label: 'Ration Raw Water',
        summary: 'Zero cost, endures thirst (-10 Health, -6 Hope).',
        outcome: { healthDelta: -10, hopeDelta: -6, logMessage: 'Strict rationing fatigued the camp.' },
      },
    ],
  },
  {
    id: 'stranded_travelers',
    title: 'Stranded Valley Travelers',
    category: 'social',
    minDay: 4,
    severity: 'Moderate',
    description: 'Two botanists ask for food and shelter in exchange for heirloom seed stock.',
    choices: [
      {
        id: 'welcome_travelers',
        label: 'Welcome Them In (+2 Survivors)',
        summary: 'Spend 5 Food & 4 Water (+2 Pop, +8 Hope, +3 Wood).',
        cost: { food: 5, water: 4 },
        outcome: { populationDelta: 2, hopeDelta: 8, resources: { wood: 3 }, logMessage: 'Travelers joined the camp (+2 Survivors).' },
      },
      {
        id: 'trade_supplies',
        label: 'Trade Provisions',
        summary: 'Spend 3 Food (+4 Metal, +3 Stone, +2 Hope).',
        cost: { food: 3 },
        outcome: { resources: { metal: 4, stone: 3 }, hopeDelta: 2, logMessage: 'Traded food for salvaged metal and stone.' },
      },
      {
        id: 'turn_away',
        label: 'Protect Camp Reserves',
        summary: 'Keep supplies, but morale drops (-9 Hope).',
        outcome: { hopeDelta: -9, logMessage: 'Turning away travelers lowered camp trust.' },
      },
    ],
  },
  {
    id: 'ash_squall',
    title: 'Sweeping Ash Squall',
    category: 'environment',
    minDay: 6,
    severity: 'Severe',
    description: 'High-altitude dust and lightning clouds sweep across the ridge.',
    choices: [
      {
        id: 'brace_timbers',
        label: 'Reinforce Roofs & Windbreaks',
        summary: 'Spend 6 Wood & 2 Tools (+2 Health, +8 Hope).',
        cost: { wood: 6, tools: 2 },
        outcome: { healthDelta: 2, hopeDelta: 8, logMessage: 'Reinforced rafters held steady through the gale.' },
      },
      {
        id: 'shelter_inside',
        label: 'Huddle by Charcoal Hearths',
        summary: 'Spend 3 Charcoal & 3 Food (-2 Health, +2 Hope).',
        cost: { charcoal: 3, food: 3 },
        outcome: { healthDelta: -2, hopeDelta: 2, logMessage: 'Charcoal fires buffered the storm air.' },
      },
      {
        id: 'weather_unprepared',
        label: 'Endure Directly',
        summary: 'No cost, heavy toll (-14 Health, -10 Hope).',
        outcome: { healthDelta: -14, hopeDelta: -10, logMessage: 'Dust swept camp overnight (-14 Health, -10 Hope).' },
      },
    ],
  },
  {
    id: 'fever_outbreak',
    title: 'Valley Fever Outbreak',
    category: 'health',
    minDay: 10,
    severity: 'Severe',
    description: 'Builders digging wet trenches show rising fever.',
    choices: [
      {
        id: 'clinic_triage',
        label: 'Full Clinic Care',
        summary: 'Spend 2 Medicine & 2 Purified Water (+12 Health, +8 Hope).',
        cost: { medicine: 2, purifiedWater: 2 },
        outcome: { healthDelta: 12, hopeDelta: 8, logMessage: 'Clinical care cleared the fever swiftly.' },
      },
      {
        id: 'rest_quarantine',
        label: 'Rest & Extra Rations',
        summary: 'Spend 5 Food & 4 Water (-4 Health, +2 Hope).',
        cost: { food: 5, water: 4 },
        outcome: { healthDelta: -4, hopeDelta: 2, logMessage: 'Extra rations slowed the outbreak.' },
      },
      {
        id: 'push_through',
        label: 'Keep Shifts Running',
        summary: 'No cost, severe illness (-18 Health, -12 Hope).',
        outcome: { healthDelta: -18, hopeDelta: -12, logMessage: 'Overwork worsened the outbreak across camp.' },
      },
    ],
  },
  {
    id: 'winter_cold_snap',
    title: 'Sudden Valley Freeze',
    category: 'environment',
    minDay: 15,
    severity: 'Critical',
    description: 'An unseasonal frost locks the upper stream below freezing.',
    choices: [
      {
        id: 'light_kilns',
        label: 'Fire Charcoal Braziers',
        summary: 'Spend 4 Charcoal & 4 Food (+5 Health, +8 Hope).',
        cost: { charcoal: 4, food: 4 },
        outcome: { healthDelta: 5, hopeDelta: 8, logMessage: 'Warm braziers protected every shelter.' },
      },
      {
        id: 'burn_timber',
        label: 'Burn Raw Timber',
        summary: 'Spend 10 Wood (-3 Health, +2 Hope).',
        cost: { wood: 10 },
        outcome: { healthDelta: -3, hopeDelta: 2, logMessage: 'Bonfires held back frost at timber cost.' },
      },
      {
        id: 'endure_frost',
        label: 'Conserve Fuel',
        summary: 'Severe frostbite (-20 Health, -14 Hope).',
        outcome: { healthDelta: -20, hopeDelta: -14, logMessage: 'Biting frost shook the settlement.' },
      },
    ],
  },
  {
    id: 'council_dispute',
    title: 'Ration & Charter Vote',
    category: 'social',
    minDay: 18,
    severity: 'Severe',
    description: 'Council debates pouring reserves into rations vs. final Beacon alloys.',
    choices: [
      {
        id: 'host_feast',
        label: 'Shared Harvest Table',
        summary: 'Spend 6 Food & 3 Purified Water (+4 Health, +16 Hope).',
        cost: { food: 6, purifiedWater: 3 },
        outcome: { healthDelta: 4, hopeDelta: 16, logMessage: 'Shared meals renewed civic trust across camp.' },
      },
      {
        id: 'pledge_beacon',
        label: 'Commit Alloys to the Beacon',
        summary: 'Gain +4 Metal & +2 Solar Glass (-6 Hope).',
        outcome: { resources: { metal: 4, solarGlass: 2 }, hopeDelta: -6, logMessage: 'Crews rallied around Beacon completion.' },
      },
    ],
  },
];

const WEATHERS = [
  'Calm Dawn',
  'Solar Breeze',
  'Heatwave',
  'Ash Squall',
  'Early Frost',
  'Clear Horizon',
];

const TUTORIAL_MESSAGES = [
  'Tutorial 1/4: Gather supplies at any of the 5 valley resource nodes (4 Actions/Day).',
  'Tutorial 2/4: Open Craft to purify water or kiln charcoal for daily survival.',
  'Tutorial 3/4: Open Build to construct Shelter Quarter and Waterworks.',
  'Tutorial 4/4: Advance Day & unlock Tech toward Era III to ignite the Solar Beacon.',
];

export const AFTERLIGHT_SCHEMA_VERSION = 2;
export const MAX_RESOURCE_CAPACITY = 9999;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function canAfford(
  inv: HorizonResourceInventory,
  cost?: Partial<HorizonResourceInventory>
): boolean {
  if (!cost) return true;
  return (Object.keys(cost) as Array<keyof HorizonResourceInventory>).every(
    (k) => (inv[k] ?? 0) >= (cost[k] ?? 0)
  );
}

export function applyResources(
  inv: HorizonResourceInventory,
  delta: Partial<HorizonResourceInventory>,
  sign: 1 | -1 = 1
): HorizonResourceInventory {
  const next = { ...inv };
  for (const k of Object.keys(delta) as Array<keyof HorizonResourceInventory>) {
    const raw = (next[k] ?? 0) + (delta[k] ?? 0) * sign;
    next[k] = clamp(Math.round(raw), 0, MAX_RESOURCE_CAPACITY);
  }
  return next;
}

function computeCapacity(b: Record<HorizonBuildingKey, number>): number {
  return 6 + (b.shelter ?? 0) * 4;
}

function computeEra(
  techs: HorizonTechId[],
  b: Record<HorizonBuildingKey, number>
): 1 | 2 | 3 {
  if (techs.includes('photovoltaicGlass') || techs.includes('beaconCharter') || b.beacon >= 2) {
    return 3;
  }
  if (techs.includes('charcoalMetallurgy') || b.forge >= 1 || b.beacon >= 1) {
    return 2;
  }
  return 1;
}

export function createHorizonCampaign(
  difficulty: AfterlightHorizonDifficulty = 'standard',
  seed = 2026
): AfterlightCampaignState {
  const safeDiff: AfterlightHorizonDifficulty =
    difficulty === 'relaxed' || difficulty === 'hardship' ? difficulty : 'standard';
  const cfg = HORIZON_DIFFICULTY_CFG[safeDiff];
  const safeSeed = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) : 2026;
  return {
    version: AFTERLIGHT_SCHEMA_VERSION,
    seed: safeSeed,
    difficulty: safeDiff,
    phase: 'PLAYING',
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
    activeBuilding: 'shelter',
    activeCrisis: null,
    resolvedCrisisIds: [],
    crisesResolvedCount: 0,
    tutorialStep: 0,
    scoutCooldown: 0,
    expeditionsCompleted: 0,
    audioMuted: false,
    ending: null,
    statusMessage: `Day 1: ${cfg.startingPopulation} survivors established camp. Ignite the Great Solar Beacon.`,
  };
}

export function computeDailyForecast(state: AfterlightCampaignState): {
  foodNet: number;
  waterNet: number;
  woodNet: number;
  stoneNet: number;
  metalNet: number;
} {
  const cfg = HORIZON_DIFFICULTY_CFG[state.difficulty];
  const toolMult = 1 + Math.min(0.6, state.resources.tools * 0.12);
  const cropBonus = state.unlockedTechs.includes('cropRotation') ? 2 : 0;
  const sandBonus = state.unlockedTechs.includes('sandFiltration') ? 2 : 0;
  const hydroWood = state.unlockedTechs.includes('hydroWheel') ? 3 : 0;
  const hydroWater = state.unlockedTechs.includes('hydroWheel') ? 3 : 0;

  const workerFood = Math.round(state.workers.forager * 1.8 * toolMult);
  const workerWater = Math.round(state.workers.forager * 1.4 * toolMult);
  const workerWood = Math.round(state.workers.lumberjack * 2.0 * toolMult);
  const workerStone = Math.round(state.workers.lumberjack * 1.0 * toolMult);
  const workerMetal = Math.round(state.workers.crafter * 1.2 * toolMult);

  const weatherFoodMod = state.weather === 'Heatwave' || state.weather === 'Early Frost' ? -2 : 0;
  const weatherWaterMod = state.weather === 'Heatwave' ? -3 : 0;

  const foodConsumed = Math.ceil(state.population * cfg.consumptionMult);
  const waterConsumed = Math.ceil(state.population * cfg.consumptionMult);

  return {
    foodNet: workerFood + state.buildings.greenhouse * (4 + cropBonus) + weatherFoodMod - foodConsumed,
    waterNet:
      workerWater +
      state.buildings.waterFilter * (4 + sandBonus) +
      hydroWater +
      weatherWaterMod -
      waterConsumed,
    woodNet: workerWood + state.buildings.timberMill * 3 + hydroWood,
    stoneNet: workerStone + state.buildings.forge * 2,
    metalNet: workerMetal + state.buildings.forge * 2,
  };
}

export function gatherHorizonNode(
  state: AfterlightCampaignState,
  nodeId: keyof typeof HORIZON_NODE_YIELDS
): AfterlightCampaignState {
  if (state.phase !== 'PLAYING' || state.actionPoints < 1) return state;
  const node = HORIZON_NODE_YIELDS[nodeId];
  if (!node) return state;
  let amount = node.baseYield;
  if (state.resources.tools > 0) amount += Math.min(3, Math.ceil(state.resources.tools / 2));
  if (node.resource === 'water' && state.unlockedTechs.includes('sandFiltration')) amount += 2;
  if (node.resource === 'food' && state.unlockedTechs.includes('cropRotation')) amount += 2;
  if (node.resource === 'wood' && state.buildings.timberMill > 0) amount += state.buildings.timberMill;

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    resources: applyResources(state.resources, { [node.resource]: amount }, 1),
    tutorialStep: state.tutorialStep === 0 ? 1 : state.tutorialStep,
    statusMessage: `Gathered +${amount} ${node.resource} at ${node.name}.`,
  };
}

export function craftHorizonRecipe(
  state: AfterlightCampaignState,
  recipeId: string
): AfterlightCampaignState {
  if (state.phase !== 'PLAYING') return state;
  const recipe = HORIZON_CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || state.actionPoints < recipe.energyCost) return state;
  if (recipe.requiredTech && !state.unlockedTechs.includes(recipe.requiredTech)) return state;
  if (recipe.requiredBuilding && state.buildings[recipe.requiredBuilding] < 1) return state;
  if (!canAfford(state.resources, recipe.inputs)) return state;

  let nextRes = applyResources(state.resources, recipe.inputs, -1);
  nextRes = applyResources(nextRes, { [recipe.output]: recipe.outputAmount }, 1);
  let nextHealth = state.health;
  if (recipe.output === 'purifiedWater') nextHealth = clamp(nextHealth + 3, 0, 100);
  if (recipe.output === 'medicine') nextHealth = clamp(nextHealth + 6, 0, 100);

  return {
    ...state,
    actionPoints: state.actionPoints - recipe.energyCost,
    health: nextHealth,
    resources: nextRes,
    tutorialStep: state.tutorialStep <= 1 ? 2 : state.tutorialStep,
    statusMessage: `Crafted +${recipe.outputAmount} ${recipe.name}.`,
  };
}

export function useMedicineHorizon(state: AfterlightCampaignState): AfterlightCampaignState {
  if (state.phase !== 'PLAYING' || state.resources.medicine < 1) return state;
  return {
    ...state,
    health: clamp(state.health + 14, 0, 100),
    hope: clamp(state.hope + 4, 0, 100),
    resources: applyResources(state.resources, { medicine: 1 }, -1),
    statusMessage: 'Administered Herbal Medicine (+14 Health, +4 Hope).',
  };
}

export function getBuildingUpgradeCost(
  state: AfterlightCampaignState,
  building: HorizonBuildingKey
): { ok: boolean; reason?: string; cost?: Partial<HorizonResourceInventory>; nextLevel: number } {
  const meta = HORIZON_BUILDINGS[building];
  const cur = state.buildings[building] ?? 0;
  if (cur >= meta.maxLevel) return { ok: false, reason: 'Max Level', nextLevel: cur };
  const nextLevel = cur + 1;
  if (meta.requiredTech && !state.unlockedTechs.includes(meta.requiredTech)) {
    return { ok: false, reason: `Needs ${meta.requiredTech}`, nextLevel };
  }
  if (meta.requiredEra && state.era < meta.requiredEra) {
    return { ok: false, reason: `Needs Era ${meta.requiredEra}`, nextLevel };
  }
  if (building === 'beacon' && nextLevel === 2 && !state.unlockedTechs.includes('photovoltaicGlass')) {
    return { ok: false, reason: 'Needs Photovoltaic Glass', nextLevel };
  }
  if (building === 'beacon' && nextLevel === 3 && !state.unlockedTechs.includes('beaconCharter')) {
    return { ok: false, reason: 'Needs Beacon Optics', nextLevel };
  }

  const raw = meta.upgradeCosts[nextLevel - 1] ?? {};
  const cost: Partial<HorizonResourceInventory> = { ...raw };
  if (state.unlockedTechs.includes('timberFraming')) {
    if (cost.wood) cost.wood = Math.max(1, Math.floor(cost.wood * 0.8));
    if (cost.stone) cost.stone = Math.max(1, Math.floor(cost.stone * 0.85));
  }
  if (state.phase !== 'PLAYING') return { ok: false, reason: 'Paused', cost, nextLevel };
  if (!canAfford(state.resources, cost)) return { ok: false, reason: 'Insufficient Materials', cost, nextLevel };
  return { ok: true, cost, nextLevel };
}

export function buildHorizonStructure(
  state: AfterlightCampaignState,
  building: HorizonBuildingKey
): AfterlightCampaignState {
  const check = getBuildingUpgradeCost(state, building);
  if (!check.ok || !check.cost) return state;

  const meta = HORIZON_BUILDINGS[building];
  const nextRes = applyResources(state.resources, check.cost, -1);
  const nextBuildings = { ...state.buildings, [building]: check.nextLevel };
  const nextEra = computeEra(state.unlockedTechs, nextBuildings);
  const nextCap = computeCapacity(nextBuildings);
  const nextHope = clamp(state.hope + (building === 'beacon' ? 12 : 5), 0, 100);

  const updated: AfterlightCampaignState = {
    ...state,
    activeBuilding: building,
    resources: nextRes,
    buildings: nextBuildings,
    populationCapacity: nextCap,
    era: nextEra,
    hope: nextHope,
    tutorialStep: state.tutorialStep <= 2 ? 3 : state.tutorialStep,
    statusMessage: `${meta.name} upgraded to ${meta.tierNames[check.nextLevel - 1]} (Level ${check.nextLevel}).`,
  };
  return evaluateHorizonOutcome(updated);
}

export function assignHorizonWorker(
  state: AfterlightCampaignState,
  role: HorizonWorkerRole,
  delta: 1 | -1
): AfterlightCampaignState {
  if (state.phase !== 'PLAYING') return state;
  const total =
    state.workers.forager + state.workers.lumberjack + state.workers.crafter + state.workers.medic;
  if (delta === -1 && state.workers[role] <= 0) return state;
  if (delta === 1 && total >= state.population) return state;
  return {
    ...state,
    workers: { ...state.workers, [role]: state.workers[role] + delta },
    statusMessage: `Updated ${role} assignment (${state.workers[role] + delta}).`,
  };
}

export function researchHorizonTech(
  state: AfterlightCampaignState,
  techId: HorizonTechId
): AfterlightCampaignState {
  if (state.phase !== 'PLAYING' || state.unlockedTechs.includes(techId)) return state;
  const tech = HORIZON_TECHNOLOGIES.find((t) => t.id === techId);
  if (!tech) return state;
  if (tech.prerequisite && !state.unlockedTechs.includes(tech.prerequisite)) return state;
  if (!canAfford(state.resources, tech.cost)) return state;

  const nextUnlocked = [...state.unlockedTechs, techId];
  const nextEra = computeEra(nextUnlocked, state.buildings);
  return {
    ...state,
    resources: applyResources(state.resources, tech.cost, -1),
    unlockedTechs: nextUnlocked,
    era: nextEra,
    hope: clamp(state.hope + 6, 0, 100),
    statusMessage: `Researched ${tech.name}${nextEra > state.era ? ` — Era ${nextEra} unlocked!` : '.'}`,
  };
}

export function scoutHorizonValley(state: AfterlightCampaignState): AfterlightCampaignState {
  if (state.phase !== 'PLAYING' || state.actionPoints < 1 || state.scoutCooldown > 0) return state;
  const roll = ((state.seed ?? 2026) + state.day * 7 + state.expeditionsCompleted * 3) % 4;
  const reward: Partial<HorizonResourceInventory> =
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
    resources: applyResources(state.resources, reward, 1),
    hope: clamp(state.hope + 3, 0, 100),
    statusMessage: `Scouts returned with supplies${newSurvivor ? ' and +1 Survivor!' : '.'}`,
  };
}

export function canResolveHorizonChoice(
  state: AfterlightCampaignState,
  choice: HorizonCrisisChoice
): boolean {
  if (!canAfford(state.resources, choice.cost)) return false;
  if (choice.requiredBuilding && state.buildings[choice.requiredBuilding] < (choice.requiredMinBuildingLevel ?? 1)) {
    return false;
  }
  return true;
}

export function resolveHorizonCrisis(
  state: AfterlightCampaignState,
  choiceId: string
): AfterlightCampaignState {
  if (state.phase !== 'CRISIS' || !state.activeCrisis) return state;
  const choice = state.activeCrisis.choices.find((c) => c.id === choiceId);
  if (!choice || !canResolveHorizonChoice(state, choice)) return state;

  const cfg = HORIZON_DIFFICULTY_CFG[state.difficulty];
  let nextRes = applyResources(state.resources, choice.cost ?? {}, -1);
  if (choice.outcome.resources) nextRes = applyResources(nextRes, choice.outcome.resources, 1);

  const hDelta = choice.outcome.healthDelta ?? 0;
  const mDelta = choice.outcome.hopeDelta ?? 0;
  const nextHealth = clamp(state.health + (hDelta < 0 ? Math.round(hDelta * cfg.crisisMult) : hDelta), 0, 100);
  const nextHope = clamp(state.hope + (mDelta < 0 ? Math.round(mDelta * cfg.crisisMult) : mDelta), 0, 100);
  const nextPop = clamp(state.population + (choice.outcome.populationDelta ?? 0), 0, state.populationCapacity + 2);

  let next: AfterlightCampaignState = {
    ...state,
    phase: 'PLAYING',
    resources: nextRes,
    health: nextHealth,
    hope: nextHope,
    population: nextPop,
    peakPopulation: Math.max(state.peakPopulation, nextPop),
    activeCrisis: null,
    resolvedCrisisIds: [...state.resolvedCrisisIds, state.activeCrisis.id],
    crisesResolvedCount: state.crisesResolvedCount + 1,
    statusMessage: choice.outcome.logMessage,
  };

  // Rebalance workers if population changed
  const totalW = next.workers.forager + next.workers.lumberjack + next.workers.crafter + next.workers.medic;
  if (totalW > next.population) {
    let excess = totalW - next.population;
    const w = { ...next.workers };
    for (const r of ['medic', 'crafter', 'lumberjack', 'forager'] as HorizonWorkerRole[]) {
      const cut = Math.min(w[r], excess);
      w[r] -= cut;
      excess -= cut;
    }
    next = { ...next, workers: w };
  }
  return evaluateHorizonOutcome(next);
}

export function advanceHorizonDay(state: AfterlightCampaignState): AfterlightCampaignState {
  if (state.phase !== 'PLAYING') return state;
  const forecast = computeDailyForecast(state);
  const foodAfter = state.resources.food + forecast.foodNet;
  const waterAfter = state.resources.water + forecast.waterNet;

  const nextRes: HorizonResourceInventory = {
    ...state.resources,
    food: Math.max(0, foodAfter),
    water: Math.max(0, waterAfter),
    wood: Math.max(0, state.resources.wood + forecast.woodNet),
    stone: Math.max(0, state.resources.stone + forecast.stoneNet),
    metal: Math.max(0, state.resources.metal + forecast.metalNet),
  };

  let healthDelta = state.buildings.clinic * 4 + state.workers.medic * 2;
  let hopeDelta = state.unlockedTechs.includes('timberFraming') ? 2 : 0;
  let note = 'Daily settlement cycle completed cleanly.';

  if (foodAfter < 0) {
    healthDelta -= 14;
    hopeDelta -= 10;
    note = 'Food shortage weakened survivors!';
  }
  if (waterAfter < 0) {
    if (nextRes.purifiedWater > 0) {
      const used = Math.min(nextRes.purifiedWater, Math.abs(waterAfter));
      nextRes.purifiedWater -= used;
      note = `Used ${used} Purified Water reserve to prevent dehydration.`;
    } else {
      healthDelta -= 16;
      hopeDelta -= 10;
      note = 'Water scarcity struck the settlement!';
    }
  }
  if (state.weather === 'Early Frost' && state.buildings.shelter < 2) {
    if (nextRes.charcoal > 0) {
      nextRes.charcoal -= 1;
    } else {
      healthDelta -= 8;
      hopeDelta -= 5;
      note = 'Frost chilled unheated shelters.';
    }
  }
  if (foodAfter >= 4 && waterAfter >= 4) hopeDelta += 2;

  let nextPop = state.population;
  if (
    state.population < state.populationCapacity &&
    state.hope >= 70 &&
    state.health >= 70 &&
    foodAfter >= 6 &&
    waterAfter >= 6 &&
    state.day % 3 === 0
  ) {
    nextPop += 1;
    note = 'A wandering survivor joined the valley (+1 Survivor).';
  }

  const nextDay = state.day + 1;
  const nextWeather =
    nextDay <= 2
      ? 'Calm Dawn'
      : nextDay % 6 === 0
        ? 'Early Frost'
        : nextDay % 5 === 0
          ? 'Ash Squall'
          : nextDay % 4 === 0
            ? 'Heatwave'
            : WEATHERS[nextDay % WEATHERS.length];

  const eligibleCrisis =
    nextDay >= 3
      ? HORIZON_CRISIS_EVENTS.find(
          (c) => nextDay >= c.minDay && !state.resolvedCrisisIds.includes(c.id)
        ) ?? null
      : null;
  const triggerCrisis =
    eligibleCrisis !== null && (nextDay === 3 || nextDay % 3 === 0 || nextDay === 10);

  const next: AfterlightCampaignState = {
    ...state,
    day: nextDay,
    weather: nextWeather,
    actionPoints: state.maxActionPoints,
    population: nextPop,
    peakPopulation: Math.max(state.peakPopulation, nextPop),
    health: clamp(state.health + healthDelta, 0, 100),
    hope: clamp(state.hope + hopeDelta, 0, 100),
    resources: nextRes,
    scoutCooldown: Math.max(0, state.scoutCooldown - 1),
    tutorialStep: 4,
    activeCrisis: triggerCrisis ? eligibleCrisis : null,
    phase: triggerCrisis ? 'CRISIS' : 'PLAYING',
    statusMessage: `Day ${nextDay} (${nextWeather}): ${note}`,
  };
  return evaluateHorizonOutcome(next);
}

export function evaluateHorizonOutcome(state: AfterlightCampaignState): AfterlightCampaignState {
  if (state.phase === 'VICTORY' || state.phase === 'GAME_OVER') return state;

  if (state.buildings.beacon >= 3) {
    const flourishing = state.hope >= 70 && state.health >= 70;
    const ending: HorizonEnding = flourishing
      ? {
          tier: 'FLOURISHING',
          victory: true,
          title: 'Solarpunk Sanctuary',
          subtitle: 'Flourishing Civilization Reborn',
          summary:
            'The Great Solar Beacon blazes above verdant greenhouses and clean aqueducts. Civilization enters a sustainable era.',
        }
      : {
          tier: 'FRAGILE',
          victory: true,
          title: 'Resilient Citadel',
          subtitle: 'Fragile Civilization Sustained',
          summary:
            'Against heavy storms and strained reserves, your community ignited the Solar Beacon and held on.',
        };
    return { ...state, phase: 'VICTORY', activeCrisis: null, ending, statusMessage: `${ending.tier}: ${ending.title}` };
  }

  if (state.day >= state.maxDays && state.health > 0 && state.hope > 0 && state.population > 0) {
    const flourishing = state.buildings.beacon >= 2 && state.hope >= 75 && state.health >= 75;
    const ending: HorizonEnding = flourishing
      ? {
          tier: 'FLOURISHING',
          victory: true,
          title: 'Solarpunk Sanctuary',
          subtitle: 'Flourishing 30-Day Frontier',
          summary: `Your thriving settlement endured ${state.maxDays} days with clean systems and bright hope.`,
        }
      : {
          tier: 'FRAGILE',
          victory: true,
          title: 'Resilient Citadel',
          subtitle: 'Fragile 30-Day Survival',
          summary: `Your settlement survived ${state.maxDays} days in the valley under fragile conditions.`,
        };
    return { ...state, phase: 'VICTORY', activeCrisis: null, ending, statusMessage: `${ending.tier}: ${ending.title}` };
  }

  if (state.health <= 0 || state.population <= 0 || state.hope <= 0) {
    const ending: HorizonEnding = {
      tier: 'COLLAPSE',
      victory: false,
      title: state.hope <= 0 ? 'Settlement Abandoned' : 'Silent Camp',
      subtitle: 'Civilization Collapse',
      summary:
        state.hope <= 0
          ? 'Exhausted survivors scattered as community trust collapsed.'
          : 'Without enough food, clean water, or medical care, the settlement collapsed.',
    };
    return { ...state, phase: 'GAME_OVER', activeCrisis: null, ending, statusMessage: `COLLAPSE: ${ending.title}` };
  }

  return state;
}

export function getHorizonObjective(state: AfterlightCampaignState): string {
  if (state.buildings.shelter < 1 || state.buildings.waterFilter < 1) {
    return 'Build Shelter Quarter & Waterworks';
  }
  if (!state.unlockedTechs.includes('charcoalMetallurgy')) {
    return 'Craft Charcoal & Research Charcoal Metallurgy';
  }
  if (state.buildings.forge < 1 || state.buildings.greenhouse < 1) {
    return 'Construct Salvage Forge & Solar Greenhouse';
  }
  if (!state.unlockedTechs.includes('photovoltaicGlass')) {
    return 'Research Photovoltaic Glass (Era III)';
  }
  if (!state.unlockedTechs.includes('beaconCharter')) {
    return 'Research Horizon Beacon Optics';
  }
  return `Build Great Solar Beacon Stage ${Math.min(3, state.buildings.beacon + 1)}/3`;
}

export function buildHorizonSnapshot(
  state: AfterlightCampaignState,
  targetPlayerId?: string
): AfterlightSnapshotPayload {
  const forecast = computeDailyForecast(state);
  const bMeta = HORIZON_BUILDINGS[state.activeBuilding];
  const bLvl = state.buildings[state.activeBuilding];
  const bTier = bLvl > 0 ? bMeta.tierNames[bLvl - 1] : 'Unbuilt Plot';
  const assignedWorkers =
    state.workers.forager + state.workers.lumberjack + state.workers.crafter + state.workers.medic;

  return {
    targetPlayerId,
    day: state.day,
    maxDays: state.maxDays,
    era: state.era,
    weather: state.weather,
    population: state.population,
    populationCapacity: state.populationCapacity,
    assignedWorkers,
    health: state.health,
    hope: state.hope,
    actionPoints: state.actionPoints,
    maxActionPoints: state.maxActionPoints,
    foodNet: forecast.foodNet,
    waterNet: forecast.waterNet,
    resources: { ...state.resources },
    buildings: { ...state.buildings },
    unlockedTechs: [...state.unlockedTechs],
    workers: { ...state.workers },
    activeBuilding: state.activeBuilding,
    activeBuildingText: `${bMeta.name} (L${bLvl}/${bMeta.maxLevel}: ${bTier}) — ${bMeta.summary}`,
    objectiveText: getHorizonObjective(state),
    tutorialStep: state.tutorialStep,
    tutorialText:
      state.tutorialStep < TUTORIAL_MESSAGES.length
        ? TUTORIAL_MESSAGES[state.tutorialStep]
        : '',
    scoutCooldown: state.scoutCooldown,
    crisesResolvedCount: state.crisesResolvedCount,
    audioMuted: Boolean(state.audioMuted),
    activeCrisis: state.activeCrisis,
    ending: state.ending,
    statusMessage: state.statusMessage,
    phase: state.phase,
    warningFlags: {
      lowFood: state.resources.food <= state.population,
      lowWater: state.resources.water <= state.population,
      lowHealth: state.health <= 40,
      lowHope: state.hope <= 40,
    },
  };
}

export function describeBlockedGather(
  state: AfterlightCampaignState,
  nodeId: string
): string {
  if (state.phase !== 'PLAYING') return 'Cannot gather while paused or in a crisis.';
  if (!HORIZON_NODE_YIELDS[nodeId as keyof typeof HORIZON_NODE_YIELDS]) {
    return 'Unknown valley resource node.';
  }
  if (state.actionPoints < 1) return '0 Action Points left — tap Advance Day.';
  return 'Action unavailable.';
}

export function describeBlockedCraft(
  state: AfterlightCampaignState,
  recipeId: string
): string {
  if (state.phase !== 'PLAYING') return 'Resolve active crisis or resume game first.';
  const recipe = HORIZON_CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return 'Unknown crafting recipe.';
  if (state.actionPoints < recipe.energyCost) return '0 Action Points left — tap Advance Day.';
  if (recipe.requiredTech && !state.unlockedTechs.includes(recipe.requiredTech)) {
    const techName = HORIZON_TECHNOLOGIES.find((t) => t.id === recipe.requiredTech)?.name ?? recipe.requiredTech;
    return `Requires research: ${techName}.`;
  }
  if (recipe.requiredBuilding && (state.buildings[recipe.requiredBuilding] ?? 0) < 1) {
    return `Build ${HORIZON_BUILDINGS[recipe.requiredBuilding].name} first.`;
  }
  return `Missing ingredients to craft ${recipe.name}.`;
}

export function describeBlockedResearch(
  state: AfterlightCampaignState,
  techId: HorizonTechId
): string {
  if (state.phase !== 'PLAYING') return 'Resume settlement before researching.';
  if (state.unlockedTechs.includes(techId)) return 'Technology already researched.';
  const tech = HORIZON_TECHNOLOGIES.find((t) => t.id === techId);
  if (!tech) return 'Unknown technology.';
  if (tech.prerequisite && !state.unlockedTechs.includes(tech.prerequisite)) {
    const preName = HORIZON_TECHNOLOGIES.find((t) => t.id === tech.prerequisite)?.name ?? tech.prerequisite;
    return `Research prerequisite first: ${preName}.`;
  }
  return `Insufficient materials for ${tech.name}.`;
}

export function migrateHorizonCampaign(
  raw: unknown,
  fallbackDifficulty: AfterlightHorizonDifficulty = 'standard'
): AfterlightCampaignState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.day !== 'number' || !Number.isFinite(r.day) || !r.resources || typeof r.resources !== 'object') {
    return null;
  }

  const rawDiff = r.difficulty;
  const difficulty: AfterlightHorizonDifficulty =
    rawDiff === 'relaxed' || rawDiff === 'hardship' || rawDiff === 'standard'
      ? rawDiff
      : fallbackDifficulty;
  const seed = typeof r.seed === 'number' && Number.isFinite(r.seed) ? r.seed : 2026;
  const base = createHorizonCampaign(difficulty, seed);

  const rRes = r.resources as Record<string, unknown>;
  const resources: HorizonResourceInventory = { ...base.resources };
  for (const key of Object.keys(base.resources) as Array<keyof HorizonResourceInventory>) {
    const val = rRes[key];
    resources[key] =
      typeof val === 'number' && Number.isFinite(val)
        ? clamp(Math.round(val), 0, MAX_RESOURCE_CAPACITY)
        : base.resources[key];
  }

  const rBld = (r.buildings && typeof r.buildings === 'object' ? r.buildings : {}) as Record<string, unknown>;
  const buildings = { ...base.buildings };
  for (const key of Object.keys(base.buildings) as HorizonBuildingKey[]) {
    const val = rBld[key];
    buildings[key] =
      typeof val === 'number' && Number.isFinite(val)
        ? clamp(Math.round(val), 0, HORIZON_BUILDINGS[key].maxLevel)
        : 0;
  }

  const validTechIds = new Set(HORIZON_TECHNOLOGIES.map((t) => t.id));
  const unlockedTechs: HorizonTechId[] = Array.isArray(r.unlockedTechs)
    ? Array.from(
        new Set(
          r.unlockedTechs.filter((id): id is HorizonTechId => typeof id === 'string' && validTechIds.has(id as HorizonTechId))
        )
      )
    : [];

  const populationCapacity = computeCapacity(buildings);
  const population =
    typeof r.population === 'number' && Number.isFinite(r.population)
      ? clamp(Math.round(r.population), 0, populationCapacity + 4)
      : base.population;

  const rWrk = (r.workers && typeof r.workers === 'object' ? r.workers : {}) as Record<string, unknown>;
  const workers: Record<HorizonWorkerRole, number> = {
    forager: typeof rWrk.forager === 'number' && Number.isFinite(rWrk.forager) ? Math.max(0, Math.round(rWrk.forager)) : 0,
    lumberjack: typeof rWrk.lumberjack === 'number' && Number.isFinite(rWrk.lumberjack) ? Math.max(0, Math.round(rWrk.lumberjack)) : 0,
    crafter: typeof rWrk.crafter === 'number' && Number.isFinite(rWrk.crafter) ? Math.max(0, Math.round(rWrk.crafter)) : 0,
    medic: typeof rWrk.medic === 'number' && Number.isFinite(rWrk.medic) ? Math.max(0, Math.round(rWrk.medic)) : 0,
  };
  let totalW = workers.forager + workers.lumberjack + workers.crafter + workers.medic;
  if (totalW > population) {
    let excess = totalW - population;
    for (const role of ['medic', 'crafter', 'lumberjack', 'forager'] as HorizonWorkerRole[]) {
      const cut = Math.min(workers[role], excess);
      workers[role] -= cut;
      excess -= cut;
    }
    totalW = population;
  }
  if (totalW === 0 && population > 0 && typeof r.workers !== 'object') {
    workers.forager = Math.min(population, base.workers.forager);
  }

  const validPhases = new Set(['TITLE', 'PLAYING', 'PAUSED', 'CRISIS', 'VICTORY', 'GAME_OVER']);
  let phase =
    typeof r.phase === 'string' && validPhases.has(r.phase)
      ? (r.phase as AfterlightCampaignState['phase'])
      : 'PLAYING';
  if (phase === 'PAUSED') phase = 'PLAYING';

  const activeCrisis =
    r.activeCrisis && typeof r.activeCrisis === 'object' && typeof (r.activeCrisis as HorizonCrisisEvent).id === 'string'
      ? (r.activeCrisis as HorizonCrisisEvent)
      : null;
  if (phase === 'CRISIS' && !activeCrisis) {
    phase = 'PLAYING';
  }

  const activeBuilding =
    typeof r.activeBuilding === 'string' && r.activeBuilding in HORIZON_BUILDINGS
      ? (r.activeBuilding as HorizonBuildingKey)
      : 'shelter';

  const day = clamp(Math.round(r.day), 1, base.maxDays);
  const era = computeEra(unlockedTechs, buildings);

  const migrated: AfterlightCampaignState = {
    version: AFTERLIGHT_SCHEMA_VERSION,
    seed,
    difficulty,
    phase,
    day,
    maxDays: base.maxDays,
    era,
    weather: typeof r.weather === 'string' && r.weather.length > 0 ? r.weather : base.weather,
    actionPoints:
      typeof r.actionPoints === 'number' && Number.isFinite(r.actionPoints)
        ? clamp(Math.round(r.actionPoints), 0, base.maxActionPoints)
        : base.maxActionPoints,
    maxActionPoints: base.maxActionPoints,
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
    activeBuilding,
    activeCrisis,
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
    audioMuted: Boolean(r.audioMuted),
    ending: r.ending && typeof r.ending === 'object' ? (r.ending as HorizonEnding) : null,
    statusMessage:
      typeof r.statusMessage === 'string' && r.statusMessage.length > 0
        ? r.statusMessage
        : `Restored settlement on Day ${day}.`,
  };

  return evaluateHorizonOutcome(migrated);
}
