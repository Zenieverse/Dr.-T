import crypto from 'crypto';
import express, { Request, Response } from 'express';
import type { GoogleGenAI } from '@google/genai';
import {
  ACTION_CATALOG,
  GameRuleError,
  applyPlayerAction,
  buildRedditShareMarkdown,
  createInitialDailyRun,
  createInitialPlayerProfile,
  finalizePlayerDay,
  generateDailyChallenge,
  getUtcDayKey,
} from '../engine/gameEngine';
import { ACHIEVEMENTS_CATALOG } from '../engine/achievements';
import {
  BuildingId,
  GameSnapshotResponse,
  PlayerDailyRun,
  PlayerProfile,
  ZenActionId,
} from '../engine/types';
import { FileBackedZenTownStore, ZenTownStore } from './storage';
import {
  enrichDailyScenarioFlavor,
  generateOutcomeExplanation,
  generateStrategicHint,
} from './aiService';

const VALID_ACTIONS = new Set<ZenActionId>([
  'BUILD',
  'TRADE',
  'SAVE',
  'HELP',
  'INNOVATE',
  'RESTOCK',
]);

const VALID_BUILDINGS = new Set<BuildingId>([
  'bakery',
  'market',
  'garden',
  'workshop',
  'treasury',
  'lab',
  'plaza',
]);

let ephemeralSessionSecret: string | null = null;
function getSessionSecret(overrideSecret?: string): string {
  if (overrideSecret) return overrideSecret;
  const envSecret =
    process.env.ZEN_TOWN_SESSION_SECRET || process.env.POPULATION_GUEST_TOKEN_SECRET;
  if (envSecret && envSecret.trim().length >= 16) return envSecret.trim();
  if (!ephemeralSessionSecret) {
    ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralSessionSecret;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(`${normalized}${pad}`, 'base64');
}

interface ZenTownSessionClaims {
  typ: 'zt_player_v1';
  actorId: string;
  username: string;
  isRedditUser: boolean;
  iat: number;
  exp: number;
}

export function mintZenTownSessionToken(
  params: { actorId: string; username: string; isRedditUser: boolean },
  secretOverride?: string,
  nowMs: number = Date.now()
): string {
  const claims: ZenTownSessionClaims = {
    typ: 'zt_player_v1',
    actorId: params.actorId,
    username: params.username,
    isRedditUser: params.isRedditUser,
    iat: Math.floor(nowMs / 1000),
    exp: Math.floor(nowMs / 1000) + 60 * 60 * 24 * 7,
  };
  const payload = base64UrlEncode(JSON.stringify(claims));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', getSessionSecret(secretOverride)).update(payload).digest()
  );
  return `zt1.${payload}.${sig}`;
}

