export type ZenIndicatorKey =
  | 'prosperity'
  | 'happiness'
  | 'supplies'
  | 'sustainability'
  | 'innovation';

export interface TownIndicators {
  prosperity: number; // 0..100
  happiness: number; // 0..100
  supplies: number; // 0..100
  sustainability: number; // 0..100
  innovation: number; // 0..100
}

export type ZenActionId =
  | 'BUILD'
  | 'TRADE'
  | 'SAVE'
  | 'HELP'
  | 'INNOVATE'
  | 'RESTOCK';

export type BuildingId =
  | 'bakery'
  | 'market'
  | 'garden'
  | 'workshop'
  | 'treasury'
  | 'lab'
  | 'plaza';

export type DifficultyLevel = 'Gentle Dawn' | 'Bustling Morning' | 'Stormy Horizon';

export type EventTone = 'positive' | 'neutral' | 'challenging';

export type SeasonStage =
  | 'Spring Sprouts'
  | 'Summer Bloom'
  | 'Golden Harvest'
  | 'Lantern Solstice';

export interface TownBuildingState {
  id: BuildingId;
  name: string;
  stewardName: string;
  roleLabel: string;
  level: 1 | 2 | 3 | 4;
  xp: number;
  condition: 'Thriving' | 'Steady' | 'Needs Care';
  bonusAction: ZenActionId;
}

export interface MicroBizLineItem {
  label: string;
  quantity: number;
  unitCost: number;
}

export interface TownInvoiceScenario {
  invoiceCode: string;
  vendorName: string;
  category: 'Food & Supplies' | 'Solar & Energy' | 'Community Infrastructure' | 'Neighbor Aid';
  summary: string;
  items: MicroBizLineItem[];
  discountPercent: number;
  taxPercent: number;
  computedSubtotal: number;
  computedDiscount: number;
  computedTax: number;
  computedTotal: number;
  recommendedAction: ZenActionId;
  dueLabel: string;
}

export interface DailyEventCard {
  id: string;
  title: string;
  tone: EventTone;
  description: string;
  affectedBuilding: BuildingId;
  passiveDeltas: Partial<TownIndicators>;
  cashDelta: number;
  suppliesDelta: number;
  microbizLesson: string;
}

export interface DailyChallenge {
  dayKey: string; // YYYY-MM-DD (UTC)
  challengeVersion: string;
  seed: number;
  title: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  storyPrompt: string;
  objectiveLabel: string;
  targetMetric: ZenIndicatorKey;
  targetThreshold: number;
  startingCash: number; // In Zen Coins (2 decimal precision via integer subunits)
  startingSupplyUnits: number;
  maxActionPoints: number;
  favoredAction: ZenActionId;
  events: DailyEventCard[];
  invoiceScenario: TownInvoiceScenario;
  aiFlavor?: {
    source: 'gemma' | 'gemini' | 'deterministic_fallback';
    modelUsed: string;
    morningHeadline: string;
    storyNarration: string;
    eventFlavorNote: string;
  };
}

export interface ActionDefinition {
  id: ZenActionId;
  label: string;
  shortVerb: string;
  apCost: number;
  cashDelta: number; // Negative spends treasury, positive earns cash
  supplyUnitsDelta: number; // Negative consumes stock, positive restocks
  deltas: TownIndicators;
  targetBuilding: BuildingId;
  summary: string;
  microbizPrinciple: string;
}

export interface AppliedActionRecord {
  step: number;
  actionId: ZenActionId;
  targetBuilding: BuildingId;
  apSpent: number;
  cashDelta: number;
  supplyUnitsDelta: number;
  synergyBonusApplied: boolean;
  synergyNote: string | null;
  deltasApplied: TownIndicators;
  timestamp: string;
}

export interface MicroBizLedgerReport {
  openingCash: number;
  totalRevenue: number;
  totalExpenses: number;
  netCashFlow: number;
  closingCash: number;
  openingSupplies: number;
  closingSupplies: number;
  invoiceTotal: number;
  workingCapitalRatio: number; // reserve / invoice obligations
  sustainabilityScore: number; // 0..100
  liquidityStatus: 'Healthy Reserve' | 'Balanced Operations' | 'Tight Cash Flow';
  notes: string[];
}

export interface PlayerDailyRun {
  dayKey: string;
  challengeVersion: string;
  username: string;
  actorId: string;
  startedAt: string;
  completedAt: string | null;
  status: 'IN_PROGRESS' | 'COMPLETED';
  remainingAp: number;
  maxAp: number;
  playerCash: number;
  playerSupplies: number;
  localIndicators: TownIndicators;
  actions: AppliedActionRecord[];
  contributionScore: number;
  strategyScore: number;
  cooperationScore: number;
  microbizEfficiencyBonus: number;
  objectiveMet: boolean;
  newlyUnlockedAchievements: string[];
  ledgerReport: MicroBizLedgerReport | null;
  outcomeHeadline: string | null;
  outcomeExplanation: string | null;
  redditCommentId: string | null;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  tier: 'Daily' | 'Cooperation' | 'Steward' | 'Master';
  iconKey: string;
}

export interface PlayerProfile {
  actorId: string;
  username: string;
  isRedditUser: boolean;
  totalScore: number;
  cooperationScore: number;
  daysPlayed: number;
  currentStreak: number;
  bestStreak: number;
  lastCompletedDayKey: string | null;
  unlockedAchievements: string[];
  favoriteAction: ZenActionId | null;
  titleRank: string;
}

export interface CollectiveTownState {
  dayKey: string;
  townName: string;
  season: SeasonStage;
  townLevel: number;
  totalTownXp: number;
  indicators: TownIndicators;
  treasuryBalance: number;
  weeklyMilestoneGoal: number;
  weeklyProgressPoints: number;
  weeklyParticipants: number;
  dailyParticipants: number;
  dailyActionCounts: Record<ZenActionId, number>;
  buildings: TownBuildingState[];
  recentContributors: Array<{
    username: string;
    lastAction: ZenActionId;
    dayScore: number;
    at: string;
  }>;
  updatedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  cooperationScore: number;
  streak: number;
  titleRank: string;
}

export interface GameSnapshotResponse {
  todayKey: string;
  platform: 'reddit_devvit' | 'drt_host';
  player: PlayerProfile;
  challenge: DailyChallenge;
  town: CollectiveTownState;
  dailyRun: PlayerDailyRun;
  actionCatalog: ActionDefinition[];
  achievementsCatalog: AchievementDef[];
  weeklyMilestonePercent: number;
  leaderboards: {
    daily: LeaderboardEntry[];
    allTime: LeaderboardEntry[];
    streaks: LeaderboardEntry[];
  };
  aiCapabilities: {
    hasServerAiKey: boolean;
    activeModelHint: string;
  };
}
