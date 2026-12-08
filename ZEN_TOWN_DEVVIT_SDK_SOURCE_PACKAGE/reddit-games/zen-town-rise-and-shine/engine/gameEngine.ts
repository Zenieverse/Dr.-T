import {
  ActionDefinition,
  AppliedActionRecord,
  BuildingId,
  CollectiveTownState,
  DailyChallenge,
  DailyEventCard,
  DifficultyLevel,
  LeaderboardEntry,
  PlayerDailyRun,
  PlayerProfile,
  SeasonStage,
  TownBuildingState,
  TownIndicators,
  ZenActionId,
  ZenIndicatorKey,
} from './types';
import {
  buildTownInvoiceScenario,
  evaluateTownLedger,
  roundZenMoney,
} from './microbizBridge';
import {
  ACHIEVEMENTS_CATALOG,
  evaluateAchievementsForCompletion,
  resolveTitleRank,
} from './achievements';

export const ZEN_CHALLENGE_VERSION = 'zt-2026.1';
export const DEFAULT_MAX_AP = 4;

export const INDICATOR_META: Record<
  ZenIndicatorKey,
  { label: string; shortLabel: string; description: string }
> = {
  prosperity: {
    label: 'Prosperity',
    shortLabel: 'Prosp.',
    description: 'Local shop revenues, resilient reserves, and neighborhood economic vitality.',
  },
  happiness: {
    label: 'Happiness',
    shortLabel: 'Happy',
    description: 'Neighbor morale, bakery warmth, and shared civic trust.',
  },
  supplies: {
    label: 'Supplies',
    shortLabel: 'Supply',
    description: 'Food crates, raw ingredients, and everyday craft essentials in stock.',
  },
  sustainability: {
    label: 'Sustainability',
    shortLabel: 'Eco',
    description: 'Clean solar power, urban greenery, and zero-waste neighborhood practices.',
  },
  innovation: {
    label: 'Innovation',
    shortLabel: 'Innov.',
    description: 'Smart logistics, shared workshops, and civic tool upgrades.',
  },
};

export const ACTION_CATALOG: ActionDefinition[] = [
  {
    id: 'BUILD',
    label: 'Build Facility',
    shortVerb: 'Build',
    apCost: 2,
    cashDelta: -24,
    supplyUnitsDelta: -3,
    deltas: { prosperity: 9, happiness: 6, supplies: -2, sustainability: 4, innovation: 7 },
    targetBuilding: 'plaza',
    summary: 'Expand a shared market stall or solar awning that keeps lifting Zen Town all week.',
    microbizPrinciple: 'Capital Expenditure (CapEx) trades reserve cash today for durable capacity.',
  },
  {
    id: 'TRADE',
    label: 'Trade Goods',
    shortVerb: 'Trade',
    apCost: 1,
    cashDelta: 18,
    supplyUnitsDelta: -3,
    deltas: { prosperity: 7, happiness: 3, supplies: -4, sustainability: 1, innovation: 2 },
    targetBuilding: 'market',
    summary: 'Convert surplus crates into bustling morning revenue at the Corner Market.',
    microbizPrinciple: 'Inventory turnover converts stocked goods into working cash liquidity.',
  },
  {
    id: 'SAVE',
    label: 'Save Reserve',
    shortVerb: 'Save',
    apCost: 1,
    cashDelta: 12,
    supplyUnitsDelta: 0,
    deltas: { prosperity: 4, happiness: 2, supplies: 0, sustainability: 5, innovation: 1 },
    targetBuilding: 'treasury',
    summary: 'Trim waste and strengthen Zen Town’s rainy-day reserve against sudden invoices.',
    microbizPrinciple: 'Cash buffer management shields small shops from unexpected cost spikes.',
  },
  {
    id: 'HELP',
    label: 'Help Neighbor',
    shortVerb: 'Help',
    apCost: 1,
    cashDelta: -8,
    supplyUnitsDelta: -1,
    deltas: { prosperity: 3, happiness: 10, supplies: 1, sustainability: 5, innovation: 2 },
    targetBuilding: 'bakery',
    summary: 'Lend a hand at the Sunrise Bakery or Community Garden to boost morale and cohesion.',
    microbizPrinciple: 'Cooperative mutual aid stabilizes supply partners and builds repeat loyalty.',
  },
  {
    id: 'INNOVATE',
    label: 'Innovate Craft',
    shortVerb: 'Innovate',
    apCost: 2,
    cashDelta: -18,
    supplyUnitsDelta: 1,
    deltas: { prosperity: 5, happiness: 4, supplies: 3, sustainability: 8, innovation: 12 },
    targetBuilding: 'lab',
    summary: 'Introduce solar refrigeration or zero-waste packaging across town workshops.',
    microbizPrinciple: 'Process efficiency lowers recurring unit cost and raises sustainability score.',
  },
  {
    id: 'RESTOCK',
    label: 'Restock Crates',
    shortVerb: 'Restock',
    apCost: 1,
    cashDelta: -14,
    supplyUnitsDelta: 6,
    deltas: { prosperity: -1, happiness: 4, supplies: 11, sustainability: 2, innovation: 0 },
    targetBuilding: 'garden',
    summary: 'Replenish fresh flour, harvest baskets, and craft kits before midday rush.',
    microbizPrinciple: 'Proactive supplier replenishment prevents costly stockouts during peak demand.',
  },
];

