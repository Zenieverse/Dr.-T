export type AfterlightDifficulty = 'relaxed' | 'standard' | 'hardship';

export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'CRISIS'
  | 'VICTORY'
  | 'GAME_OVER';

export type RawResourceKey = 'food' | 'water' | 'wood' | 'stone' | 'metal';

export type CraftedResourceKey =
  | 'purifiedWater'
  | 'charcoal'
  | 'tools'
  | 'medicine'
  | 'solarGlass';

export type ResourceKey = RawResourceKey | CraftedResourceKey;

export type ResourceInventory = Record<ResourceKey, number>;

export type BuildingId =
  | 'shelter'
  | 'waterFilter'
  | 'greenhouse'
  | 'timberMill'
  | 'forge'
  | 'clinic'
  | 'beacon';

export type TechId =
  | 'sandFiltration'
  | 'cropRotation'
  | 'charcoalMetallurgy'
  | 'timberFraming'
  | 'botanicalTinctures'
  | 'hydroWheel'
  | 'photovoltaicGlass'
  | 'beaconCharter';

export type WorkerRole = 'forager' | 'lumberjack' | 'crafter' | 'medic';

export type WeatherCondition =
  | 'Calm Dawn'
  | 'Solar Breeze'
  | 'Heatwave'
  | 'Ash Squall'
  | 'Early Frost'
  | 'Clear Horizon';

export type CivilizationEra = 1 | 2 | 3;

export type CampaignEndingId =
  | 'SOLARPUNK_SANCTUARY'
  | 'RESILIENT_CITADEL'
  | 'SETTLEMENT_ABANDONED'
  | 'SILENT_CAMP';

export interface ResourceNodeDefinition {
  id: string;
  name: string;
  resource: RawResourceKey;
  baseYield: number;
  energyCost: number;
  description: string;
  mapX: number; // percentage 0..100
  mapY: number; // percentage 0..100
}

export interface CraftRecipeDefinition {
  id: string;
  name: string;
  output: CraftedResourceKey;
  outputAmount: number;
  inputs: Partial<ResourceInventory>;
  requiredBuilding?: BuildingId;
  requiredTech?: TechId;
  energyCost: number;
  description: string;
}

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  tierNames: [string, string, string];
  maxLevel: number;
  summary: string;
  mapX: number;
  mapY: number;
  requiredTech?: TechId;
  requiredEra?: CivilizationEra;
  upgradeCosts: Array<Partial<ResourceInventory>>; // index 0 -> level 1, 1 -> level 2, 2 -> level 3
}

export interface TechDefinition {
  id: TechId;
  name: string;
  era: CivilizationEra;
  cost: Partial<ResourceInventory>;
  prerequisite?: TechId;
  effectSummary: string;
}

export interface CrisisChoice {
  id: string;
  label: string;
  summary: string;
  cost?: Partial<ResourceInventory>;
  requiredBuilding?: BuildingId;
  requiredMinBuildingLevel?: number;
  outcome: {
    resources?: Partial<ResourceInventory>;
    healthDelta?: number;
    hopeDelta?: number;
    populationDelta?: number;
    logMessage: string;
  };
}

export interface CrisisEvent {
  id: string;
  title: string;
  category: 'environment' | 'social' | 'health' | 'expedition';
  minDay: number;
  severity: 'Moderate' | 'Severe' | 'Critical';
  description: string;
  choices: CrisisChoice[];
}

export interface LogEntry {
  id: string;
  day: number;
  type: 'info' | 'gather' | 'craft' | 'build' | 'tech' | 'crisis' | 'ending';
  message: string;
}

export type CampaignOutcomeTier = 'FLOURISHING' | 'FRAGILE' | 'COLLAPSE';

export interface CampaignEnding {
  id: CampaignEndingId;
  tier: CampaignOutcomeTier;
  victory: boolean;
  title: string;
  subtitle: string;
  summary: string;
}

export interface DailyProjection {
  foodNet: number;
  waterNet: number;
  woodNet: number;
  stoneNet: number;
  metalNet: number;
  healthDeltaEstimate: number;
  hopeDeltaEstimate: number;
}

export interface AfterlightState {
  version: number;
  difficulty: AfterlightDifficulty;
  phase: GamePhase;
  day: number;
  maxDays: number;
  era: CivilizationEra;
  weather: WeatherCondition;
  actionPoints: number;
  maxActionPoints: number;
  population: number;
  peakPopulation: number;
  populationCapacity: number;
  health: number; // 0..100
  hope: number; // 0..100
  sicknessLevel: number; // 0..3
  resources: ResourceInventory;
  buildings: Record<BuildingId, number>; // 0..3
  unlockedTechs: TechId[];
  workers: Record<WorkerRole, number>;
  activeCrisis: CrisisEvent | null;
  resolvedCrisisIds: string[];
  crisesResolvedCount: number;
  tutorialStep: number; // 0..3 active, 4 completed/dismissed
  tutorialCompletedActions: {
    gathered: boolean;
    crafted: boolean;
    built: boolean;
    advancedDay: boolean;
  };
  scoutCooldown: number;
  expeditionsCompleted: number;
  ending: CampaignEnding | null;
  logs: LogEntry[];
}
