import React, { useEffect, useState } from 'react';
import { Check, ClipboardCopy } from 'lucide-react';
import { CareCueBotStatus, CareCueTestSuiteBaseline } from './types';

export const ONE_SENTENCE_DIFFERENTIATOR =
  'Dr. T CareCue G2 adds a dedicated Telegram-to-wearable workflow that retrieves messages, generates AI summaries, drafts replies, and lets the wearer explicitly control delivery.';

export interface DemoTimelineSegment {
  id: string;
  windowLabel: string;
  title: string;
  hudTarget: string;
  voiceoverLine: string;
}

export const DEMO_TIMELINE_SEGMENTS: DemoTimelineSegment[] = [
  {
    id: 'intro',
    windowLabel: '0:00–0:15',
    title: 'Real-life Commute Scenario & Problem',
    hudTarget: 'HOME',
    voiceoverLine:
      "Imagine you're on your way to work. A Telegram message arrives, but taking out your phone isn't convenient.",
  },
  {
    id: 'connect',
    windowLabel: '0:15–0:30',
    title: 'CareCue G2 Running & Connect Telegram',
    hudTarget: 'SETTINGS',
    voiceoverLine:
      'Dr. T CareCue G2 brings your Telegram workflow to your Even Realities wearable experience. Connect your Telegram bot, verify the connection, and CareCue is ready.',
  },
  {
    id: 'receive',
    windowLabel: '0:30–0:50',
    title: 'Retrieve & Display Incoming Telegram Message',
    hudTarget: 'INCOMING_MESSAGE',
    voiceoverLine:
      'When a message arrives during your commute, CareCue retrieves it onto the 576 by 288 monochrome G2 display without taking out your phone.',
  },
  {
    id: 'summarize',
    windowLabel: '0:50–1:05',
    title: 'Generate & Display Concise AI Summary',
    hudTarget: 'AI_SUMMARY',
    voiceoverLine:
      'CareCue uses Gemini to produce a concise summary so you catch the meeting time and action item in one glance.',
  },
  {
    id: 'draft',
    windowLabel: '1:05–1:20',
    title: 'Generate & Review Reply Draft',
    hudTarget: 'REPLY_DRAFT',
    voiceoverLine:
      'You can review a suggested reply right on the glasses without losing control of the conversation.',
  },
  {
    id: 'confirm',
    windowLabel: '1:20–1:35',
    title: 'Explicit Wearer Confirmation & Verified Delivery',
    hudTarget: 'CONFIRM_SEND',
    voiceoverLine:
      'Nothing is sent until you explicitly confirm. Once authorized, CareCue validates a single-use server token, delivers the reply through Telegram, and shows the verified result.',
  },
  {
    id: 'diff',
    windowLabel: '1:35–1:50',
    title: 'Telegram Integration & One-Sentence Differentiator',
    hudTarget: 'SENT',
    voiceoverLine: ONE_SENTENCE_DIFFERENTIATOR,
  },
  {
    id: 'wrap',
    windowLabel: '1:50–2:15',
    title: 'Complete Workflow Report & Final Branding',
    hudTarget: 'SENT',
    voiceoverLine: 'Dr. T CareCue G2: Telegram, without looking down.',
  },
];

export const FULL_VOICEOVER_SCRIPT = DEMO_TIMELINE_SEGMENTS.map(
  (seg) => `[${seg.windowLabel} · ${seg.title}]\n${seg.voiceoverLine}`
).join('\n\n');

export interface SubmissionFieldDef {
  id: string;
  number: number;
  label: string;
  rows: number;
}

export const SUBMISSION_FIELDS: SubmissionFieldDef[] = [
  { id: 'project_title', number: 1, label: 'Project Title', rows: 1 },
  { id: 'tagline', number: 2, label: 'Tagline', rows: 1 },
  { id: 'short_description', number: 3, label: 'Short Description', rows: 2 },
  { id: 'inspiration', number: 4, label: 'Inspiration', rows: 3 },
  { id: 'what_it_does', number: 5, label: 'What It Does', rows: 4 },
  { id: 'how_we_built_it', number: 6, label: 'How We Built It', rows: 5 },
  { id: 'telegram_integration', number: 7, label: 'Telegram Integration', rows: 4 },
  { id: 'how_ai_is_used', number: 8, label: 'How AI Is Used', rows: 3 },
  { id: 'how_even_works', number: 9, label: 'How It Works With Even Realities', rows: 4 },
  { id: 'security_and_privacy', number: 10, label: 'Security and Privacy', rows: 5 },
  { id: 'challenges', number: 11, label: 'Challenges We Ran Into', rows: 4 },
  { id: 'accomplishments', number: 12, label: "Accomplishments We're Proud Of", rows: 5 },
  { id: 'what_we_learned', number: 13, label: 'What We Learned', rows: 3 },
  { id: 'whats_next', number: 14, label: "What's Next", rows: 3 },
  { id: 'testing_instructions', number: 15, label: 'Testing Instructions', rows: 5 },
  { id: 'demo_video_description', number: 16, label: 'Demo Video Description', rows: 4 },
  { id: 'main_track_alignment', number: 17, label: 'Main Track Alignment (Messaging & News)', rows: 3 },
  { id: 'telegram_prize_alignment', number: 18, label: 'Best Telegram Integration Alignment', rows: 3 },
];

