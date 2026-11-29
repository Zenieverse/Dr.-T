import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { Request, Response } from 'express';
import type { GoogleGenAI } from '@google/genai';
import { createSyntheticDemoMessages } from './syntheticData';
import {
  TELEGRAM_PERMISSION_BOUNDARY,
  getTelegramBotInfo,
  pollTelegramUpdates,
  sanitizeTelegramError,
  sendTelegramMessage,
} from './telegramClient';
import { summarizeMessageForG2 } from './aiService';
import {
  CareCueAuditEntry,
  CareCueAuthScope,
  CareCueBotStatus,
  CareCueConfirmationAction,
  CareCueDeliveryVerification,
  CareCueMessageItem,
} from './types';
import {
  HttpAuthError,
  RateLimitError,
  checkRateLimit,
  mintGuestDemoToken,
  sanitizeText,
  verifyFirebaseIdToken,
  verifyGuestDemoToken,
} from '../src/server/populationHealthAuth';

const DEFAULT_CHALLENGE_TTL_SECONDS = 120;
const MAX_PENDING_CHALLENGES = 500;
const MAX_REPLY_TEXT_LEN = 500;

let fallbackConfirmSecret: string | null = null;

function maskChatId(chatId: string): string {
  const clean = chatId.trim();
  if (!clean) return '***';
  if (clean.length <= 4) return `***${clean}`;
  return `***${clean.slice(-4)}`;
}

function sanitizeCareCueLogOrError(raw: unknown): string {
  const base = sanitizeTelegramError(raw);
  return base
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/cck1\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g, 'cck1.[REDACTED]')
    .replace(/gdemo\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g, 'gdemo.[REDACTED]')
    .slice(0, 280);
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

