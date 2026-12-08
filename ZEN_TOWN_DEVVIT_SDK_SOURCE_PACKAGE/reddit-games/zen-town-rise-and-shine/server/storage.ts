import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { AsyncLocalStorage } from 'node:async_hooks';
import {
  CollectiveTownState,
  DailyChallenge,
  LeaderboardEntry,
  PlayerDailyRun,
  PlayerProfile,
} from '../engine/types';
import {
  addIndicatorDeltas,
  createInitialCollectiveTownState,
  getUtcDayKey,
  resolveSeasonFromLevel,
  sortLeaderboardEntries,
} from '../engine/gameEngine';

export interface ZenTownStore {
  getOrCreateTownState(dayKey: string): Promise<CollectiveTownState>;
  updateTownState(
    dayKey: string,
    updater: (current: CollectiveTownState) => Promise<CollectiveTownState> | CollectiveTownState
  ): Promise<CollectiveTownState>;
  getChallengeFlavor(dayKey: string): Promise<DailyChallenge | null>;
  saveChallengeFlavor(challenge: DailyChallenge): Promise<void>;
  getProfile(actorId: string): Promise<PlayerProfile | null>;
  saveProfile(profile: PlayerProfile): Promise<void>;
  getDailyRun(dayKey: string, actorId: string): Promise<PlayerDailyRun | null>;
  saveDailyRun(run: PlayerDailyRun): Promise<void>;
  getLeaderboards(dayKey: string): Promise<{
    daily: LeaderboardEntry[];
    allTime: LeaderboardEntry[];
    streaks: LeaderboardEntry[];
  }>;
  resetForDailyRollover(newDayKey: string): Promise<CollectiveTownState>;
  withActorLock?<T>(actorId: string, task: () => Promise<T>): Promise<T>;
}

interface PersistedDbShape {
  town: CollectiveTownState | null;
  challenges: Record<string, DailyChallenge>;
  profiles: Record<string, PlayerProfile>;
  runs: Record<string, Record<string, PlayerDailyRun>>;
}