export function getActionDefinition(actionId: ZenActionId): ActionDefinition {
  const found = ACTION_CATALOG.find((a) => a.id === actionId);
  if (!found) {
    throw new Error(`Unknown Zen Town action: ${actionId}`);
  }
  return found;
}

export function getUtcDayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getPreviousUtcDayKey(dayKey: string): string {
  const dt = new Date(`${dayKey}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

export function hashStringFnv1a(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampIndicator(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function clampIndicators(ind: TownIndicators): TownIndicators {
  return {
    prosperity: clampIndicator(ind.prosperity),
    happiness: clampIndicator(ind.happiness),
    supplies: clampIndicator(ind.supplies),
    sustainability: clampIndicator(ind.sustainability),
    innovation: clampIndicator(ind.innovation),
  };
}

export function addIndicatorDeltas(
  base: TownIndicators,
  delta: Partial<TownIndicators>
): TownIndicators {
  return clampIndicators({
    prosperity: base.prosperity + (delta.prosperity ?? 0),
    happiness: base.happiness + (delta.happiness ?? 0),
    supplies: base.supplies + (delta.supplies ?? 0),
    sustainability: base.sustainability + (delta.sustainability ?? 0),
    innovation: base.innovation + (delta.innovation ?? 0),
  });
}

export function createInitialBuildings(): TownBuildingState[] {
  return [
    {
      id: 'bakery',
      name: 'Sunrise Bakery',
      stewardName: 'Sunny the Baker',
      roleLabel: 'Warm loaves & morning morale',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'HELP',
    },
    {
      id: 'market',
      name: 'Lantern Market',
      stewardName: 'Mei & Bao Stall',
      roleLabel: 'Local produce & craft trade',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'TRADE',
    },
    {
      id: 'garden',
      name: 'Terrace Garden',
      stewardName: 'Pip the Botanist',
      roleLabel: 'Fresh ingredients & green canopy',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'RESTOCK',
    },
    {
      id: 'workshop',
      name: 'Solar Workshop',
      stewardName: 'Kaito the Maker',
      roleLabel: 'Repair craft & clean microgrid',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'INNOVATE',
    },
    {
      id: 'treasury',
      name: 'Co-op Credit Vault',
      stewardName: 'Nora the Bookkeeper',
      roleLabel: 'Zero-drift town cash reserves',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'SAVE',
    },
    {
      id: 'lab',
      name: 'Bright Idea Studio',
      stewardName: 'Dr. T Guild',
      roleLabel: 'Eco packaging & smart logistics',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'INNOVATE',
    },
    {
      id: 'plaza',
      name: 'Dawn Festival Plaza',
      stewardName: 'Zen Town Neighbors',
      roleLabel: 'Community hub & shared milestones',
      level: 1,
      xp: 0,
      condition: 'Steady',
      bonusAction: 'BUILD',
    },
  ];
}

export function resolveSeasonFromLevel(townLevel: number, dayKey: string): SeasonStage {
  const month = Number(dayKey.slice(5, 7)) || 1;
  if (townLevel >= 8 || month === 12 || month <= 2) return 'Lantern Solstice';
  if (townLevel >= 5 || (month >= 9 && month <= 11)) return 'Golden Harvest';
  if (townLevel >= 3 || (month >= 6 && month <= 8)) return 'Summer Bloom';
  return 'Spring Sprouts';
}

export function createInitialCollectiveTownState(dayKey: string = getUtcDayKey()): CollectiveTownState {
  return {
    dayKey,
    townName: 'Zen Town',
    season: resolveSeasonFromLevel(1, dayKey),
    townLevel: 1,
    totalTownXp: 0,
    indicators: {
      prosperity: 52,
      happiness: 56,
      supplies: 50,
      sustainability: 54,
      innovation: 48,
    },
    treasuryBalance: 160,
    weeklyMilestoneGoal: 1200,
    weeklyProgressPoints: 0,
    weeklyParticipants: 0,
    dailyParticipants: 0,
    dailyActionCounts: {
      BUILD: 0,
      TRADE: 0,
      SAVE: 0,
      HELP: 0,
      INNOVATE: 0,
      RESTOCK: 0,
    },
    buildings: createInitialBuildings(),
    recentContributors: [],
    updatedAt: new Date().toISOString(),
  };
}

const DAILY_THEMES: Array<{
  title: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  targetMetric: ZenIndicatorKey;
  targetThreshold: number;
  favoredAction: ZenActionId;
  storyPrompt: string;
  objectiveLabel: string;
  startingCash: number;
  startingSupplyUnits: number;
  invoice: {
    vendorName: string;
    category: 'Food & Supplies' | 'Solar & Energy' | 'Community Infrastructure' | 'Neighbor Aid';
    summary: string;
    items: Array<{ label: string; quantity: number; unitCost: number }>;
    discountPercent: number;
    taxPercent: number;
    recommendedAction: ZenActionId;
  };
}> = [
  {
    title: 'Sunrise Flour & Market Rush',
    subtitle: 'Keep ovens warm and shelves stocked for the commuter breakfast hour.',
    difficulty: 'Gentle Dawn',
    targetMetric: 'supplies',
    targetThreshold: 60,
    favoredAction: 'RESTOCK',
    storyPrompt:
      'Morning light hits the rooftops of Zen Town as commuters line up outside Sunrise Bakery—only to notice flour crates running low.',
    objectiveLabel: 'Raise Supplies to 60+ while keeping cash reserves positive.',
    startingCash: 64,
    startingSupplyUnits: 12,
    invoice: {
      vendorName: 'Millstone Co-op',
      category: 'Food & Supplies',
      summary: 'Emergency stone-ground flour & orchard berries delivery.',
      items: [
        { label: 'Organic Flour Sacks', quantity: 4, unitCost: 3.5 },
        { label: 'Honey & Berry Crates', quantity: 2, unitCost: 4.25 },
      ],
      discountPercent: 10,
      taxPercent: 5,
      recommendedAction: 'RESTOCK',
    },
  },
  {
    title: 'Festival Plaza Canopy Project',
    subtitle: 'Prepare shade stalls and boost town revenue before weekend visitors arrive.',
    difficulty: 'Bustling Morning',
    targetMetric: 'prosperity',
    targetThreshold: 62,
    favoredAction: 'BUILD',
    storyPrompt:
      'Neighboring towns heard about Zen Town’s craft market. Artisans want new wooden stalls and clear cash-flow discipline.',
    objectiveLabel: 'Lift Prosperity to 62+ through balanced BUILD & TRADE shifts.',
    startingCash: 72,
    startingSupplyUnits: 14,
    invoice: {
      vendorName: 'Timber & Canvas Guild',
      category: 'Community Infrastructure',
      summary: 'Modular market stall beams & reusable linen awnings.',
      items: [
        { label: 'FSC Timber Frame Kits', quantity: 2, unitCost: 11.5 },
        { label: 'Sunlit Linen Canopies', quantity: 3, unitCost: 4.0 },
      ],
      discountPercent: 5,
      taxPercent: 8,
      recommendedAction: 'BUILD',
    },
  },
  {
    title: 'Solar Microgrid Tune-Up',
    subtitle: 'Cut delivery waste and power the bakery ovens cleanly.',
    difficulty: 'Bustling Morning',
    targetMetric: 'innovation',
    targetThreshold: 58,
    favoredAction: 'INNOVATE',
    storyPrompt:
      'Grid peak surcharges threaten small shops’ margins. Kaito proposes upgrading the workshop battery & cooling lockers.',
    objectiveLabel: 'Drive Innovation to 58+ while protecting Sustainability.',
    startingCash: 68,
    startingSupplyUnits: 13,
    invoice: {
      vendorName: 'Helios Civic Hardware',
      category: 'Solar & Energy',
      summary: 'High-efficiency inverter cells & compostable cold-pack liners.',
      items: [
        { label: 'Microgrid Smart Controllers', quantity: 2, unitCost: 9.75 },
        { label: 'Reusable Thermal Crates', quantity: 5, unitCost: 2.2 },
      ],
      discountPercent: 12,
      taxPercent: 6,
      recommendedAction: 'INNOVATE',
    },
  },
  {
    title: 'Rain-Storm Supply Bridge',
    subtitle: 'Weather delayed trucks—protect cash reserves and share stock with neighbors.',
    difficulty: 'Stormy Horizon',
    targetMetric: 'happiness',
    targetThreshold: 62,
    favoredAction: 'HELP',
    storyPrompt:
      'Overnight coastal rain raised regional freight costs. Neighbors are counting on mutual aid so no corner stall closes.',
    objectiveLabel: 'Sustain Happiness at 62+ despite higher delivery expenses.',
    startingCash: 58,
    startingSupplyUnits: 11,
    invoice: {
      vendorName: 'Harbor Freight Mutual',
      category: 'Neighbor Aid',
      summary: 'Shared waterproof courier dispatch & emergency soup pots.',
      items: [
        { label: 'Dry Courier Pallets', quantity: 3, unitCost: 5.5 },
        { label: 'Community Broth Kits', quantity: 4, unitCost: 2.75 },
      ],
      discountPercent: 15,
      taxPercent: 4,
      recommendedAction: 'HELP',
    },
  },
  {
    title: 'Zero-Waste Harvest Co-op',
    subtitle: 'Turn garden surplus into neighborhood snacks while keeping reserves high.',
    difficulty: 'Gentle Dawn',
    targetMetric: 'sustainability',
    targetThreshold: 64,
    favoredAction: 'SAVE',
    storyPrompt:
      'Terrace Garden harvested early greens. Pairing smart inventory control with eco-packaging turns surplus into pure margin.',
    objectiveLabel: 'Achieve Sustainability 64+ with balanced cash discipline.',
    startingCash: 66,
    startingSupplyUnits: 15,
    invoice: {
      vendorName: 'GreenLeaf Packaging',
      category: 'Food & Supplies',
      summary: 'Compostable bento sleeves & rainwater drip nozzles.',
      items: [
        { label: 'Pressed Leaf Containers', quantity: 6, unitCost: 2.1 },
        { label: 'Brass Drip Emitters', quantity: 4, unitCost: 3.0 },
      ],
      discountPercent: 8,
      taxPercent: 5,
      recommendedAction: 'SAVE',
    },
  },
];

const POSITIVE_EVENT_POOL: Array<Omit<DailyEventCard, 'id'>> = [
  {
    title: 'Neighborhood Morning Market Surge',
    tone: 'positive',
    description: 'Early joggers and commuters queue at Lantern Market for fresh tea and warm loaves.',
    affectedBuilding: 'market',
    passiveDeltas: { prosperity: 3, happiness: 3 },
    cashDelta: 8,
    suppliesDelta: -1,
    microbizLesson: 'High foot traffic raises revenue but consumes inventory faster.',
  },
  {
    title: 'Terrace Garden Bumper Sprouts',
    tone: 'positive',
    description: 'Pip’s morning harvest yields extra baskets of herbs and crisp greens for local kitchens.',
    affectedBuilding: 'garden',
    passiveDeltas: { supplies: 4, sustainability: 3 },
    cashDelta: 0,
    suppliesDelta: 3,
    microbizLesson: 'Local vertical sourcing lowers wholesale procurement spend.',
  },
  {
    title: 'Community Solar Rebate Credited',
    tone: 'positive',
    description: 'Clean rooftop kilowatts earn Zen Town an instant micro-utility credit.',
    affectedBuilding: 'workshop',
    passiveDeltas: { sustainability: 3, innovation: 2 },
    cashDelta: 10,
    suppliesDelta: 0,
    microbizLesson: 'Green capital upgrades lower ongoing monthly operating overhead.',
  },
];

const NEUTRAL_EVENT_POOL: Array<Omit<DailyEventCard, 'id'>> = [
  {
    title: 'Midweek Bookkeeping Reconciliation',
    tone: 'neutral',
    description: 'Nora reviews open vendor invoices so every stall agrees on decimal-exact balances.',
    affectedBuilding: 'treasury',
    passiveDeltas: { prosperity: 1, innovation: 1 },
    cashDelta: 0,
    suppliesDelta: 0,
    microbizLesson: 'Transparent ledger hygiene prevents surprise shortfalls.',
  },
  {
    title: 'New Pop-Up Tea Cart Application',
    tone: 'neutral',
    description: 'A young herbalist asks to share a corner kiosk at Festival Plaza this morning.',
    affectedBuilding: 'plaza',
    passiveDeltas: { happiness: 2, supplies: -1 },
    cashDelta: 4,
    suppliesDelta: 0,
    microbizLesson: 'Shared stall space lets new micro-businesses test demand at low fixed cost.',
  },
  {
    title: 'Breezy Morning Overcast',
    tone: 'neutral',
    description: 'Cool clouds keep foot traffic steady while baking ovens run comfortably.',
    affectedBuilding: 'bakery',
    passiveDeltas: { happiness: 1, sustainability: 1 },
    cashDelta: 0,
    suppliesDelta: 0,
    microbizLesson: 'Predictable demand days are ideal for saving reserves or innovating.',
  },
];

const CHALLENGING_EVENT_POOL: Array<Omit<DailyEventCard, 'id'>> = [
  {
    title: 'Bakery Emergency Flour Shortage',
    tone: 'challenging',
    description: 'Sunrise Bakery’s mixer ran double shifts; ovens need fresh crates before lunch.',
    affectedBuilding: 'bakery',
    passiveDeltas: { supplies: -4, happiness: -2 },
    cashDelta: -6,
    suppliesDelta: -2,
    microbizLesson: 'Emergency spot purchases cost more—restock and help early.',
  },
  {
    title: 'Regional Courier Fuel Surcharge',
    tone: 'challenging',
    description: 'Incoming freight rates rose overnight, squeezing thin small-shop profit margins.',
    affectedBuilding: 'market',
    passiveDeltas: { prosperity: -3, sustainability: -1 },
    cashDelta: -9,
    suppliesDelta: 0,
    microbizLesson: 'Rising logistics expenses make SAVE and local TRADE especially valuable.',
  },
  {
    title: 'Small Corner Shop Cash-Flow Pinch',
    tone: 'challenging',
    description: 'A neighborhood bookshop awaits invoice settlement and needs short-term bridge help.',
    affectedBuilding: 'treasury',
    passiveDeltas: { prosperity: -2, happiness: -3 },
    cashDelta: -7,
    suppliesDelta: 0,
    microbizLesson: 'B2B payment delays hurt healthy shops unless working reserves stay liquid.',
  },
];

export function generateDailyChallenge(dayKey: string = getUtcDayKey()): DailyChallenge {
  const seed = hashStringFnv1a(`zen-town:${ZEN_CHALLENGE_VERSION}:${dayKey}`);
  const rand = createMulberry32(seed);

  const themeIdx = Math.floor(rand() * DAILY_THEMES.length);
  const theme = DAILY_THEMES[themeIdx];

  const posTemplate = POSITIVE_EVENT_POOL[Math.floor(rand() * POSITIVE_EVENT_POOL.length)];
  const neuTemplate = NEUTRAL_EVENT_POOL[Math.floor(rand() * NEUTRAL_EVENT_POOL.length)];
  const chgTemplate = CHALLENGING_EVENT_POOL[Math.floor(rand() * CHALLENGING_EVENT_POOL.length)];

  const events: DailyEventCard[] = [
    { ...posTemplate, id: `ev-${dayKey}-pos` },
    { ...neuTemplate, id: `ev-${dayKey}-neu` },
    { ...chgTemplate, id: `ev-${dayKey}-chg` },
  ];

  // Rotate events deterministically so order feels fresh without breaking balance (always 1 pos, 1 neu, 1 chg)
  if (rand() > 0.5) {
    [events[0], events[1]] = [events[1], events[0]];
  }

  const invoiceCode = `ZT-${dayKey.replace(/-/g, '')}-${String(100 + Math.floor(rand() * 899))}`;
  const invoiceScenario = buildTownInvoiceScenario({
    invoiceCode,
    vendorName: theme.invoice.vendorName,
    category: theme.invoice.category,
    summary: theme.invoice.summary,
    items: theme.invoice.items,
    discountPercent: theme.invoice.discountPercent,
    taxPercent: theme.invoice.taxPercent,
    recommendedAction: theme.invoice.recommendedAction,
    dueLabel: `Due Today · ${dayKey}`,
  });

  const cashJitter = Math.round((rand() - 0.5) * 6);

  return {
    dayKey,
    challengeVersion: ZEN_CHALLENGE_VERSION,
    seed,
    title: theme.title,
    subtitle: theme.subtitle,
    difficulty: theme.difficulty,
    storyPrompt: theme.storyPrompt,
    objectiveLabel: theme.objectiveLabel,
    targetMetric: theme.targetMetric,
    targetThreshold: theme.targetThreshold,
    startingCash: roundZenMoney(theme.startingCash + cashJitter),
    startingSupplyUnits: theme.startingSupplyUnits,
    maxActionPoints: DEFAULT_MAX_AP,
    favoredAction: theme.favoredAction,
    events,
    invoiceScenario,
  };
}

export function createInitialPlayerProfile(
  actorId: string,
  username: string,
  isRedditUser: boolean
): PlayerProfile {
  return {
    actorId,
    username,
    isRedditUser,
    totalScore: 0,
    cooperationScore: 0,
    daysPlayed: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDayKey: null,
    unlockedAchievements: [],
    favoriteAction: null,
    titleRank: resolveTitleRank(0, 0),
  };
}

export function createInitialDailyRun(
  challenge: DailyChallenge,
  town: CollectiveTownState,
  actorId: string,
  username: string
): PlayerDailyRun {
  // Apply passive morning event pressure to starting local simulation indicators
  let indicators: TownIndicators = { ...town.indicators };
  let startCash = challenge.startingCash;
  let startSupplies = challenge.startingSupplyUnits;

  for (const ev of challenge.events) {
    indicators = addIndicatorDeltas(indicators, ev.passiveDeltas);
    startCash = roundZenMoney(Math.max(10, startCash + ev.cashDelta));
    startSupplies = Math.max(2, startSupplies + ev.suppliesDelta);
  }

  return {
    dayKey: challenge.dayKey,
    challengeVersion: challenge.challengeVersion,
    username,
    actorId,
    startedAt: new Date().toISOString(),
    completedAt: null,
    status: 'IN_PROGRESS',
    remainingAp: challenge.maxActionPoints,
    maxAp: challenge.maxActionPoints,
    playerCash: startCash,
    playerSupplies: startSupplies,
    localIndicators: indicators,
    actions: [],
    contributionScore: 0,
    strategyScore: 0,
    cooperationScore: 0,
    microbizEfficiencyBonus: 0,
    objectiveMet: false,
    newlyUnlockedAchievements: [],
    ledgerReport: null,
    outcomeHeadline: null,
    outcomeExplanation: null,
    redditCommentId: null,
  };
}

export class GameRuleError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function applyPlayerAction(params: {
  challenge: DailyChallenge;
  run: PlayerDailyRun;
  actionId: ZenActionId;
  buildingId?: BuildingId;
}): PlayerDailyRun {
  const { challenge, run, actionId, buildingId } = params;

  if (run.dayKey !== challenge.dayKey) {
    throw new GameRuleError(
      409,
      'STALE_DAY_KEY',
      `Daily challenge rolled over to ${challenge.dayKey}. Refresh to load today's town shift.`
    );
  }

  if (run.status === 'COMPLETED') {
    throw new GameRuleError(
      409,
      'ALREADY_SUBMITTED_TODAY',
      'Today’s shift is already finalized and locked on the leaderboard.'
    );
  }

  const def = getActionDefinition(actionId);

  let resolvedTargetBuilding: BuildingId = def.targetBuilding;
  if (buildingId !== undefined) {
    const building = createInitialBuildings().find((b) => b.id === buildingId);
    if (!building) {
      throw new GameRuleError(
        400,
        'INVALID_BUILDING_ID',
        `Unknown town building: ${String(buildingId)}.`
      );
    }
    if (building.bonusAction !== actionId) {
      throw new GameRuleError(
        400,
        'INVALID_BUILDING_ACTION',
        `${building.name} supports ${building.bonusAction}, not ${actionId}.`
      );
    }
    resolvedTargetBuilding = building.id;
  }

  if (run.remainingAp < def.apCost) {
    throw new GameRuleError(
      400,
      'INSUFFICIENT_ACTION_POINTS',
      `${def.label} requires ${def.apCost} AP, but you have ${run.remainingAp} AP left.`
    );
  }

  const nextCash = roundZenMoney(run.playerCash + def.cashDelta);
  if (nextCash < 0) {
    throw new GameRuleError(
      400,
      'INSUFFICIENT_CASH',
      `${def.label} needs ${Math.abs(def.cashDelta)} ZC, exceeding your current cash (${run.playerCash.toFixed(2)} ZC). Try TRADE or SAVE first.`
    );
  }

  const nextSupplies = run.playerSupplies + def.supplyUnitsDelta;
  if (nextSupplies < 0) {
    throw new GameRuleError(
      400,
      'INSUFFICIENT_SUPPLIES',
      `${def.label} needs ${Math.abs(def.supplyUnitsDelta)} supply crates, but only ${run.playerSupplies} remain. Try RESTOCK first.`
    );
  }

  // Deterministic synergy check
  let deltasToApply: TownIndicators = { ...def.deltas };
  let synergyBonusApplied = false;
  let synergyNote: string | null = null;

  const priorActions = new Set(run.actions.map((a) => a.actionId));

  if (actionId === challenge.favoredAction) {
    synergyBonusApplied = true;
    deltasToApply = addIndicatorDeltas(deltasToApply, {
      [challenge.targetMetric]: 4,
    });
    synergyNote = `Daily focus match! +4 ${INDICATOR_META[challenge.targetMetric].label}.`;
  } else if (actionId === 'TRADE' && priorActions.has('RESTOCK')) {
    synergyBonusApplied = true;
    deltasToApply = addIndicatorDeltas(deltasToApply, { prosperity: 3, happiness: 2 });
    synergyNote = 'Supply-to-Market combo: Restocked goods sold at top morning value!';
  } else if (actionId === 'HELP' && priorActions.has('INNOVATE')) {
    synergyBonusApplied = true;
    deltasToApply = addIndicatorDeltas(deltasToApply, { sustainability: 3, happiness: 3 });
    synergyNote = 'Clean Neighbor Aid combo: Green workshop tools shared across shops!';
  } else if (actionId === 'BUILD' && priorActions.has('SAVE')) {
    synergyBonusApplied = true;
    deltasToApply = addIndicatorDeltas(deltasToApply, { prosperity: 3, innovation: 2 });
    synergyNote = 'Disciplined CapEx combo: Reserve savings financed expansion cleanly!';
  }

  const nextIndicators = addIndicatorDeltas(run.localIndicators, deltasToApply);

  const record: AppliedActionRecord = {
    step: run.actions.length + 1,
    actionId,
    targetBuilding: resolvedTargetBuilding,
    apSpent: def.apCost,
    cashDelta: def.cashDelta,
    supplyUnitsDelta: def.supplyUnitsDelta,
    synergyBonusApplied,
    synergyNote,
    deltasApplied: deltasToApply,
    timestamp: new Date().toISOString(),
  };

  return {
    ...run,
    remainingAp: run.remainingAp - def.apCost,
    playerCash: nextCash,
    playerSupplies: nextSupplies,
    localIndicators: nextIndicators,
    actions: [...run.actions, record],
  };
}