function normalizeReplyForHash(replyText: string): string {
  return replyText.replace(/\r\n/g, '\n').trim();
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export interface VerifiedCareCueActor {
  authenticated: boolean;
  scope: CareCueAuthScope;
  actorId: string;
  actorHint: string | null;
  canUseLiveTelegram: boolean;
  email?: string;
}

export interface CareCueRouterOptions {
  authVerifier?: (token: string) => Promise<{
    sub: string;
    email?: string;
    email_verified?: boolean;
    admin?: boolean;
  }>;
  guestVerifier?: typeof verifyGuestDemoToken;
  guestMinter?: typeof mintGuestDemoToken;
  rateLimiter?: (bucketKey: string, maxRequests: number, windowMs: number) => void;
  confirmSecret?: string;
  challengeTtlSeconds?: number;
  nowMs?: () => number;
  authorizedEmails?: string[];
  telegramBotInfoImpl?: typeof getTelegramBotInfo;
  telegramPollImpl?: typeof pollTelegramUpdates;
  telegramSendImpl?: typeof sendTelegramMessage;
}

interface CareCueConfirmationPayload {
  typ: 'carecue_confirm_v1';
  jti: string;
  actorId: string;
  action: CareCueConfirmationAction;
  messageId: string;
  payloadHash: string;
  iat: number;
  exp: number;
}

interface CareCueServerState {
  messages: CareCueMessageItem[];
  audit: CareCueAuditEntry[];
  telegramOffset?: number;
  sessionPaused: boolean;
  cachedBot: { id: number; username: string; firstName: string } | null;
  lastDeliveryVerification: CareCueDeliveryVerification | null;
}

export function createCareCueRouter(
  getGemini: () => GoogleGenAI | null,
  options: CareCueRouterOptions = {}
) {
  const router = express.Router();
  const inFlightMessageIds = new Set<string>();
  const pendingChallenges = new Map<string, { expMs: number; consumed: boolean }>();

  const authVerifier = options.authVerifier ?? verifyFirebaseIdToken;
  const guestVerifier = options.guestVerifier ?? verifyGuestDemoToken;
  const guestMinter = options.guestMinter ?? mintGuestDemoToken;
  const rateLimiter = options.rateLimiter ?? checkRateLimit;
  const challengeTtlSec = Math.max(10, Math.min(600, options.challengeTtlSeconds ?? DEFAULT_CHALLENGE_TTL_SECONDS));
  const nowMs = options.nowMs ?? (() => Date.now());
  const getBotInfoFn = options.telegramBotInfoImpl ?? getTelegramBotInfo;
  const pollUpdatesFn = options.telegramPollImpl ?? pollTelegramUpdates;
  const sendMsgFn = options.telegramSendImpl ?? sendTelegramMessage;

  function resolveConfirmSecret(): string {
    if (options.confirmSecret && options.confirmSecret.trim().length >= 16) {
      return options.confirmSecret.trim();
    }
    const envSecret = (process.env.CARECUE_CONFIRM_SECRET || '').trim();
    if (envSecret.length >= 16) {
      return envSecret;
    }
    if (!fallbackConfirmSecret) {
      fallbackConfirmSecret = crypto.randomBytes(32).toString('hex');
    }
    return fallbackConfirmSecret;
  }

  function resolveAuthorizedEmails(): Set<string> | null {
    if (Array.isArray(options.authorizedEmails)) {
      const cleaned = options.authorizedEmails.map((e) => e.trim().toLowerCase()).filter(Boolean);
      return cleaned.length > 0 ? new Set(cleaned) : null;
    }
    const raw = (process.env.CARECUE_AUTHORIZED_EMAILS || '').trim();
    if (!raw) return null;
    const set = new Set(
      raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    );
    return set.size > 0 ? set : null;
  }

  function resolveAllowedTestChatIds(): { primary: string | null; allowed: Set<string> } {
    const defaultChatId = (process.env.TELEGRAM_DEFAULT_CHAT_ID || '').trim();
    const extraRaw = (process.env.CARECUE_TEST_CHAT_ALLOWLIST || '').trim();
    const allowed = new Set<string>();
    if (defaultChatId) allowed.add(defaultChatId);
    if (extraRaw) {
      for (const item of extraRaw.split(',')) {
        const clean = item.trim();
        if (clean) allowed.add(clean);
      }
    }
    return {
      primary: defaultChatId || (allowed.size > 0 ? Array.from(allowed)[0] : null),
      allowed,
    };
  }

  const state: CareCueServerState = {
    messages: createSyntheticDemoMessages(),
    audit: [],
    sessionPaused: false,
    cachedBot: null,
    lastDeliveryVerification: null,
  };

  function appendAudit(
    eventType: CareCueAuditEntry['eventType'],
    detail: string,
    sourceMode: CareCueAuditEntry['sourceMode'],
    messageId?: string
  ) {
    const entry: CareCueAuditEntry = {
      id: `audit-${nowMs()}-${state.audit.length + 1}`,
      timestamp: new Date(nowMs()).toISOString(),
      eventType,
      messageId,
      detail: sanitizeCareCueLogOrError(detail),
      sourceMode,
    };
    state.audit.unshift(entry);
    if (state.audit.length > 100) {
      state.audit.length = 100;
    }
    return entry;
  }

  function pruneChallenges(currentMs: number) {
    for (const [jti, record] of pendingChallenges.entries()) {
      if (record.consumed || record.expMs <= currentMs) {
        pendingChallenges.delete(jti);
      }
    }
    while (pendingChallenges.size >= MAX_PENDING_CHALLENGES) {
      const oldestKey = pendingChallenges.keys().next().value;
      if (!oldestKey) break;
      pendingChallenges.delete(oldestKey);
    }
  }

  function mintConfirmationToken(params: {
    actorId: string;
    action: CareCueConfirmationAction;
    messageId: string;
    replyText: string;
  }): { token: string; expiresAt: string; ttlSeconds: number } {
    const currentMs = nowMs();
    pruneChallenges(currentMs);
    const iat = Math.floor(currentMs / 1000);
    const exp = iat + challengeTtlSec;
    const jti = crypto.randomBytes(16).toString('hex');
    const normalized = normalizeReplyForHash(params.replyText);

    const payload: CareCueConfirmationPayload = {
      typ: 'carecue_confirm_v1',
      jti,
      actorId: params.actorId,
      action: params.action,
      messageId: params.messageId,
      payloadHash: sha256Hex(normalized),
      iat,
      exp,
    };

    const payloadB64 = base64UrlEncode(JSON.stringify(payload));
    const sigB64 = base64UrlEncode(
      crypto.createHmac('sha256', resolveConfirmSecret()).update(payloadB64).digest()
    );

    pendingChallenges.set(jti, {
      expMs: exp * 1000,
      consumed: false,
    });

    return {
      token: `cck1.${payloadB64}.${sigB64}`,
      expiresAt: new Date(exp * 1000).toISOString(),
      ttlSeconds: challengeTtlSec,
    };
  }

  function verifyAndConsumeConfirmationToken(params: {
    tokenRaw: unknown;
    actorId: string;
    action: CareCueConfirmationAction;
    messageId: string;
    replyText: string;
  }): { ok: true } | { ok: false; status: 403 | 409; code: string; error: string } {
    if (typeof params.tokenRaw !== 'string' || !params.tokenRaw.trim()) {
      return {
        ok: false,
        status: 403,
        code: 'CONFIRMATION_REQUIRED',
        error:
          'A valid server-issued confirmation challenge token is required before sending.',
      };
    }

    const parts = params.tokenRaw.trim().split('.');
    if (parts.length !== 3 || parts[0] !== 'cck1') {
      return {
        ok: false,
        status: 403,
        code: 'INVALID_CONFIRMATION_TOKEN',
        error: 'Malformed wearer confirmation token.',
      };
    }

    const [, payloadB64, sigB64] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', resolveConfirmSecret()).update(payloadB64).digest()
    );
    const providedBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return {
        ok: false,
        status: 403,
        code: 'INVALID_CONFIRMATION_TOKEN',
        error: 'Wearer confirmation token signature check failed.',
      };
    }

    let payload: CareCueConfirmationPayload;
    try {
      payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as CareCueConfirmationPayload;
    } catch {
      return {
        ok: false,
        status: 403,
        code: 'INVALID_CONFIRMATION_TOKEN',
        error: 'Wearer confirmation token payload could not be parsed.',
      };
    }

    if (
      payload.typ !== 'carecue_confirm_v1' ||
      typeof payload.jti !== 'string' ||
      typeof payload.actorId !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return {
        ok: false,
        status: 403,
        code: 'INVALID_CONFIRMATION_TOKEN',
        error: 'Wearer confirmation token fields are invalid.',
      };
    }

    const currentSec = Math.floor(nowMs() / 1000);
    if (payload.exp <= currentSec) {
      pendingChallenges.delete(payload.jti);
      return {
        ok: false,
        status: 403,
        code: 'CONFIRMATION_EXPIRED',
        error: 'Wearer confirmation challenge expired. Stage the confirmation screen again.',
      };
    }

    if (payload.actorId !== params.actorId) {
      return {
        ok: false,
        status: 403,
        code: 'CONFIRMATION_ACTOR_MISMATCH',
        error: 'Wearer confirmation token belongs to a different authenticated session.',
      };
    }

    if (payload.action !== params.action || payload.messageId !== params.messageId) {
      return {
        ok: false,
        status: 403,
        code: 'CONFIRMATION_MISMATCH',
        error: 'Wearer confirmation token does not match the target thread or action.',
      };
    }

    const expectedHash = sha256Hex(normalizeReplyForHash(params.replyText));
    if (payload.payloadHash !== expectedHash) {
      return {
        ok: false,
        status: 403,
        code: 'CONFIRMATION_MISMATCH',
        error: 'Reply text changed after staging confirmation. Re-stage to generate a fresh challenge.',
      };
    }

    const tracked = pendingChallenges.get(payload.jti);
    if (!tracked || tracked.consumed) {
      return {
        ok: false,
        status: 409,
        code: 'CONFIRMATION_REPLAYED',
        error: 'Wearer confirmation challenge was already used or invalidated.',
      };
    }

    if (tracked.expMs <= nowMs()) {
      pendingChallenges.delete(payload.jti);
      return {
        ok: false,
        status: 403,
        code: 'CONFIRMATION_EXPIRED',
        error: 'Wearer confirmation challenge expired. Stage the confirmation screen again.',
      };
    }

    tracked.consumed = true;
    return { ok: true };
  }

  function enforceSameOriginIfPresent(req: Request): void {
    const originRaw = req.headers.origin;
    if (typeof originRaw !== 'string' || !originRaw.trim()) {
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(originRaw.trim());
    } catch {
      throw new HttpAuthError(403, 'Malformed Origin header blocked.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new HttpAuthError(403, 'Unsupported Origin scheme blocked.');
    }
    const rawHost =
      (typeof req.headers['x-forwarded-host'] === 'string' && req.headers['x-forwarded-host']) ||
      req.headers.host ||
      '';
    const expectedHost = rawHost.split(',')[0].trim().toLowerCase();
    if (!expectedHost) {
      return;
    }
    const originHost = parsed.host.toLowerCase();
    const isLocalHostPair =
      (expectedHost.startsWith('127.0.0.1') || expectedHost.startsWith('localhost')) &&
      (originHost.startsWith('127.0.0.1') || originHost.startsWith('localhost'));
    if (originHost !== expectedHost && !isLocalHostPair) {
      throw new HttpAuthError(403, 'Cross-origin POST request blocked by CareCue CSRF guard.');
    }
  }

  async function resolveCareCueActor(
    req: Request,
    requiredLevel: 'optional' | 'authenticated' | 'wearer_verified'
  ): Promise<VerifiedCareCueActor> {
    const authHeader = (req.headers.authorization || '').trim();
    if (!authHeader) {
      if (requiredLevel === 'optional') {
        return {
          authenticated: false,
          scope: 'unauthenticated',
          actorId: 'anon',
          actorHint: null,
          canUseLiveTelegram: false,
        };
      }
      throw new HttpAuthError(
        401,
        'Authentication required. Sign in with Google or initialize a CareCue Guest Sandbox session.'
      );
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new HttpAuthError(401, 'Invalid Authorization scheme; Bearer token required.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new HttpAuthError(401, 'Empty Bearer token.');
    }

    let actor: VerifiedCareCueActor;
    if (token.startsWith('gdemo.')) {
      const guest = guestVerifier(token);
      actor = {
        authenticated: true,
        scope: 'guest_sandbox',
        actorId: `guest:${guest.sid}`,
        actorHint: `Guest Sandbox (${guest.sid.slice(0, 8)})`,
        canUseLiveTelegram: false,
      };
    } else {
      const claims = await authVerifier(token);
      if (!claims?.sub) {
        throw new HttpAuthError(401, 'Verified authentication subject missing.');
      }
      const allowlist = resolveAuthorizedEmails();
      const emailLower = (claims.email || '').trim().toLowerCase();
      const emailVerified = claims.email_verified === true || claims.admin === true;
      const allowlisted = !allowlist || (Boolean(emailLower) && allowlist.has(emailLower));
      const canLive = emailVerified && allowlisted;

      actor = {
        authenticated: true,
        scope: canLive ? 'wearer_verified' : 'guest_sandbox',
        actorId: `uid:${claims.sub}`,
        actorHint: claims.email
          ? `${claims.email.split('@')[0]} (Verified)`
          : `User ${claims.sub.slice(0, 8)}`,
        canUseLiveTelegram: canLive,
        email: claims.email,
      };
    }

    if (requiredLevel === 'wearer_verified' && !actor.canUseLiveTelegram) {
      appendAudit(
        'AUTH_BLOCKED',
        `Blocked live Telegram endpoint for ${actor.scope} session (${actor.actorId.slice(0, 14)}).`,
        'system'
      );
      throw new HttpAuthError(
        403,
        'Authorized Dr. T wearer sign-in (verified email) is required for live Telegram Bot operations.'
      );
    }

    return actor;
  }

  function applyRateLimit(
    actor: VerifiedCareCueActor,
    req: Request,
    bucketPrefix: string,
    maxRequests: number,
    windowMs: number
  ) {
    const callerKey = actor.authenticated ? actor.actorId : `ip:${req.ip || 'unknown'}`;
    rateLimiter(`carecue:${bucketPrefix}:${callerKey}`, maxRequests, windowMs);
  }

  function sendErrorResponse(res: Response, err: unknown) {
    if (err instanceof HttpAuthError) {
      return res.status(err.statusCode).json({
        code: err.statusCode === 403 && err.message.includes('CSRF')
          ? 'ORIGIN_MISMATCH'
          : err.statusCode === 403
            ? 'WEARER_AUTHORIZATION_REQUIRED'
            : err.code,
        error: sanitizeCareCueLogOrError(err.message),
      });
    }
    if (err instanceof RateLimitError) {
      return res.status(429).json({
        code: 'RATE_LIMITED',
        error: sanitizeCareCueLogOrError(err.message),
      });
    }
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: sanitizeCareCueLogOrError(err),
    });
  }

  function buildStatusPayload(
    actor: VerifiedCareCueActor,
    botError: string | null = null
  ): CareCueBotStatus {
    const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const defaultChatId = (process.env.TELEGRAM_DEFAULT_CHAT_ID || '').trim();
    const geminiConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());

    if (!actor.authenticated) {
      return {
        telegramConfigured: Boolean(botToken),
        defaultChatIdConfigured: Boolean(defaultChatId),
        defaultChatIdHint: null,
        sessionPaused: false,
        botVerified: false,
        botId: null,
        botUsername: null,
        botFirstName: null,
        botError: null,
        telegramHost: 'https://api.telegram.org',
        geminiConfigured,
        permissionBoundary: TELEGRAM_PERMISSION_BOUNDARY,
        messageCount: 0,
        auditCount: 0,
        lastDeliveryVerification: null,
        authRequired: true,
        authenticated: false,
        authScope: 'unauthenticated',
        actorHint: null,
        canUseLiveTelegram: false,
        confirmationChallengeRequired: true,
        rateLimitPolicy: 'per_actor_sliding_window',
      };
    }

    return {
      telegramConfigured: Boolean(botToken),
      defaultChatIdConfigured: Boolean(defaultChatId),
      defaultChatIdHint:
        actor.canUseLiveTelegram && defaultChatId ? maskChatId(defaultChatId) : null,
      sessionPaused: state.sessionPaused,
      botVerified: Boolean(botToken && state.cachedBot),
      botId: actor.canUseLiveTelegram ? state.cachedBot?.id ?? null : null,
      botUsername: state.cachedBot?.username ?? null,
      botFirstName: state.cachedBot?.firstName ?? null,
      botError,
      telegramHost: 'https://api.telegram.org',
      geminiConfigured,
      permissionBoundary: TELEGRAM_PERMISSION_BOUNDARY,
      messageCount: state.messages.length,
      auditCount: state.audit.length,
      lastDeliveryVerification: actor.canUseLiveTelegram
        ? state.lastDeliveryVerification
        : null,
      authRequired: true,
      authenticated: true,
      authScope: actor.scope,
      actorHint: actor.actorHint,
      canUseLiveTelegram: actor.canUseLiveTelegram,
      confirmationChallengeRequired: true,
      rateLimitPolicy: 'per_actor_sliding_window',
      allowedTestChatCount: actor.canUseLiveTelegram ? resolveAllowedTestChatIds().allowed.size : 0,
      demoTargetReady: Boolean(botToken && resolveAllowedTestChatIds().allowed.size > 0),
    };
  }

  // Mint short-lived HMAC-signed Guest Sandbox session (synthetic demo only)
  router.post('/auth/guest', (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      rateLimiter(`carecue:auth-guest:ip:${req.ip || 'unknown'}`, 20, 60_000);
      const minted = guestMinter();
      return res.json({
        token: minted.token,
        sessionId: minted.sessionId,
        expiresInSeconds: minted.expiresInSeconds,
        scope: 'guest_sandbox',
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  // Public minimal status vs authenticated diagnostic status
  router.get('/status', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCareCueActor(req, 'optional');
      applyRateLimit(actor, req, 'read', 60, 60_000);

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      let botError: string | null = null;

      if (actor.canUseLiveTelegram && botToken && !state.cachedBot && !state.sessionPaused) {
        try {
          const me = await getBotInfoFn(botToken);
          state.cachedBot = { id: me.id, username: me.username, firstName: me.firstName };
        } catch (err) {
          botError = sanitizeCareCueLogOrError(err);
        }
      }

      return res.json(buildStatusPayload(actor, botError));
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  // Mint single-use, session-bound wearer confirmation challenge token
  router.post('/confirm/challenge', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'confirm', 15, 60_000);

      const action = req.body?.action;
      if (action !== 'reply_send' && action !== 'test_send') {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'action must be "reply_send" or "test_send".',
        });
      }

      if (action === 'test_send' && !actor.canUseLiveTelegram) {
        return res.status(403).json({
          code: 'WEARER_AUTHORIZATION_REQUIRED',
          error: 'Authorized Dr. T wearer sign-in is required to stage live Telegram test sends.',
        });
      }

      const messageId =
        action === 'reply_send' ? sanitizeText(req.body?.messageId, 120) : '__test_send__';
      if (action === 'reply_send' && !messageId) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'messageId is required for reply_send confirmation challenges.',
        });
      }

      const rawReply =
        action === 'test_send'
          ? sanitizeText(req.body?.replyText, MAX_REPLY_TEXT_LEN) ||
            'Dr. T CareCue G2 verification check: live Telegram Bot API delivery confirmed.'
          : sanitizeText(req.body?.replyText, MAX_REPLY_TEXT_LEN);

      if (!rawReply) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'Non-empty replyText is required to stage a confirmation challenge.',
        });
      }

      if (action === 'reply_send') {
        const target = state.messages.find((m) => m.id === messageId);
        if (!target) {
          return res.status(404).json({
            code: 'MESSAGE_NOT_FOUND',
            error: `Message "${messageId}" was not found.`,
          });
        }
        if (target.source === 'telegram_bot_api' && !actor.canUseLiveTelegram) {
          return res.status(403).json({
            code: 'WEARER_AUTHORIZATION_REQUIRED',
            error:
              'Authorized Dr. T wearer sign-in is required to confirm live Telegram replies.',
          });
        }
        if (target.status === 'REPLIED') {
          return res.status(409).json({
            code: 'DUPLICATE_SEND_PREVENTED',
            error: 'A reply has already been sent for this message; duplicate sends are blocked.',
          });
        }
      }

      const minted = mintConfirmationToken({
        actorId: actor.actorId,
        action,
        messageId,
        replyText: rawReply,
      });

      appendAudit(
        'CONFIRMATION_CHALLENGE_MINTED',
        `Issued ${minted.ttlSeconds}s single-use ${action} challenge for ${actor.scope}.`,
        'system',
        action === 'reply_send' ? messageId : undefined
      );

      return res.json({
        token: minted.token,
        expiresAt: minted.expiresAt,
        ttlSeconds: minted.ttlSeconds,
        action,
        messageId: action === 'reply_send' ? messageId : undefined,
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/telegram/session', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'wearer_verified');
      applyRateLimit(actor, req, 'session', 15, 60_000);

      if (typeof req.body?.paused !== 'boolean') {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'Boolean field "paused" is required.',
        });
      }
      state.sessionPaused = req.body.paused;
      appendAudit(
        'TELEGRAM_SESSION_TOGGLED',
        state.sessionPaused
          ? 'Wearer paused/disconnected active Telegram session from CareCue Settings.'
          : 'Wearer reconnected Telegram session from CareCue Settings.',
        'system'
      );
      return res.json({
        ok: true,
        sessionPaused: state.sessionPaused,
        status: buildStatusPayload(actor, null),
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/telegram/verify-bot', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'wearer_verified');
      applyRateLimit(actor, req, 'verify-bot', 15, 60_000);

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      if (!botToken) {
        return res.status(400).json({
          code: 'BOT_NOT_CONFIGURED',
          error: 'TELEGRAM_BOT_TOKEN is not configured on the backend.',
        });
      }
      if (state.sessionPaused) {
        return res.status(409).json({
          code: 'SESSION_PAUSED',
          error:
            'Telegram session is paused in CareCue Settings. Reconnect first to verify the bot.',
        });
      }

      const me = await getBotInfoFn(botToken);
      state.cachedBot = { id: me.id, username: me.username, firstName: me.firstName };
      appendAudit(
        'TELEGRAM_BOT_VERIFIED',
        `Verified Telegram bot @${me.username} (ID ${me.id}) via getMe.`,
        'telegram_bot_api'
      );
      return res.json({
        ok: true,
        bot: me,
        status: buildStatusPayload(actor, null),
      });
    } catch (err) {
      if (err instanceof HttpAuthError || err instanceof RateLimitError) {
        return sendErrorResponse(res, err);
      }
      return res.status(502).json({
        code: 'TELEGRAM_VERIFY_FAILED',
        error: sanitizeCareCueLogOrError(err),
      });
    }
  });

  router.post('/telegram/test-send', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'wearer_verified');
      applyRateLimit(actor, req, 'send', 10, 60_000);

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      const wearerConfirmed = req.body?.wearerConfirmed === true;
      const text =
        sanitizeText(req.body?.text, 400) ||
        'Dr. T CareCue G2 verification check: live Telegram Bot API delivery confirmed.';

      if (!wearerConfirmed) {
        appendAudit(
          'REPLY_BLOCKED_UNCONFIRMED',
          'Blocked outbound Telegram test send: explicit wearer confirmation was not true.',
          'system'
        );
        return res.status(403).json({
          code: 'CONFIRMATION_REQUIRED',
          error: 'Explicit user confirmation is required before sending any Telegram message.',
        });
      }

      const challengeCheck = verifyAndConsumeConfirmationToken({
        tokenRaw: req.body?.confirmationToken,
        actorId: actor.actorId,
        action: 'test_send',
        messageId: '__test_send__',
        replyText: text,
      });

      if (!challengeCheck.ok) {
        appendAudit(
          'CONFIRMATION_TOKEN_REJECTED',
          `Blocked test-send (${challengeCheck.code}).`,
          'system'
        );
        return res.status(challengeCheck.status).json({
          code: challengeCheck.code,
          error: challengeCheck.error,
        });
      }

      if (state.sessionPaused) {
        return res.status(409).json({
          code: 'SESSION_PAUSED',
          error: 'Telegram session is paused in CareCue Settings. Reconnect before sending.',
        });
      }

      const { primary: defaultChatId, allowed: allowedTestChats } = resolveAllowedTestChatIds();
      const requestedChatId = sanitizeText(req.body?.chatId, 64);
      const targetChatId = requestedChatId || defaultChatId || '';

      if (!botToken) {
        return res.status(400).json({
          code: 'BOT_NOT_CONFIGURED',
          error: 'TELEGRAM_BOT_TOKEN is not configured on the backend.',
        });
      }

      if (allowedTestChats.size === 0 || !targetChatId) {
        return res.status(400).json({
          code: 'DEFAULT_CHAT_ID_NOT_CONFIGURED',
          error: 'TELEGRAM_DEFAULT_CHAT_ID is not configured on the backend.',
        });
      }

      if (!allowedTestChats.has(targetChatId)) {
        appendAudit(
          'AUTH_BLOCKED',
          'Blocked Telegram test-send to non-allowlisted chat ID.',
          'system'
        );
        return res.status(403).json({
          code: 'CHAT_NOT_ALLOWLISTED',
          error: 'Requested target chat ID is not in the configured CareCue test-chat allowlist.',
        });
      }

      const result = await sendMsgFn(botToken, targetChatId, text);
      if (!result.ok) {
        const failedVerification: CareCueDeliveryVerification = {
          ok: false,
          sentAt: result.sentAt,
          maskedChatId: maskChatId(targetChatId),
          previewText: `[${text.length} chars]`,
          error: sanitizeCareCueLogOrError(result.error || 'Telegram sendMessage failed.'),
        };
        state.lastDeliveryVerification = failedVerification;
        return res.status(502).json({
          code: 'TELEGRAM_SEND_FAILED',
          error: failedVerification.error,
          deliveryVerification: failedVerification,
        });
      }

      const verification: CareCueDeliveryVerification = {
        ok: true,
        telegramMessageId: result.telegramMessageId,
        sentAt: result.sentAt,
        maskedChatId: maskChatId(targetChatId),
        previewText: `[Confirmed test delivery · ${text.length} chars]`,
      };
      state.lastDeliveryVerification = verification;

      appendAudit(
        'TEST_MESSAGE_SENT',
        `Sent confirmed test message (msg_id=${result.telegramMessageId}) to configured chat ${verification.maskedChatId}.`,
        'telegram_bot_api'
      );

      return res.json({
        ok: true,
        deliveryVerification: verification,
        status: buildStatusPayload(actor, null),
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.get('/messages', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'read', 60, 60_000);

      const visibleMessages = actor.canUseLiveTelegram
        ? state.messages
        : state.messages.filter((m) => m.source !== 'telegram_bot_api');

      const sorted = [...visibleMessages].sort(
        (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
      );
      return res.json({ messages: sorted });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/telegram/poll', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'wearer_verified');
      applyRateLimit(actor, req, 'poll', 15, 60_000);

      if (state.sessionPaused) {
        return res.status(409).json({
          code: 'SESSION_PAUSED',
          error: 'Telegram session is paused in CareCue Settings. Reconnect before polling updates.',
        });
      }

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      if (!botToken) {
        return res.status(400).json({
          code: 'BOT_NOT_CONFIGURED',
          error:
            'TELEGRAM_BOT_TOKEN is not configured on the server. Set it in server environment variables or use Simulate Incoming Message to test the full G2 flow.',
        });
      }

      const poll = await pollUpdatesFn(botToken, state.telegramOffset);
      if (!poll.ok) {
        return res.status(502).json({
          code: 'TELEGRAM_UPSTREAM_ERROR',
          error: sanitizeCareCueLogOrError(poll.error || 'Failed to poll Telegram Bot API.'),
        });
      }

      if (poll.bot) {
        state.cachedBot = {
          id: poll.bot.id,
          username: poll.bot.username,
          firstName: poll.bot.firstName,
        };
      }
      if (poll.nextOffset) {
        state.telegramOffset = poll.nextOffset;
      }

      let added = 0;
      const existingIds = new Set(state.messages.map((m) => m.id));
      for (const incoming of poll.messages) {
        if (!existingIds.has(incoming.id)) {
          state.messages.unshift(incoming);
          existingIds.add(incoming.id);
          added += 1;
        }
      }

      appendAudit(
        'TELEGRAM_POLLED',
        `Polled @${poll.bot?.username || 'bot'}: ${poll.messages.length} updates inspected, ${added} new messages queued.`,
        'telegram_bot_api'
      );

      return res.json({
        ok: true,
        bot: poll.bot,
        added,
        messages: [...state.messages].sort(
          (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
        ),
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/telegram/simulate', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'simulate', 15, 60_000);

      const senderName = sanitizeText(req.body?.senderName, 60);
      const senderHandle = sanitizeText(req.body?.senderHandle, 40);
      const rawText = sanitizeText(req.body?.rawText, 600);
      const chatType =
        req.body?.chatType === 'group_supergroup' ? 'group_supergroup' : 'private_bot_chat';

      if (!senderName || !rawText) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'Both senderName and rawText are required to simulate an incoming Telegram message.',
        });
      }

      const item: CareCueMessageItem = {
        id: `sim-tg-${nowMs()}-${crypto.randomBytes(3).toString('hex')}`,
        telegramChatId: `sim-chat-${nowMs()}`,
        senderName,
        senderHandle: senderHandle || `@${senderName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        chatType,
        receivedAt: new Date(nowMs()).toISOString(),
        rawText,
        source: 'simulated_webhook',
        status: 'UNREAD',
      };

      state.messages.unshift(item);
      appendAudit(
        'MESSAGE_SIMULATED',
        `Simulated incoming Telegram note (${rawText.length} chars) from ${item.senderHandle}.`,
        'simulated_webhook',
        item.id
      );

      return res.status(201).json({ message: item });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/ai/summarize', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'summarize', 15, 60_000);

      const messageId = sanitizeText(req.body?.messageId, 120);
      if (!messageId) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'messageId is required.',
        });
      }

      const target = state.messages.find((m) => m.id === messageId);
      if (!target) {
        return res.status(404).json({
          code: 'MESSAGE_NOT_FOUND',
          error: `Message "${messageId}" was not found in the active queue.`,
        });
      }
      if (target.source === 'telegram_bot_api' && !actor.canUseLiveTelegram) {
        return res.status(403).json({
          code: 'WEARER_AUTHORIZATION_REQUIRED',
          error: 'Authorized Dr. T wearer sign-in is required for live Telegram threads.',
        });
      }

      const summary = await summarizeMessageForG2(target, getGemini());
      target.summary = summary;
      if (target.status === 'UNREAD') {
        target.status = 'SUMMARIZED';
      }

      appendAudit(
        'AI_SUMMARIZED',
        `Generated G2 glance summary (${summary.modelProvider}, urgency=${summary.urgency}) with ${summary.drafts.length} unverified drafts.`,
        target.source,
        target.id
      );

      return res.json({ message: target, summary });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/telegram/send', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'send', 10, 60_000);

      const messageId = sanitizeText(req.body?.messageId, 120);
      const replyText = sanitizeText(req.body?.replyText, MAX_REPLY_TEXT_LEN);
      const wearerConfirmed = req.body?.wearerConfirmed === true;

      if (!messageId || !replyText) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          error: 'messageId and non-empty replyText are required.',
        });
      }

      if (!wearerConfirmed) {
        appendAudit(
          'REPLY_BLOCKED_UNCONFIRMED',
          'Blocked outbound Telegram send: explicit wearer confirmation was not true.',
          'system',
          messageId
        );
        return res.status(403).json({
          code: 'CONFIRMATION_REQUIRED',
          error:
            'Wearer confirmation is required before sending any Telegram reply from CareCue G2.',
        });
      }

      const target = state.messages.find((m) => m.id === messageId);
      if (!target) {
        return res.status(404).json({
          code: 'MESSAGE_NOT_FOUND',
          error: `Message "${messageId}" was not found.`,
        });
      }

      if (target.source === 'telegram_bot_api' && !actor.canUseLiveTelegram) {
        appendAudit(
          'AUTH_BLOCKED',
          `Blocked live Telegram reply by unauthorized scope (${actor.scope}).`,
          target.source,
          target.id
        );
        return res.status(403).json({
          code: 'WEARER_AUTHORIZATION_REQUIRED',
          error:
            'Authorized Dr. T wearer sign-in (verified email) is required to send live Telegram replies.',
        });
      }

      const challengeCheck = verifyAndConsumeConfirmationToken({
        tokenRaw: req.body?.confirmationToken,
        actorId: actor.actorId,
        action: 'reply_send',
        messageId,
        replyText,
      });

      if (!challengeCheck.ok) {
        appendAudit(
          'CONFIRMATION_TOKEN_REJECTED',
          `Blocked send for ${messageId} (${challengeCheck.code}).`,
          target.source,
          target.id
        );
        return res.status(challengeCheck.status).json({
          code: challengeCheck.code,
          error: challengeCheck.error,
        });
      }

      if (state.sessionPaused) {
        return res.status(409).json({
          code: 'SESSION_PAUSED',
          error: 'Telegram session is paused in CareCue Settings. Reconnect before sending.',
        });
      }

      if (inFlightMessageIds.has(messageId) || target.status === 'REPLIED') {
        appendAudit(
          'REPLY_BLOCKED_DUPLICATE',
          `Blocked duplicate reply attempt for message ${messageId}.`,
          target.source,
          target.id
        );
        return res.status(409).json({
          code: 'DUPLICATE_SEND_PREVENTED',
          error: 'A reply has already been sent for this message; duplicate sends are blocked.',
        });
      }

      inFlightMessageIds.add(messageId);
      try {
        const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
        const shouldSendLive = target.source === 'telegram_bot_api' && Boolean(botToken);

        if (shouldSendLive && target.id.startsWith('tg-e2e-')) {
          const { allowed } = resolveAllowedTestChatIds();
          if (!allowed.has(target.telegramChatId)) {
            return res.status(403).json({
              code: 'CHAT_NOT_ALLOWLISTED',
              error: 'E2E test dispatch blocked: target chat ID is not allowlisted.',
            });
          }
        }

        if (shouldSendLive) {
          const result = await sendMsgFn(
            botToken,
            target.telegramChatId,
            replyText,
            target.telegramMessageId
          );
          if (!result.ok) {
            return res.status(502).json({
              code: 'TELEGRAM_SEND_FAILED',
              error: sanitizeCareCueLogOrError(result.error || 'Telegram sendMessage failed.'),
            });
          }

          target.status = 'REPLIED';
          target.sentReply = {
            text: replyText,
            sentAt: result.sentAt,
            deliveryMode: 'telegram_bot_api',
            telegramResultMessageId: result.telegramMessageId,
          };
          state.lastDeliveryVerification = {
            ok: true,
            telegramMessageId: result.telegramMessageId,
            sentAt: result.sentAt,
            maskedChatId: maskChatId(target.telegramChatId),
            previewText: `[Confirmed reply · ${replyText.length} chars]`,
          };
        } else {
          target.status = 'REPLIED';
          target.sentReply = {
            text: replyText,
            sentAt: new Date(nowMs()).toISOString(),
            deliveryMode: 'simulated_local',
          };
        }

        appendAudit(
          'REPLY_CONFIRMED_AND_SENT',
          `Wearer confirmed (${actor.scope}) and dispatched reply (${replyText.length} chars) via ${target.sentReply.deliveryMode}.`,
          target.source,
          target.id
        );

        return res.json({
          ok: true,
          message: target,
          deliveryMode: target.sentReply.deliveryMode,
        });
      } finally {
        inFlightMessageIds.delete(messageId);
      }
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.get('/audit', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'read', 60, 60_000);
      return res.json({ entries: state.audit });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  router.post('/demo/reset', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'reset', 15, 60_000);

      // Preserve live Telegram threads if a guest resets; full reset allowed for verified wearer or sandbox-only items
      if (!actor.canUseLiveTelegram) {
        const liveThreads = state.messages.filter((m) => m.source === 'telegram_bot_api');
        state.messages = [...liveThreads, ...createSyntheticDemoMessages()];
      } else {
        state.messages = createSyntheticDemoMessages();
        state.sessionPaused = false;
      }
      state.audit = [];
      appendAudit(
        'DEMO_RESET',
        `Reset CareCue G2 synthetic demo queue (${actor.scope}).`,
        'synthetic_demo'
      );
      return res.json({
        ok: true,
        messages: actor.canUseLiveTelegram
          ? state.messages
          : state.messages.filter((m) => m.source !== 'telegram_bot_api'),
        audit: state.audit,
        status: buildStatusPayload(actor, null),
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  // Guided One-Tap E2E Demo Stage: retrieves real Telegram update or stages designated E2E prompt strictly for allowlisted test chat / simulated mode
  router.post('/demo/e2e-stage', async (req: Request, res: Response) => {
    try {
      enforceSameOriginIfPresent(req);
      const requestedMode = req.body?.mode === 'live' ? 'live' : 'simulated';
      const actor = await resolveCareCueActor(
        req,
        requestedMode === 'live' ? 'wearer_verified' : 'authenticated'
      );
      applyRateLimit(actor, req, 'demo-stage', 15, 60_000);

      const sampleRawText =
        "Hi! Just confirming our project meeting tomorrow at 10:00 AM. Please bring the latest CareCue demo. Can you confirm that you'll be there?";

      if (requestedMode === 'live') {
        if (state.sessionPaused) {
          return res.status(409).json({
            code: 'SESSION_PAUSED',
            error: 'Telegram session is paused in CareCue Settings. Reconnect before staging live E2E.',
          });
        }
        const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
        if (!botToken) {
          return res.status(400).json({
            code: 'BOT_NOT_CONFIGURED',
            error: 'TELEGRAM_BOT_TOKEN is not configured on the server.',
          });
        }
        const { primary: defaultChatId, allowed: allowedTestChats } = resolveAllowedTestChatIds();
        if (!defaultChatId || allowedTestChats.size === 0) {
          return res.status(400).json({
            code: 'DEFAULT_CHAT_ID_NOT_CONFIGURED',
            error: 'TELEGRAM_DEFAULT_CHAT_ID must be configured for allowlisted live E2E testing.',
          });
        }

        const poll = await pollUpdatesFn(botToken, state.telegramOffset);
        if (!poll.ok) {
          return res.status(502).json({
            code: 'TELEGRAM_UPSTREAM_ERROR',
            error: sanitizeCareCueLogOrError(poll.error || 'Failed to poll Telegram Bot API.'),
          });
        }
        if (poll.bot) {
          state.cachedBot = {
            id: poll.bot.id,
            username: poll.bot.username,
            firstName: poll.bot.firstName,
          };
        }
        if (poll.nextOffset) {
          state.telegramOffset = poll.nextOffset;
        }

        const existingIds = new Set(state.messages.map((m) => m.id));
        const newlyAddedLive: CareCueMessageItem[] = [];
        for (const incoming of poll.messages) {
          if (!existingIds.has(incoming.id)) {
            state.messages.unshift(incoming);
            existingIds.add(incoming.id);
            newlyAddedLive.push(incoming);
          }
        }

        const allowlistedUnread =
          newlyAddedLive.find(
            (m) => m.status !== 'REPLIED' && allowedTestChats.has(m.telegramChatId)
          ) ||
          state.messages.find(
            (m) =>
              m.source === 'telegram_bot_api' &&
              m.status !== 'REPLIED' &&
              !m.id.startsWith('tg-e2e-') &&
              allowedTestChats.has(m.telegramChatId)
          );

        if (allowlistedUnread) {
          appendAudit(
            'TELEGRAM_POLLED',
            `Retrieved live Telegram message from allowlisted chat ${maskChatId(allowlistedUnread.telegramChatId)}.`,
            'telegram_bot_api',
            allowlistedUnread.id
          );
          return res.status(200).json({
            ok: true,
            mode: 'live',
            inboundOrigin: 'telegram_getUpdates',
            maskedChatId: maskChatId(allowlistedUnread.telegramChatId),
            bot: state.cachedBot,
            message: allowlistedUnread,
            messages: [...state.messages].sort(
              (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
            ),
          });
        }

        const allowSampleFallback = req.body?.allowSampleFallback !== false;
        if (!allowSampleFallback) {
          return res.status(404).json({
            code: 'NO_LIVE_UPDATES',
            error:
              'No new unread Telegram updates waiting in @' +
              (state.cachedBot?.username || 'bot') +
              ' inbox yet.',
          });
        }

        const stagedLive: CareCueMessageItem = {
          id: `tg-e2e-${nowMs()}-${crypto.randomBytes(3).toString('hex')}`,
          telegramChatId: defaultChatId,
          senderName: 'Project Sync (Designated Test Chat)',
          senderHandle: `@test_chat_${defaultChatId.slice(-4)}`,
          chatType: 'private_bot_chat',
          receivedAt: new Date(nowMs()).toISOString(),
          rawText: sampleRawText,
          source: 'telegram_bot_api',
          status: 'UNREAD',
        };
        state.messages.unshift(stagedLive);
        appendAudit(
          'MESSAGE_SIMULATED',
          `Staged designated meeting prompt for allowlisted live test chat ${maskChatId(defaultChatId)}.`,
          'telegram_bot_api',
          stagedLive.id
        );

        return res.status(201).json({
          ok: true,
          mode: 'live',
          inboundOrigin: 'designated_sample_for_live_test_chat',
          maskedChatId: maskChatId(defaultChatId),
          bot: state.cachedBot,
          message: stagedLive,
          messages: [...state.messages].sort(
            (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
          ),
        });
      }

      // Simulated safe demo fixture mode (does NOT touch live Telegram)
      const simItem: CareCueMessageItem = {
        id: `sim-e2e-${nowMs()}-${crypto.randomBytes(3).toString('hex')}`,
        telegramChatId: 'sim-test-chat-0000',
        senderName: 'Alex Morgan (Simulated)',
        senderHandle: '@alex_demo',
        chatType: 'private_bot_chat',
        receivedAt: new Date(nowMs()).toISOString(),
        rawText: sampleRawText,
        source: 'simulated_webhook',
        status: 'UNREAD',
      };
      state.messages.unshift(simItem);
      appendAudit(
        'MESSAGE_SIMULATED',
        `Staged simulated E2E test message (${sampleRawText.length} chars).`,
        'simulated_webhook',
        simItem.id
      );

      const visible = actor.canUseLiveTelegram
        ? state.messages
        : state.messages.filter((m) => m.source !== 'telegram_bot_api');

      return res.status(201).json({
        ok: true,
        mode: 'simulated',
        inboundOrigin: 'simulated_fixture',
        maskedChatId: 'SIMULATED',
        bot: null,
        message: simItem,
        messages: [...visible].sort(
          (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
        ),
      });
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  // Expose checked-in verified CLI suite baselines for the on-screen Test Report
  router.get('/demo/baselines', async (req: Request, res: Response) => {
    try {
      const actor = await resolveCareCueActor(req, 'authenticated');
      applyRateLimit(actor, req, 'read', 60, 60_000);
      const snapshotPath = path.join(process.cwd(), 'even-g2-carecue', 'verificationSnapshot.json');
      if (!fs.existsSync(snapshotPath)) {
        return res.json({
          generatedAt: new Date(nowMs()).toISOString(),
          checks: [],
        });
      }
      const parsed = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
      return res.json(parsed);
    } catch (err) {
      return sendErrorResponse(res, err);
    }
  });

  return router;
}

export function registerCareCueRoutes(
  app: express.Application,
  getGemini: () => GoogleGenAI | null,
  options: CareCueRouterOptions = {}
) {
  app.use('/api/carecue', createCareCueRouter(getGemini, options));
}
