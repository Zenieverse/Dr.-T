import {
  AfterlightDifficulty,
  BuildingDefinition,
  BuildingId,
  CraftRecipeDefinition,
  CrisisEvent,
  RawResourceKey,
  ResourceNodeDefinition,
  TechDefinition,
} from './types';

export const DIFFICULTY_SETTINGS: Record<
  AfterlightDifficulty,
  {
    label: string;
    subtitle: string;
    startingFood: number;
    startingWater: number;
    startingWood: number;
    startingStone: number;
    startingMetal: number;
    startingPopulation: number;
    consumptionMultiplier: number;
    crisisSeverityMultiplier: number;
    maxDays: number;
  }
> = {
  relaxed: {
    label: 'Solarpunk',
    subtitle: 'Generous supplies, gentler storms, focus on rebuilding',
    startingFood: 26,
    startingWater: 28,
    startingWood: 22,
    startingStone: 14,
    startingMetal: 8,
    startingPopulation: 6,
    consumptionMultiplier: 0.85,
    crisisSeverityMultiplier: 0.75,
    maxDays: 36,
  },
  standard: {
    label: 'Frontier',
    subtitle: 'Balanced survival economy and escalating events',
    startingFood: 18,
    startingWater: 20,
    startingWood: 16,
    startingStone: 10,
    startingMetal: 5,
    startingPopulation: 6,
    consumptionMultiplier: 1.0,
    crisisSeverityMultiplier: 1.0,
    maxDays: 30,
  },
  hardship: {
    label: 'Hardship',
    subtitle: 'Scarce reserves, fierce weather, tight margin for error',
    startingFood: 14,
    startingWater: 15,
    startingWood: 12,
    startingStone: 7,
    startingMetal: 3,
    startingPopulation: 5,
    consumptionMultiplier: 1.2,
    crisisSeverityMultiplier: 1.25,
    maxDays: 28,
  },
};

export const RESOURCE_LABELS: Record<RawResourceKey, string> = {
  food: 'Food',
  water: 'Water',
  wood: 'Wood',
  stone: 'Stone',
  metal: 'Metal',
};

export const RESOURCE_NODES: ResourceNodeDefinition[] = [
  {
    id: 'orchard',
    name: 'Wild Orchard',
    resource: 'food',
    baseYield: 4,
    energyCost: 1,
    description: 'Forage root crops, berries, and wild grain along the valley terrace.',
    mapX: 19,
    mapY: 67,
  },
  {
    id: 'river',
    name: 'Clear Spring',
    resource: 'water',
    baseYield: 4,
    energyCost: 1,
    description: 'Draw fresh snowmelt water from the stepped basin stream.',
    mapX: 38,
    mapY: 74,
  },
  {
    id: 'timber',
    name: 'Pine Grove',
    resource: 'wood',
    baseYield: 4,
    energyCost: 1,
    description: 'Harvest fallen cedar and sustainable valley timber.',
    mapX: 16,
    mapY: 40,
  },
  {
    id: 'quarry',
    name: 'Basalt Ridge',
    resource: 'stone',
    baseYield: 3,
    energyCost: 1,
    description: 'Cut dressed stone slabs from collapsed aqueduct ruins.',
    mapX: 79,
    mapY: 36,
  },
  {
    id: 'ruins',
    name: 'Scrap Yard',
    resource: 'metal',
    baseYield: 2,
    energyCost: 1,
    description: 'Salvage copper wire, steel struts, and turbine bearings.',
    mapX: 83,
    mapY: 66,
  },
];