export function finalizePlayerDay(params: {
  challenge: DailyChallenge;
  run: PlayerDailyRun;
  profile: PlayerProfile;
  town: CollectiveTownState;
  aiExplanation?: string | null;
}): {
  completedRun: PlayerDailyRun;
  updatedProfile: PlayerProfile;
  updatedTown: CollectiveTownState;
} {
  const { challenge, run, profile, town, aiExplanation } = params;

  if (run.dayKey !== challenge.dayKey) {
    throw new GameRuleError(
      409,
      'STALE_DAY_KEY',
      `Shift belongs to ${run.dayKey}, but active Zen Town day is ${challenge.dayKey}.`
    );
  }

  if (run.status === 'COMPLETED') {
    throw new GameRuleError(
      409,
      'ALREADY_SUBMITTED_TODAY',
      'Duplicate submission blocked: today’s community contribution is already recorded.'
    );
  }

  if (run.actions.length === 0) {
    throw new GameRuleError(
      400,
      'NO_ACTIONS_TAKEN',
      'Take at least one strategic town action before finishing today’s shift.'
    );
  }

  // Evaluate MicroBiz Ledger
  const ledgerReport = evaluateTownLedger(
    challenge,
    run.actions,
    run.playerCash,
    run.playerSupplies,
    run.localIndicators
  );

  // Deterministic Scoring Engine
  const targetVal = run.localIndicators[challenge.targetMetric];
  const objectiveMet = targetVal >= challenge.targetThreshold;

  const indicatorAverage =
    (run.localIndicators.prosperity +
      run.localIndicators.happiness +
      run.localIndicators.supplies +
      run.localIndicators.sustainability +
      run.localIndicators.innovation) /
    5;

  const uniqueActionVariety = new Set(run.actions.map((a) => a.actionId)).size;
  const synergyCount = run.actions.filter((a) => a.synergyBonusApplied).length;

  const strategyScore = Math.round(
    indicatorAverage * 1.4 +
      uniqueActionVariety * 18 +
      synergyCount * 22 +
      (objectiveMet ? 45 : 10)
  );

  const cooperativeActions = run.actions.filter(
    (a) => a.actionId === 'HELP' || a.actionId === 'BUILD' || a.actionId === 'SAVE'
  ).length;
  const cooperationScore = Math.round(
    cooperativeActions * 24 +
      (run.localIndicators.happiness >= 60 ? 20 : 5) +
      (run.localIndicators.sustainability >= 60 ? 20 : 5)
  );

  const microbizEfficiencyBonus = Math.round(
    (ledgerReport.netCashFlow >= 0 ? 25 : 8) +
      (ledgerReport.workingCapitalRatio >= 1.2 ? 20 : 5) +
      Math.round(ledgerReport.sustainabilityScore * 0.35)
  );

  const contributionScore = strategyScore + cooperationScore + microbizEfficiencyBonus;

  // Streak update
  const prevDay = getPreviousUtcDayKey(challenge.dayKey);
  let nextStreak = 1;
  if (profile.lastCompletedDayKey === challenge.dayKey) {
    nextStreak = profile.currentStreak;
  } else if (profile.lastCompletedDayKey === prevDay) {
    nextStreak = profile.currentStreak + 1;
  }
  const nextBestStreak = Math.max(profile.bestStreak, nextStreak);

  // Determine favorite action
  const actionFrequency: Record<string, number> = {};
  for (const act of run.actions) {
    actionFrequency[act.actionId] = (actionFrequency[act.actionId] || 0) + 1;
  }
  let topAction: ZenActionId | null = profile.favoriteAction;
  let topCount = 0;
  for (const [k, cnt] of Object.entries(actionFrequency)) {
    if (cnt > topCount) {
      topCount = cnt;
      topAction = k as ZenActionId;
    }
  }

  const draftProfileForAch: PlayerProfile = {
    ...profile,
    currentStreak: nextStreak,
    bestStreak: nextBestStreak,
    daysPlayed: profile.daysPlayed + 1,
    totalScore: profile.totalScore + contributionScore,
    cooperationScore: profile.cooperationScore + cooperationScore,
    lastCompletedDayKey: challenge.dayKey,
    favoriteAction: topAction,
  };

  const completedRunBase: PlayerDailyRun = {
    ...run,
    status: 'COMPLETED',
    completedAt: new Date().toISOString(),
    contributionScore,
    strategyScore,
    cooperationScore,
    microbizEfficiencyBonus,
    objectiveMet,
    ledgerReport,
  };

  const newlyUnlocked = evaluateAchievementsForCompletion(
    draftProfileForAch,
    completedRunBase
  );

  const updatedProfile: PlayerProfile = {
    ...draftProfileForAch,
    unlockedAchievements: Array.from(
      new Set([...profile.unlockedAchievements, ...newlyUnlocked])
    ),
    titleRank: resolveTitleRank(draftProfileForAch.totalScore, nextStreak),
  };

  // Collective Town Update (bounded gentle contribution so concurrent community play smoothly lifts town)
  const netActionDeltas: TownIndicators = {
    prosperity: 0,
    happiness: 0,
    supplies: 0,
    sustainability: 0,
    innovation: 0,
  };
  for (const act of run.actions) {
    netActionDeltas.prosperity += act.deltasApplied.prosperity;
    netActionDeltas.happiness += act.deltasApplied.happiness;
    netActionDeltas.supplies += act.deltasApplied.supplies;
    netActionDeltas.sustainability += act.deltasApplied.sustainability;
    netActionDeltas.innovation += act.deltasApplied.innovation;
  }

  // Normalize collective shift (+1..+3 per pillar contributed by each participant)
  const scaleShift = (raw: number) =>
    raw > 0 ? Math.min(3, Math.max(1, Math.round(raw / 7))) : raw < 0 ? Math.max(-2, Math.round(raw / 8)) : 0;

  const updatedIndicators = addIndicatorDeltas(town.indicators, {
    prosperity: scaleShift(netActionDeltas.prosperity),
    happiness: scaleShift(netActionDeltas.happiness),
    supplies: scaleShift(netActionDeltas.supplies),
    sustainability: scaleShift(netActionDeltas.sustainability),
    innovation: scaleShift(netActionDeltas.innovation),
  });

  const nextActionCounts = { ...town.dailyActionCounts };
  const touchedBuildings = new Set<BuildingId>();
  for (const act of run.actions) {
    nextActionCounts[act.actionId] = (nextActionCounts[act.actionId] || 0) + 1;
    touchedBuildings.add(act.targetBuilding);
  }

  const nextTownXp = town.totalTownXp + Math.round(contributionScore / 4);
  const nextTownLevel = Math.max(1, 1 + Math.floor(nextTownXp / 220));

  const nextBuildings: TownBuildingState[] = town.buildings.map((b) => {
    const gainedXp = touchedBuildings.has(b.id) ? 25 : 5;
    const xp = b.xp + gainedXp;
    const rawLevel = 1 + Math.floor(xp / 100);
    const level = Math.min(4, Math.max(1, rawLevel)) as 1 | 2 | 3 | 4;
    const condition: TownBuildingState['condition'] =
      updatedIndicators.supplies >= 45 && updatedIndicators.prosperity >= 45
        ? updatedIndicators.happiness >= 65
          ? 'Thriving'
          : 'Steady'
        : 'Needs Care';
    return { ...b, xp, level, condition };
  });

  const lastAction = run.actions[run.actions.length - 1].actionId;
  const updatedTown: CollectiveTownState = {
    ...town,
    dayKey: challenge.dayKey,
    townLevel: nextTownLevel,
    totalTownXp: nextTownXp,
    season: resolveSeasonFromLevel(nextTownLevel, challenge.dayKey),
    indicators: updatedIndicators,
    treasuryBalance: roundZenMoney(
      Math.max(20, town.treasuryBalance + ledgerReport.netCashFlow * 0.25)
    ),
    weeklyProgressPoints: town.weeklyProgressPoints + contributionScore,
    weeklyParticipants: town.weeklyParticipants + 1,
    dailyParticipants: town.dailyParticipants + 1,
    dailyActionCounts: nextActionCounts,
    buildings: nextBuildings,
    recentContributors: [
      {
        username: profile.username,
        lastAction,
        dayScore: contributionScore,
        at: new Date().toISOString(),
      },
      ...town.recentContributors.filter((c) => c.username !== profile.username),
    ].slice(0, 12),
    updatedAt: new Date().toISOString(),
  };

  const outcomeHeadline = objectiveMet
    ? `${challenge.title}: Morning Objective Achieved!`
    : `${challenge.title}: Steady Community Progress`;

  const outcomeExplanation =
    aiExplanation?.trim() ||
    `${profile.username} contributed ${contributionScore} pts (${run.actions
      .map((a) => a.actionId)
      .join(' → ')}) with ${ledgerReport.liquidityStatus.toLowerCase()} and ${ledgerReport.sustainabilityScore}/100 sustainability.`;

  const completedRun: PlayerDailyRun = {
    ...completedRunBase,
    newlyUnlockedAchievements: newlyUnlocked,
    outcomeHeadline,
    outcomeExplanation,
  };

  return { completedRun, updatedProfile, updatedTown };
}