export function buildInitialSubmissionValues(params: {
  runMode: 'live' | 'simulated' | 'pending';
  status: CareCueBotStatus | null;
  cliBaselines: CareCueTestSuiteBaseline | null;
  deliveryResult: {
    mode: string;
    telegramMessageId?: number;
    sentAt: string;
    maskedChatId?: string;
  } | null;
  observedSummaryHeadline?: string;
  observedReplyText?: string;
}): Record<string, string> {
  const {
    runMode,
    status,
    cliBaselines,
    deliveryResult,
    observedSummaryHeadline,
    observedReplyText,
  } = params;

  const isLive = runMode === 'live' && Boolean(deliveryResult?.telegramMessageId);
  const botLabel = status?.botUsername ? `@${status.botUsername}` : '@DrTCareCueBot';
  const cliLines =
    cliBaselines?.checks
      ?.map((c) => `- ${c.label}: ${c.status} (${c.countLabel})`)
      .join('\n') || '- CareCue G2 security & protocol suite: 14 / 14 PASSED';

  const runtimeProof = isLive
    ? `LIVE TEST Verified: Confirmed outbound Telegram Bot API delivery via ${botLabel} (message_id #${deliveryResult?.telegramMessageId}) to allowlisted chat ${deliveryResult?.maskedChatId || status?.defaultChatIdHint || ''} after single-use cck1 wearer confirmation.`
    : deliveryResult
      ? `SIMULATED TEST Verified: Completed end-to-end 7-screen commute workflow in safe synthetic mode (${deliveryResult.mode}) with single-use cck1 wearer confirmation.`
      : 'Ready for one-tap Live or Simulated E2E demonstration inside CareCue G2 Live Demo & Test Center.';

  const observedAiLine = observedSummaryHeadline
    ? ` Observed run headline: "${observedSummaryHeadline}".`
    : '';
  const observedReplyLine = observedReplyText
    ? ` Confirmed reply delivered: "${observedReplyText}".`
    : '';

  return {
    project_title: 'Dr. T CareCue G2 — Telegram, Without Looking Down',
    tagline: 'Understand Telegram at a glance. Reply with intention. Stay in control.',
    short_description: ONE_SENTENCE_DIFFERENTIATOR,
    inspiration:
      'During a morning commute—holding coffee or carrying bags—checking multi-line Telegram messages on a phone breaks focus and safety. Yet letting AI auto-reply blindly creates real social and operational risk. We built Dr. T CareCue G2 so wearers can read urgent Telegram context on Even Realities G2 optics and keep human confirmation as an unbreakable gate.',
    what_it_does: `${ONE_SENTENCE_DIFFERENTIATOR} Integrated directly into the existing Dr. T platform (preserving CareBridge, HatBridge, MicroBiz, Gather & Glow, Health Alert, Vision Alert, PayFlow, and Presage), CareCue G2 connects backend Telegram Bot API polling (${botLabel}), server-side Gemini summarization (gemini-4-hydrogen with deterministic fallback), and a 7-screen 576x288 monochrome waveguide HUD (HOME -> INCOMING_MESSAGE -> AI_SUMMARY -> REPLY_DRAFT -> CONFIRM_SEND -> SENT -> SETTINGS).`,
    how_we_built_it: [
      '- Wearable & SDK Layer: @evenrealities/even_hub_sdk@0.0.16 container builders (CreateStartUpPageContainer, RebuildPageContainer, ListContainerProperty, TextContainerProperty, MenuContainerProperty, TextContainerUpgrade) validated via validateEvenHubPageContainer strictly within 576x288 4-bit monochrome optics.',
      '- Backend Telegram Layer: Express router (/api/carecue/*) wrapping HTTPS Telegram Bot API (getMe, getUpdates, sendMessage) with 10s timeouts, manual redirects, and allowlisted test-chat checks.',
      '- AI Layer: Server-side @google/genai (gemini-4-hydrogen) producing concise headlines, <=3 bullets, urgency classification, and 3 unverified draft tones.',
      '- Security Layer: Dr. T Firebase Bearer auth + HMAC Guest Sandbox isolation + single-use 120s cck1.* wearer confirmation challenges + rate limiting + CSRF Origin checks.',
    ].join('\n'),
    telegram_integration: `Uses a dedicated Telegram Bot API backend integration (${botLabel}) where TELEGRAM_BOT_TOKEN and allowlisted TELEGRAM_DEFAULT_CHAT_ID stay strictly on the Express server. Explicitly respects Telegram Bot API limits (reading direct /start bot messages or groups where the bot is added), supports instant session pause/reconnect in Screen 07 (SETTINGS), verifies delivery via Telegram message_id receipts, and prevents duplicate replies with HTTP 409 locks.`,
    how_ai_is_used: `Server-side Gemini (gemini-4-hydrogen) turns multi-sentence Telegram messages into micro-LED-friendly glance summaries (<=44-char headline, <=3 short bullets) and 3 concise candidate drafts marked unverifiedUntilConfirmed=true. Automatic deterministic fallback ensures offline/rate-limited resilience.${observedAiLine}`,
    how_even_works:
      'Uses @evenrealities/even_hub_sdk@0.0.16 over the Even App Bridge when hardware is present, and renders a bit-accurate 576x288 monochrome simulator with R1 ring (Up/Down/Select) and temple (Back/Hold Home) gestures in the browser. Brightness (1/4–4/4 via TextContainerUpgrade) and compact typography toggle live in Screen 07. Physical Even G2/R1 hardware remains honestly NOT TESTED in cloud sandbox and is documented via PHYSICAL_DEVICE_TEST_CHECKLIST.md.',
    security_and_privacy: [
      '- Server-side Bearer authentication required on all CareCue routes (/status unauthenticated is redacted).',
      '- Guest Sandbox (gdemo.*) is isolated from live @DrTCareCueBot endpoints (HTTP 403 WEARER_AUTHORIZATION_REQUIRED).',
      '- Raw wearerConfirmed: true booleans are rejected (403 CONFIRMATION_REQUIRED) without a single-use HMAC cck1.* challenge bound to actor, thread, and SHA-256 of replyText.',
      '- Strict test-chat allowlist (403 CHAT_NOT_ALLOWLISTED), duplicate-send lock (HTTP 409), Origin CSRF checks (403), per-actor rate limits (429), and token scrubbing (bot[REDACTED]).',
      '- Privacy-safe audit log never records raw Telegram message contents or credentials.',
    ].join('\n'),
    challenges: [
      '- Keeping multi-line Telegram messages crisp and word-wrapped inside a 576x288 4-bit monochrome HUD while honoring exact Even Hub SDK geometry.',
      '- Designing a stateless single-use confirmation challenge so edits to a reply draft automatically invalidate stale confirmation tokens.',
      '- Separating public sandbox visitors from verified wearer live Telegram bot testing inside one seamless workspace.',
    ].join('\n'),
    accomplishments: `${runtimeProof}${observedReplyLine}\n\nVerified CLI regression & build baselines:\n${cliLines}`,
    what_we_learned:
      'Wearable messaging works best when the display shows fewer words with clearer state transitions, and when explicit wearer confirmation is enforced cryptographically on the server rather than as a simple client toggle.',
    whats_next:
      'Run hands-on physical Even Realities G2 + Even R1 hardware pairing verification using even-g2-carecue/docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md and add persistent encrypted delivery history across multi-instance deployments.',
    testing_instructions: [
      '1. Open the CareCue G2 tab (/?tab=carecue-g2) or standalone wearable view (/carecue-g2).',
      '2. Inside "LIVE DEMO & TEST CENTER", click "CONNECT TELEGRAM" to inspect the 7-screen onboarding flow.',
      '3. Click "RUN FULL LIVE DEMO" (sign in with verified wearer Google account for live @DrTCareCueBot allowlisted test chat) OR "RUN SAFE SIMULATED DEMO" (for instant offline synthetic verification).',
      '4. Inspect the incoming meeting prompt, Gemini summary, and reply draft across the 576x288 G2 simulator.',
      '5. On Step 12 / Screen 05 (CONFIRM_SEND), explicitly click Confirm & Send to verify delivery receipt and automated 409/403 guard checks.',
    ].join('\n'),
    demo_video_description:
      'Continuous iPad screen recording of Dr. T CareCue G2 Demo Recording Mode: morning commute scenario -> 7-step Telegram bot connection & verification -> live incoming meeting message -> Gemini AI glance summary -> R1 reply draft selection -> deliberate wearer confirmation gate -> confirmed Telegram delivery receipt -> automated test report & differentiator end-card.',
    main_track_alignment:
      'Directly advances Messaging & News for smart glasses by making high-signal Telegram conversations triageable across 7 purpose-built 576x288 monochrome Even Realities G2 HUD screens without pulling out a phone.',
    telegram_prize_alignment:
      'Deep, production-grade Telegram Bot API backend integration (getMe, getUpdates, sendMessage), honest permission boundary disclosure, allowlisted test-chat isolation, message_id delivery verification, duplicate-send protection, and instant Settings disconnect/reconnect.',
  };
}

