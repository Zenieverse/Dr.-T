import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import express from 'express';
import {
  ACTION_CATALOG,
  GameRuleError,
  applyPlayerAction,
  buildRedditShareMarkdown,
  createInitialCollectiveTownState,
  createInitialDailyRun,
  createInitialPlayerProfile,
  finalizePlayerDay,
  generateDailyChallenge,
  sortLeaderboardEntries,
} from '../engine/gameEngine';
import { GameSnapshotResponse } from '../engine/types';
import { calculateTownInvoiceCashflow, roundZenMoney } from '../engine/microbizBridge';
import { calculateInvoiceTotals } from '../../../src/services/payflowMath';
import {
  DevvitRedisLike,
  DevvitRedisZenTownStore,
  FileBackedZenTownStore,
  rollTownStateToNewDay,
} from '../server/storage';
import { registerZenTownRoutes } from '../server/expressRouter';
import { createDevvitZenTownApp } from '../server/devvitEntry';
import { generateStrategicHint } from '../server/aiService';

class InMemoryDevvitRedis implements DevvitRedisLike {
  private kv = new Map<string, string>();
  private kvExpiresAt = new Map<string, number>();
  private hashes = new Map<string, Map<string, string>>();
  private zsets = new Map<string, Map<string, number>>();
  private readonly yieldDelayMs: number;

  constructor(options?: { yieldDelayMs?: number }) {
    this.yieldDelayMs = options?.yieldDelayMs ?? 0;
  }

  private async maybeYield(): Promise<void> {
    if (this.yieldDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.yieldDelayMs));
    }
  }

  private purgeIfExpired(key: string): void {
    const exp = this.kvExpiresAt.get(key);
    if (exp !== undefined && Date.now() >= exp) {
      this.kv.delete(key);
      this.kvExpiresAt.delete(key);
    }
  }

  async get(key: string): Promise<string | undefined> {
    await this.maybeYield();
    this.purgeIfExpired(key);
    return this.kv.get(key);
  }
  async set(
    key: string,
    value: string,
    options?: { nx?: boolean; xx?: boolean; expiration?: Date }
  ): Promise<string> {
    await this.maybeYield();
    this.purgeIfExpired(key);
    if (options?.nx && this.kv.has(key)) {
      return '';
    }
    if (options?.xx && !this.kv.has(key)) {
      return '';
    }
    this.kv.set(key, value);
    if (options?.expiration) {
      this.kvExpiresAt.set(key, options.expiration.getTime());
    } else {
      this.kvExpiresAt.delete(key);
    }
    return 'OK';
  }
  async del(...keys: string[]): Promise<void> {
    await this.maybeYield();
    for (const key of keys) {
      this.kv.delete(key);
      this.kvExpiresAt.delete(key);
      this.hashes.delete(key);
      this.zsets.delete(key);
    }
  }
  async hGet(key: string, field: string): Promise<string | undefined> {
    await this.maybeYield();
    return this.hashes.get(key)?.get(field);
  }
  async hSet(key: string, fieldValues: Record<string, string>): Promise<number> {
    await this.maybeYield();
    let map = this.hashes.get(key);
    if (!map) {
      map = new Map<string, string>();
      this.hashes.set(key, map);
    }
    let added = 0;
    for (const [f, v] of Object.entries(fieldValues)) {
      if (!map.has(f)) added += 1;
      map.set(f, v);
    }
    return added;
  }
  async hGetAll(key: string): Promise<Record<string, string>> {
    await this.maybeYield();
    const map = this.hashes.get(key);
    if (!map) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of map.entries()) out[k] = v;
    return out;
  }
  async zAdd(key: string, ...members: Array<{ member: string; score: number }>): Promise<number> {
    await this.maybeYield();
    let z = this.zsets.get(key);
    if (!z) {
      z = new Map<string, number>();
      this.zsets.set(key, z);
    }
    let added = 0;
    for (const item of members) {
      if (!z.has(item.member)) added += 1;
      z.set(item.member, item.score);
    }
    return added;
  }
  async zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: {
      by: 'rank' | 'score' | 'lex';
      reverse?: boolean;
      limit?: { offset: number; count: number };
    }
  ): Promise<Array<{ member: string; score: number }>> {
    await this.maybeYield();
    const z = this.zsets.get(key);
    if (!z) return [];
    const list = Array.from(z.entries()).map(([member, score]) => ({ member, score }));
    list.sort((a, b) => (options?.reverse ? b.score - a.score : a.score - b.score));
    const startIdx = typeof start === 'number' ? start : 0;
    const stopNum = typeof stop === 'number' ? stop : list.length - 1;
    const endIdx = stopNum < 0 ? list.length + 1 + stopNum : stopNum + 1;
    const sliced = list.slice(startIdx, endIdx);
    if (options?.limit) {
      return sliced.slice(options.limit.offset, options.limit.offset + options.limit.count);
    }
    return sliced;
  }
}

async function closeTestServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
    server.closeAllConnections?.();
  });
}

