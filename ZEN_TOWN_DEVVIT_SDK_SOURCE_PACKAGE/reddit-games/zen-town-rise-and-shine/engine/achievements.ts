import { AchievementDef, PlayerDailyRun, PlayerProfile } from './types';

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  {
    id: 'first_sunrise',
    title: 'First Dawn Steward',
    description: 'Complete your first daily shift in Zen Town: Rise and Shine.',
    tier: 'Daily',
    iconKey: 'sunrise',
  },
  {
    id: 'balanced_steward',
    title: 'Balanced Town Steward',
    description: 'Finish a daily shift with every town indicator at 50 or above.',
    tier: 'Steward',
    iconKey: 'scale',
  },
  {
    id: 'cash_flow_architect',
    title: 'Cash-Flow Architect',
    description: 'Close a daily shift with positive net cash flow and at least 10 supply crates.',
    tier: 'Daily',
    iconKey: 'coins',
  },
  {
    id: 'neighborhood_ally',
    title: 'Neighborhood Ally',
    description: 'Use HELP and TRADE in the same daily shift to lift fellow small businesses.',
    tier: 'Cooperation',
    iconKey: 'handshake',
  },
  {
    id: 'green_horizon',
    title: 'Zero-Waste Pioneer',
    description: 'Boost Sustainability by using INNOVATE and HELP/SAVE together cleanly.',
    tier: 'Steward',
    iconKey: 'leaf',
  },
  {
    id: 'objective_champ',
    title: 'Morning Objective Met',
    description: 'Exceed today’s official daily target indicator threshold.',
    tier: 'Daily',
    iconKey: 'target',
  },
  {
    id: 'streak_3',
    title: 'Three-Morning Sun',
    description: 'Play and finish Zen Town shifts 3 consecutive days in a row.',
    tier: 'Master',
    iconKey: 'flame',
  },
  {
    id: 'streak_7',
    title: 'Weekly Pillar of Zen Town',
    description: 'Maintain a 7-day daily stewardship streak.',
    tier: 'Master',
    iconKey: 'trophy',
  },
];

export function evaluateAchievementsForCompletion(
  profile: PlayerProfile,
  run: PlayerDailyRun
): string[] {
  const already = new Set(profile.unlockedAchievements);
  const newlyUnlocked: string[] = [];

  const grant = (id: string) => {
    if (!already.has(id)) {
      already.add(id);
      newlyUnlocked.push(id);
    }
  };

  grant('first_sunrise');

  const vals = Object.values(run.localIndicators);
  if (vals.every((v) => v >= 50)) {
    grant('balanced_steward');
  }

  if (
    run.ledgerReport &&
    run.ledgerReport.netCashFlow >= 0 &&
    run.playerSupplies >= 10
  ) {
    grant('cash_flow_architect');
  }

  const actionSet = new Set(run.actions.map((a) => a.actionId));
  if (actionSet.has('HELP') && actionSet.has('TRADE')) {
    grant('neighborhood_ally');
  }

  if (actionSet.has('INNOVATE') && (actionSet.has('HELP') || actionSet.has('SAVE'))) {
    grant('green_horizon');
  }

  if (run.objectiveMet) {
    grant('objective_champ');
  }

  if (profile.currentStreak >= 3) {
    grant('streak_3');
  }
  if (profile.currentStreak >= 7) {
    grant('streak_7');
  }

  return newlyUnlocked;
}

export function resolveTitleRank(totalScore: number, currentStreak: number): string {
  if (totalScore >= 3000 || currentStreak >= 14) return 'Grand Town Architect';
  if (totalScore >= 1500 || currentStreak >= 7) return 'Sunrise Civic Elder';
  if (totalScore >= 600 || currentStreak >= 3) return 'Trusted Neighborhood Steward';
  if (totalScore >= 150) return 'Morning Guild Helper';
  return 'Dawn Apprentice';
}