export const CRAFT_RECIPES: CraftRecipeDefinition[] = [
  {
    id: 'purify_water',
    name: 'Purified Water',
    output: 'purifiedWater',
    outputAmount: 3,
    inputs: { water: 3, wood: 1 },
    energyCost: 1,
    description: 'Boil and filter stream water. Prevents sickness and stabilizes camp hydration.',
  },
  {
    id: 'kiln_charcoal',
    name: 'Kiln Charcoal',
    output: 'charcoal',
    outputAmount: 3,
    inputs: { wood: 3 },
    energyCost: 1,
    description: 'Clean-burning fuel used for forging metals and surviving early frost nights.',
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
    description: 'Durable hand tools that boost manual gathering yields and speed construction.',
  },
  {
    id: 'herbal_medicine',
    name: 'Herbal Medicine',
    output: 'medicine',
    outputAmount: 2,
    inputs: { food: 2, purifiedWater: 2 },
    requiredTech: 'botanicalTinctures',
    energyCost: 1,
    description: 'Concentrated botanical tonics that cure sickness and restore +12 Health.',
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
    description: 'Photovoltaic optics required for the Greenhouse upgrade and Solar Beacon.',
  },
];

export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  shelter: {
    id: 'shelter',
    name: 'Shelter Quarter',
    tierNames: ['Canvas Lean-To', 'Timber Longhouse', 'Insulated Courtyard'],
    maxLevel: 3,
    summary: 'Expands survivor capacity (+4 per level) and buffers against frost and storms.',
    mapX: 62,
    mapY: 56,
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
    summary: 'Produces clean daily water (+4 per level) and cuts waterborne illness.',
    mapX: 43,
    mapY: 54,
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
    summary: 'Generates steady daily food (+4 per level) insulated from heatwaves and frost.',
    mapX: 52,
    mapY: 42,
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
    summary: 'Automates daily wood production (+3 per level) and increases timber harvest.',
    mapX: 29,
    mapY: 44,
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
    summary: 'Generates daily stone & metal (+2 each per level) and unlocks advanced crafting.',
    mapX: 73,
    mapY: 54,
    requiredTech: 'charcoalMetallurgy',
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
    summary: 'Restores +4 Health per day per level and clears camp sickness.',
    mapX: 56,
    mapY: 70,
    requiredTech: 'botanicalTinctures',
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
    summary: 'Civilization wonder. Reach Level 3 to reunite the valley and win the campaign.',
    mapX: 50,
    mapY: 22,
    requiredEra: 2,
    upgradeCosts: [
      { stone: 14, metal: 6, tools: 2 },
      { stone: 18, metal: 10, solarGlass: 3 },
      { stone: 22, metal: 14, solarGlass: 5, purifiedWater: 4 },
    ],
  },
};

export const TECHNOLOGIES: TechDefinition[] = [
  {
    id: 'sandFiltration',
    name: 'Slow-Sand Filtration',
    era: 1,
    cost: { stone: 5, wood: 4 },
    effectSummary: '+50% water node yields and +2 daily Waterworks efficiency.',
  },
  {
    id: 'cropRotation',
    name: 'Compost & Crop Rotation',
    era: 1,
    cost: { food: 6, water: 5 },
    effectSummary: '+50% orchard foraging and +2 daily Greenhouse output.',
  },
  {
    id: 'charcoalMetallurgy',
    name: 'Charcoal Metallurgy',
    era: 1,
    cost: { wood: 8, stone: 6, charcoal: 2 },
    effectSummary: 'Advances to Era II. Unlocks Salvage Forge and Forged Tools.',
  },
  {
    id: 'timberFraming',
    name: 'Reinforced Timber Framing',
    era: 2,
    cost: { wood: 10, stone: 8, tools: 1 },
    prerequisite: 'charcoalMetallurgy',
    effectSummary: 'Reduces storm building damage and boosts Hope recovery by +2/day.',
  },
  {
    id: 'botanicalTinctures',
    name: 'Botanical Tinctures',
    era: 2,
    cost: { food: 8, purifiedWater: 4 },
    prerequisite: 'cropRotation',
    effectSummary: 'Unlocks Herbal Medicine crafting and Field Clinic construction.',
  },
  {
    id: 'hydroWheel',
    name: 'Hydro-Mechanical Wheel',
    era: 2,
    cost: { wood: 10, metal: 5, tools: 2 },
    prerequisite: 'sandFiltration',
    effectSummary: 'Doubles passive stream production (+3 Wood and +3 Water every day).',
  },
  {
    id: 'photovoltaicGlass',
    name: 'Photovoltaic Glass',
    era: 3,
    cost: { stone: 12, metal: 8, charcoal: 4 },
    prerequisite: 'charcoalMetallurgy',
    effectSummary: 'Advances to Era III. Unlocks Solar Glass crafting and Beacon Level 2.',
  },
  {
    id: 'beaconCharter',
    name: 'Horizon Beacon Optics',
    era: 3,
    cost: { metal: 10, solarGlass: 3, tools: 2 },
    prerequisite: 'photovoltaicGlass',
    effectSummary: 'Unlocks final Great Solar Beacon Ignition (Level 3 Victory).',
  },
];

