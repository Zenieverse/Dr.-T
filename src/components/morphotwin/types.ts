export type MorphoTwinModuleId =
  | 'beachhead'
  | 'rheology'
  | 'perfusion'
  | 'qc'
  | 'outreach'
  | 'tracker';

export type CellSource = 'autologous_ipsc' | 'msc' | 'primary' | 'organoid';
export type MatrixChemistry = 'decm' | 'gelma_alginate' | 'hybrid_hydrogel' | 'synthetic_peg';
export type StimulusMode = 'thermal' | 'ph' | 'light' | 'swelling_mechanical';
export type PrintModality = 'extrusion' | 'support_bath' | 'dlp';
export type SterilizationMethod = 'uv_c' | 'gamma_low' | 'eto' | 'aseptic_filtration' | 'sc_co2';
export type OutreachTrack = 'grant' | 'consortium' | 'perfusion_core' | 'bioink_cro';
export type OutreachStage = 'Targeted' | 'Contacted' | 'Technical Call' | 'MTA / LOI' | 'Submitted' | 'Won' | 'Parked';
export type ChecklistStatus = 'pass' | 'pending' | 'blocked';

export interface BeachheadInputs {
  targetTissue: string;
  applicationWedge: string;
  cellSource: CellSource;
  matrixChemistry: MatrixChemistry;
  stimulus: StimulusMode;
  targetThicknessUm: number;
  vascularizationPlan: 'none_diffusion' | 'sacrificial_channels' | 'coaxial_endothelial' | 'bioreactor_anastomosed';
  regulatoryPath: 'ruo_nams' | 'de_novo_510k' | 'bla_combo' | 'pma_implant';
  runwayMonths: number;
  teamWetLabReady: boolean;
  hasPerfusionPartner: boolean;
}

export interface RheologyInputs {
  modality: PrintModality;
  viscosityMpaS: number; // zero-shear / nominal viscosity at 1 s^-1
  shearThinningN: number; // power-law flow behavior index (0.15 - 0.95)
  yieldStressPa: number;
  nozzleDiameterUm: number;
  pressureKpa: number;
  printSpeedMmS: number;
  layerHeightUm: number;
  crosslinkDoseMjCm2: number;
  swellingRatio: number; // 1.0 - 2.2
  actuationWindowLabel: string;
  cellDensityMillionMl: number;
  constructWidthMm: number;
  constructLengthMm: number;
  numLayers: number;
}

export interface PerfusionInputs {
  constructThicknessUm: number;
  channelSpacingUm: number;
  channelDiameterUm: number;
  oxygenConsumptionFactor: number; // 0.5 (low, chondrocyte) to 2.2 (high, hepatocyte/cardiac)
  targetFlowMlMin: number;
  mediaVolumeMl: number;
  cultureDays: number;
  batchSizeConstructs: number;
}

export interface LotReleaseItem {
  id: string;
  code: string;
  criterion: string;
  threshold: string;
  status: ChecklistStatus;
  notes: string;
}

export interface QcBatchRecord {
  batchId: string;
  lotDate: string;
  operator: string;
  sterilization: SterilizationMethod;
  endotoxinEuMl: number;
  targetPressureKpa: number;
  observedPressureKpa: number;
  targetNozzleTempC: number;
  observedNozzleTempC: number;
  day1ViabilityPct: string;
  day3ViabilityPct: string;
  day7ViabilityPct: string;
  dimensionalErrorPct: string;
  summaryNotes: string;
  checklist: LotReleaseItem[];
}

export interface MorphoTwinProfile {
  id: string;
  name: string;
  shortLabel: string;
  tagline: string;
  sector: string;
  isSeeded: boolean;
  beachhead: BeachheadInputs;
  rheology: RheologyInputs;
  perfusion: PerfusionInputs;
  qc: QcBatchRecord;
  customCopilotPrompt: string;
}

export interface OutreachRecord {
  id: string;
  name: string;
  organization: string;
  track: OutreachTrack;
  stage: OutreachStage;
  followUpDate: string;
  fundingOrValue: string;
  focusArea: string;
  templateSubject: string;
  templateBody: string;
  lastDraft?: string;
  notes: string;
}

export interface CurriculumWeek {
  week: number;
  stageIndex: number;
  stageTitle: string;
  title: string;
  deliverable: string;
  completed: boolean;
}

export interface SprintDayTask {
  day: number;
  phase: string;
  title: string;
  checkType: 'compatibility' | 'economics_ip' | 'evidence_log' | 'outreach';
  completed: boolean;
}

export interface ScheduleCadenceItem {
  id: string;
  dayLabel: 'Monday' | 'Tuesday' | 'Friday';
  theme: string;
  durationMin: number;
  blocks: string[];
}

export interface AudioSegment {
  id: string;
  title: string;
  category: string;
  text: string;
  durationSec: number;
}

export interface MorphoTwinWorkspaceState {
  version: number;
  theme: 'light' | 'dark';
  activeProfileId: string;
  activeModule: MorphoTwinModuleId;
  profiles: MorphoTwinProfile[];
  outreach: OutreachRecord[];
  curriculum: CurriculumWeek[];
  sprintDays: SprintDayTask[];
  completedDates: string[]; // ISO YYYY-MM-DD strings for streak tracking
  webhookUrlPlaceholder: string;
  lastSavedAt: string;
}

export interface CompatibilityResult {
  overallScore: number; // 0-100
  compatibilityScore: number;
  runwayRiskScore: number; // 0-100 (higher = riskier)
  diffusionGate: 'Pass' | 'Caution' | 'Blocked';
  vascularizationRequired: boolean;
  riskBand: 'Nominal' | 'Caution' | 'Critical';
  estimatedTimeToRevenueMonths: number;
  recommendedWedge: string;
  keyGates: Array<{ label: string; status: 'Pass' | 'Caution' | 'Critical'; detail: string }>;
  wedgeComparison: Array<{
    name: string;
    timeToDataMonths: number;
    regulatoryBurden: string;
    diffusionComplexity: string;
    score: number;
    recommended?: boolean;
  }>;
}

export interface RheologyResult {
  wallShearRateS1: number;
  wallShearStressPa: number;
  viabilityRiskBand: 'Nominal' | 'Caution' | 'Critical';
  predictedViabilityPct: number;
  crosslinkWindowStatus: 'Optimal' | 'Under-cured' | 'Over-cured';
  shapeFidelityScore: number;
  morphingDeflectionDeg: number;
  warnings: string[];
  curvePoints: Array<{ pressureKpa: number; shearPa: number; viabilityPct: number }>;
  gcodePreview: string;
}

export interface PerfusionResult {
  maxDiffusionRadiusUm: number;
  halfSpacingUm: number;
  diffusionMarginUm: number;
  hypoxicFractionPct: number;
  zoneStatus: 'Nominal' | 'Caution' | 'Critical';
  requiredTier: string;
  flowRegimeNote: string;
  estimatedShearDynCm2: number;
  cogsPerConstructUsd: number;
  cogsBreakdown: Array<{ label: string; costUsd: number; sharePct: number }>;
  profileGrid: number[][]; // 0..1 normalized O2 concentration cross-section
}

export interface CopilotResponse {
  ok: boolean;
  mode: 'gemini' | 'local_fallback';
  model: string | null;
  text: string;
  bannerMessage?: string;
  generatedAt: string;
}
