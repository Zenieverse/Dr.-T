export type AfterlightHorizonDifficulty = 'relaxed' | 'standard' | 'hardship';

export type HorizonRawResourceKey = 'food' | 'water' | 'wood' | 'stone' | 'metal';

export type HorizonCraftedResourceKey =
  | 'purifiedWater'
  | 'charcoal'
  | 'tools'
  | 'medicine'
  | 'solarGlass';

export type HorizonResourceKey = HorizonRawResourceKey | HorizonCraftedResourceKey;

export type HorizonResourceInventory = Record<HorizonResourceKey, number>;

export type HorizonBuildingKey =
  | 'shelter'
  | 'waterFilter'
  | 'greenhouse'
  | 'timberMill'
  | 'forge'
  | 'clinic'
  | 'beacon';

export type HorizonTechId =
  | 'sandFiltration'
  | 'cropRotation'
  | 'charcoalMetallurgy'
  | 'timberFraming'
  | 'botanicalTinctures'
  | 'hydroWheel'
  | 'photovoltaicGlass'
  | 'beaconCharter';

export type HorizonWorkerRole = 'forager' | 'lumberjack' | 'crafter' | 'medic';

export type HorizonPhase =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'CRISIS'
  | 'VICTORY'
  | 'GAME_OVER';

export type HorizonOutcomeTier = 'FLOURISHING' | 'FRAGILE' | 'COLLAPSE';

export interface HorizonCrisisChoice {
  id: string;
  label: string;
  summary: string;
  cost?: Partial<HorizonResourceInventory>;
  requiredBuilding?: HorizonBuildingKey;
  requiredMinBuildingLevel?: number;
  outcome: {
    resources?: Partial<HorizonResourceInventory>;
    healthDelta?: number;
    hopeDelta?: number;
    populationDelta?: number;
    logMessage: string;
  };
}

export interface HorizonCrisisEvent {
  id: string;
  title: string;
  category: 'environment' | 'social' | 'health' | 'expedition';
  minDay: number;
  severity: 'Moderate' | 'Severe' | 'Critical';
  description: string;
  choices: HorizonCrisisChoice[];
}

export interface HorizonEnding {
  tier: HorizonOutcomeTier;
  victory: boolean;
  title: string;
  subtitle: string;
  summary: string;
}

export interface AfterlightCampaignState {
  version: number;
  seed: number;
  difficulty: AfterlightHorizonDifficulty;
  phase: HorizonPhase;
  day: number;
  maxDays: number;
  era: 1 | 2 | 3;
  weather: string;
  actionPoints: number;
  maxActionPoints: number;
  population: number;
  peakPopulation: number;
  populationCapacity: number;
  health: number;
  hope: number;
  resources: HorizonResourceInventory;
  buildings: Record<HorizonBuildingKey, number>;
  unlockedTechs: HorizonTechId[];
  workers: Record<HorizonWorkerRole, number>;
  activeBuilding: HorizonBuildingKey;
  activeCrisis: HorizonCrisisEvent | null;
  resolvedCrisisIds: string[];
  crisesResolvedCount: number;
  tutorialStep: number;
  scoutCooldown: number;
  expeditionsCompleted: number;
  audioMuted: boolean;
  ending: HorizonEnding | null;
  statusMessage: string;
}

export interface AfterlightSnapshotPayload {
  targetPlayerId?: string;
  day: number;
  maxDays: number;
  era: 1 | 2 | 3;
  weather: string;
  population: number;
  populationCapacity: number;
  assignedWorkers: number;
  health: number;
  hope: number;
  actionPoints: number;
  maxActionPoints: number;
  foodNet: number;
  waterNet: number;
  resources: HorizonResourceInventory;
  buildings: Record<HorizonBuildingKey, number>;
  unlockedTechs: HorizonTechId[];
  workers: Record<HorizonWorkerRole, number>;
  activeBuilding: HorizonBuildingKey;
  activeBuildingText: string;
  objectiveText: string;
  tutorialStep: number;
  tutorialText: string;
  scoutCooldown: number;
  crisesResolvedCount: number;
  audioMuted: boolean;
  activeCrisis: HorizonCrisisEvent | null;
  ending: HorizonEnding | null;
  statusMessage: string;
  phase: HorizonPhase;
  warningFlags: {
    lowFood: boolean;
    lowWater: boolean;
    lowHealth: boolean;
    lowHope: boolean;
  };
}