function getIsoWeekKey(dayKey: string): string {
  const d = new Date(`${dayKey}T00:00:00.000Z`);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function rollTownStateToNewDay(
  previous: CollectiveTownState | null,
  newDayKey: string
): CollectiveTownState {
  if (!previous) {
    return createInitialCollectiveTownState(newDayKey);
  }
  if (previous.dayKey === newDayKey) {
    return previous;
  }

  const sameWeek = getIsoWeekKey(previous.dayKey) === getIsoWeekKey(newDayKey);
  // Subtle morning drift toward equilibrium so new days always stay dynamic and engaging
  const nudge = (val: number) => (val > 58 ? -1 : val < 46 ? 1 : 0);

  return {
    ...previous,
    dayKey: newDayKey,
    season: resolveSeasonFromLevel(previous.townLevel, newDayKey),
    indicators: addIndicatorDeltas(previous.indicators, {
      prosperity: nudge(previous.indicators.prosperity),
      happiness: nudge(previous.indicators.happiness),
      supplies: nudge(previous.indicators.supplies),
      sustainability: nudge(previous.indicators.sustainability),
      innovation: nudge(previous.indicators.innovation),
    }),
    weeklyProgressPoints: sameWeek ? previous.weeklyProgressPoints : 0,
    weeklyParticipants: sameWeek ? previous.weeklyParticipants : 0,
    dailyParticipants: 0,
    dailyActionCounts: {
      BUILD: 0,
      TRADE: 0,
      SAVE: 0,
      HELP: 0,
      INNOVATE: 0,
      RESTOCK: 0,
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Concurrency-safe async mutex serialized store for Node/Express host and tests.
 * Supports optional durable JSON file persistence so state survives restarts.
 */
export class FileBackedZenTownStore implements ZenTownStore {
  private readonly filePath: string | null;
  private db: PersistedDbShape;
  private mutexQueue: Promise<unknown> = Promise.resolve();
  private readonly lockContext = new AsyncLocalStorage<boolean>();

  constructor(options?: { filePath?: string | null }) {
    this.filePath =
      options?.filePath === undefined
        ? path.join(process.cwd(), '.data', 'zen-town-rise-and-shine.json')
        : options.filePath;
    this.db = this.loadFromDisk();
  }

  private runLocked<T>(task: () => Promise<T> | T): Promise<T> {
    if (this.lockContext.getStore() === true) {
      return Promise.resolve().then(() => task());
    }
    const next = this.mutexQueue.then(() => this.lockContext.run(true, () => task()));
    this.mutexQueue = next.catch(() => undefined);
    return next;
  }

  private loadFromDisk(): PersistedDbShape {
    const empty: PersistedDbShape = {
      town: null,
      challenges: {},
      profiles: {},
      runs: {},
    };
    if (!this.filePath) return empty;
    try {
      if (!fs.existsSync(this.filePath)) return empty;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedDbShape>;
      return {
        town: parsed.town ?? null,
        challenges: parsed.challenges ?? {},
        profiles: parsed.profiles ?? {},
        runs: parsed.runs ?? {},
      };
    } catch {
      return empty;
    }
  }

  private flushToDisk(): void {
    if (!this.filePath) return;
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.filePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.db, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // Non-fatal in read-only sandbox environments; in-memory state remains authoritative
    }
  }

  public async getOrCreateTownState(dayKey: string = getUtcDayKey()): Promise<CollectiveTownState> {
    return this.runLocked(() => {
      const rolled = rollTownStateToNewDay(this.db.town, dayKey);
      if (!this.db.town || this.db.town.dayKey !== rolled.dayKey) {
        this.db.town = rolled;
        this.flushToDisk();
      }
      return this.db.town;
    });
  }

  public async updateTownState(
    dayKey: string,
    updater: (current: CollectiveTownState) => Promise<CollectiveTownState> | CollectiveTownState
  ): Promise<CollectiveTownState> {
    return this.runLocked(async () => {
      const current = rollTownStateToNewDay(this.db.town, dayKey);
      const updated = await updater(current);
      this.db.town = updated;
      this.flushToDisk();
      return updated;
    });
  }

  public async resetForDailyRollover(newDayKey: string): Promise<CollectiveTownState> {
    return this.runLocked(() => {
      this.db.town = rollTownStateToNewDay(this.db.town, newDayKey);
      this.flushToDisk();
      return this.db.town;
    });
  }

  public async getChallengeFlavor(dayKey: string): Promise<DailyChallenge | null> {
    return this.runLocked(() => this.db.challenges[dayKey] ?? null);
  }

  public async saveChallengeFlavor(challenge: DailyChallenge): Promise<void> {
    await this.runLocked(() => {
      this.db.challenges[challenge.dayKey] = challenge;
      this.flushToDisk();
    });
  }

  public async getProfile(actorId: string): Promise<PlayerProfile | null> {
    return this.runLocked(() => this.db.profiles[actorId] ?? null);
  }

  public async saveProfile(profile: PlayerProfile): Promise<void> {
    await this.runLocked(() => {
      this.db.profiles[profile.actorId] = profile;
      this.flushToDisk();
    });
  }

  public async getDailyRun(dayKey: string, actorId: string): Promise<PlayerDailyRun | null> {
    return this.runLocked(() => this.db.runs[dayKey]?.[actorId] ?? null);
  }

  public async saveDailyRun(run: PlayerDailyRun): Promise<void> {
    await this.runLocked(() => {
      if (!this.db.runs[run.dayKey]) {
        this.db.runs[run.dayKey] = {};
      }
      this.db.runs[run.dayKey][run.actorId] = run;
      this.flushToDisk();
    });
  }

  public async getLeaderboards(dayKey: string): Promise<{
    daily: LeaderboardEntry[];
    allTime: LeaderboardEntry[];
    streaks: LeaderboardEntry[];
  }> {
    return this.runLocked(() => {
      const profiles = Object.values(this.db.profiles);
      const dayRuns = Object.values(this.db.runs[dayKey] ?? {}).filter(
        (r) => r.status === 'COMPLETED'
      );

      const profileByActor = new Map<string, PlayerProfile>(
        profiles.map((p) => [p.actorId, p])
      );

      const daily = sortLeaderboardEntries(
        dayRuns.map((r) => {
          const prof = profileByActor.get(r.actorId);
          return {
            username: r.username,
            score: r.contributionScore,
            cooperationScore: r.cooperationScore,
            streak: prof?.currentStreak ?? 1,
            titleRank: prof?.titleRank ?? 'Dawn Apprentice',
          };
        }),
        'score'
      ).slice(0, 15);

      const activeProfiles = profiles.filter((p) => p.daysPlayed > 0);
      const allTime = sortLeaderboardEntries(
        activeProfiles.map((p) => ({
          username: p.username,
          score: p.totalScore,
          cooperationScore: p.cooperationScore,
          streak: p.currentStreak,
          titleRank: p.titleRank,
        })),
        'score'
      ).slice(0, 15);

      const streaks = sortLeaderboardEntries(
        activeProfiles.map((p) => ({
          username: p.username,
          score: p.totalScore,
          cooperationScore: p.cooperationScore,
          streak: p.currentStreak,
          titleRank: p.titleRank,
        })),
        'streak'
      ).slice(0, 15);

      return { daily, allTime, streaks };
    });
  }
}

/**
 * Minimal structural subset of `@devvit/web/server` Redis client so this adapter
 * runs natively inside Devvit installations without requiring runtime key scans.
 */
export interface DevvitRedisLike {
  get(key: string): Promise<string | undefined>;
  set(
    key: string,
    value: string,
    options?: { nx?: boolean; xx?: boolean; expiration?: Date }
  ): Promise<string | void>;
  del(...keys: string[]): Promise<void | number>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hSet(key: string, fieldValues: Record<string, string>): Promise<number>;
  hGetAll(key: string): Promise<Record<string, string>>;
  zAdd(key: string, ...members: Array<{ member: string; score: number }>): Promise<number>;
  zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: {
      by: 'rank' | 'score' | 'lex';
      reverse?: boolean;
      limit?: { offset: number; count: number };
    }
  ): Promise<Array<{ member: string; score: number }>>;
}

export class DevvitRedisZenTownStore implements ZenTownStore {
  private readonly redis: DevvitRedisLike;
  private mutexQueue: Promise<unknown> = Promise.resolve();
  private readonly actorQueues = new Map<string, Promise<unknown>>();

  constructor(redisClient: DevvitRedisLike) {
    this.redis = redisClient;
  }

  private runSerialized<T>(task: () => Promise<T>): Promise<T> {
    const next = this.mutexQueue.then(() => task());
    this.mutexQueue = next.catch(() => undefined);
    return next;
  }

  private async acquireRedisLockAndRun<T>(
    lockKey: string,
    task: () => Promise<T>,
    options: { ttlMs?: number; maxWaitMs?: number } = {}
  ): Promise<T> {
    const ttlMs = options.ttlMs ?? 10_000;
    const maxWaitMs = options.maxWaitMs ?? 6_000;
    const token = crypto.randomBytes(12).toString('hex');
    const deadline = Date.now() + maxWaitMs;
    let acquired = false;

    while (!acquired) {
      const setResult = await this.redis.set(lockKey, token, {
        nx: true,
        expiration: new Date(Date.now() + ttlMs),
      });
      if (setResult === 'OK') {
        acquired = true;
        break;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out waiting for Redis lock ${lockKey}`);
      }
      const jitterMs = 15 + Math.floor(Math.random() * 25);
      await new Promise((resolve) => setTimeout(resolve, jitterMs));
    }

    try {
      return await task();
    } finally {
      try {
        const owner = await this.redis.get(lockKey);
        if (owner === token) {
          await this.redis.del(lockKey);
        }
      } catch {
        // Ignore cleanup failure; lease TTL bounds lock lifetime.
      }
    }
  }

  public async withActorLock<T>(actorId: string, task: () => Promise<T>): Promise<T> {
    const prev = this.actorQueues.get(actorId) ?? Promise.resolve();
    const next = prev
      .catch(() => undefined)
      .then(() => this.acquireRedisLockAndRun(`zt:lock:actor:${actorId}`, task));
    const tail = next.catch(() => undefined).finally(() => {
      if (this.actorQueues.get(actorId) === tail) {
        this.actorQueues.delete(actorId);
      }
    });
    this.actorQueues.set(actorId, tail);
    return next;
  }

  public async getOrCreateTownState(dayKey: string = getUtcDayKey()): Promise<CollectiveTownState> {
    const rawFast = await this.redis.get('zt:town');
    if (rawFast) {
      const parsedFast = JSON.parse(rawFast) as CollectiveTownState;
      if (parsedFast.dayKey === dayKey) {
        return parsedFast;
      }
    }
    return this.runSerialized(() =>
      this.acquireRedisLockAndRun('zt:lock:town', async () => {
        const raw = await this.redis.get('zt:town');
        const parsed = raw ? (JSON.parse(raw) as CollectiveTownState) : null;
        const rolled = rollTownStateToNewDay(parsed, dayKey);
        if (!parsed || parsed.dayKey !== rolled.dayKey) {
          await this.redis.set('zt:town', JSON.stringify(rolled));
        }
        return rolled;
      })
    );
  }

  public async updateTownState(
    dayKey: string,
    updater: (current: CollectiveTownState) => Promise<CollectiveTownState> | CollectiveTownState
  ): Promise<CollectiveTownState> {
    return this.runSerialized(() =>
      this.acquireRedisLockAndRun('zt:lock:town', async () => {
        const raw = await this.redis.get('zt:town');
        const parsed = raw ? (JSON.parse(raw) as CollectiveTownState) : null;
        const current = rollTownStateToNewDay(parsed, dayKey);
        const updated = await updater(current);
        await this.redis.set('zt:town', JSON.stringify(updated));
        return updated;
      })
    );
  }

  public async resetForDailyRollover(newDayKey: string): Promise<CollectiveTownState> {
    return this.runSerialized(() =>
      this.acquireRedisLockAndRun('zt:lock:town', async () => {
        const raw = await this.redis.get('zt:town');
        const parsed = raw ? (JSON.parse(raw) as CollectiveTownState) : null;
        const rolled = rollTownStateToNewDay(parsed, newDayKey);
        await this.redis.set('zt:town', JSON.stringify(rolled));
        return rolled;
      })
    );
  }

  public async getChallengeFlavor(dayKey: string): Promise<DailyChallenge | null> {
    const raw = await this.redis.get(`zt:challenge:${dayKey}`);
    return raw ? (JSON.parse(raw) as DailyChallenge) : null;
  }

  public async saveChallengeFlavor(challenge: DailyChallenge): Promise<void> {
    await this.redis.set(`zt:challenge:${challenge.dayKey}`, JSON.stringify(challenge));
  }

  public async getProfile(actorId: string): Promise<PlayerProfile | null> {
    const raw = await this.redis.hGet('zt:profiles', actorId);
    return raw ? (JSON.parse(raw) as PlayerProfile) : null;
  }

  public async saveProfile(profile: PlayerProfile): Promise<void> {
    await this.redis.hSet('zt:profiles', {
      [profile.actorId]: JSON.stringify(profile),
    });
    if (profile.daysPlayed > 0) {
      await this.redis.zAdd('zt:lb:alltime', {
        member: profile.actorId,
        score: profile.totalScore,
      });
      await this.redis.zAdd('zt:lb:streaks', {
        member: profile.actorId,
        score: profile.currentStreak,
      });
    }
  }

  public async getDailyRun(dayKey: string, actorId: string): Promise<PlayerDailyRun | null> {
    const raw = await this.redis.hGet(`zt:runs:${dayKey}`, actorId);
    return raw ? (JSON.parse(raw) as PlayerDailyRun) : null;
  }

  public async saveDailyRun(run: PlayerDailyRun): Promise<void> {
    await this.redis.hSet(`zt:runs:${run.dayKey}`, {
      [run.actorId]: JSON.stringify(run),
    });
    if (run.status === 'COMPLETED') {
      await this.redis.zAdd(`zt:lb:daily:${run.dayKey}`, {
        member: run.actorId,
        score: run.contributionScore,
      });
    }
  }

  public async getLeaderboards(dayKey: string): Promise<{
    daily: LeaderboardEntry[];
    allTime: LeaderboardEntry[];
    streaks: LeaderboardEntry[];
  }> {
    const [rawProfiles, rawRuns] = await Promise.all([
      this.redis.hGetAll('zt:profiles'),
      this.redis.hGetAll(`zt:runs:${dayKey}`),
    ]);

    const profiles = Object.values(rawProfiles).map((v) => JSON.parse(v) as PlayerProfile);
    const profileMap = new Map(profiles.map((p) => [p.actorId, p]));

    const runs = Object.values(rawRuns)
      .map((v) => JSON.parse(v) as PlayerDailyRun)
      .filter((r) => r.status === 'COMPLETED');

    const daily = sortLeaderboardEntries(
      runs.map((r) => {
        const prof = profileMap.get(r.actorId);
        return {
          username: r.username,
          score: r.contributionScore,
          cooperationScore: r.cooperationScore,
          streak: prof?.currentStreak ?? 1,
          titleRank: prof?.titleRank ?? 'Dawn Apprentice',
        };
      }),
      'score'
    ).slice(0, 15);

    const activeProfiles = profiles.filter((p) => p.daysPlayed > 0);
    const allTime = sortLeaderboardEntries(
      activeProfiles.map((p) => ({
        username: p.username,
        score: p.totalScore,
        cooperationScore: p.cooperationScore,
        streak: p.currentStreak,
        titleRank: p.titleRank,
      })),
      'score'
    ).slice(0, 15);

    const streaks = sortLeaderboardEntries(
      activeProfiles.map((p) => ({
        username: p.username,
        score: p.totalScore,
        cooperationScore: p.cooperationScore,
        streak: p.currentStreak,
        titleRank: p.titleRank,
      })),
      'streak'
    ).slice(0, 15);

    return { daily, allTime, streaks };
  }
}