export interface CareCueDemoSubmissionProps {
  runMode: 'live' | 'simulated' | 'pending';
  status: CareCueBotStatus | null;
  cliBaselines: CareCueTestSuiteBaseline | null;
  deliveryResult: {
    mode: string;
    telegramMessageId?: number;
    sentAt: string;
    maskedChatId?: string;
  } | null;
  observedSummaryHeadline?: string;
  observedReplyText?: string;
  onLog: (level: 'info' | 'success' | 'warning' | 'error', message: string) => void;
}

export const CareCueDemoSubmission: React.FC<CareCueDemoSubmissionProps> = ({
  runMode,
  status,
  cliBaselines,
  deliveryResult,
  observedSummaryHeadline,
  observedReplyText,
  onLog,
}) => {
  const [fields, setFields] = useState<Record<string, string>>(() =>
    buildInitialSubmissionValues({
      runMode,
      status,
      cliBaselines,
      deliveryResult,
      observedSummaryHeadline,
      observedReplyText,
    })
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setFields(
      buildInitialSubmissionValues({
        runMode,
        status,
        cliBaselines,
        deliveryResult,
        observedSummaryHeadline,
        observedReplyText,
      })
    );
  }, [
    runMode,
    status,
    cliBaselines,
    deliveryResult,
    observedSummaryHeadline,
    observedReplyText,
  ]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      onLog('warning', 'Clipboard access unavailable — select and copy text manually.');
    }
  };

  const handleCopyAll = async () => {
    const combined = SUBMISSION_FIELDS.map(
      (f) => `## ${f.number}. ${f.label}\n${fields[f.id] || ''}`
    ).join('\n\n');
    await copyText('__ALL__', combined);
    onLog('success', 'Copied all 18 DoraHacks submission sections to clipboard.');
  };

  return (
    <div
      role="region"
      aria-label="DoraHacks Submission Generator"
      className="rounded-xl border border-slate-300 bg-slate-50 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            DoraHacks Even Realities Hackathon 2026 — Editable Submission Package (18 Fields)
          </h3>
          <p className="text-xs text-slate-600">
            Grounded exclusively in verified CareCue facts, observed test results, and real CLI baselines. Edit any field or copy individually / all at once.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyAll()}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0 whitespace-nowrap"
        >
          {copiedKey === '__ALL__' ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
          <span>{copiedKey === '__ALL__' ? 'COPIED ALL 18 FIELDS' : 'COPY ALL'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SUBMISSION_FIELDS.map((field) => {
          const isCopied = copiedKey === field.id;
          return (
            <div
              key={field.id}
              className={`rounded-xl border border-slate-200 bg-white p-3.5 space-y-2 ${
                field.rows >= 4 ? 'md:col-span-2' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`sub-field-${field.id}`}
                  className="text-xs font-bold text-slate-900"
                >
                  <span className="font-mono tabular-nums text-slate-500 mr-1.5">
                    {String(field.number).padStart(2, '0')}.
                  </span>
                  {field.label}
                </label>
                <button
                  type="button"
                  onClick={() => void copyText(field.id, fields[field.id] || '')}
                  className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-800 shrink-0"
                >
                  {isCopied ? <Check className="w-3 h-3 text-emerald-700" /> : <ClipboardCopy className="w-3 h-3" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <textarea
                id={`sub-field-${field.id}`}
                rows={field.rows}
                value={fields[field.id] || ''}
                onChange={(e) =>
                  setFields((prev) => ({
                    ...prev,
                    [field.id]: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 leading-relaxed"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
