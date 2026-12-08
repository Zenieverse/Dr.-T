import express, { Request, Response } from 'express';
import type { GoogleGenAI } from '@google/genai';
import { generateDailyChallenge, getUtcDayKey } from '../engine/gameEngine';
import { DevvitRedisLike, DevvitRedisZenTownStore, ZenTownStore } from './storage';
import { registerZenTownRoutes, sanitizeDisplayName } from './expressRouter';

/**
 * Official Reddit Devvit Web Server Bridge (`@devvit/web/server` compatible)
 *
 * Accepts the runtime objects injected by `@devvit/web/server` (`reddit`, `redis`, `context`)
 * so Zen Town runs natively inside Devvit Interactive Posts while keeping the core
 * game engine and scheduler routes testable without requiring live Reddit OAuth in CI.
 */
export interface DevvitRedditApiLike {
  getCurrentUsername(): Promise<string | undefined>;
  getCurrentSubreddit?(): Promise<{ name: string }>;
  getCurrentSubredditName?(): Promise<string>;
  submitComment(params: {
    id: `t1_${string}` | `t3_${string}`;
    text: string;
    runAs?: 'USER' | 'APP';
  }): Promise<{ id: string }>;
  submitCustomPost?(params: {
    subredditName: string;
    title: string;
    entry?: string;
    textFallback?: { text: string };
  }): Promise<{ id: string }>;
}

export interface DevvitContextLike {
  postId?: string;
  subredditName?: string;
  userId?: string;
}

export interface DevvitServerDependencies {
  redis: DevvitRedisLike;
  reddit: DevvitRedditApiLike;
  context: DevvitContextLike;
  getGemini?: () => GoogleGenAI | null | Promise<GoogleGenAI | null>;
  dayKeyProvider?: () => string;
}

export function createDevvitZenTownApp(deps: DevvitServerDependencies): {
  app: express.Application;
  store: ZenTownStore;
} {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/zen-town/health', (_req: Request, res: Response) => {
    res.json({ ok: true, platform: 'reddit_devvit' });
  });

  const store = new DevvitRedisZenTownStore(deps.redis);
  const getDayKey = deps.dayKeyProvider ?? (() => getUtcDayKey());
  const getGemini = deps.getGemini ?? (() => null);

  registerZenTownRoutes(app, getGemini, {
    store,
    platform: 'reddit_devvit',
    dayKeyProvider: getDayKey,
    resolveActor: async () => {
      const rawName = await deps.reddit.getCurrentUsername();
      if (!rawName) return null;
      const cleanName = sanitizeDisplayName(rawName);
      return {
        actorId: deps.context.userId ? `reddit:${deps.context.userId}` : `reddit:${cleanName.toLowerCase()}`,
        username: cleanName,
        isRedditUser: true,
      };
    },
    shareToRedditImpl: async ({ markdown }) => {
      const postId = deps.context.postId;
      if (!postId || (!postId.startsWith('t3_') && !postId.startsWith('t1_'))) {
        return {
          posted: false,
          commentId: null,
          note: 'No active Reddit postId in current Devvit context.',
        };
      }
      const comment = await deps.reddit.submitComment({
        id: postId as `t1_${string}` | `t3_${string}`,
        text: markdown,
        runAs: 'USER',
      });
      return {
        posted: true,
        commentId: comment.id,
        note: `Published directly to Reddit post ${postId}.`,
      };
    },
  });

  const resolveSubredditName = async (): Promise<string> => {
    if (deps.context.subredditName) return deps.context.subredditName;
    if (deps.reddit.getCurrentSubreddit) {
      const sub = await deps.reddit.getCurrentSubreddit();
      if (sub?.name) return sub.name;
    }
    if (deps.reddit.getCurrentSubredditName) {
      return await deps.reddit.getCurrentSubredditName();
    }
    return '';
  };

  // Devvit Scheduler endpoint (configured in devvit.json -> scheduler.tasks.daily-town-sunrise)
  app.post('/internal/scheduler/daily-reset', async (_req: Request, res: Response) => {
    try {
      const todayKey = getDayKey();
      const town = await store.resetForDailyRollover(todayKey);
      const challenge = generateDailyChallenge(todayKey);

      let postId: string | null = null;
      if (deps.reddit.submitCustomPost) {
        const subredditName = await resolveSubredditName();
        if (subredditName) {
          const post = await deps.reddit.submitCustomPost({
            subredditName,
            title: `🌅 Zen Town: Rise and Shine (${todayKey}) — ${challenge.title}`,
            entry: 'default',
            textFallback: {
              text: `${challenge.storyPrompt}\n\nDaily Objective: ${challenge.objectiveLabel}`,
            },
          });
          postId = post.id;
        }
      }

      return res.json({
        success: true,
        dayKey: todayKey,
        season: town.season,
        challengeTitle: challenge.title,
        postId,
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Daily scheduler task failed' });
    }
  });

  // Moderator Menu Action endpoint (configured in devvit.json -> menu.items)
  app.post('/internal/menu/create-daily-post', async (_req: Request, res: Response) => {
    try {
      const todayKey = getDayKey();
      const challenge = generateDailyChallenge(todayKey);
      const subredditName = await resolveSubredditName();

      if (!subredditName || !deps.reddit.submitCustomPost) {
        return res.status(400).json({
          error: 'Subreddit context or submitCustomPost unavailable outside Devvit runtime.',
        });
      }

      const post = await deps.reddit.submitCustomPost({
        subredditName,
        title: `🌅 Zen Town: Rise and Shine (${todayKey}) — ${challenge.title}`,
        entry: 'default',
        textFallback: {
          text: `${challenge.storyPrompt}\n\nObjective: ${challenge.objectiveLabel}`,
        },
      });

      return res.json({
        navigateTo: `https://reddit.com/r/${subredditName}/comments/${post.id.replace(/^t3_/, '')}`,
        postId: post.id,
      });
    } catch {
      return res.status(500).json({ error: 'Menu post creation failed' });
    }
  });

  return { app, store };
}
