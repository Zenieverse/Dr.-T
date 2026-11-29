import React, { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { CareCueBotStatus } from './types';

export interface CareCueOnboardingGuideProps {
  status: CareCueBotStatus | null;
  canUseLiveTelegram: boolean;
  sessionPaused: boolean;
  busyControl: string | null;
  onSignInForLiveTelegram: () => Promise<void>;
  onVerifyBot: () => Promise<boolean>;
  onTestConnection: () => Promise<void>;
  onLaunchLiveDemo: () => void;
  onLaunchSimulatedDemo: () => void;
  onOpenSettingsScreen: () => void;
}

interface OnboardingScreenDef {
  step: number;
  title: string;
  subtitle: string;
}

const ONBOARDING_SCREENS: OnboardingScreenDef[] = [
  {
    step: 1,
    title: 'Screen 1 · Welcome to CareCue G2',
    subtitle: 'Glanceable Telegram triage designed for hands-busy moments without looking down at your phone.',
  },
  {
    step: 2,
    title: 'Screen 2 · Why Telegram Is Needed',
    subtitle: 'Understand what Telegram Bot API retrieves and the exact privacy boundary.',
  },
  {
    step: 3,
    title: 'Screen 3 · Supported Connection Model',
    subtitle: 'Backend @BotFather credentials + Verified Dr. T Google Wearer authorization (zero browser tokens).',
  },
  {
    step: 4,
    title: 'Screen 4 · Wearer Authorization',
    subtitle: 'Authorize your Dr. T account to unlock live server-side Telegram bot operations.',
  },
  {
    step: 5,
    title: 'Screen 5 · Verify Bot Identity (getMe)',
    subtitle: 'Confirm @DrTCareCueBot identity and active session state directly with Telegram.',
  },
  {
    step: 6,
    title: 'Screen 6 · Authorized Test Chat',
    subtitle: 'Verify the dedicated allowlisted test chat so demos never touch real personal contacts.',
  },
  {
    step: 7,
    title: 'Screen 7 · Connected & Ready',
    subtitle: 'Connection checklist complete — launch the live or simulated G2 commute demo.',
  },
];

export const CareCueOnboardingGuide: React.FC<CareCueOnboardingGuideProps> = ({
  status,
  canUseLiveTelegram,
  sessionPaused,
  busyControl,
  onSignInForLiveTelegram,
  onVerifyBot,
  onTestConnection,
  onLaunchLiveDemo,
  onLaunchSimulatedDemo,
  onOpenSettingsScreen,
}) => {
  const [activeStep, setActiveStep] = useState<number>(1);
  const current = ONBOARDING_SCREENS[activeStep - 1];

  const isBotVerified = Boolean(status?.telegramConfigured && status?.botVerified && !sessionPaused);
  const isChatAllowlisted = Boolean(status?.demoTargetReady && status?.defaultChatIdConfigured);
  const isLiveReady = canUseLiveTelegram && isBotVerified && isChatAllowlisted;

  return (
    <div
      role="region"
      aria-label="Guided Telegram Account Connection Sequence"
      className="rounded-xl border border-slate-300 bg-slate-50 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Step-by-Step Telegram Account Connection (Screens 1–7)
          </h3>
          <p className="text-xs text-slate-600">
            Shows the real backend Bot API + Google Wearer verification flow without storing secrets in the browser.
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 shrink-0">
          Screen {activeStep} / {ONBOARDING_SCREENS.length}
        </span>
      </div>

      {/* Segmented Step Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
        {ONBOARDING_SCREENS.map((item) => {
          const isCurrent = item.step === activeStep;
          const isDone =
            (item.step <= 3) ||
            (item.step === 4 && canUseLiveTelegram) ||
            (item.step === 5 && isBotVerified) ||
            (item.step === 6 && isChatAllowlisted) ||
            (item.step === 7 && isLiveReady);
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveStep(item.step)}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-semibold transition-colors ${
                isCurrent
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : isDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <div className="font-mono tabular-nums">0{item.step}</div>
              <div className="truncate font-normal opacity-90">
                {item.title.replace(/^Screen \d+ · /, '')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Onboarding Screen Body */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h4 className="text-sm sm:text-base font-bold text-slate-900">{current.title}</h4>
          <p className="text-xs sm:text-sm text-slate-600">{current.subtitle}</p>
        </div>

        {activeStep === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="font-semibold text-slate-900">Morning Commute Moment</div>
              <p>Receive Telegram updates in crisp 576 × 288 monochrome optics while keeping hands free.</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="font-semibold text-slate-900">AI Glance Triage</div>
              <p>Gemini condenses multi-line threads into a 44-char headline, 3 bullets, and 3 draft tones.</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="font-semibold text-slate-900">Human-Confirmed Delivery</div>
              <p>Zero automatic sends — every reply requires your explicit review on Screen 05 (CONFIRM_SEND).</p>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2">
            <div className="font-semibold text-slate-900">Honest Telegram Bot API Permission Boundary</div>
            <p>
              {status?.permissionBoundary ||
                'Telegram Bot API bots can only read direct /start bot chats or group threads where an admin added the bot — never arbitrary private user-to-user DMs.'}
            </p>
            <p className="text-slate-600">
              Connecting the bot lets CareCue fetch incoming messages sent to your dedicated bot and deliver replies you explicitly approve.
            </p>
          </div>
        )}

        {activeStep === 3 && (
          <div className="space-y-3 text-xs text-slate-700">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Lock className="w-4 h-4 text-emerald-700" />
                <span>How Connection Actually Works (No Fake Client OAuth)</span>
              </div>
              <p>
                CareCue connects via a dedicated Express backend bot credential (<code>TELEGRAM_BOT_TOKEN</code>) paired with an allowlisted test chat (<code>TELEGRAM_DEFAULT_CHAT_ID</code>) and your Dr. T Google Wearer session.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Server Bot Token</span>
                  <strong className={status?.telegramConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                    {status?.telegramConfigured ? 'Configured in Server Env' : 'Missing on Server'}
                  </strong>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Browser Token Exposure</span>
                  <strong className="text-emerald-700">Zero tokens in browser storage</strong>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSettingsScreen}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
            >
              Preview Screen 07 (SETTINGS) on G2 HUD
            </button>
          </div>
        )}

        {activeStep === 4 && (
          <div className="space-y-3 text-xs">
            <div
              className={`rounded-lg border p-4 space-y-2 ${
                canUseLiveTelegram
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {canUseLiveTelegram ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-700" />
                )}
                <span>
                  {canUseLiveTelegram
                    ? `Authorized Wearer Active (${status?.actorHint || 'Google Auth'})`
                    : 'Paused for Manual Authorization — Sign in with Google to Unlock Live Bot'}
                </span>
              </div>
              <p>
                {canUseLiveTelegram
                  ? 'Your verified Dr. T session is authorized to verify @DrTCareCueBot, poll updates, and confirm live allowlisted test sends.'
                  : 'Guest Sandbox visitors are restricted to safe simulated demos. Sign in with your authorized Google account below to authorize live Telegram operations.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {!canUseLiveTelegram && (
                <button
                  type="button"
                  onClick={() => void onSignInForLiveTelegram()}
                  disabled={busyControl !== null}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50"
                >
                  Sign in with Google for Live Bot
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveStep(5)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
              >
                Continue to Step 5 (Bot Verification)
              </button>
            </div>
          </div>
        )}

        {activeStep === 5 && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="font-semibold text-slate-900">Server Bot Verification (Telegram getMe)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Bot Handle</span>
                  <strong className="text-slate-900">
                    {status?.botUsername ? `@${status.botUsername}` : 'Pending getMe'}
                  </strong>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Bot Verification</span>
                  <strong className={isBotVerified ? 'text-emerald-700' : 'text-amber-700'}>
                    {isBotVerified ? 'VERIFIED' : sessionPaused ? 'PAUSED' : 'NOT YET VERIFIED'}
                  </strong>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Session Kill Switch</span>
                  <strong className={sessionPaused ? 'text-amber-700' : 'text-emerald-700'}>
                    {sessionPaused ? 'Paused in Settings' : 'Active'}
                  </strong>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await onVerifyBot();
                if (ok) setActiveStep(6);
              }}
              disabled={busyControl !== null || !canUseLiveTelegram || sessionPaused}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{busyControl === 'verify' ? 'Verifying Bot...' : 'Verify Bot Identity Now (getMe)'}</span>
            </button>
          </div>
        )}

        {activeStep === 6 && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="font-semibold text-slate-900">Authorized Test Chat Verification</div>
              <p className="text-slate-700">
                CareCue restricts automated demo delivery strictly to the allowlisted server test chat (<code>TELEGRAM_DEFAULT_CHAT_ID</code>) so personal contacts are never contacted.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Allowlisted Test Chat</span>
                  <strong className={isChatAllowlisted ? 'text-emerald-700' : 'text-amber-700'}>
                    {canUseLiveTelegram && status?.defaultChatIdHint
                      ? `${status.defaultChatIdHint} (${status.allowedTestChatCount || 1} allowlisted)`
                      : status?.defaultChatIdConfigured
                        ? 'Configured on server (Sign in to reveal masked ID)'
                        : 'Missing TELEGRAM_DEFAULT_CHAT_ID'}
                  </strong>
                </div>
                <div className="rounded border border-slate-200 bg-white p-2.5">
                  <span className="text-slate-500 block">Optional Inbound Telegram Ping</span>
                  <span className="text-slate-700">
                    Open <code>@{status?.botUsername || 'DrTCareCueBot'}</code> in Telegram and send <code>/start</code> + message
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onTestConnection();
                setActiveStep(7);
              }}
              disabled={busyControl !== null}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
            >
              Verify Test Chat Allowlist
            </button>
          </div>
        )}

        {activeStep === 7 && (
          <div className="space-y-3 text-xs">
            <div
              className={`rounded-lg border p-4 flex items-start gap-3 ${
                isLiveReady
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-sky-200 bg-sky-50 text-sky-950'
              }`}
            >
              <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${isLiveReady ? 'text-emerald-700' : 'text-sky-700'}`} />
              <div className="space-y-1">
                <div className="font-bold text-sm">
                  {isLiveReady
                    ? `Connected & Ready for LIVE TEST (@${status?.botUsername || 'DrTCareCueBot'} · Chat ${status?.defaultChatIdHint || ''})`
                    : 'Safe Simulated Mode Ready (or Sign In for Live Telegram Test)'}
                </div>
                <p>
                  {isLiveReady
                    ? 'Account authorization, bot verification, and test-chat allowlist are confirmed. Tap RUN FULL LIVE DEMO to run the complete 7-screen commute workflow.'
                    : 'You can run the Safe Simulated Demo immediately, or authorize Google Sign-In on Screen 4 to run against the live Telegram Bot API.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onLaunchLiveDemo}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                RUN FULL LIVE DEMO
              </button>
              <button
                type="button"
                onClick={onLaunchSimulatedDemo}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold"
              >
                RUN SAFE SIMULATED DEMO
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Prev/Next Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
          disabled={activeStep === 1}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Screen</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveStep((s) => Math.min(7, s + 1))}
          disabled={activeStep === 7}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 disabled:opacity-40"
        >
          <span>Next Screen</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
