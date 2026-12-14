/**
 * Presage VitalGarden — Session Persistence & Participation-Only Garden Progression Engine
 *
 * CRITICAL DESIGN PRINCIPLE:
 * Garden progression, seeds, tree growth, flowers, zones, and achievements reward ONLY
 * user participation, consistency, and session completion — NEVER changing heart rate,
 * breathing rate, or HRV metrics, and NEVER clinical targets.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  getVitalGardenBrowserFirebase,
  resolveVitalGardenUserId,
} from './vitalGardenPrivacyService';
import {
  VITALGARDEN_APP_VERSION,
  type GardenProgressionSnapshot,
  type GardenSeedType,
  type GardenWeatherId,
  type GardenZoneId,
  type MindfulnessProgramId,
  type VitalGardenConsentRecord,
  type VitalGardenSessionMode,
  type VitalGardenSessionRecord,
  type VitalGardenUserGoals,
} from '../types/vitalGarden';

const SESSIONS_STORAGE_PREFIX = 'drt_vg_sessions_v1_';

export const MINDFULNESS_PROGRAMS: Array<{
  id: MindfulnessProgramId;
  title: string;
  durationSeconds: number;
  cadenceLabel: string;
  description: string;
  flowerRewardHint: string;
}> = [
  {
    id: 'one_minute_pause',
    title: '1-Minute Breathing Pause',
    durationSeconds: 60,
    cadenceLabel: '4s Inhale · 6s Exhale',
    description: 'A gentle sixty-second sanctuary reset between tasks, with zero camera hardware needed.',
    flowerRewardHint: 'Tends your daily streak & nourishes nearby wildflowers.',
  },
  {
    id: 'three_minute_breath',
    title: '3-Minute Breathing Session',
    durationSeconds: 180,
    cadenceLabel: '4s Inhale · 2s Rest · 6s Exhale',
    description: 'Unstructured quiet canopy expansion synchronized to an unhurried visual breathing guide.',
    flowerRewardHint: 'Accelerates sapling growth stages strictly through mindful time spent.',
  },
  {
    id: 'five_minute_meditation',
    title: '5-Minute Guided Meditation',
    durationSeconds: 300,
    cadenceLabel: 'Steady Sanctuary Presence',
    description: 'Five full minutes of calming lantern light and quiet visual grounding.',
    flowerRewardHint: 'Builds deep sanctuary continuity across every garden zone.',
  },
];

export const SEED_CATALOG: Array<{
  id: GardenSeedType;
  name: string;
  botanicalName: string;
  unlockRule: string;
  minCompletedSessions: number;
  accentHex: string;
}> = [
  {
    id: 'sage_sapling',
    name: 'Silver Sage Sapling',
    botanicalName: 'Salvia officinalis',
    unlockRule: 'Available from your first visit',
    minCompletedSessions: 0,
    accentHex: '#34D399',
  },
  {
    id: 'moon_lotus',
    name: 'Moonlight Pond Lotus',
    botanicalName: 'Nelumbo noctis',
    unlockRule: 'Complete 1 garden session',
    minCompletedSessions: 1,
    accentHex: '#67E8F9',
  },
  {
    id: 'sun_fern',
    name: 'Golden Maidenhair Fern',
    botanicalName: 'Adiantum aurea',
    unlockRule: 'Complete 2 garden sessions',
    minCompletedSessions: 2,
    accentHex: '#FBBF24',
  },
  {
    id: 'starlight_orchid',
    name: 'Starlight Cloud Orchid',
    botanicalName: 'Phalaenopsis mist',
    unlockRule: 'Complete 4 garden sessions',
    minCompletedSessions: 4,
    accentHex: '#C4B5FD',
  },
  {
    id: 'cedar_ancient',
    name: 'Elder Sanctuary Cedar',
    botanicalName: 'Cedrus serenitas',
    unlockRule: 'Complete 6 garden sessions',
    minCompletedSessions: 6,
    accentHex: '#6EE7B7',
  },
];

export const ZONE_CATALOG: Array<{
  id: GardenZoneId;
  name: string;
  description: string;
  minCompletedSessions: number;
}> = [
  {
    id: 'dewdrop_clearing',
    name: 'Dewdrop Clearing',
    description: 'An open mossy glade catching soft dawn mist around your central tree.',
    minCompletedSessions: 0,
  },
  {
    id: 'whispering_stream',
    name: 'Whispering Stream',
    description: 'A quiet pebble brook with water ripples reflecting your present rhythm.',
    minCompletedSessions: 1,
  },
  {
    id: 'lantern_meadow',
    name: 'Lantern Meadow',
    description: 'Wildflowers and soft twilight motes across an evening sanctuary.',
    minCompletedSessions: 3,
  },
  {
    id: 'canopy_sanctuary',
    name: 'Canopy Sanctuary',
    description: 'Elevated terraced branches overlooking the entire living valley.',
    minCompletedSessions: 5,
  },
];

export const WEATHER_CATALOG: Array<{ id: GardenWeatherId; label: string }> = [
  { id: 'morning_mist', label: 'Morning Mist' },
  { id: 'golden_sunbeams', label: 'Sunbeams' },
  { id: 'gentle_rain', label: 'Gentle Rain' },
  { id: 'twilight_fireflies', label: 'Twilight Fireflies' },
];

export const TREE_STAGES: Array<{
  stage: 1 | 2 | 3 | 4 | 5;
  label: string;
  minTotalSeconds: number;
  description: string;
}> = [
  { stage: 1, label: 'First Sprout', minTotalSeconds: 0, description: 'Fresh leaves unfurling in the clearing.' },
  { stage: 2, label: 'Young Sapling', minTotalSeconds: 60, description: 'Steady trunk with budding branches.' },
  { stage: 3, label: 'Grove Crown', minTotalSeconds: 180, description: 'Wide leafy canopy sheltering local flora.' },
  { stage: 4, label: 'Blossom Canopy', minTotalSeconds: 360, description: 'Seasonal blossoms opening along the boughs.' },
  { stage: 5, label: 'Ancient Sanctuary', minTotalSeconds: 600, description: 'Luminous mature guardian tree with full undergrowth.' },
];

export const ACHIEVEMENTS_CATALOG: Array<{
  id: string;
  title: string;
  requirementText: string;
  check: (params: {
    completedCount: number;
    totalSeconds: number;
    liveCount: number;
    mindfulnessCount: number;
    zonesCount: number;
    seedsCount: number;
  }) => boolean;
}> = [
  {
    id: 'first_seed_planted',
    title: 'First Seed Planted',
    requirementText: 'Complete your first Live Camera or Mindfulness Studio session.',
    check: ({ completedCount }) => completedCount >= 1,
  },
  {
    id: 'live_camera_pioneer',
    title: 'Live Signal Witness',
    requirementText: 'Complete a consented live SmartSpectra camera session.',
    check: ({ liveCount }) => liveCount >= 1,
  },
  {
    id: 'mindfulness_sanctuary',
    title: 'Quiet Sanctuary Keeper',
    requirementText: 'Complete a camera-free Mindfulness Studio pause.',
    check: ({ mindfulnessCount }) => mindfulnessCount >= 1,
  },
  {
    id: 'three_pauses',
    title: 'Three Mindful Pauses',
    requirementText: 'Complete 3 VitalGarden sessions.',
    check: ({ completedCount }) => completedCount >= 3,
  },
  {
    id: 'ten_minutes_in_garden',
    title: 'Keeper of the Grove',
    requirementText: 'Spend at least 10 cumulative minutes tending the garden.',
    check: ({ totalSeconds }) => totalSeconds >= 600,
  },
  {
    id: 'all_zones_explored',
    title: 'Sanctuary Explorer',
    requirementText: 'Unlock all 4 living garden zones through repeated visits.',
    check: ({ zonesCount }) => zonesCount >= 4,
  },
  {
    id: 'botanical_collector',
    title: 'Five Botanical Seeds',
    requirementText: 'Unlock all 5 botanical seed varieties.',
    check: ({ seedsCount }) => seedsCount >= 5,
  },
];

function computeDailyStreakAndToday(active: VitalGardenSessionRecord[]): {
  dailyStreakDays: number;
  todaySeconds: number;
} {
  if (active.length === 0) return { dailyStreakDays: 0, todaySeconds: 0 };
  const toUtcDayKey = (iso: string) => iso.slice(0, 10);
  const todayKey = new Date().toISOString().slice(0, 10);
  const daySet = new Set<string>();
  let todaySeconds = 0;

  for (const s of active) {
    const dk = toUtcDayKey(s.startedAt || s.createdAt);
    daySet.add(dk);
    if (dk === todayKey) {
      todaySeconds += Math.max(0, Number(s.durationSeconds) || 0);
    }
  }

  let streak = 0;
  const cursor = new Date();
  if (!daySet.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (daySet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return { dailyStreakDays: streak, todaySeconds };
}

export function evaluateGardenProgression(
  sessions: VitalGardenSessionRecord[],
  preferredSeed: GardenSeedType = 'sage_sapling'
): GardenProgressionSnapshot {
  const active = sessions.filter((s) => s.deletionStatus !== 'deleted');
  // Demo sessions never contribute synthetic data or unlocks to real user progression
  const realSessions = active.filter((s) => s.sessionMode !== 'demo');
  const totalParticipationSeconds = realSessions.reduce(
    (sum, s) => sum + Math.max(0, Number(s.durationSeconds) || 0),
    0
  );
  const completedSessionsCount = realSessions.length;
  const liveSessionsCount = realSessions.filter((s) => s.sessionMode === 'live').length;
  const demoSessionsCount = active.filter((s) => s.sessionMode === 'demo').length;
  const mindfulnessSessionsCount = realSessions.filter((s) => s.sessionMode === 'mindfulness').length;
  const { dailyStreakDays, todaySeconds } = computeDailyStreakAndToday(realSessions);

  let currentStage = TREE_STAGES[0];
  for (const st of TREE_STAGES) {
    if (totalParticipationSeconds >= st.minTotalSeconds) {
      currentStage = st;
    }
  }

  const unlockedSeeds = SEED_CATALOG.filter(
    (s) => completedSessionsCount >= s.minCompletedSessions
  ).map((s) => s.id);

  const unlockedZones = ZONE_CATALOG.filter(
    (z) => completedSessionsCount >= z.minCompletedSessions
  ).map((z) => z.id);

  const unlockedFlowers: string[] = [];
  if (completedSessionsCount >= 1) unlockedFlowers.push('Wild Clover');
  if (completedSessionsCount >= 2) unlockedFlowers.push('Dewbell Lily');
  if (totalParticipationSeconds >= 120) unlockedFlowers.push('Stream Moss');
  if (completedSessionsCount >= 3) unlockedFlowers.push('Evening Primrose');
  if (totalParticipationSeconds >= 300) unlockedFlowers.push('Water Iris');
  if (completedSessionsCount >= 5) unlockedFlowers.push('Lantern Fern');

  const milestonesReached: string[] = [];
  if (completedSessionsCount >= 1) milestonesReached.push('1st Session Completed');
  if (totalParticipationSeconds >= 60) milestonesReached.push('1+ Minute Tended');
  if (totalParticipationSeconds >= 180) milestonesReached.push('Grove Crown Reached');
  if (totalParticipationSeconds >= 360) milestonesReached.push('Blossom Canopy Opened');
  if (totalParticipationSeconds >= 600) milestonesReached.push('Ancient Sanctuary Reached');

  const achievementsUnlocked = ACHIEVEMENTS_CATALOG.filter((a) =>
    a.check({
      completedCount: completedSessionsCount,
      totalSeconds: totalParticipationSeconds,
      liveCount: liveSessionsCount,
      mindfulnessCount: mindfulnessSessionsCount,
      zonesCount: unlockedZones.length,
      seedsCount: unlockedSeeds.length,
    })
  ).map((a) => a.id);

  const activeSeed = unlockedSeeds.includes(preferredSeed)
    ? preferredSeed
    : unlockedSeeds[0] || 'sage_sapling';

  return {
    totalParticipationSeconds,
    completedSessionsCount,
    liveSessionsCount,
    demoSessionsCount,
    mindfulnessSessionsCount,
    dailyStreakDays,
    todaySeconds,
    treeGrowthStage: currentStage.stage,
    treeStageLabel: currentStage.label,
    activeSeed,
    unlockedSeeds,
    unlockedFlowers,
    unlockedZones,
    milestonesReached,
    achievementsUnlocked,
  };
}

export class VitalGardenSessionService {
  private static readLocalSessions(userId: string): VitalGardenSessionRecord[] {
    try {
      const raw = localStorage.getItem(`${SESSIONS_STORAGE_PREFIX}${userId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((s) => s && s.deletionStatus !== 'deleted')
        : [];
    } catch {
      return [];
    }
  }

  private static writeLocalSessions(
    userId: string,
    sessions: VitalGardenSessionRecord[]
  ): void {
    try {
      localStorage.setItem(
        `${SESSIONS_STORAGE_PREFIX}${userId}`,
        JSON.stringify(sessions.filter((s) => s.deletionStatus !== 'deleted'))
      );
    } catch {
      // ignore storage quota errors cleanly
    }
  }

  public static async applyRetentionPolicy(retentionDays: 0 | 7 | 30 | 90): Promise<number> {
    if (!retentionDays || retentionDays <= 0) return 0;
    const cutoffMs = Date.now() - retentionDays * 86_400_000;
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    const existing = this.readLocalSessions(userId);
    const expired = existing.filter((s) => {
      const ts = Date.parse(s.createdAt || s.startedAt);
      return Number.isFinite(ts) && ts < cutoffMs;
    });
    if (expired.length === 0) return 0;

    const retained = existing.filter((s) => !expired.some((ex) => ex.sessionId === s.sessionId));
    this.writeLocalSessions(userId, retained);

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      await Promise.allSettled(
        expired.map((s) => deleteDoc(doc(fb.db, 'vitalgarden_sessions', s.sessionId)))
      );
    }
    return expired.length;
  }

  public static async getSessions(
    filterMode: 'all' | VitalGardenSessionMode = 'all',
    retentionDays: 0 | 7 | 30 | 90 = 0
  ): Promise<VitalGardenSessionRecord[]> {
    if (retentionDays > 0) {
      await this.applyRetentionPolicy(retentionDays);
    }
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    let sessions = this.readLocalSessions(userId).filter((s) => s.sessionMode !== 'demo');

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      try {
        const q = query(
          collection(fb.db, 'vitalgarden_sessions'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const snap = await getDocs(q);
        const remote: VitalGardenSessionRecord[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as VitalGardenSessionRecord;
          if (data && data.deletionStatus !== 'deleted' && data.sessionMode !== 'demo') {
            remote.push({ ...data, sessionId: docSnap.id });
          }
        });
        if (remote.length > 0 || sessions.length === 0) {
          sessions = remote;
          this.writeLocalSessions(userId, remote);
        }
      } catch (err) {
        console.warn('[VitalGardenSessionService] Firestore query fallback:', err);
      }
    }

    const sorted = [...sessions].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    if (filterMode === 'all') return sorted;
    return sorted.filter((s) => s.sessionMode === filterMode);
  }

  public static async saveSession(
    input: Omit<VitalGardenSessionRecord, 'sessionId' | 'userId' | 'createdAt' | 'deletionStatus' | 'gardenProgress'> & {
      sessionId?: string;
      seedPlanted: GardenSeedType;
      zoneVisited: GardenZoneId;
      weatherExperienced: GardenWeatherId;
      breathingGuideUsed: boolean;
      breathCyclesCompleted: number;
      mindfulnessProgramId?: MindfulnessProgramId;
    }
  ): Promise<{
    record: VitalGardenSessionRecord;
    progression: GardenProgressionSnapshot;
  }> {
    if (input.sessionMode === 'demo') {
      throw new Error('Demo simulation sessions are isolated and cannot be saved to real user history.');
    }
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    const existing = await this.getSessions('all');

    const prevProg = evaluateGardenProgression(existing, input.seedPlanted);
    const sessionId =
      input.sessionId ||
      `vg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    const provisionalRecord: VitalGardenSessionRecord = {
      sessionId,
      userId,
      createdAt: new Date().toISOString(),
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationSeconds: Math.max(1, Math.round(input.durationSeconds)),
      consentVersion: input.consentVersion,
      consentTimestamp: input.consentTimestamp,
      signalTypesAvailable: Array.from(new Set(input.signalTypesAvailable)),
      signalQualityStatus: input.signalQualityStatus,
      sessionMode: input.sessionMode,
      gardenProgress: {
        seedPlanted: input.seedPlanted,
        zoneVisited: input.zoneVisited,
        weatherExperienced: input.weatherExperienced,
        breathingGuideUsed: Boolean(input.breathingGuideUsed),
        breathCyclesCompleted: Math.max(0, Math.round(input.breathCyclesCompleted)),
        treeGrowthStageAfter: prevProg.treeGrowthStage,
        flowersUnlockedInSession: [],
        milestonesUnlockedInSession: [],
        ...(input.mindfulnessProgramId ? { mindfulnessProgramId: input.mindfulnessProgramId } : {}),
      },
      deletionStatus: 'active',
    };

    const nextList = [provisionalRecord, ...existing.filter((s) => s.sessionId !== sessionId)];
    const nextProg = evaluateGardenProgression(nextList, input.seedPlanted);

    provisionalRecord.gardenProgress.treeGrowthStageAfter = nextProg.treeGrowthStage;
    provisionalRecord.gardenProgress.flowersUnlockedInSession = nextProg.unlockedFlowers.filter(
      (f) => !prevProg.unlockedFlowers.includes(f)
    );
    provisionalRecord.gardenProgress.milestonesUnlockedInSession = nextProg.milestonesReached.filter(
      (m) => !prevProg.milestonesReached.includes(m)
    );

    this.writeLocalSessions(userId, nextList);

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      try {
        await setDoc(doc(fb.db, 'vitalgarden_sessions', sessionId), provisionalRecord);
      } catch (err) {
        console.warn('[VitalGardenSessionService] Firestore save notice:', err);
      }
    }

    return { record: provisionalRecord, progression: nextProg };
  }

  public static async deleteSession(sessionId: string): Promise<boolean> {
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    const existing = this.readLocalSessions(userId);
    const remaining = existing.filter((s) => s.sessionId !== sessionId);
    this.writeLocalSessions(userId, remaining);

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      try {
        await deleteDoc(doc(fb.db, 'vitalgarden_sessions', sessionId));
      } catch (err) {
        console.warn('[VitalGardenSessionService] Firestore delete notice:', err);
      }
    }

    return true;
  }

  public static async deleteAllSessions(): Promise<number> {
    const fb = await getVitalGardenBrowserFirebase();
    const userId = resolveVitalGardenUserId(fb?.auth?.currentUser?.uid);
    const existing = await this.getSessions('all');
    this.writeLocalSessions(userId, []);

    if (fb?.db && fb?.auth?.currentUser && fb.auth.currentUser.uid === userId) {
      await Promise.allSettled(
        existing.map((s) => deleteDoc(doc(fb.db, 'vitalgarden_sessions', s.sessionId)))
      );
    }

    return existing.length;
  }

  public static async exportUserData(params: {
    consent: VitalGardenConsentRecord;
    goals: VitalGardenUserGoals;
  }): Promise<{
    exportedAt: string;
    appVersion: string;
    userId: string;
    storageMode: 'firestore_authenticated' | 'local_guest';
    consent: VitalGardenConsentRecord;
    goals: VitalGardenUserGoals;
    sessions: VitalGardenSessionRecord[];
  }> {
    const fb = await getVitalGardenBrowserFirebase();
    const signedInUid = fb?.auth?.currentUser?.uid || null;
    const userId = resolveVitalGardenUserId(signedInUid);
    const sessions = await this.getSessions('all', params.consent.retentionDays ?? 0);
    return {
      exportedAt: new Date().toISOString(),
      appVersion: VITALGARDEN_APP_VERSION,
      userId,
      storageMode: signedInUid ? 'firestore_authenticated' : 'local_guest',
      consent: params.consent,
      goals: params.goals,
      sessions,
    };
  }
}