export function verifyZenTownSessionToken(
  token: string,
  secretOverride?: string,
  nowMs: number = Date.now()
): ZenTownSessionClaims | null {
  if (!token || !token.startsWith('zt1.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payloadB64, sigB64] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getSessionSecret(secretOverride)).update(payloadB64).digest()
  );
  const a = Buffer.from(sigB64, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as ZenTownSessionClaims;
    if (parsed.typ !== 'zt_player_v1') return null;
    if (Math.floor(nowMs / 1000) > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return 'SunnySteward';
  const cleaned = raw
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .trim()
    .slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'SunnySteward';
}

export interface ZenTownActorContext {
  actorId: string;
  username: string;
  isRedditUser: boolean;
}

export interface ZenTownRouterOptions {
  store?: ZenTownStore;
  platform?: 'reddit_devvit' | 'drt_host';
  sessionSecret?: string;
  dayKeyProvider?: () => string;
  resolveActor?: (req: Request) => Promise<ZenTownActorContext | null>;
  shareToRedditImpl?: (params: {
    req: Request;
    actor: ZenTownActorContext;
    markdown: string;
    run: PlayerDailyRun;
  }) => Promise<{ posted: boolean; commentId: string | null; note: string }>;
}

// Per-bucket sliding window rate limiter
const rateBuckets = new Map<string, number[]>();
function checkSimpleRateLimit(bucket: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (rateBuckets.get(bucket) ?? []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxRequests) return false;
  list.push(now);
  rateBuckets.set(bucket, list);
  return true;
}

function checkSameOriginIfPresent(
  req: Request,
  platform: 'reddit_devvit' | 'drt_host'
): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (platform === 'reddit_devvit') {
    try {
      const hostname = new URL(origin).hostname.toLowerCase();
      if (
        hostname === 'reddit.com' ||
        hostname.endsWith('.reddit.com') ||
        hostname === 'devvit.net' ||
        hostname.endsWith('.devvit.net') ||
        hostname === 'localhost' ||
        hostname === '127.0.0.1'
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (!host) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

export function registerZenTownRoutes(
  app: express.Application | express.Router,
  getGemini: () => GoogleGenAI | null | Promise<GoogleGenAI | null>,
  options: ZenTownRouterOptions = {}
): ZenTownStore {
  const router = express.Router();
  const store: ZenTownStore = options.store ?? new FileBackedZenTownStore();
  const platform = options.platform ?? 'drt_host';
  const getDayKey = options.dayKeyProvider ?? (() => getUtcDayKey());
  const actorMutationQueues = new Map<string, Promise<unknown>>();

  const runSerializedForActor = <T>(actorId: string, task: () => Promise<T>): Promise<T> => {
    if (store.withActorLock) {
      return store.withActorLock(actorId, task);
    }
    const prev = actorMutationQueues.get(actorId) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(() => task());
    const tail = next.catch(() => undefined).finally(() => {
      if (actorMutationQueues.get(actorId) === tail) {
        actorMutationQueues.delete(actorId);
      }
    });
    actorMutationQueues.set(actorId, tail);
    return next;
  };

  const resolveActorFromReq = async (req: Request): Promise<ZenTownActorContext | null> => {
    if (options.resolveActor) {
      const resolved = await options.resolveActor(req);
      if (resolved) return resolved;
    }

    if (platform === 'reddit_devvit') {
      return null;
    }

    const authHeader = (req.headers.authorization || '').trim();
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const verified = verifyZenTownSessionToken(token, options.sessionSecret);
      if (verified) {
        return {
          actorId: verified.actorId,
          username: verified.username,
          isRedditUser: verified.isRedditUser,
        };
      }
    }
    return null;
  };

  const getOrBuildDailyChallenge = async (dayKey: string) => {
    const base = generateDailyChallenge(dayKey);
    const cached = await store.getChallengeFlavor(dayKey);
    if (cached && cached.aiFlavor) {
      return cached;
    }
    const aiFlavor = await enrichDailyScenarioFlavor(base, await getGemini());
    const full = { ...base, aiFlavor };
    await store.saveChallengeFlavor(full);
    return full;
  };

  const buildSnapshot = async (
    actor: ZenTownActorContext,
    dayKey: string
  ): Promise<GameSnapshotResponse> => {
    const [challenge, town, existingProfile, existingRun, leaderboards] = await Promise.all([
      getOrBuildDailyChallenge(dayKey),
      store.getOrCreateTownState(dayKey),
      store.getProfile(actor.actorId),
      store.getDailyRun(dayKey, actor.actorId),
      store.getLeaderboards(dayKey),
    ]);

    const player: PlayerProfile =
      existingProfile ??
      createInitialPlayerProfile(actor.actorId, actor.username, actor.isRedditUser);
    if (!existingProfile) {
      await store.saveProfile(player);
    }

    const dailyRun: PlayerDailyRun =
      existingRun ?? createInitialDailyRun(challenge, town, actor.actorId, player.username);
    if (!existingRun) {
      await store.saveDailyRun(dailyRun);
    }

    const weeklyMilestonePercent = Math.min(
      100,
      Math.round((town.weeklyProgressPoints / Math.max(1, town.weeklyMilestoneGoal)) * 100)
    );

    const aiClient = await getGemini();
    return {
      todayKey: dayKey,
      platform,
      player,
      challenge,
      town,
      dailyRun,
      actionCatalog: ACTION_CATALOG,
      achievementsCatalog: ACHIEVEMENTS_CATALOG,
      weeklyMilestonePercent,
      leaderboards,
      aiCapabilities: {
        hasServerAiKey: Boolean(aiClient),
        activeModelHint: aiClient ? 'Gemma 4 / Gemini 4 Hydrogen' : 'Deterministic Engine',
      },
    };
  };

  router.post('/api/zen-town/auth/session', async (req: Request, res: Response) => {
    if (!checkSameOriginIfPresent(req, platform)) {
      return res.status(403).json({ error: 'Origin mismatch rejected.' });
    }
    if (platform === 'reddit_devvit') {
      return res.status(403).json({
        error: 'GUEST_SESSION_DISABLED_IN_DEVVIT',
        message: 'Sign in to Reddit to continue playing Zen Town.',
      });
    }
    if (!checkSimpleRateLimit(`auth:${req.ip}`, 30, 60_000)) {
      return res.status(429).json({ error: 'Too many session requests. Please wait a moment.' });
    }

    const existing = await resolveActorFromReq(req);
    if (existing) {
      const token = mintZenTownSessionToken(existing, options.sessionSecret);
      return res.json({ token, actor: existing });
    }

    const desiredName = sanitizeDisplayName(req.body?.username);
    const idSuffix = crypto.randomBytes(6).toString('hex');
    const actor: ZenTownActorContext = {
      actorId: `zt_${idSuffix}`,
      username: desiredName === 'SunnySteward' ? `Neighbor_${idSuffix.slice(0, 4)}` : desiredName,
      isRedditUser: false,
    };
    const token = mintZenTownSessionToken(actor, options.sessionSecret);
    return res.status(201).json({ token, actor });
  });

  router.get('/api/zen-town/state', async (req: Request, res: Response) => {
    try {
      const actor = await resolveActorFromReq(req);
      if (!actor) {
        return res.status(401).json({
          error: 'UNAUTHENTICATED_SESSION',
          message:
            platform === 'reddit_devvit'
              ? 'Sign in to Reddit to play Zen Town, save your daily streak, and contribute to the town.'
              : 'Initialize a server session via POST /api/zen-town/auth/session first.',
        });
      }
      const dayKey = getDayKey();
      const snapshot = await buildSnapshot(actor, dayKey);
      return res.json(snapshot);
    } catch {
      return res.status(500).json({
        error: 'STATE_LOAD_FAILED',
        message: 'Unable to load Zen Town right now. Please try again.',
      });
    }
  });

  router.post('/api/zen-town/action', async (req: Request, res: Response) => {
    try {
      if (!checkSameOriginIfPresent(req, platform)) {
        return res.status(403).json({ error: 'Origin mismatch rejected.' });
      }
      const actor = await resolveActorFromReq(req);
      if (!actor) {
        return res.status(401).json({
          error: 'UNAUTHENTICATED_SESSION',
          message:
            platform === 'reddit_devvit'
              ? 'Sign in to Reddit to take actions in Zen Town.'
              : 'Initialize a server session via POST /api/zen-town/auth/session first.',
        });
      }
      if (!checkSimpleRateLimit(`action:${actor.actorId}`, 60, 60_000)) {
        return res.status(429).json({ error: 'Action rate limit exceeded.' });
      }

      const rawAction = req.body?.actionId;
      if (typeof rawAction !== 'string' || !VALID_ACTIONS.has(rawAction as ZenActionId)) {
        return res.status(400).json({ error: 'INVALID_ACTION_ID' });
      }
      const actionId = rawAction as ZenActionId;

      let buildingId: BuildingId | undefined;
      if (req.body?.buildingId !== undefined && req.body?.buildingId !== null) {
        if (
          typeof req.body.buildingId !== 'string' ||
          !VALID_BUILDINGS.has(req.body.buildingId as BuildingId)
        ) {
          return res.status(400).json({ error: 'INVALID_BUILDING_ID' });
        }
        buildingId = req.body.buildingId as BuildingId;
      }
      const dayKey = getDayKey();

      const updatedRun = await runSerializedForActor(actor.actorId, async () => {
        const [challenge, town, existingRun] = await Promise.all([
          getOrBuildDailyChallenge(dayKey),
          store.getOrCreateTownState(dayKey),
          store.getDailyRun(dayKey, actor.actorId),
        ]);

        const run =
          existingRun ?? createInitialDailyRun(challenge, town, actor.actorId, actor.username);

        const nextRun = applyPlayerAction({ challenge, run, actionId, buildingId });
        await store.saveDailyRun(nextRun);
        return nextRun;
      });

      return res.json({ dailyRun: updatedRun });
    } catch (err) {
      if (err instanceof GameRuleError) {
        return res.status(err.statusCode).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({
        error: 'ACTION_FAILED',
        message: 'Unable to apply that action right now. Please try again.',
      });
    }
  });

  router.post('/api/zen-town/complete', async (req: Request, res: Response) => {
    try {
      if (!checkSameOriginIfPresent(req, platform)) {
        return res.status(403).json({ error: 'Origin mismatch rejected.' });
      }
      const actor = await resolveActorFromReq(req);
      if (!actor) {
        return res.status(401).json({
          error: 'UNAUTHENTICATED_SESSION',
          message:
            platform === 'reddit_devvit'
              ? 'Sign in to Reddit to continue playing Zen Town.'
              : 'Initialize a server session via POST /api/zen-town/auth/session first.',
        });
      }
      if (!checkSimpleRateLimit(`complete:${actor.actorId}`, 20, 60_000)) {
        return res.status(429).json({ error: 'Completion rate limit exceeded.' });
      }

      const dayKey = getDayKey();

      const completionPayload = await runSerializedForActor(actor.actorId, async () => {
        const challenge = await getOrBuildDailyChallenge(dayKey);

        // Atomic read + finalize inside serialized store lock for collective town updates
        const finalizedHolder: { value: ReturnType<typeof finalizePlayerDay> | null } = {
          value: null,
        };
        const currentRunPre = await store.getDailyRun(dayKey, actor.actorId);
        if (!currentRunPre) {
          throw new GameRuleError(
            400,
            'NO_ACTIONS_TAKEN',
            'Play at least one action before completing today’s Zen Town shift.'
          );
        }
        if (currentRunPre.status === 'COMPLETED') {
          throw new GameRuleError(
            409,
            'ALREADY_SUBMITTED_TODAY',
            'Duplicate submission blocked: today’s shift is already locked.'
          );
        }

        // Compute deterministic outcome inside serialized updateTownState to guarantee concurrent safety
        const updatedTown = await store.updateTownState(dayKey, async (latestTown) => {
          const [latestRun, latestProfile] = await Promise.all([
            store.getDailyRun(dayKey, actor.actorId),
            store.getProfile(actor.actorId),
          ]);
          if (!latestRun) {
            throw new GameRuleError(400, 'NO_ACTIONS_TAKEN', 'Take at least one action first.');
          }
          const profileForCompletion =
            latestProfile ??
            createInitialPlayerProfile(actor.actorId, actor.username, actor.isRedditUser);
          const computed = finalizePlayerDay({
            challenge,
            run: latestRun,
            profile: profileForCompletion,
            town: latestTown,
            aiExplanation: null,
          });
          finalizedHolder.value = computed;
          await store.saveDailyRun(computed.completedRun);
          await store.saveProfile(computed.updatedProfile);
          return computed.updatedTown;
        });

        const finalizedResult = finalizedHolder.value;
        if (!finalizedResult) {
          throw new Error('Finalization failed unexpectedly.');
        }

        // Optional non-scoring AI narrative enrichment after deterministic commit
        const aiSummary = await generateOutcomeExplanation(
          challenge,
          finalizedResult.completedRun,
          updatedTown,
          await getGemini()
        );
        if (aiSummary) {
          finalizedResult.completedRun.outcomeExplanation = aiSummary;
          await store.saveDailyRun(finalizedResult.completedRun);
        }

        const leaderboards = await store.getLeaderboards(dayKey);
        const shareMarkdown = buildRedditShareMarkdown(
          challenge,
          finalizedResult.completedRun,
          updatedTown,
          finalizedResult.updatedProfile.currentStreak
        );

        return {
          dailyRun: finalizedResult.completedRun,
          player: finalizedResult.updatedProfile,
          town: updatedTown,
          leaderboards,
          shareMarkdown,
        };
      });

      return res.json(completionPayload);
    } catch (err) {
      if (err instanceof GameRuleError) {
        return res.status(err.statusCode).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({
        error: 'COMPLETE_FAILED',
        message: 'Unable to finalize today’s shift right now. Please try again.',
      });
    }
  });

  router.post('/api/zen-town/hint', async (req: Request, res: Response) => {
    try {
      if (!checkSameOriginIfPresent(req, platform)) {
        return res.status(403).json({ error: 'Origin mismatch rejected.' });
      }
      const actor = await resolveActorFromReq(req);
      if (!actor) {
        return res.status(401).json({
          error: 'UNAUTHENTICATED_SESSION',
          message:
            platform === 'reddit_devvit'
              ? 'Sign in to Reddit to continue playing Zen Town.'
              : 'Initialize a server session via POST /api/zen-town/auth/session first.',
        });
      }
      if (!checkSimpleRateLimit(`hint:${actor.actorId}`, 15, 60_000)) {
        return res.status(429).json({ error: 'Hint rate limit exceeded.' });
      }

      const dayKey = getDayKey();
      const [challenge, town, existingRun] = await Promise.all([
        getOrBuildDailyChallenge(dayKey),
        store.getOrCreateTownState(dayKey),
        store.getDailyRun(dayKey, actor.actorId),
      ]);
      const run =
        existingRun ?? createInitialDailyRun(challenge, town, actor.actorId, actor.username);

      const hint = await generateStrategicHint(challenge, run, await getGemini());
      return res.json(hint);
    } catch {
      return res.status(500).json({
        error: 'HINT_UNAVAILABLE',
        message: 'Sunny advisor is temporarily unavailable. Please try again.',
      });
    }
  });

  router.post('/api/zen-town/share-reddit', async (req: Request, res: Response) => {
    try {
      if (!checkSameOriginIfPresent(req, platform)) {
        return res.status(403).json({ error: 'Origin mismatch rejected.' });
      }
      const actor = await resolveActorFromReq(req);
      if (!actor) {
        return res.status(401).json({
          error: 'UNAUTHENTICATED_SESSION',
          message:
            platform === 'reddit_devvit'
              ? 'Sign in to Reddit to continue playing Zen Town.'
              : 'Initialize a server session via POST /api/zen-town/auth/session first.',
        });
      }
      if (req.body?.confirmedByPlayer !== true) {
        return res.status(403).json({
          error: 'SHARE_CONFIRMATION_REQUIRED',
          message: 'Explicit player click confirmation is required before sharing to Reddit.',
        });
      }

      const dayKey = getDayKey();
      const shareOutcome = await runSerializedForActor(actor.actorId, async () => {
        const [challenge, town, run, profile] = await Promise.all([
          getOrBuildDailyChallenge(dayKey),
          store.getOrCreateTownState(dayKey),
          store.getDailyRun(dayKey, actor.actorId),
          store.getProfile(actor.actorId),
        ]);

        if (!run || run.status !== 'COMPLETED') {
          throw new GameRuleError(
            400,
            'SHIFT_NOT_COMPLETED',
            'Finish today’s shift before sharing your Zen Town result card.'
          );
        }

        if (run.redditCommentId) {
          return {
            statusCode: 409 as const,
            body: {
              error: 'ALREADY_SHARED_ON_REDDIT',
              commentId: run.redditCommentId,
              message: 'Your Zen Town result card was already posted for today’s shift.',
            },
          };
        }

        const markdown = buildRedditShareMarkdown(
          challenge,
          run,
          town,
          profile?.currentStreak ?? 1
        );

        if (options.shareToRedditImpl) {
          const result = await options.shareToRedditImpl({
            req,
            actor,
            markdown,
            run,
          });
          if (result.posted && result.commentId) {
            const updated: PlayerDailyRun = { ...run, redditCommentId: result.commentId };
            try {
              await store.saveDailyRun(updated);
            } catch {
              try {
                await store.saveDailyRun(updated);
              } catch {
                // External comment already succeeded; return commentId to lock current UI session
                // while documenting that a page reload before persistence recovery could re-enable retry.
                console.error('[zen-town] Reddit comment posted, but persisting redditCommentId failed.');
              }
            }
          }
          return { statusCode: 200 as const, body: { ...result, markdown } };
        }

        return {
          statusCode: 200 as const,
          body: {
            posted: false,
            commentId: null,
            markdown,
            note: 'Copy this formatted summary into the Reddit thread, or run inside a Devvit Interactive Post to publish directly with one tap.',
          },
        };
      });

      return res.status(shareOutcome.statusCode).json(shareOutcome.body);
    } catch (err) {
      if (err instanceof GameRuleError) {
        return res.status(err.statusCode).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({
        error: 'REDDIT_SHARE_FAILED',
        message: 'Unable to share to Reddit right now. Please try again in a moment.',
      });
    }
  });

  router.get('/api/zen-town/leaderboard', async (req: Request, res: Response) => {
    const dayKey = getDayKey();
    const leaderboards = await store.getLeaderboards(dayKey);
    return res.json({ dayKey, ...leaderboards });
  });

  app.use(router);

  return store;
}
