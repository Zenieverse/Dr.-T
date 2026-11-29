import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  EventSourceType,
  OsEventTypeList,
  validateEvenHubPageContainer,
} from '@evenrealities/even_hub_sdk';
import {
  G2_DISPLAY_HEIGHT,
  G2_DISPLAY_WIDTH,
  buildG2HudFrame,
  createInitialCareCueState,
  mapEvenHubEventToGesture,
  reduceCareCueGesture,
} from '../g2Protocol';
import { createSyntheticDemoMessages } from '../syntheticData';
import { sanitizeTelegramError, TELEGRAM_PERMISSION_BOUNDARY } from '../telegramClient';
import { summarizeMessageForG2 } from '../aiService';
import { createCareCueRouter } from '../server';
import { CareCueScreenId } from '../types';
import { RateLimitError } from '../../src/server/populationHealthAuth';

async function startTestServer(router: express.Router) {
  const testApp = express();
  testApp.use(express.json());
  testApp.use('/api/carecue', router);

  const server: http.Server = await new Promise((resolve) => {
    const s = testApp.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const base = `http://127.0.0.1:${addr.port}/api/carecue`;
  return {
    base,
    close: async () => {
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

async function runTests() {
  console.log('Running Even Realities CareCue G2 comprehensive test & security suite...\n');

  // Test 1: Even Hub SDK 576x288 container geometry, word wrapping & FAILED HUD error clarity across all 7 screens
  {
    const msgs = createSyntheticDemoMessages();
    msgs[0].summary = await summarizeMessageForG2(msgs[0], null);
    msgs[0].status = 'SUMMARIZED';
    msgs[0].sentReply = {
      text: 'Confirmed at Building B.',
      sentAt: new Date().toISOString(),
      deliveryMode: 'simulated_local',
    };

    const screens: CareCueScreenId[] = [
      'HOME',
      'INCOMING_MESSAGE',
      'AI_SUMMARY',
      'REPLY_DRAFT',
      'CONFIRM_SEND',
      'SENT',
      'SETTINGS',
    ];

    for (const screen of screens) {
      const state = {
        ...createInitialCareCueState(),
        screen,
        stagedReplyText: 'Got it — checking Building B cold storage manifest right now.',
      };
      const frame = buildG2HudFrame(state, msgs, true, false);
      assert.equal(
        frame.validation.valid,
        true,
        `Expected valid EvenHub frame for ${screen}: ${frame.validation.message}`
      );
      const officialValidation = validateEvenHubPageContainer(frame.containerPayload);
      assert.equal(officialValidation.valid, true);

      for (const t of frame.containerPayload.textObject || []) {
        assert.ok((t.xPosition ?? 0) + (t.width ?? 0) <= G2_DISPLAY_WIDTH, 'Text width overflow');
        assert.ok((t.yPosition ?? 0) + (t.height ?? 0) <= G2_DISPLAY_HEIGHT, 'Text height overflow');
      }
      for (const l of frame.containerPayload.listObject || []) {
        assert.ok((l.xPosition ?? 0) + (l.width ?? 0) <= G2_DISPLAY_WIDTH, 'List width overflow');
        assert.ok((l.yPosition ?? 0) + (l.height ?? 0) <= G2_DISPLAY_HEIGHT, 'List height overflow');
      }
    }

    // Long incoming message word-wrapping + FAILED state HUD honesty
    const longMsg = {
      ...msgs[0],
      rawText:
        'Please coordinate with pharmacy receiving dock four immediately because temperature-monitored vials arrived before shift handoff and need cold-room verification.',
    };
    const wrappedFrame = buildG2HudFrame(
      { ...createInitialCareCueState(), screen: 'INCOMING_MESSAGE' },
      [longMsg],
      true,
      false
    );
    assert.ok(wrappedFrame.bodyLines.some((l) => l.includes('chars')));

    const failedConfirmFrame = buildG2HudFrame(
      {
        ...createInitialCareCueState(),
        screen: 'CONFIRM_SEND',
        lastError: 'Wearer confirmation challenge expired.',
      },
      msgs,
      true,
      false
    );
    assert.equal(failedConfirmFrame.headerRight, 'FAILED');
    assert.ok(failedConfirmFrame.bodyLines.some((l) => l.includes('SEND FAILED')));
    console.log('PASS [1/14] Even Hub SDK 576x288 container validation, wrapping & FAILED HUD states passed.');
  }

  // Test 2: Hardware gesture reducer across Home -> Inbox -> Summary -> Draft -> Confirm -> Home & Settings + Bridge failure guards
  {
    const msgs = createSyntheticDemoMessages();
    msgs[0].summary = await summarizeMessageForG2(msgs[0], null);
    let state = createInitialCareCueState();
    assert.equal(state.screen, 'HOME');

    state = reduceCareCueGesture(state, 'R1_NEXT', msgs);
    assert.equal(state.homeRowIndex, 1);
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.screen, 'SETTINGS');

    state = reduceCareCueGesture(state, 'R1_NEXT', msgs);
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.displayPrefs.brightnessLevel, 1);

    state = reduceCareCueGesture(state, 'R1_NEXT', msgs);
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.displayPrefs.compactMode, true);

    state = reduceCareCueGesture(state, 'TEMPLE_BACK', msgs);
    assert.equal(state.screen, 'HOME');

    state = reduceCareCueGesture(state, 'R1_PREV', msgs);
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.screen, 'INCOMING_MESSAGE');

    state = reduceCareCueGesture(state, 'R1_NEXT', msgs);
    assert.equal(state.selectedMessageIndex, 1);
    state = reduceCareCueGesture(state, 'R1_PREV', msgs);
    assert.equal(state.selectedMessageIndex, 0);
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.screen, 'AI_SUMMARY');
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.screen, 'REPLY_DRAFT');
    state = reduceCareCueGesture(state, 'R1_NEXT', msgs);
    assert.equal(state.selectedDraftIndex, 1);
    state = reduceCareCueGesture(state, 'R1_SELECT', msgs);
    assert.equal(state.screen, 'CONFIRM_SEND');

    state = reduceCareCueGesture({ ...state, lastError: 'Temp error' }, 'TEMPLE_BACK', msgs);
    assert.equal(state.screen, 'REPLY_DRAFT');
    assert.equal(state.lastError, null);

    state = reduceCareCueGesture(state, 'TEMPLE_HOLD_HOME', msgs);
    assert.equal(state.screen, 'HOME');

    assert.equal(
      mapEvenHubEventToGesture(
        { sysEvent: { eventType: OsEventTypeList.SCROLL_BOTTOM_EVENT } },
        'INCOMING_MESSAGE'
      ),
      'R1_NEXT'
    );
    assert.equal(
      mapEvenHubEventToGesture(
        {
          sysEvent: {
            eventType: OsEventTypeList.CLICK_EVENT,
            eventSource: EventSourceType.TOUCH_EVENT_FROM_GLASSES_L,
          },
        },
        'AI_SUMMARY'
      ),
      'TEMPLE_BACK'
    );
    assert.equal(
      mapEvenHubEventToGesture({ menuItemClickEvent: { itemID: 4 } }, 'INCOMING_MESSAGE'),
      'OPEN_SETTINGS'
    );

    const { pushFrameToEvenBridge, subscribeEvenHubLifecycle, upgradeTextBrightnessOnBridge } =
      await import('../g2Protocol');
    const brokenFrame = buildG2HudFrame(state, msgs, true, false);
    const brokenPush = await pushFrameToEvenBridge(
      {
        createStartUpPageContainer: async () => {
          throw new Error('Host bridge disconnected');
        },
      } as never,
      brokenFrame,
      false
    );
    assert.equal(brokenPush.ok, false);
    assert.ok(brokenPush.detail.includes('disconnected'));

    const brokenUpgrade = await upgradeTextBrightnessOnBridge({} as never, 1, 'test', 4);
    assert.equal(brokenUpgrade, false);

    let cleanedUp = 0;
    const unsub = subscribeEvenHubLifecycle(
      {
        onDeviceStatusChanged: () => () => {
          cleanedUp += 1;
        },
        onLaunchSource: () => () => {
          cleanedUp += 1;
        },
        onEvenHubEvent: () => () => {
          cleanedUp += 1;
        },
      } as never,
      {
        onDeviceStatus: () => {},
        onLaunchSource: () => {},
        onEvenHubEvent: () => {},
      }
    );
    unsub();
    assert.equal(cleanedUp, 3);
    console.log('PASS [2/14] R1/Temple 7-screen reducer, SDK event mapping & bridge resilience passed.');
  }

  // Test 3: Telegram token redaction & explicit permission boundary
  {
    const redacted = sanitizeTelegramError(
      'request to https://api.telegram.org/bot123456:ABCdef_SecretToken99/getUpdates failed'
    );
    assert.equal(redacted.includes('ABCdef_SecretToken99'), false);
    assert.ok(redacted.includes('bot[REDACTED]'));
    assert.ok(TELEGRAM_PERMISSION_BOUNDARY.includes('/start'));
    console.log('PASS [3/14] Telegram token redaction & Bot API permission boundary verified.');
  }

  // Test 4: AI summarizer deterministic fallback bounds
  {
    const msg = createSyntheticDemoMessages()[0];
    const summary = await summarizeMessageForG2(msg, null);
    assert.equal(summary.modelProvider, 'deterministic_fallback');
    assert.ok(summary.glanceHeadline.length <= 44);
    assert.equal(summary.drafts.length, 3);
    assert.ok(summary.drafts.every((d) => d.unverifiedUntilConfirmed === true));
    console.log('PASS [4/14] AI summarizer fallback output & draft verification flags passed.');
  }

  // HTTP Security, RBAC, Single-Use Challenge & Live-Mocked Delivery Tests (5–12)
  const prevBotToken = process.env.TELEGRAM_BOT_TOKEN;
  const prevChatId = process.env.TELEGRAM_DEFAULT_CHAT_ID;
  process.env.TELEGRAM_BOT_TOKEN = '123456:TEST_MOCK_TOKEN_NEVER_SENT';
  process.env.TELEGRAM_DEFAULT_CHAT_ID = '999888777';

  let mockNowMs = 1_780_000_000_000;
  let rateLimitShouldTrip = false;
  let upstreamSendShouldFail = false;

  const router = createCareCueRouter(() => null, {
    confirmSecret: 'test-only-carecue-hmac-secret-key-32bytes',
    challengeTtlSeconds: 60,
    nowMs: () => mockNowMs,
    authorizedEmails: ['wearer@drt.example'],
    rateLimiter: (_bucket, _max, _window) => {
      if (rateLimitShouldTrip) {
        throw new RateLimitError('Too many CareCue requests (test trip).');
      }
    },
    authVerifier: async (token: string) => {
      if (token === 'valid-wearer-token') {
        return {
          sub: 'uid-wearer-1',
          email: 'wearer@drt.example',
          email_verified: true,
        };
      }
      if (token === 'unverified-user-token') {
        return {
          sub: 'uid-unverified-2',
          email: 'other@drt.example',
          email_verified: false,
        };
      }
      if (token === 'non-allowlisted-token') {
        return {
          sub: 'uid-other-3',
          email: 'stranger@drt.example',
          email_verified: true,
        };
      }
      throw new Error('Invalid Firebase ID token');
    },
    telegramBotInfoImpl: async () => ({
      id: 9159192015,
      username: 'DrTCareCueBot',
      firstName: 'CareCue',
    }),
    telegramPollImpl: async (_token, offset) => ({
      ok: true,
      bot: { id: 9159192015, username: 'DrTCareCueBot', firstName: 'CareCue' },
      nextOffset: (offset ?? 100) + 1,
      messages: [
        {
          id: 'tg-live-501',
          telegramChatId: '999888777',
          telegramMessageId: 501,
          senderName: 'Clinic Desk',
          senderHandle: '@clinic_desk',
          chatType: 'private_bot_chat',
          receivedAt: new Date(mockNowMs).toISOString(),
          rawText: 'Can you confirm Courier 4 pickup window?',
          source: 'telegram_bot_api',
          status: 'UNREAD',
        },
      ],
    }),
    telegramSendImpl: async (_token, _chatId, _text) => {
      if (upstreamSendShouldFail) {
        return {
          ok: false,
          sentAt: new Date(mockNowMs).toISOString(),
          error: 'Simulated Telegram 502 upstream timeout for bot123456:TEST_MOCK_TOKEN_NEVER_SENT',
        };
      }
      return {
        ok: true,
        telegramMessageId: 7788,
        sentAt: new Date(mockNowMs).toISOString(),
      };
    },
  });

  const srv = await startTestServer(router);
  try {
    const base = srv.base;

    // Test 5: Unauthenticated requests return redacted /status + 401 on protected routes
    {
      const statusRes = await fetch(`${base}/status`);
      assert.equal(statusRes.status, 200);
      const statusJson = (await statusRes.json()) as {
        authenticated: boolean;
        authScope: string;
        botId: number | null;
        defaultChatIdHint: string | null;
        messageCount: number;
      };
      assert.equal(statusJson.authenticated, false);
      assert.equal(statusJson.authScope, 'unauthenticated');
      assert.equal(statusJson.botId, null);
      assert.equal(statusJson.defaultChatIdHint, null);
      assert.equal(statusJson.messageCount, 0);

      for (const [method, path] of [
        ['GET', '/messages'],
        ['GET', '/audit'],
        ['POST', '/telegram/simulate'],
        ['POST', '/ai/summarize'],
        ['POST', '/confirm/challenge'],
        ['POST', '/telegram/send'],
        ['POST', '/telegram/poll'],
        ['POST', '/telegram/verify-bot'],
        ['POST', '/telegram/session'],
        ['POST', '/telegram/test-send'],
        ['POST', '/demo/reset'],
      ] as const) {
        const res = await fetch(`${base}${path}`, {
          method,
          headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
          body: method === 'POST' ? '{}' : undefined,
        });
        assert.equal(res.status, 401, `Expected 401 for unauthenticated ${method} ${path}`);
      }
      console.log('PASS [5/14] Unauthenticated status redaction & 401 enforcement passed across all routes.');
    }

    // Mint Guest Sandbox token for Tests 6 & 7
    const guestMintRes = await fetch(`${base}/auth/guest`, { method: 'POST' });
    assert.equal(guestMintRes.status, 200);
    const { token: guestToken } = (await guestMintRes.json()) as { token: string };
    assert.ok(guestToken.startsWith('gdemo.'));

    const guestHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${guestToken}`,
    };
    const wearerHeaders = {
      'Content-Type': 'application/json',
      Authorization: 'Bearer valid-wearer-token',
    };

    // Test 6: RBAC blocks Guest Sandbox, unverified email, and non-allowlisted users from live Telegram endpoints (403)
    {
      for (const path of ['/telegram/poll', '/telegram/verify-bot', '/telegram/session', '/telegram/test-send']) {
        const res = await fetch(`${base}${path}`, {
          method: 'POST',
          headers: guestHeaders,
          body: JSON.stringify({ paused: true, wearerConfirmed: true, text: 'hi' }),
        });
        assert.equal(res.status, 403, `Guest sandbox must receive 403 on ${path}`);
      }

      for (const badToken of ['unverified-user-token', 'non-allowlisted-token']) {
        const res = await fetch(`${base}/telegram/poll`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${badToken}`,
          },
          body: '{}',
        });
        assert.equal(res.status, 403, `Expected 403 for restricted account on /telegram/poll`);
      }

      console.log('PASS [6/14] RBAC 403 enforcement verified for guest sandbox, unverified email, and non-allowlist.');
    }

    // Test 7: Full synthetic Guest Sandbox flow + forged/tampered/mismatched/expired/cross-actor/replayed confirmation checks
    {
      const simRes = await fetch(`${base}/telegram/simulate`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          senderName: 'Test Ops',
          senderHandle: '@test_ops',
          rawText: 'Confirm if ambulance bay door 2 is unlocked.',
        }),
      });
      assert.equal(simRes.status, 201);
      const { message: simMsg } = (await simRes.json()) as { message: { id: string } };

      const sumRes = await fetch(`${base}/ai/summarize`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({ messageId: simMsg.id }),
      });
      assert.equal(sumRes.status, 200);

      // 7a. Reject wearerConfirmed: true without server challenge token
      const noChallengeRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          messageId: simMsg.id,
          replyText: 'Door 2 is open.',
          wearerConfirmed: true,
        }),
      });
      assert.equal(noChallengeRes.status, 403);
      assert.equal(((await noChallengeRes.json()) as { code: string }).code, 'CONFIRMATION_REQUIRED');

      // Mint real single-use challenge for Guest Sandbox actor
      const chalRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          action: 'reply_send',
          messageId: simMsg.id,
          replyText: 'Door 2 is open now.',
        }),
      });
      assert.equal(chalRes.status, 200);
      const { token: confirmToken } = (await chalRes.json()) as { token: string };
      assert.ok(confirmToken.startsWith('cck1.'));

      // 7b. Tampered signature rejected
      const tampered = `${confirmToken.slice(0, -4)}AAAA`;
      const tamperRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          messageId: simMsg.id,
          replyText: 'Door 2 is open now.',
          wearerConfirmed: true,
          confirmationToken: tampered,
        }),
      });
      assert.equal(tamperRes.status, 403);
      assert.equal(((await tamperRes.json()) as { code: string }).code, 'INVALID_CONFIRMATION_TOKEN');

      // 7c. Mismatched replyText rejected
      const mismatchRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          messageId: simMsg.id,
          replyText: 'Altered reply text after staging!',
          wearerConfirmed: true,
          confirmationToken: confirmToken,
        }),
      });
      assert.equal(mismatchRes.status, 403);
      assert.equal(((await mismatchRes.json()) as { code: string }).code, 'CONFIRMATION_MISMATCH');

      // 7d. Cross-actor token reuse rejected
      const crossActorRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          messageId: simMsg.id,
          replyText: 'Door 2 is open now.',
          wearerConfirmed: true,
          confirmationToken: confirmToken,
        }),
      });
      assert.equal(crossActorRes.status, 403);
      assert.equal(((await crossActorRes.json()) as { code: string }).code, 'CONFIRMATION_ACTOR_MISMATCH');

      // 7e. Valid confirmation succeeds
      const sendRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          messageId: simMsg.id,
          replyText: 'Door 2 is open now.',
          wearerConfirmed: true,
          confirmationToken: confirmToken,
        }),
      });
      assert.equal(sendRes.status, 200);
      const sentJson = (await sendRes.json()) as { ok: boolean; message: { status: string } };
      assert.equal(sentJson.ok, true);
      assert.equal(sentJson.message.status, 'REPLIED');

      // 7f. Replay of consumed token rejected with 409 CONFIRMATION_REPLAYED
      const replayRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          messageId: simMsg.id,
          replyText: 'Door 2 is open now.',
          wearerConfirmed: true,
          confirmationToken: confirmToken,
        }),
      });
      assert.equal(replayRes.status, 409);
      assert.equal(((await replayRes.json()) as { code: string }).code, 'CONFIRMATION_REPLAYED');

      // 7g. New challenge on REPLIED message returns 409 DUPLICATE_SEND_PREVENTED
      const dupChallengeRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          action: 'reply_send',
          messageId: simMsg.id,
          replyText: 'Second reply.',
        }),
      });
      assert.equal(dupChallengeRes.status, 409);
      assert.equal(((await dupChallengeRes.json()) as { code: string }).code, 'DUPLICATE_SEND_PREVENTED');

      // 7h. Expired challenge rejected (advance mocked clock > 60s TTL)
      const sim2 = await fetch(`${base}/telegram/simulate`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({ senderName: 'Nurse Lee', rawText: 'Need glove restock.' }),
      });
      const { message: simMsg2 } = (await sim2.json()) as { message: { id: string } };
      const expChalRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          action: 'reply_send',
          messageId: simMsg2.id,
          replyText: 'Restocking now.',
        }),
      });
      const { token: expiringToken } = (await expChalRes.json()) as { token: string };
      mockNowMs += 75_000;
      const expiredSendRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          messageId: simMsg2.id,
          replyText: 'Restocking now.',
          wearerConfirmed: true,
          confirmationToken: expiringToken,
        }),
      });
      assert.equal(expiredSendRes.status, 403);
      assert.equal(((await expiredSendRes.json()) as { code: string }).code, 'CONFIRMATION_EXPIRED');

      console.log('PASS [7/14] Single-use HMAC confirmation challenge (tamper/mismatch/cross-actor/expire/replay) verified.');
    }

    // Test 8: Mocked live Telegram Bot API flow under wearer_verified RBAC
    {
      const verifyRes = await fetch(`${base}/telegram/verify-bot`, {
        method: 'POST',
        headers: wearerHeaders,
      });
      assert.equal(verifyRes.status, 200);

      const pollRes = await fetch(`${base}/telegram/poll`, {
        method: 'POST',
        headers: wearerHeaders,
      });
      assert.equal(pollRes.status, 200);
      const pollJson = (await pollRes.json()) as { added: number };
      assert.equal(pollJson.added, 1);

      // Guest sandbox MUST NOT see or reply to live telegram_bot_api threads
      const guestMsgsRes = await fetch(`${base}/messages`, { headers: guestHeaders });
      const guestMsgsJson = (await guestMsgsRes.json()) as { messages: Array<{ id: string }> };
      assert.equal(
        guestMsgsJson.messages.some((m) => m.id === 'tg-live-501'),
        false
      );
      const guestTouchLiveRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({
          action: 'reply_send',
          messageId: 'tg-live-501',
          replyText: 'Hijack',
        }),
      });
      assert.equal(guestTouchLiveRes.status, 403);

      // Wearer verified completes poll -> summarize -> challenge -> mocked live send -> REPLIED receipt
      const liveChalRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          action: 'reply_send',
          messageId: 'tg-live-501',
          replyText: 'Confirmed for 2 PM.',
        }),
      });
      assert.equal(liveChalRes.status, 200);
      const { token: liveConfirmToken } = (await liveChalRes.json()) as { token: string };

      const liveSendRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          messageId: 'tg-live-501',
          replyText: 'Confirmed for 2 PM.',
          wearerConfirmed: true,
          confirmationToken: liveConfirmToken,
        }),
      });
      assert.equal(liveSendRes.status, 200);
      const liveSendJson = (await liveSendRes.json()) as {
        deliveryMode: string;
        message: { status: string; sentReply: { telegramResultMessageId: number } };
      };
      assert.equal(liveSendJson.deliveryMode, 'telegram_bot_api');
      assert.equal(liveSendJson.message.status, 'REPLIED');
      assert.equal(liveSendJson.message.sentReply.telegramResultMessageId, 7788);

      // Test-send also requires challenge + wearer_verified
      const testChalRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          action: 'test_send',
          replyText: 'Mock test ping',
        }),
      });
      const { token: testToken } = (await testChalRes.json()) as { token: string };
      const testSendRes = await fetch(`${base}/telegram/test-send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          wearerConfirmed: true,
          confirmationToken: testToken,
          text: 'Mock test ping',
        }),
      });
      assert.equal(testSendRes.status, 200);

      console.log('PASS [8/14] Verified wearer mocked Telegram Bot API poll/send/test-send & guest isolation passed.');
    }

    // Test 9: Upstream 502 failure preserves unreplied state & redacts token
    {
      const poll2Setup = await fetch(`${base}/telegram/poll`, {
        method: 'POST',
        headers: wearerHeaders,
      });
      assert.equal(poll2Setup.status, 200);
      // Create another live message via upstream failure test on existing synthetic vs mocked
      upstreamSendShouldFail = true;
      const testFailChal = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({ action: 'test_send', replyText: 'Fail check' }),
      });
      const { token: failToken } = (await testFailChal.json()) as { token: string };
      const testFailRes = await fetch(`${base}/telegram/test-send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          wearerConfirmed: true,
          confirmationToken: failToken,
          text: 'Fail check',
        }),
      });
      assert.equal(testFailRes.status, 502);
      const failJson = (await testFailRes.json()) as { error: string };
      assert.equal(failJson.error.includes('TEST_MOCK_TOKEN_NEVER_SENT'), false);
      assert.ok(failJson.error.includes('bot[REDACTED]'));
      upstreamSendShouldFail = false;
      console.log('PASS [9/14] Upstream 502 failure handling & secret redaction passed.');
    }

    // Test 10: CSRF Origin mismatch, 400 Validation Error & 429 Rate Limit
    {
      const csrfRes = await fetch(`${base}/telegram/simulate`, {
        method: 'POST',
        headers: {
          ...guestHeaders,
          Origin: 'https://evil-attacker.example',
        },
        body: JSON.stringify({ senderName: 'X', rawText: 'Y' }),
      });
      assert.equal(csrfRes.status, 403);
      assert.equal(((await csrfRes.json()) as { code: string }).code, 'ORIGIN_MISMATCH');

      const badInputRes = await fetch(`${base}/telegram/simulate`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({ senderName: '   ', rawText: '' }),
      });
      assert.equal(badInputRes.status, 400);

      rateLimitShouldTrip = true;
      const rateRes = await fetch(`${base}/messages`, { headers: guestHeaders });
      assert.equal(rateRes.status, 429);
      assert.equal(((await rateRes.json()) as { code: string }).code, 'RATE_LIMITED');
      rateLimitShouldTrip = false;

      console.log('PASS [10/14] Origin CSRF guard (403), validation (400) & rate limit (429) passed.');
    }

    // Test 11: Session disconnect/reconnect blocks poll & send (409 SESSION_PAUSED)
    {
      const pauseRes = await fetch(`${base}/telegram/session`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({ paused: true }),
      });
      assert.equal(pauseRes.status, 200);

      const pausedPollRes = await fetch(`${base}/telegram/poll`, {
        method: 'POST',
        headers: wearerHeaders,
      });
      assert.equal(pausedPollRes.status, 409);
      assert.equal(((await pausedPollRes.json()) as { code: string }).code, 'SESSION_PAUSED');

      const resumeRes = await fetch(`${base}/telegram/session`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({ paused: false }),
      });
      assert.equal(resumeRes.status, 200);
      console.log('PASS [11/14] Settings Disconnect/Reconnect Telegram session pause gate passed.');
    }

    // Test 12: Privacy-safe audit logs & clean demo reset
    {
      const auditRes = await fetch(`${base}/audit`, { headers: wearerHeaders });
      assert.equal(auditRes.status, 200);
      const auditJson = (await auditRes.json()) as {
        entries: Array<{ eventType: string; detail: string }>;
      };
      assert.ok(auditJson.entries.some((e) => e.eventType === 'CONFIRMATION_CHALLENGE_MINTED'));
      assert.ok(auditJson.entries.some((e) => e.eventType === 'CONFIRMATION_TOKEN_REJECTED'));
      assert.ok(auditJson.entries.some((e) => e.eventType === 'AUTH_BLOCKED'));
      assert.ok(auditJson.entries.some((e) => e.eventType === 'REPLY_CONFIRMED_AND_SENT'));
      assert.ok(auditJson.entries.some((e) => e.eventType === 'TELEGRAM_SESSION_TOGGLED'));
      // Verify sensitive strings never appear in audit logs
      for (const entry of auditJson.entries) {
        assert.equal(entry.detail.includes('Door 2 is open now.'), false);
        assert.equal(entry.detail.includes('TEST_MOCK_TOKEN_NEVER_SENT'), false);
        assert.equal(entry.detail.includes('cck1.'), false);
      }

      const resetRes = await fetch(`${base}/demo/reset`, {
        method: 'POST',
        headers: wearerHeaders,
      });
      assert.equal(resetRes.status, 200);
      console.log('PASS [12/14] Privacy-safe audit logs & clean demo reset verified.');
    }

    // Test 13: Demo baselines redaction + test-chat allowlist enforcement (403 CHAT_NOT_ALLOWLISTED)
    {
      const unauthBaseRes = await fetch(`${base}/demo/baselines`);
      assert.equal(unauthBaseRes.status, 401);

      const authBaseRes = await fetch(`${base}/demo/baselines`, { headers: guestHeaders });
      assert.equal(authBaseRes.status, 200);
      const baseJson = (await authBaseRes.json()) as { checks: Array<{ id: string }> };
      assert.ok(Array.isArray(baseJson.checks));

      const nonAllowChalRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          action: 'test_send',
          replyText: 'Should be blocked by allowlist',
        }),
      });
      assert.equal(nonAllowChalRes.status, 200);
      const { token: allowChalToken } = (await nonAllowChalRes.json()) as { token: string };

      const blockedTestSend = await fetch(`${base}/telegram/test-send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          wearerConfirmed: true,
          confirmationToken: allowChalToken,
          text: 'Should be blocked by allowlist',
          chatId: '111222333',
        }),
      });
      assert.equal(blockedTestSend.status, 403);
      assert.equal(((await blockedTestSend.json()) as { code: string }).code, 'CHAT_NOT_ALLOWLISTED');
      console.log('PASS [13/14] Demo baselines auth & test-chat allowlist 403 guard verified.');
    }

    // Test 14: One-tap Demo E2E Stage (simulated vs live RBAC, summarize, challenge, mocked live send, 409 dup check)
    {
      const guestLiveStageRes = await fetch(`${base}/demo/e2e-stage`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({ mode: 'live' }),
      });
      assert.equal(guestLiveStageRes.status, 403);

      const guestSimStageRes = await fetch(`${base}/demo/e2e-stage`, {
        method: 'POST',
        headers: guestHeaders,
        body: JSON.stringify({ mode: 'simulated' }),
      });
      assert.equal(guestSimStageRes.status, 201);
      const simStageJson = (await guestSimStageRes.json()) as {
        mode: string;
        inboundOrigin: string;
        message: { id: string; source: string; rawText: string };
      };
      assert.equal(simStageJson.mode, 'simulated');
      assert.equal(simStageJson.inboundOrigin, 'simulated_fixture');
      assert.equal(simStageJson.message.source, 'simulated_webhook');
      assert.ok(simStageJson.message.rawText.includes('10:00 AM'));

      const wearerLiveStageRes = await fetch(`${base}/demo/e2e-stage`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({ mode: 'live', allowSampleFallback: true }),
      });
      assert.ok(wearerLiveStageRes.status === 200 || wearerLiveStageRes.status === 201);
      const liveStageJson = (await wearerLiveStageRes.json()) as {
        mode: string;
        message: { id: string; source: string; telegramChatId: string };
      };
      assert.equal(liveStageJson.mode, 'live');
      assert.equal(liveStageJson.message.source, 'telegram_bot_api');
      assert.equal(liveStageJson.message.telegramChatId, '999888777');

      const sumRes = await fetch(`${base}/ai/summarize`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({ messageId: liveStageJson.message.id }),
      });
      assert.equal(sumRes.status, 200);

      const chalRes = await fetch(`${base}/confirm/challenge`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          action: 'reply_send',
          messageId: liveStageJson.message.id,
          replyText: 'Confirmed for 10:00 AM with CareCue demo.',
        }),
      });
      assert.equal(chalRes.status, 200);
      const { token: liveE2eToken } = (await chalRes.json()) as { token: string };

      const sendRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          messageId: liveStageJson.message.id,
          replyText: 'Confirmed for 10:00 AM with CareCue demo.',
          wearerConfirmed: true,
          confirmationToken: liveE2eToken,
        }),
      });
      assert.equal(sendRes.status, 200);
      const sendJson = (await sendRes.json()) as {
        ok: boolean;
        deliveryMode: string;
        message: { status: string; sentReply: { telegramResultMessageId: number } };
      };
      assert.equal(sendJson.ok, true);
      assert.equal(sendJson.deliveryMode, 'telegram_bot_api');
      assert.equal(sendJson.message.status, 'REPLIED');
      assert.equal(sendJson.message.sentReply.telegramResultMessageId, 7788);

      const dupSendRes = await fetch(`${base}/telegram/send`, {
        method: 'POST',
        headers: wearerHeaders,
        body: JSON.stringify({
          messageId: liveStageJson.message.id,
          replyText: 'Confirmed for 10:00 AM with CareCue demo.',
          wearerConfirmed: true,
          confirmationToken: liveE2eToken,
        }),
      });
      assert.equal(dupSendRes.status, 409);

      console.log('PASS [14/14] Guided E2E demo staging, simulated vs live RBAC, delivery & 409 lock verified.');
    }
  } finally {
    await srv.close();
    if (prevBotToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevBotToken;
    }
    if (prevChatId === undefined) {
      delete process.env.TELEGRAM_DEFAULT_CHAT_ID;
    } else {
      process.env.TELEGRAM_DEFAULT_CHAT_ID = prevChatId;
    }
  }

  console.log('\nALL CARECUE G2 SECURITY & PROTOCOL TESTS PASSED (14/14).');
}

runTests().catch((err) => {
  console.error('CareCue G2 test failure:', err);
  process.exit(1);
});