export function buildRedditShareMarkdown(
  challenge: DailyChallenge,
  run: PlayerDailyRun,
  town: CollectiveTownState,
  streak: number
): string {
  const path = run.actions.map((a) => a.actionId).join(' → ');
  const objTag = run.objectiveMet ? 'Objective Met' : 'Town Supported';
  return [
    `🌅 **Zen Town: Rise and Shine** — Day ${challenge.dayKey}`,
    `**Challenge:** ${challenge.title} (${objTag})`,
    `**Score:** ${run.contributionScore} pts (Strategy ${run.strategyScore} · Coop ${run.cooperationScore} · MicroBiz ${run.microbizEfficiencyBonus}) | **Streak:** ${streak} day${streak === 1 ? '' : 's'}`,
    `**Route:** ${path}`,
    `**Town Now:** Prosperity ${town.indicators.prosperity} · Happiness ${town.indicators.happiness} · Supplies ${town.indicators.supplies} · Sustainability ${town.indicators.sustainability} · Innovation ${town.indicators.innovation}`,
    `*Build together. Rise together. Make every day count.*`,
  ].join('\n\n');
}

export function sortLeaderboardEntries(
  entries: Omit<LeaderboardEntry, 'rank'>[],
  sortBy: 'score' | 'cooperationScore' | 'streak' = 'score'
): LeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    const primary = b[sortBy] - a[sortBy];
    if (primary !== 0) return primary;
    if (b.score !== a.score) return b.score - a.score;
    return a.username.localeCompare(b.username);
  });
  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export { ACHIEVEMENTS_CATALOG };