export const CRISIS_EVENTS: CrisisEvent[] = [
  {
    id: 'silted_wellspring',
    title: 'Silted Wellspring',
    category: 'environment',
    minDay: 3,
    severity: 'Moderate',
    description:
      'Upstream mudslides have clouded the valley stream. Drinking raw river water risks camp illness.',
    choices: [
      {
        id: 'use_purified',
        label: 'Distribute Purified Reserves',
        summary: 'Spend 3 Purified Water to keep everyone healthy and calm.',
        cost: { purifiedWater: 3 },
        outcome: {
          hopeDelta: 6,
          healthDelta: 4,
          logMessage: 'Purified reserves kept every survivor hydrated. Hope rose across camp.',
        },
      },
      {
        id: 'build_weir',
        label: 'Dredge with Timber & Stone',
        summary: 'Spend 4 Wood and 3 Stone to clear the channel permanently.',
        cost: { wood: 4, stone: 3 },
        outcome: {
          resources: { water: 5 },
          hopeDelta: 4,
          logMessage: 'Crews cleared the stone weir, restoring fresh snowmelt flow (+5 Water).',
        },
      },
      {
        id: 'boil_emergency',
        label: 'Ration & Boil Raw Water',
        summary: 'No upfront cost, but survivors endure thirst (-10 Health, -6 Hope).',
        outcome: {
          healthDelta: -10,
          hopeDelta: -6,
          logMessage: 'Strict water rationing prevented collapse, though exhaustion spread.',
        },
      },
    ],
  },
  {
    id: 'stranded_travelers',
    title: 'Stranded Valley Travelers',
    category: 'social',
    minDay: 4,
    severity: 'Moderate',
    description:
      'Two exhausted botanists arrive at dusk carrying heirloom seeds, asking for food and clean shelter.',
    choices: [
      {
        id: 'welcome_travelers',
        label: 'Welcome Them In (+2 Survivors)',
        summary: 'Share 5 Food and 4 Water to grow your settlement workforce.',
        cost: { food: 5, water: 4 },
        outcome: {
          populationDelta: 2,
          hopeDelta: 8,
          resources: { wood: 3 },
          logMessage: 'The botanists joined the settlement (+2 Survivors, +8 Hope) and shared seed stock.',
        },
      },
      {
        id: 'trade_supplies',
        label: 'Trade Provisions for Salvage',
        summary: 'Give 3 Food in exchange for 4 Metal and 3 Stone.',
        cost: { food: 3 },
        outcome: {
          resources: { metal: 4, stone: 3 },
          hopeDelta: 2,
          logMessage: 'The travelers traded salvaged metal (+4 Metal, +3 Stone) before heading east.',
        },
      },
      {
        id: 'turn_away',
        label: 'Protect Camp Reserves',
        summary: 'Preserve food and water, but camp morale drops (-9 Hope).',
        outcome: {
          hopeDelta: -9,
          logMessage: 'Turning away travelers weighed heavily on the council (-9 Hope).',
        },
      },
    ],
  },
  {
    id: 'ash_squall',
    title: 'Sweeping Ash Squall',
    category: 'environment',
    minDay: 6,
    severity: 'Severe',
    description:
      'High-altitude dust and lightning clouds sweep across the ridge. Unbraced roofs risk tearing loose.',
    choices: [
      {
        id: 'brace_timbers',
        label: 'Reinforce Roofs & Windbreaks',
        summary: 'Spend 6 Wood and 2 Tools to shield every shelter.',
        cost: { wood: 6, tools: 2 },
        outcome: {
          hopeDelta: 8,
          healthDelta: 2,
          logMessage: 'Braced rafters held steady through the gale. Confidence soared (+8 Hope).',
        },
      },
      {
        id: 'shelter_inside',
        label: 'Huddle Around Charcoal Hearths',
        summary: 'Burn 3 Charcoal and 3 Food to ride out the storm safely.',
        cost: { charcoal: 3, food: 3 },
        outcome: {
          hopeDelta: 2,
          healthDelta: -2,
          logMessage: 'Warm charcoal fires kept respiratory ash at bay through the night.',
        },
      },
      {
        id: 'weather_unprepared',
        label: 'Endure the Storm Directly',
        summary: 'Save materials, but lose -14 Health and -10 Hope.',
        outcome: {
          healthDelta: -14,
          hopeDelta: -10,
          logMessage: 'Dust swept through camp overnight, damaging morale and health.',
        },
      },
    ],
  },
  {
    id: 'crop_blight',
    title: 'Orchard Rust Blight',
    category: 'health',
    minDay: 8,
    severity: 'Moderate',
    description:
      'Fungal spores threaten the young valley orchard before harvest.',
    choices: [
      {
        id: 'treat_medicine',
        label: 'Apply Botanical Wash',
        summary: 'Use 1 Herbal Medicine and 2 Water to save the harvest.',
        cost: { medicine: 1, water: 2 },
        outcome: {
          resources: { food: 7 },
          hopeDelta: 6,
          logMessage: 'Botanical wash saved the orchard, yielding a clean harvest (+7 Food).',
        },
      },
      {
        id: 'prune_burn',
        label: 'Prune & Burn Infected Boughs',
        summary: 'Spend 3 Wood to halt the blight before it spreads.',
        cost: { wood: 3 },
        outcome: {
          resources: { food: 2 },
          hopeDelta: 1,
          logMessage: 'Pruning halted the blight and preserved partial fruit yields (+2 Food).',
        },
      },
      {
        id: 'ignore_blight',
        label: 'Leave Crops Unchecked',
        summary: 'Conserve work today, losing 5 Food and -6 Hope.',
        outcome: {
          resources: { food: -5 },
          hopeDelta: -6,
          logMessage: 'Blight ruined stored orchard crates (-5 Food, -6 Hope).',
        },
      },
    ],
  },
  {
    id: 'fever_outbreak',
    title: 'Valley Fever Outbreak',
    category: 'health',
    minDay: 10,
    severity: 'Severe',
    description:
      'Exhausted builders show high fever after digging in damp ruin trenches.',
    choices: [
      {
        id: 'clinic_triage',
        label: 'Full Clinic Care',
        summary: 'Use 2 Herbal Medicine and 2 Purified Water for rapid recovery.',
        cost: { medicine: 2, purifiedWater: 2 },
        outcome: {
          healthDelta: 12,
          hopeDelta: 8,
          logMessage: 'Targeted clinical care cleared the fever swiftly (+12 Health, +8 Hope).',
        },
      },
      {
        id: 'rest_quarantine',
        label: 'Rest & Warm Rations',
        summary: 'Spend 5 Food and 4 Water to nurse survivors back gently.',
        cost: { food: 5, water: 4 },
        outcome: {
          healthDelta: -4,
          hopeDelta: 2,
          logMessage: 'Extra rations slowed the fever with minor fatigue (-4 Health).',
        },
      },
      {
        id: 'push_through',
        label: 'Keep Shifts Running',
        summary: 'No supplies spent, but illness deepens (-18 Health, -12 Hope).',
        outcome: {
          healthDelta: -18,
          hopeDelta: -12,
          logMessage: 'Overwork worsened the outbreak across camp (-18 Health, -12 Hope).',
        },
      },
    ],
  },
  {
    id: 'collapsed_overpass',
    title: 'Collapsed Rail Overpass',
    category: 'expedition',
    minDay: 12,
    severity: 'Moderate',
    description:
      'Scouts uncover a pre-collapse solar transit car wedged under stone rubble.',
    choices: [
      {
        id: 'shore_salvage',
        label: 'Shore Up & Salvage',
        summary: 'Spend 2 Tools and 5 Wood for major alloy recovery.',
        cost: { tools: 2, wood: 5 },
        outcome: {
          resources: { metal: 9, stone: 6 },
          hopeDelta: 7,
          logMessage: 'Crews safely hauled out copper coils and steel trusses (+9 Metal, +6 Stone).',
        },
      },
      {
        id: 'quick_skim',
        label: 'Gather Surface Debris Only',
        summary: 'Low risk, modest return (+3 Metal, +3 Stone).',
        outcome: {
          resources: { metal: 3, stone: 3 },
          hopeDelta: 2,
          logMessage: 'Scouts recovered surface plating without disturbing the rubble.',
        },
      },
    ],
  },
  {
    id: 'winter_cold_snap',
    title: 'Sudden Valley Freeze',
    category: 'environment',
    minDay: 15,
    severity: 'Critical',
    description:
      'An unseasonal frost locks the upper stream and chills sleeping quarters below freezing.',
    choices: [
      {
        id: 'light_kilns',
        label: 'Fire All Charcoal Braziers',
        summary: 'Burn 4 Charcoal and 4 Food to protect the entire settlement.',
        cost: { charcoal: 4, food: 4 },
        outcome: {
          healthDelta: 5,
          hopeDelta: 8,
          logMessage: 'Every hearth glowed warm through the freeze (+5 Health, +8 Hope).',
        },
      },
      {
        id: 'burn_timber',
        label: 'Burn Raw Timber Reserves',
        summary: 'Spend 10 Wood to keep camp warm overnight.',
        cost: { wood: 10 },
        outcome: {
          healthDelta: -3,
          hopeDelta: 2,
          logMessage: 'Bonfires held back the frost at steep timber cost.',
        },
      },
      {
        id: 'endure_frost',
        label: 'Conserve Fuel in the Cold',
        summary: 'Severe toll on survivors (-20 Health, -14 Hope).',
        outcome: {
          healthDelta: -20,
          hopeDelta: -14,
          logMessage: 'Biting frost shook the settlement (-20 Health, -14 Hope).',
        },
      },
    ],
  },
  {
    id: 'council_dispute',
    title: 'Ration & Charter Vote',
    category: 'social',
    minDay: 17,
    severity: 'Severe',
    description:
      'Workers debate whether to prioritize immediate comforts or pour all alloys into the Solar Beacon.',
    choices: [
      {
        id: 'host_feast',
        label: 'Host Shared Harvest Table',
        summary: 'Spend 6 Food and 3 Purified Water to restore unity (+16 Hope).',
        cost: { food: 6, purifiedWater: 3 },
        outcome: {
          hopeDelta: 16,
          healthDelta: 4,
          logMessage: 'Shared meals renewed civic trust across every crew (+16 Hope).',
        },
      },
      {
        id: 'pledge_beacon',
        label: 'Commit Alloys to the Future',
        summary: 'Inspire engineers (+4 Metal, +2 Solar Glass, -6 Hope).',
        outcome: {
          resources: { metal: 4, solarGlass: 2 },
          hopeDelta: -6,
          logMessage: 'Crews rallied around beacon construction despite tighter rations.',
        },
      },
    ],
  },
];

export const BUILDING_ORDER: BuildingId[] = [
  'shelter',
  'waterFilter',
  'greenhouse',
  'timberMill',
  'forge',
  'clinic',
  'beacon',
];