async function runTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`  PASS: ${name}`);
  };

  console.log('Running Zen Town: Rise and Shine Test Suite...');

  // 1. Daily challenge determinism & synthetic data hygiene
  await check('Daily challenge is deterministic per UTC day and varies across days', () => {
    const dayA1 = generateDailyChallenge('2026-11-15');
    const dayA2 = generateDailyChallenge('2026-11-15');
    const dayB = generateDailyChallenge('2026-11-16');

    assert.equal(dayA1.seed, dayA2.seed);
    assert.equal(dayA1.title, dayA2.title);
    assert.deepEqual(dayA1.events, dayA2.events);
    assert.deepEqual(dayA1.invoiceScenario, dayA2.invoiceScenario);
    assert.notEqual(dayA1.seed, dayB.seed);

    const tones = new Set(dayA1.events.map((e) => e.tone));
    assert.equal(tones.size, 3);
    assert.ok(tones.has('positive') && tones.has('neutral') && tones.has('challenging'));
  });

  // 2. MicroBiz PayFlow math parity & float safety
  await check('MicroBiz ledger arithmetic matches PayFlow math with zero float drift', () => {
    assert.equal(roundZenMoney(0.1 + 0.2), 0.3);

    const sampleItems = [
      { label: 'Flour Sacks', quantity: 3, unitCost: 4.15 },
      { label: 'Berry Crates', quantity: 2, unitCost: 5.33 },
    ];
    const ztMath = calculateTownInvoiceCashflow(sampleItems, 12, 7.5);
    const pfMath = calculateInvoiceTotals(
      sampleItems.map((i) => ({ quantity: i.quantity, unitPrice: i.unitCost })),
      12,
      7.5,
      'USD'
    );
    assert.equal(ztMath.subtotal, pfMath.subtotal);
    assert.equal(ztMath.discountAmount, pfMath.discountAmount);
    assert.equal(ztMath.taxAmount, pfMath.taxAmount);
    assert.equal(ztMath.total, pfMath.total);
  });

  // 3. Action rules, AP/cash/supply validation & synergies
  await check('Action rules enforce AP, cash, supplies and apply deterministic synergies', () => {
    const challenge = generateDailyChallenge('2026-11-18');
    const town = createInitialCollectiveTownState('2026-11-18');
    let run = createInitialDailyRun(challenge, town, 'zt_tester', 'Tester');

    // Spend all 4 AP (RESTOCK 1 + TRADE 1 + HELP 1 + SAVE 1 = 4 AP)
    run = applyPlayerAction({ challenge, run, actionId: 'RESTOCK' });
    run = applyPlayerAction({ challenge, run, actionId: 'TRADE' });
    const tradeRec = run.actions[run.actions.length - 1];
    assert.equal(tradeRec.synergyBonusApplied, true);

    run = applyPlayerAction({ challenge, run, actionId: 'HELP' });
    run = applyPlayerAction({ challenge, run, actionId: 'SAVE' });
    assert.equal(run.remainingAp, 0);

    assert.throws(
      () => applyPlayerAction({ challenge, run, actionId: 'SAVE' }),
      (err: unknown) => err instanceof GameRuleError && err.code === 'INSUFFICIENT_ACTION_POINTS'
    );

    // Cash shortage check
    const brokeRun = {
      ...createInitialDailyRun(challenge, town, 'zt_broke', 'Broke'),
      playerCash: 5,
    };
    assert.throws(
      () => applyPlayerAction({ challenge, run: brokeRun, actionId: 'BUILD' }),
      (err: unknown) => err instanceof GameRuleError && err.code === 'INSUFFICIENT_CASH'
    );

    // Supply shortage check
    const emptySuppliesRun = {
      ...createInitialDailyRun(challenge, town, 'zt_empty', 'Empty'),
      playerSupplies: 1,
    };
    assert.throws(
      () => applyPlayerAction({ challenge, run: emptySuppliesRun, actionId: 'TRADE' }),
      (err: unknown) => err instanceof GameRuleError && err.code === 'INSUFFICIENT_SUPPLIES'
    );
  });

  await check('All six actions keep indicators bounded, including at the indicator caps', () => {
    const challenge = generateDailyChallenge('2026-11-19');
    const town = createInitialCollectiveTownState('2026-11-19');
    const indicatorKeys: Array<keyof ReturnType<typeof createInitialDailyRun>['localIndicators']> = [
      'prosperity',
      'happiness',
      'supplies',
      'sustainability',
      'innovation',
    ];

    for (const definition of ACTION_CATALOG) {
      const run = {
        ...createInitialDailyRun(challenge, town, 'zt_action_tester', 'ActionTester'),
        playerCash: 100,
        playerSupplies: 20,
      };
      const actionChallenge = {
        ...challenge,
        favoredAction: definition.id === 'HELP' ? 'SAVE' as const : 'HELP' as const,
      };
      const updated = applyPlayerAction({
        challenge: actionChallenge,
        run,
        actionId: definition.id,
      });

      assert.equal(updated.actions.length, 1);
      assert.equal(updated.actions[0].actionId, definition.id);
      assert.deepEqual(updated.actions[0].deltasApplied, definition.deltas);
      assert.equal(updated.remainingAp, run.remainingAp - definition.apCost);
      assert.equal(updated.playerCash, run.playerCash + definition.cashDelta);
      assert.equal(updated.playerSupplies, run.playerSupplies + definition.supplyUnitsDelta);
      for (const key of indicatorKeys) {
        assert.ok(updated.localIndicators[key] >= 0 && updated.localIndicators[key] <= 100);
      }
    }

    const cappedRun = {
      ...createInitialDailyRun(challenge, town, 'zt_cap_tester', 'CapTester'),
      playerCash: 100,
      playerSupplies: 20,
      localIndicators: {
        prosperity: 99,
        happiness: 99,
        supplies: 1,
        sustainability: 99,
        innovation: 99,
      },
    };
    const capped = applyPlayerAction({
      challenge: { ...challenge, favoredAction: 'HELP' },
      run: cappedRun,
      actionId: 'BUILD',
    });
    assert.deepEqual(capped.localIndicators, {
      prosperity: 100,
      happiness: 100,
      supplies: 0,
      sustainability: 100,
      innovation: 100,
    });
  });

  await check('A low-cash, empty-stock run can recover with SAVE, RESTOCK, and TRADE', () => {
    const challenge = generateDailyChallenge('2026-11-19');
    const town = createInitialCollectiveTownState('2026-11-19');
    let run = {
      ...createInitialDailyRun(challenge, town, 'zt_recovery_tester', 'RecoveryTester'),
      playerCash: 5,
      playerSupplies: 0,
    };

    run = applyPlayerAction({ challenge, run, actionId: 'SAVE' });
    run = applyPlayerAction({ challenge, run, actionId: 'RESTOCK' });
    run = applyPlayerAction({ challenge, run, actionId: 'TRADE' });
    assert.equal(run.playerCash, 21);
    assert.equal(run.playerSupplies, 3);
    assert.equal(run.remainingAp, 1);
    assert.deepEqual(
      run.actions.map((action) => action.actionId),
      ['SAVE', 'RESTOCK', 'TRADE']
    );
  });

  await check('Engine enforces valid/invalid building targets, exact building XP leveling, and both objective success and failure', () => {
    const challenge = generateDailyChallenge('2026-11-19');
    const town = createInitialCollectiveTownState('2026-11-19');

    // Invalid building ID and mismatched action on engine
    const baseRun = createInitialDailyRun(challenge, town, 'zt_bldg', 'BldgTester');
    assert.throws(
      () =>
        applyPlayerAction({
          challenge,
          run: baseRun,
          actionId: 'INNOVATE',
          buildingId: 'unknown_bldg' as unknown as 'workshop',
        }),
      (err: unknown) => err instanceof GameRuleError && err.code === 'INVALID_BUILDING_ID'
    );
    assert.throws(
      () =>
        applyPlayerAction({
          challenge,
          run: baseRun,
          actionId: 'SAVE',
          buildingId: 'bakery',
        }),
      (err: unknown) => err instanceof GameRuleError && err.code === 'INVALID_BUILDING_ACTION'
    );

    // Objective failure when target metric stays below threshold
    const lowTown = {
      ...town,
      buildings: town.buildings.map((b) => (b.id === 'workshop' ? { ...b, xp: 80 } : b)),
    };
    const shortProfile = createInitialPlayerProfile('zt_short', 'ShortPlayer', false);
    let shortRun = {
      ...createInitialDailyRun(challenge, lowTown, shortProfile.actorId, shortProfile.username),
      localIndicators: {
        ...createInitialDailyRun(challenge, lowTown, shortProfile.actorId, shortProfile.username)
          .localIndicators,
        [challenge.targetMetric]: Math.max(0, challenge.targetThreshold - 20),
      },
    };
    shortRun = applyPlayerAction({
      challenge,
      run: shortRun,
      actionId: 'INNOVATE',
      buildingId: 'workshop',
    });
    const failedOutcome = finalizePlayerDay({
      challenge,
      run: shortRun,
      profile: shortProfile,
      town: lowTown,
    });
    assert.equal(failedOutcome.completedRun.objectiveMet, false);
    assert.ok(failedOutcome.completedRun.outcomeHeadline?.includes('Steady Community Progress'));
    assert.ok(failedOutcome.completedRun.ledgerReport !== null);

    // Touched building gains +25 XP (80 -> 105, leveling from 1 -> 2), untouched gains +5 XP
    const workshopAfter = failedOutcome.updatedTown.buildings.find((b) => b.id === 'workshop');
    const marketAfter = failedOutcome.updatedTown.buildings.find((b) => b.id === 'market');
    assert.equal(workshopAfter?.xp, 105);
    assert.equal(workshopAfter?.level, 2);
    assert.equal(marketAfter?.xp, 5);
    assert.equal(marketAfter?.level, 1);

    // Objective success when target metric reaches/exceeds threshold
    const winProfile = createInitialPlayerProfile('zt_win', 'WinPlayer', false);
    let winRun = {
      ...createInitialDailyRun(challenge, town, winProfile.actorId, winProfile.username),
      localIndicators: {
        ...createInitialDailyRun(challenge, town, winProfile.actorId, winProfile.username)
          .localIndicators,
        [challenge.targetMetric]: challenge.targetThreshold,
      },
    };
    winRun = applyPlayerAction({ challenge, run: winRun, actionId: 'SAVE' });
    const metOutcome = finalizePlayerDay({
      challenge,
      run: winRun,
      profile: winProfile,
      town,
    });
    assert.equal(metOutcome.completedRun.objectiveMet, true);
    assert.ok(metOutcome.completedRun.outcomeHeadline?.includes('Morning Objective Achieved!'));
    assert.ok(metOutcome.updatedProfile.unlockedAchievements.includes('objective_champ'));
  });

  // 6. Concurrency & Duplicate submission protection
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-town-test-'));
  const tmpDbPath = path.join(tmpDir, 'store.json');
  try {
    await check('20 concurrent players update collective town safely without lost increments', async () => {
      const store = new FileBackedZenTownStore({ filePath: tmpDbPath });
      const dayKey = '2026-11-20';
      const challenge = generateDailyChallenge(dayKey);
      await store.getOrCreateTownState(dayKey);

      await Promise.all(
        Array.from({ length: 20 }, async (_, idx) => {
          const actorId = `zt_p_${idx}`;
          const username = `Neighbor_${String(idx).padStart(2, '0')}`;
          const profile = createInitialPlayerProfile(actorId, username, false);
          await store.saveProfile(profile);

          await store.updateTownState(dayKey, async (latestTown) => {
            let run = createInitialDailyRun(challenge, latestTown, actorId, username);
            run = applyPlayerAction({ challenge, run, actionId: 'RESTOCK' });
            run = applyPlayerAction({ challenge, run, actionId: 'TRADE' });
            run = applyPlayerAction({ challenge, run, actionId: 'HELP' });
            const finalized = finalizePlayerDay({
              challenge,
              run,
              profile,
              town: latestTown,
            });
            await store.saveDailyRun(finalized.completedRun);
            await store.saveProfile(finalized.updatedProfile);
            return finalized.updatedTown;
          });
        })
      );

      const finalTown = await store.getOrCreateTownState(dayKey);
      assert.equal(finalTown.dailyParticipants, 20);
      assert.ok(finalTown.weeklyProgressPoints > 0);
      assert.ok(finalTown.townLevel >= 2);
      const boards = await store.getLeaderboards(dayKey);
      assert.equal(boards.daily.length, 15); // capped at top 15
    });

    // 5. Persistence across store reload
    await check('Persisted town, profiles, streaks and leaderboards survive store reload', async () => {
      const reloaded = new FileBackedZenTownStore({ filePath: tmpDbPath });
      const town = await reloaded.getOrCreateTownState('2026-11-20');
      assert.equal(town.dailyParticipants, 20);
      const p0 = await reloaded.getProfile('zt_p_0');
      assert.ok(p0);
      assert.equal(p0.daysPlayed, 1);
      assert.equal(p0.currentStreak, 1);
      assert.ok(p0.unlockedAchievements.includes('first_sunrise'));
    });

    // 6. Rollover, streaks & achievements
    await check('Consecutive daily play increments streak, skipped day resets, Monday resets weekly points', () => {
      const day1 = '2026-11-21'; // Saturday
      const day2 = '2026-11-22'; // Sunday (consecutive)
      const day4 = '2026-11-24'; // Tuesday next ISO week (skipped Monday)

      const ch1 = generateDailyChallenge(day1);
      const ch2 = generateDailyChallenge(day2);
      const ch4 = generateDailyChallenge(day4);

      const town1 = createInitialCollectiveTownState(day1);
      let prof = createInitialPlayerProfile('zt_streak', 'StreakPlayer', true);

      let run1 = createInitialDailyRun(ch1, town1, prof.actorId, prof.username);
      run1 = applyPlayerAction({ challenge: ch1, run: run1, actionId: 'INNOVATE' });
      run1 = applyPlayerAction({ challenge: ch1, run: run1, actionId: 'HELP' });
      run1 = applyPlayerAction({ challenge: ch1, run: run1, actionId: 'TRADE' });
      const res1 = finalizePlayerDay({ challenge: ch1, run: run1, profile: prof, town: town1 });
      prof = res1.updatedProfile;
      assert.equal(prof.currentStreak, 1);
      assert.ok(prof.unlockedAchievements.includes('neighborhood_ally'));
      assert.ok(prof.unlockedAchievements.includes('green_horizon'));

      // Duplicate submission rejected
      assert.throws(
        () => finalizePlayerDay({ challenge: ch1, run: res1.completedRun, profile: prof, town: res1.updatedTown }),
        (err: unknown) => err instanceof GameRuleError && err.code === 'ALREADY_SUBMITTED_TODAY'
      );

      // Consecutive day 2
      const town2 = rollTownStateToNewDay(res1.updatedTown, day2);
      assert.equal(town2.dailyParticipants, 0);
      assert.equal(town2.weeklyProgressPoints, res1.updatedTown.weeklyProgressPoints); // same week

      let run2 = createInitialDailyRun(ch2, town2, prof.actorId, prof.username);
      run2 = applyPlayerAction({ challenge: ch2, run: run2, actionId: 'SAVE' });
      const res2 = finalizePlayerDay({ challenge: ch2, run: run2, profile: prof, town: town2 });
      prof = res2.updatedProfile;
      assert.equal(prof.currentStreak, 2);

      // New week + skipped day resets weeklyProgressPoints and streak to 1
      const town4 = rollTownStateToNewDay(res2.updatedTown, day4);
      assert.equal(town4.weeklyProgressPoints, 0);
      assert.equal(town4.townLevel, res2.updatedTown.townLevel);

      let run4 = createInitialDailyRun(ch4, town4, prof.actorId, prof.username);
      run4 = applyPlayerAction({ challenge: ch4, run: run4, actionId: 'SAVE' });
      const res4 = finalizePlayerDay({ challenge: ch4, run: run4, profile: prof, town: town4 });
      assert.equal(res4.updatedProfile.currentStreak, 1);
      assert.equal(res4.updatedProfile.bestStreak, 2);

      const md = buildRedditShareMarkdown(ch4, res4.completedRun, res4.updatedTown, 1);
      assert.ok(md.includes('Zen Town: Rise and Shine'));
      assert.ok(md.includes(day4));

      const sorted = sortLeaderboardEntries(
        [
          { username: 'B', score: 100, cooperationScore: 40, streak: 1, titleRank: 'Dawn Apprentice' },
          { username: 'A', score: 250, cooperationScore: 90, streak: 4, titleRank: 'Trusted Neighborhood Steward' },
        ],
        'score'
      );
      assert.equal(sorted[0].username, 'A');
      assert.equal(sorted[0].rank, 1);
    });

    // 7. Express HTTP API + Devvit Entry Integration
    await check('Express HTTP endpoints enforce auth, action rules, deterministic completion & hint fallback', async () => {
      const httpApp = express();
      httpApp.use(express.json());
      const memStore = new FileBackedZenTownStore({ filePath: null });
      registerZenTownRoutes(httpApp, () => null, {
        store: memStore,
        dayKeyProvider: () => '2026-11-25',
      });

      const server = http.createServer(httpApp);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const addr = server.address();
      assert.ok(addr && typeof addr === 'object');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      try {
        const unauthRes = await fetch(`${baseUrl}/api/zen-town/state`);
        assert.equal(unauthRes.status, 401);
        const unauthStateBody = await unauthRes.json();
        assert.equal(unauthStateBody.error, 'UNAUTHENTICATED_SESSION');
        assert.ok(unauthStateBody.message.includes('POST /api/zen-town/auth/session'));

        for (const [route, payload] of [
          ['/api/zen-town/complete', {}],
          ['/api/zen-town/hint', {}],
          ['/api/zen-town/share-reddit', { confirmedByPlayer: true }],
        ] as const) {
          const r = await fetch(`${baseUrl}${route}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          assert.equal(r.status, 401);
          const body = await r.json();
          assert.equal(body.error, 'UNAUTHENTICATED_SESSION');
          assert.ok(body.message.includes('POST /api/zen-town/auth/session'));
        }

        const authRes = await fetch(`${baseUrl}/api/zen-town/auth/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'SunnyPlayer' }),
        });
        assert.equal(authRes.status, 201);
        const { token } = (await authRes.json()) as { token: string };
        assert.ok(token.startsWith('zt1.'));

        const stateRes = await fetch(`${baseUrl}/api/zen-town/state`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(stateRes.status, 200);
        const snap = await stateRes.json();
        assert.equal(snap.todayKey, '2026-11-25');
        assert.equal(snap.actionCatalog.length, ACTION_CATALOG.length);

        const hintRes = await fetch(`${baseUrl}/api/zen-town/hint`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({}),
        });
        assert.equal(hintRes.status, 200);
        const hintBody = await hintRes.json();
        assert.equal(hintBody.source, 'deterministic_fallback');

        const invalidActRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ actionId: 'NOT_AN_ACTION' }),
        });
        assert.equal(invalidActRes.status, 400);
        assert.equal((await invalidActRes.json()).error, 'INVALID_ACTION_ID');

        const actRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ actionId: 'BUILD' }),
        });
        assert.equal(actRes.status, 200);
        const actionBody = await actRes.json();
        assert.equal(actionBody.dailyRun.actions.length, 1);
        assert.equal(actionBody.dailyRun.actions[0].actionId, 'BUILD');
        assert.ok(
          actionBody.dailyRun.localIndicators.prosperity > snap.dailyRun.localIndicators.prosperity
        );

        const reloadedStateRes = await fetch(`${baseUrl}/api/zen-town/state`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(reloadedStateRes.status, 200);
        const reloadedState = await reloadedStateRes.json();
        assert.equal(reloadedState.dailyRun.actions.length, 1);
        assert.equal(reloadedState.dailyRun.remainingAp, actionBody.dailyRun.remainingAp);
        assert.deepEqual(reloadedState.dailyRun, actionBody.dailyRun);

        await check(
          'Standalone guest mode applies all six actions through the server and starts a new guest run',
          async () => {
            const demoActorIds = new Set<string>();

            for (const definition of ACTION_CATALOG) {
              const demoAuthRes = await fetch(`${baseUrl}/api/zen-town/auth/session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: `Demo${definition.id}` }),
              });
              assert.equal(demoAuthRes.status, 201);
              const demoAuth = (await demoAuthRes.json()) as {
                token: string;
                actor: { actorId: string };
              };
              demoActorIds.add(demoAuth.actor.actorId);

              const beforeRes = await fetch(`${baseUrl}/api/zen-town/state`, {
                headers: { Authorization: `Bearer ${demoAuth.token}` },
              });
              assert.equal(beforeRes.status, 200);
              const before = (await beforeRes.json()) as GameSnapshotResponse;

              const demoActionRes = await fetch(`${baseUrl}/api/zen-town/action`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${demoAuth.token}`,
                },
                body: JSON.stringify({ actionId: definition.id }),
              });
              assert.equal(demoActionRes.status, 200, `${definition.id} should be playable`);
              const actionResponse = (await demoActionRes.json()) as {
                dailyRun: GameSnapshotResponse['dailyRun'];
              };
              assert.equal(actionResponse.dailyRun.actions[0].actionId, definition.id);
              assert.notDeepEqual(actionResponse.dailyRun.localIndicators, before.dailyRun.localIndicators);

              const afterRes = await fetch(`${baseUrl}/api/zen-town/state`, {
                headers: { Authorization: `Bearer ${demoAuth.token}` },
              });
              assert.equal(afterRes.status, 200);
              const after = (await afterRes.json()) as GameSnapshotResponse;
              assert.deepEqual(after.dailyRun, actionResponse.dailyRun);
            }

            assert.equal(demoActorIds.size, ACTION_CATALOG.length);

            const replayRes = await fetch(`${baseUrl}/api/zen-town/auth/session`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({}),
            });
            assert.equal(replayRes.status, 201);
            const replay = (await replayRes.json()) as {
              token: string;
              actor: { actorId: string };
            };
            assert.ok(!demoActorIds.has(replay.actor.actorId));

            const replayStateRes = await fetch(`${baseUrl}/api/zen-town/state`, {
              headers: { Authorization: `Bearer ${replay.token}` },
            });
            assert.equal(replayStateRes.status, 200);
            const replayState = (await replayStateRes.json()) as GameSnapshotResponse;
            assert.equal(replayState.dailyRun.actions.length, 0);
            assert.equal(replayState.dailyRun.status, 'IN_PROGRESS');
          }
        );

        await check(
          'All seven building targets accept their matching action and earn +25 XP on completion',
          async () => {
            const { createInitialBuildings } = await import('../engine/gameEngine');
            const initialBuildings = createInitialBuildings();
            assert.equal(initialBuildings.length, 7);

            for (const bldg of initialBuildings) {
              const bAuthRes = await fetch(`${baseUrl}/api/zen-town/auth/session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: `Bldg_${bldg.id}` }),
              });
              assert.equal(bAuthRes.status, 201);
              const { token: bToken } = (await bAuthRes.json()) as { token: string };

              const beforeSnapRes = await fetch(`${baseUrl}/api/zen-town/state`, {
                headers: { Authorization: `Bearer ${bToken}` },
              });
              assert.equal(beforeSnapRes.status, 200);
              const beforeSnap = (await beforeSnapRes.json()) as GameSnapshotResponse;
              const prevXp = beforeSnap.town.buildings.find((b) => b.id === bldg.id)?.xp ?? 0;

              const actBRes = await fetch(`${baseUrl}/api/zen-town/action`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${bToken}`,
                },
                body: JSON.stringify({ actionId: bldg.bonusAction, buildingId: bldg.id }),
              });
              assert.equal(actBRes.status, 200, `${bldg.id} with ${bldg.bonusAction} should succeed`);
              const actBBody = (await actBRes.json()) as {
                dailyRun: GameSnapshotResponse['dailyRun'];
              };
              assert.equal(actBBody.dailyRun.actions[0].targetBuilding, bldg.id);

              const compBRes = await fetch(`${baseUrl}/api/zen-town/complete`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${bToken}`,
                },
                body: JSON.stringify({}),
              });
              assert.equal(compBRes.status, 200);
              const compBBody = (await compBRes.json()) as {
                town: GameSnapshotResponse['town'];
              };
              const afterXp = compBBody.town.buildings.find((b) => b.id === bldg.id)?.xp ?? 0;
              assert.equal(afterXp, prevXp + 25, `${bldg.id} must gain +25 XP`);
            }
          }
        );

        const badBuildingRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ actionId: 'INNOVATE', buildingId: 'unknown_bldg' }),
        });
        assert.equal(badBuildingRes.status, 400);
        assert.equal((await badBuildingRes.json()).error, 'INVALID_BUILDING_ID');

        const mismatchBuildingRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ actionId: 'SAVE', buildingId: 'bakery' }),
        });
        assert.equal(mismatchBuildingRes.status, 400);
        assert.equal((await mismatchBuildingRes.json()).error, 'INVALID_BUILDING_ACTION');

        const workshopRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ actionId: 'INNOVATE', buildingId: 'workshop' }),
        });
        assert.equal(workshopRes.status, 200);
        const workshopBody = await workshopRes.json();
        assert.equal(workshopBody.dailyRun.actions.length, 2);
        assert.equal(workshopBody.dailyRun.actions[1].targetBuilding, 'workshop');

        const completeRes = await fetch(`${baseUrl}/api/zen-town/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({}),
        });
        assert.equal(completeRes.status, 200);
        const completeBody = await completeRes.json();
        assert.equal(completeBody.dailyRun.status, 'COMPLETED');
        assert.ok(completeBody.dailyRun.ledgerReport);
        assert.equal(completeBody.dailyRun.remainingAp, 0);
        const workshopState = completeBody.town.buildings.find(
          (b: { id: string; xp: number }) => b.id === 'workshop'
        );
        const plazaState = completeBody.town.buildings.find(
          (b: { id: string; xp: number }) => b.id === 'plaza'
        );
        const gardenState = completeBody.town.buildings.find(
          (b: { id: string; xp: number }) => b.id === 'garden'
        );
        assert.ok(workshopState && workshopState.xp >= 25);
        assert.ok(plazaState && plazaState.xp >= 25);
        assert.ok(gardenState && gardenState.xp >= 5);

        // Post-completion actions are rejected and do not alter state
        const postCompleteActionRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ actionId: 'SAVE' }),
        });
        assert.equal(postCompleteActionRes.status, 409);
        assert.equal((await postCompleteActionRes.json()).error, 'ALREADY_SUBMITTED_TODAY');

        // Duplicate completion rejected
        const dupRes = await fetch(`${baseUrl}/api/zen-town/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({}),
        });
        assert.equal(dupRes.status, 409);

        // Reloading /state preserves COMPLETED status, spent AP (0), and avoids duplicate town/profile rewards
        const postCompleteReloadRes = await fetch(`${baseUrl}/api/zen-town/state`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(postCompleteReloadRes.status, 200);
        const postCompleteReload = (await postCompleteReloadRes.json()) as GameSnapshotResponse;
        assert.equal(postCompleteReload.dailyRun.status, 'COMPLETED');
        assert.equal(postCompleteReload.dailyRun.remainingAp, 0);
        assert.equal(
          postCompleteReload.dailyRun.contributionScore,
          completeBody.dailyRun.contributionScore
        );
        assert.equal(postCompleteReload.player.totalScore, completeBody.player.totalScore);
        assert.equal(postCompleteReload.town.totalTownXp, completeBody.town.totalTownXp);
        assert.equal(
          postCompleteReload.town.dailyParticipants,
          completeBody.town.dailyParticipants
        );
        assert.ok(
          postCompleteReload.leaderboards.daily.some((entry) => entry.username === 'SunnyPlayer')
        );

        const unconfirmedShare = await fetch(`${baseUrl}/api/zen-town/share-reddit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ confirmedByPlayer: false }),
        });
        assert.equal(unconfirmedShare.status, 403);

        const crossOriginHostRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            Origin: 'https://zen-town.devvit.net',
          },
          body: JSON.stringify({ actionId: 'SAVE' }),
        });
        assert.equal(crossOriginHostRes.status, 403);
      } finally {
        await closeTestServer(server);
      }
    });

    // 8. Devvit Interactive Post, Redis, Scheduler & Comment Sharing
    await check('Devvit app wires Reddit identity, Redis persistence, scheduler daily reset & one-time share lock', async () => {
      const redis = new InMemoryDevvitRedis();
      const createdPosts: string[] = [];
      const submittedComments: Array<{ id: string; text: string }> = [];

      const { app: devvitApp } = createDevvitZenTownApp({
        redis,
        dayKeyProvider: () => '2026-11-26',
        context: {
          postId: 't3_demo123',
          subredditName: 'ZenTownPlaytest',
          userId: 't2_reddit99',
        },
        reddit: {
          async getCurrentUsername() {
            return 'u_ZenieBaker';
          },
          async submitComment({ id, text }) {
            submittedComments.push({ id, text });
            return { id: `t1_comment_${submittedComments.length}` };
          },
          async submitCustomPost({ title }) {
            createdPosts.push(title);
            return { id: `t3_post_${createdPosts.length}` };
          },
        },
      });

      const server = http.createServer(devvitApp);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const addr = server.address();
      assert.ok(addr && typeof addr === 'object');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      try {
        const healthRes = await fetch(`${baseUrl}/api/zen-town/health`);
        assert.equal(healthRes.status, 200);
        const healthBody = await healthRes.json();
        assert.equal(healthBody.ok, true);
        assert.equal(healthBody.platform, 'reddit_devvit');

        const stateRes = await fetch(`${baseUrl}/api/zen-town/state`);
        assert.equal(stateRes.status, 200);
        const snap = await stateRes.json();
        assert.equal(snap.platform, 'reddit_devvit');
        assert.equal(snap.player.username, 'u_ZenieBaker');
        assert.equal(snap.player.isRedditUser, true);

        const devvitOriginAct = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://zen-town.devvit.net',
          },
          body: JSON.stringify({ actionId: 'SAVE' }),
        });
        assert.equal(devvitOriginAct.status, 200);
        await fetch(`${baseUrl}/api/zen-town/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        const shareOk = await fetch(`${baseUrl}/api/zen-town/share-reddit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmedByPlayer: true }),
        });
        assert.equal(shareOk.status, 200);
        const shareBody = await shareOk.json();
        assert.equal(shareBody.posted, true);
        assert.equal(submittedComments.length, 1);

        // Second share on same day blocked
        const shareDup = await fetch(`${baseUrl}/api/zen-town/share-reddit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmedByPlayer: true }),
        });
        assert.equal(shareDup.status, 409);

        // Scheduler daily reset creates custom post
        const schedRes = await fetch(`${baseUrl}/internal/scheduler/daily-reset`, {
          method: 'POST',
        });
        assert.equal(schedRes.status, 200);
        assert.equal(createdPosts.length, 1);

        // Menu create post
        const menuRes = await fetch(`${baseUrl}/internal/menu/create-daily-post`, {
          method: 'POST',
        });
        assert.equal(menuRes.status, 200);
        assert.equal(createdPosts.length, 2);
      } finally {
        await closeTestServer(server);
      }
    });

    // 9. Logged-out Reddit visitors get actionable sign-in guidance without auth bypass
    await check('Logged-out Devvit visitors receive clear sign-in guidance without bypassing authentication', async () => {
      const redis = new InMemoryDevvitRedis();
      const { app: loggedOutApp } = createDevvitZenTownApp({
        redis,
        dayKeyProvider: () => '2026-11-26',
        context: {
          postId: 't3_loggedout',
          subredditName: 'ZenTownPlaytest',
        },
        reddit: {
          async getCurrentUsername() {
            return undefined;
          },
          async submitComment() {
            throw new Error('Should not submit while logged out');
          },
        },
      });

      const server = http.createServer(loggedOutApp);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const addr = server.address();
      assert.ok(addr && typeof addr === 'object');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      try {
        const stateRes = await fetch(`${baseUrl}/api/zen-town/state`);
        assert.equal(stateRes.status, 401);
        const stateBody = await stateRes.json();
        assert.equal(stateBody.error, 'UNAUTHENTICATED_SESSION');
        assert.ok(stateBody.message.includes('Sign in to Reddit'));

        const actRes = await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actionId: 'SAVE' }),
        });
        assert.equal(actRes.status, 401);
        const actBody = await actRes.json();
        assert.equal(actBody.error, 'UNAUTHENTICATED_SESSION');
        assert.ok(actBody.message.includes('Sign in to Reddit'));

        for (const [route, payload] of [
          ['/api/zen-town/complete', {}],
          ['/api/zen-town/hint', {}],
          ['/api/zen-town/share-reddit', { confirmedByPlayer: true }],
        ] as const) {
          const r = await fetch(`${baseUrl}${route}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          assert.equal(r.status, 401);
          const body = await r.json();
          assert.equal(body.error, 'UNAUTHENTICATED_SESSION');
          assert.equal(body.message, 'Sign in to Reddit to continue playing Zen Town.');
        }

        const guestAttemptRes = await fetch(`${baseUrl}/api/zen-town/auth/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'BypassAttempt' }),
        });
        assert.equal(guestAttemptRes.status, 403);
        const guestAttemptBody = await guestAttemptRes.json();
        assert.equal(guestAttemptBody.error, 'GUEST_SESSION_DISABLED_IN_DEVVIT');
        assert.equal(guestAttemptBody.token, undefined);

        const forgedToken = (await import('../server/expressRouter')).mintZenTownSessionToken({
          actorId: 'zt_spoof',
          username: 'SpoofUser',
          isRedditUser: false,
        });
        const bearerBypassRes = await fetch(`${baseUrl}/api/zen-town/state`, {
          headers: { Authorization: `Bearer ${forgedToken}` },
        });
        assert.equal(bearerBypassRes.status, 401);
        assert.equal((await bearerBypassRes.json()).error, 'UNAUTHENTICATED_SESSION');
      } finally {
        await closeTestServer(server);
      }
    });

    // 10. Devvit manifest, visual assets & UI safety checks
    await check('devvit.json manifest, expanded mode, visual assets, and UI cleanup guards are intact', () => {
      const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
      const repoRoot = path.resolve(rootDir, '../..');
      const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'devvit.json'), 'utf8'));
      const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
      assert.equal(manifest.name, 'zen-town-rise-shine');
      assert.equal(packageJson.name, 'zen-town-rise-shine');
      assert.equal(manifest.post.dir, 'dist/client');
      assert.equal(manifest.post.entrypoints.default.entry, 'index.html');
      assert.equal(manifest.post.entrypoints.default.inline, true);
      assert.equal(manifest.post.entrypoints.game.entry, 'index.html');
      assert.equal(manifest.server.dir, 'dist/server');
      assert.equal(manifest.server.entry, 'index.cjs');
      assert.equal(manifest.permissions.redis, true);
      assert.equal(manifest.permissions.http.enable, true);
      assert.ok(manifest.permissions.http.domains.includes('generativelanguage.googleapis.com'));
      assert.equal(manifest.settings.global.geminiApiKey.isSecret, true);
      assert.ok(manifest.scheduler.tasks['daily-town-sunrise']);

      const cssContent = fs.readFileSync(path.join(rootDir, 'client/index.css'), 'utf8');
      assert.ok(cssContent.includes('@import "tailwindcss";'));
      assert.ok(cssContent.includes('@source "../ui";'));

      const mainCode = fs.readFileSync(path.join(rootDir, 'client/main.tsx'), 'utf8');
      assert.ok(mainCode.includes('requestExpandedMode'));
      assert.ok(mainCode.includes('exitExpandedMode'));
      assert.ok(mainCode.includes('getWebViewMode'));
      assert.ok(mainCode.includes('addWebViewModeListener'));

      for (const file of ['dawn-hero.jpg', 'mascot-sunny.jpg', 'crest-emblem.jpg']) {
        assert.ok(fs.existsSync(path.join(rootDir, 'assets', file)), `Missing assets/${file}`);
        assert.ok(
          fs.existsSync(path.resolve(repoRoot, 'public/zen-town', file)),
          `Missing public/zen-town/${file}`
        );
      }

      const uiCode = fs.readFileSync(path.join(rootDir, 'ui/ZenTownGame.tsx'), 'utf8');
      const dioramaCode = fs.readFileSync(path.join(rootDir, 'ui/ZenTownDiorama.tsx'), 'utf8');
      assert.ok(!uiCode.includes('window.alert('));
      assert.ok(!uiCode.includes('window.open('));
      assert.ok(!uiCode.includes('PLAY DEMO'));
      assert.ok(!uiCode.includes('REPLAY DEMO'));
      assert.ok(!uiCode.includes('Replay Demo'));
      assert.ok(!uiCode.includes('Preview experience only'));
      assert.ok(!uiCode.includes('Preview only, not a public Reddit release'));
      assert.ok(!uiCode.includes('standalone demo'));
      assert.ok(!uiCode.includes('Interactive town-building demo'));
      assert.ok(!uiCode.includes('Interactive demo'));
      assert.ok(uiCode.includes('min-h-[44px]'));
      assert.ok(uiCode.includes('Your first shift'));
      assert.ok(uiCode.includes('role="progressbar"'));
      assert.ok(uiCode.includes('Play Today’s Shift'));
      assert.ok(uiCode.includes('View Today’s Outcome'));
      assert.ok(uiCode.includes('First-time walkthrough'));
      assert.ok(uiCode.includes('Five community indicators'));
      assert.ok(uiCode.includes('How to Play'));
      assert.ok(uiCode.includes('New Guest Run'));
      assert.ok(uiCode.includes('handleSwitchHandle'));
      assert.ok(uiCode.includes('All Action Points spent'));
      assert.ok(uiCode.includes('getActionBlockReason'));
      assert.ok(uiCode.includes('mutationInFlightRef'));
      assert.ok(uiCode.includes('Sign in to Reddit to Play Zen Town'));
      assert.ok(!uiCode.includes('@devvit/web'));
      assert.ok(uiCode.includes('onRequestExpandedMode'));
      assert.ok(uiCode.includes('onExitExpandedMode'));
      assert.ok(uiCode.includes('Return to Home'));
      assert.ok(uiCode.includes('Objective Met'));
      assert.ok(uiCode.includes('Objective Not Met'));
      assert.ok(uiCode.includes('overflow-y-auto'));
      assert.ok(uiCode.includes('disabled:text-slate-600'));
      assert.ok(dioramaCode.includes('Shift Completed Today'));
      assert.ok(dioramaCode.includes('getActionBlockReason'));
      assert.ok(dioramaCode.includes('selectedBuilding.id'));
      assert.ok(dioramaCode.includes('XP to Lv.'));
    });

    await check('Sunny advisor fallback at 0 AP points to the exact Finish Shift button label', async () => {
      const challenge = generateDailyChallenge('2026-11-27');
      const town = createInitialCollectiveTownState('2026-11-27');
      const exhaustedRun = {
        ...createInitialDailyRun(challenge, town, 'zt_hint_zero', 'HintTester'),
        remainingAp: 0,
      };
      const hint = await generateStrategicHint(challenge, exhaustedRun, null);
      assert.equal(hint.source, 'deterministic_fallback');
      assert.ok(hint.hintText.includes('Finish Shift & See Outcome'));
      assert.ok(!hint.hintText.includes('Finish Day'));
    });

    // 12. Per-actor request serialization prevents AP overspend, completion overwrite, and duplicate Reddit posts
    await check('Concurrent same-actor /action, /complete, and /share-reddit serialize safely without blocking other actors or poisoning queues', async () => {
      const redis = new InMemoryDevvitRedis();
      let currentUser: string | undefined = 'RacerOne';
      let currentUserId = 't2_racer1';
      let commentAttempts = 0;
      let successfulComments = 0;
      let failFirstComment = true;
      let markFirstCommentStarted: (() => void) | null = null;
      const firstCommentStarted = new Promise<void>((resolve) => {
        markFirstCommentStarted = resolve;
      });

      const { app: concurrentApp } = createDevvitZenTownApp({
        redis,
        dayKeyProvider: () => '2026-11-28',
        context: {
          postId: 't3_concurrent',
          subredditName: 'ZenTownPlaytest',
          get userId() {
            return currentUserId;
          },
        } as { postId: string; subredditName: string; userId: string },
        reddit: {
          async getCurrentUsername() {
            return currentUser;
          },
          async submitComment() {
            commentAttempts += 1;
            if (failFirstComment) {
              failFirstComment = false;
              markFirstCommentStarted?.();
              await new Promise((r) => setTimeout(r, 40));
              throw new Error('INTERNAL_UPSTREAM_SECRET_SHOULD_NOT_LEAK');
            }
            successfulComments += 1;
            await new Promise((r) => setTimeout(r, 20));
            return { id: `t1_race_${successfulComments}` };
          },
        },
      });

      const server = http.createServer(concurrentApp);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const addr = server.address();
      assert.ok(addr && typeof addr === 'object');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      try {
        // Initialize state for RacerOne
        const initRes = await fetch(`${baseUrl}/api/zen-town/state`);
        assert.equal(initRes.status, 200);

        // Fire five concurrent 1-AP SAVE actions when max AP is 4:
        // per-actor serialization must allow exactly 4 (remainingAp = 0) and reject the 5th with 400 INSUFFICIENT_ACTION_POINTS
        const actionResponses = await Promise.all(
          Array.from({ length: 5 }, () =>
            fetch(`${baseUrl}/api/zen-town/action`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ actionId: 'SAVE', actorId: 'spoofed_actor_ignored' }),
            })
          )
        );

        const okActions = actionResponses.filter((r) => r.status === 200);
        const failActions = actionResponses.filter((r) => r.status === 400);
        assert.equal(okActions.length, 4);
        assert.equal(failActions.length, 1);
        const failBody = await failActions[0].json();
        assert.equal(failBody.error, 'INSUFFICIENT_ACTION_POINTS');

        const midState = await (await fetch(`${baseUrl}/api/zen-town/state`)).json();
        assert.equal(midState.dailyRun.remainingAp, 0);
        assert.equal(midState.dailyRun.actions.length, 4);

        // Race /complete with another /complete and /action:
        // exactly one /complete succeeds, duplicate /complete and /action are rejected with 409 ALREADY_SUBMITTED_TODAY
        const [completeA, completeB, lateActionRes] = await Promise.all([
          fetch(`${baseUrl}/api/zen-town/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          }),
          fetch(`${baseUrl}/api/zen-town/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          }),
          fetch(`${baseUrl}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          }),
        ]);
        const completeStatuses = [completeA.status, completeB.status].sort((a, b) => a - b);
        assert.deepEqual(completeStatuses, [200, 409]);
        const dupCompleteBody = await (completeA.status === 409 ? completeA : completeB).json();
        assert.equal(dupCompleteBody.error, 'ALREADY_SUBMITTED_TODAY');
        assert.equal(lateActionRes.status, 409);
        assert.equal((await lateActionRes.json()).error, 'ALREADY_SUBMITTED_TODAY');

        const postCompleteState = await (await fetch(`${baseUrl}/api/zen-town/state`)).json();
        assert.equal(postCompleteState.dailyRun.status, 'COMPLETED');

        // Start a slow failing /share-reddit for RacerOne, wait until RacerOne is actively inside submitComment,
        // then verify RacerTwo (a different actor) can initialize, act, and complete without being blocked.
        const racerOneFailingSharePromise = fetch(`${baseUrl}/api/zen-town/share-reddit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmedByPlayer: true }),
        });
        await firstCommentStarted;

        // Switch active Devvit context to RacerTwo while RacerOne's queue task is actively awaiting
        currentUser = 'RacerTwo';
        currentUserId = 't2_racer2';
        let racerTwoFinishedBeforeRacerOne = false;
        const racerTwoWork = (async () => {
          const r2State = await fetch(`${baseUrl}/api/zen-town/state`);
          assert.equal(r2State.status, 200);
          const r2Act = await fetch(`${baseUrl}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          });
          assert.equal(r2Act.status, 200);
          const r2Done = await fetch(`${baseUrl}/api/zen-town/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          });
          assert.equal(r2Done.status, 200);
          racerTwoFinishedBeforeRacerOne = commentAttempts === 1 && successfulComments === 0;
        })();

        const [racerOneFailRes] = await Promise.all([racerOneFailingSharePromise, racerTwoWork]);
        assert.equal(racerTwoFinishedBeforeRacerOne, true);
        assert.equal(racerOneFailRes.status, 500);
        const failShareText = await racerOneFailRes.text();
        assert.ok(!failShareText.includes('INTERNAL_UPSTREAM_SECRET_SHOULD_NOT_LEAK'));
        assert.equal(JSON.parse(failShareText).error, 'REDDIT_SHARE_FAILED');

        // Switch back to RacerOne: queue tail must have recovered cleanly after the 500 rejection,
        // allowing two concurrent retry shares where submitComment runs once and second gets 409.
        currentUser = 'RacerOne';
        currentUserId = 't2_racer1';
        const [shareA, shareB] = await Promise.all([
          fetch(`${baseUrl}/api/zen-town/share-reddit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmedByPlayer: true }),
          }),
          fetch(`${baseUrl}/api/zen-town/share-reddit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmedByPlayer: true }),
          }),
        ]);
        const shareStatuses = [shareA.status, shareB.status].sort((a, b) => a - b);
        assert.deepEqual(shareStatuses, [200, 409]);
        assert.equal(successfulComments, 1);
      } finally {
        await closeTestServer(server);
      }
    });

    // 13. Multi-instance Redis store & container concurrency tests
    await check('Two independent DevvitRedisZenTownStore instances update shared town state without lost increments', async () => {
      const sharedRedis = new InMemoryDevvitRedis({ yieldDelayMs: 4 });
      const storeA = new DevvitRedisZenTownStore(sharedRedis);
      const storeB = new DevvitRedisZenTownStore(sharedRedis);
      const dayKey = '2026-11-29';
      const challenge = generateDailyChallenge(dayKey);

      await Promise.all([
        storeA.getOrCreateTownState(dayKey),
        storeB.getOrCreateTownState(dayKey),
      ]);

      await Promise.all(
        Array.from({ length: 12 }, async (_, idx) => {
          const store = idx % 2 === 0 ? storeA : storeB;
          const actorId = `reddit:t2_multi_${idx}`;
          const username = `Multi_${String(idx).padStart(2, '0')}`;
          const profile = createInitialPlayerProfile(actorId, username, true);
          await store.saveProfile(profile);

          await store.updateTownState(dayKey, async (latestTown) => {
            let run = createInitialDailyRun(challenge, latestTown, actorId, username);
            run = applyPlayerAction({ challenge, run, actionId: 'SAVE' });
            const finalized = finalizePlayerDay({
              challenge,
              run,
              profile,
              town: latestTown,
            });
            await store.saveDailyRun(finalized.completedRun);
            await store.saveProfile(finalized.updatedProfile);
            return finalized.updatedTown;
          });
        })
      );

      const finalTownA = await storeA.getOrCreateTownState(dayKey);
      const finalTownB = await storeB.getOrCreateTownState(dayKey);
      assert.equal(finalTownA.dailyParticipants, 12);
      assert.equal(finalTownB.dailyParticipants, 12);
      assert.equal(finalTownA.totalTownXp, finalTownB.totalTownXp);

      const boards = await storeB.getLeaderboards(dayKey);
      assert.equal(boards.daily.length, 12);
      assert.equal(boards.allTime.length, 12);
      assert.equal(boards.streaks.length, 12);
    });

    await check('Two independent Devvit server instances sharing one Redis serialize same-actor /action, /complete, and /share-reddit safely', async () => {
      const sharedRedis = new InMemoryDevvitRedis({ yieldDelayMs: 4 });
      const comments: Array<{ id: string; text: string }> = [];

      const buildInstance = () =>
        createDevvitZenTownApp({
          redis: sharedRedis,
          dayKeyProvider: () => '2026-11-30',
          context: {
            postId: 't3_multi_instance',
            subredditName: 'ZenTownPlaytest',
            userId: 't2_shared_actor',
          },
          reddit: {
            async getCurrentUsername() {
              return 'SharedActor';
            },
            async getCurrentSubreddit() {
              return { name: 'ZenTownPlaytest' };
            },
            async submitComment({ id, text }) {
              comments.push({ id, text });
              return { id: `t1_shared_${comments.length}` };
            },
          },
        }).app;

      const serverA = http.createServer(buildInstance());
      const serverB = http.createServer(buildInstance());
      await Promise.all([
        new Promise<void>((resolve) => serverA.listen(0, '127.0.0.1', resolve)),
        new Promise<void>((resolve) => serverB.listen(0, '127.0.0.1', resolve)),
      ]);
      const addrA = serverA.address();
      const addrB = serverB.address();
      assert.ok(addrA && typeof addrA === 'object' && addrB && typeof addrB === 'object');
      const urlA = `http://127.0.0.1:${addrA.port}`;
      const urlB = `http://127.0.0.1:${addrB.port}`;

      try {
        assert.equal((await fetch(`${urlA}/api/zen-town/state`)).status, 200);

        // 5 concurrent 1-AP SAVE actions split across instance A and instance B -> max 4 succeed
        const actionResponses = await Promise.all([
          fetch(`${urlA}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          }),
          fetch(`${urlB}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          }),
          fetch(`${urlA}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          }),
          fetch(`${urlB}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          }),
          fetch(`${urlA}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          }),
        ]);
        assert.equal(actionResponses.filter((r) => r.status === 200).length, 4);
        assert.equal(actionResponses.filter((r) => r.status === 400).length, 1);

        // Race /complete across A and B -> 1 succeeds (200), 1 gets 409 ALREADY_SUBMITTED_TODAY
        const [compA, compB] = await Promise.all([
          fetch(`${urlA}/api/zen-town/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          }),
          fetch(`${urlB}/api/zen-town/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          }),
        ]);
        assert.deepEqual([compA.status, compB.status].sort((a, b) => a - b), [200, 409]);

        // Race duplicate /share-reddit across A and B -> exactly 1 comment created
        const [shareA, shareB] = await Promise.all([
          fetch(`${urlA}/api/zen-town/share-reddit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmedByPlayer: true }),
          }),
          fetch(`${urlB}/api/zen-town/share-reddit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmedByPlayer: true }),
          }),
        ]);
        assert.deepEqual([shareA.status, shareB.status].sort((a, b) => a - b), [200, 409]);
        assert.equal(comments.length, 1);
      } finally {
        await Promise.all([closeTestServer(serverA), closeTestServer(serverB)]);
      }
    });

    await check('Share persistence retry recovers transient save failure and double-failure returns active session commentId honestly', async () => {
      const baseRedis = new InMemoryDevvitRedis();
      let failRemainingHSet = 0;
      const flakyRedis: DevvitRedisLike = {
        get: (k) => baseRedis.get(k),
        set: (k, v, o) => baseRedis.set(k, v, o),
        del: (...k) => baseRedis.del(...k),
        hGet: (k, f) => baseRedis.hGet(k, f),
        hGetAll: (k) => baseRedis.hGetAll(k),
        zAdd: (k, ...m) => baseRedis.zAdd(k, ...m),
        zRange: (k, s, e, o) => baseRedis.zRange(k, s, e, o),
        async hSet(key, fv) {
          if (failRemainingHSet > 0) {
            failRemainingHSet -= 1;
            throw new Error('Transient Redis write failure');
          }
          return baseRedis.hSet(key, fv);
        },
      };

      const { app: flakyApp } = createDevvitZenTownApp({
        redis: flakyRedis,
        dayKeyProvider: () => '2026-12-01',
        context: {
          postId: 't3_flaky_share',
          subredditName: 'ZenTownPlaytest',
          userId: 't2_flaky1',
        },
        reddit: {
          async getCurrentUsername() {
            return 'FlakyTester';
          },
          async submitComment() {
            return { id: 't1_flaky_comment_1' };
          },
        },
      });

      const server = http.createServer(flakyApp);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const addr = server.address();
      assert.ok(addr && typeof addr === 'object');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      try {
        await fetch(`${baseUrl}/api/zen-town/state`);
        await fetch(`${baseUrl}/api/zen-town/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actionId: 'SAVE' }),
        });
        await fetch(`${baseUrl}/api/zen-town/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        // Case 1: first saveDailyRun fails, built-in retry succeeds
        failRemainingHSet = 1;
        const recoveredShare = await fetch(`${baseUrl}/api/zen-town/share-reddit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmedByPlayer: true }),
        });
        assert.equal(recoveredShare.status, 200);
        assert.equal((await recoveredShare.json()).commentId, 't1_flaky_comment_1');
        const reloadedState = await (await fetch(`${baseUrl}/api/zen-town/state`)).json();
        assert.equal(reloadedState.dailyRun.redditCommentId, 't1_flaky_comment_1');

        // Case 2: fresh post/day where BOTH saveDailyRun attempts fail after submitComment succeeds
        const { app: doubleFailApp } = createDevvitZenTownApp({
          redis: flakyRedis,
          dayKeyProvider: () => '2026-12-02',
          context: {
            postId: 't3_flaky_share_2',
            subredditName: 'ZenTownPlaytest',
            userId: 't2_flaky2',
          },
          reddit: {
            async getCurrentUsername() {
              return 'FlakyTester2';
            },
            async submitComment() {
              return { id: 't1_flaky_comment_2' };
            },
          },
        });
        const server2 = http.createServer(doubleFailApp);
        await new Promise<void>((resolve) => server2.listen(0, '127.0.0.1', resolve));
        const addr2 = server2.address();
        assert.ok(addr2 && typeof addr2 === 'object');
        const baseUrl2 = `http://127.0.0.1:${addr2.port}`;
        try {
          await fetch(`${baseUrl2}/api/zen-town/state`);
          await fetch(`${baseUrl2}/api/zen-town/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionId: 'SAVE' }),
          });
          await fetch(`${baseUrl2}/api/zen-town/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          });
          failRemainingHSet = 2;
          const partialShareRes = await fetch(`${baseUrl2}/api/zen-town/share-reddit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmedByPlayer: true }),
          });
          assert.equal(partialShareRes.status, 200);
          assert.equal((await partialShareRes.json()).commentId, 't1_flaky_comment_2');
          const afterReload = await (await fetch(`${baseUrl2}/api/zen-town/state`)).json();
          assert.equal(afterReload.dailyRun.redditCommentId, null);
        } finally {
          await closeTestServer(server2);
        }
      } finally {
        await closeTestServer(server);
      }
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`\nAll ${passed} Zen Town test assertions passed!`);
}

runTests().catch((err) => {
  console.error('Zen Town test suite failed:', err);
  process.exit(1);
});
