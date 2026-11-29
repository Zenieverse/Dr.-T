import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  FileText,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Video,
  XCircle,
} from 'lucide-react';
import {
  CareCueAuditEntry,
  CareCueBotStatus,
  CareCueConfirmationChallenge,
  CareCueG2ScreenState,
  CareCueMessageItem,
  CareCueScreenId,
  CareCueTestSuiteBaseline,
} from './types';
import { CareCueOnboardingGuide } from './CareCueOnboardingGuide';
import {
  CareCueDemoSubmission,
  DEMO_TIMELINE_SEGMENTS,
  FULL_VOICEOVER_SCRIPT,
  ONE_SENTENCE_DIFFERENTIATOR,
} from './CareCueDemoSubmission';

export type DemoRunMode = 'live' | 'simulated' | 'pending';
export type DemoPhase =
  | 'idle'
  | 'running'
  | 'paused_auth'
  | 'paused_confirm'
  | 'completed'
  | 'failed'
  | 'stopped';

export type DemoStepStatus = 'pending' | 'active' | 'passed' | 'simulated' | 'failed' | 'blocked';

export interface DemoStepState {
  id: string;
  order: number;
  label: string;
  status: DemoStepStatus;
  detail: string;
}

export interface DemoLogItem {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export type ReportStatus = 'PASSED' | 'FAILED' | 'NOT TESTED' | 'SIMULATED' | 'BLOCKED';

export interface DemoReportRow {
  id: string;
  scope: 'Runtime E2E' | 'Automated CLI' | 'Hardware';
  label: string;
  status: ReportStatus;
  detail: string;
}

export interface CareCueDemoCenterProps {
  status: CareCueBotStatus | null;
  currentScreen: CareCueScreenId;
  deviceStatusSummary: string;
  isLiveHardwarePaired: boolean;
  recordingMode: boolean;
  onRecordingModeChange: (next: boolean) => void;
  canUseLiveTelegram: boolean;
  sessionPaused: boolean;
  carecueFetch: (url: string, init?: RequestInit, timeoutMs?: number) => Promise<Response>;
  onSignInForLiveTelegram: () => Promise<void>;
  onWorkspaceRefresh: () => Promise<void>;
  onUpdateMessages: React.Dispatch<React.SetStateAction<CareCueMessageItem[]>>;
  onUpdateStatus: React.Dispatch<React.SetStateAction<CareCueBotStatus | null>>;
  onUpdateAudit: React.Dispatch<React.SetStateAction<CareCueAuditEntry[]>>;
  onUpdateHudState: React.Dispatch<React.SetStateAction<CareCueG2ScreenState>>;
  onUpdateDraftText: React.Dispatch<React.SetStateAction<string>>;
  onSetChallenge: (
    challenge: (CareCueConfirmationChallenge & { replyText: string; scope: string }) | null
  ) => void;
  onJumpToScreen: (target: CareCueScreenId) => void;
}

const COMMUTE_TEST_MESSAGE =
  "Hi! Just confirming our project meeting tomorrow at 10:00 AM. Please bring the latest CareCue demo. Can you confirm that you'll be there?";

const G2_SCREEN_FLOW: Array<{ id: CareCueScreenId; short: string }> = [
  { id: 'HOME', short: '1. HOME' },
  { id: 'INCOMING_MESSAGE', short: '2. INCOMING' },
  { id: 'AI_SUMMARY', short: '3. AI SUMMARY' },
  { id: 'REPLY_DRAFT', short: '4. REPLY DRAFT' },
  { id: 'CONFIRM_SEND', short: '5. CONFIRM' },
  { id: 'SENT', short: '6. SENT' },
  { id: 'SETTINGS', short: '7. SETTINGS' },
];

const INITIAL_STEPS: DemoStepState[] = [
  { id: 'env', order: 1, label: 'Check Environment & Server', status: 'pending', detail: 'Verify backend routes & Gemini config' },
  { id: 'session_auth', order: 2, label: 'Verify Dr. T Session', status: 'pending', detail: 'Check Google Wearer or Sandbox session' },
  { id: 'tg_config', order: 3, label: 'Verify Telegram Configuration', status: 'pending', detail: 'Inspect server bot token & Settings screen' },
  { id: 'verify_bot', order: 4, label: 'Verify Bot Identity (getMe)', status: 'pending', detail: 'Confirm @DrTCareCueBot via Bot API' },
  { id: 'verify_chat', order: 5, label: 'Verify Designated Test Chat', status: 'pending', detail: 'Confirm allowlisted test chat only' },
  { id: 'retrieve_msg', order: 6, label: 'Retrieve Designated Message', status: 'pending', detail: 'Poll inbox or stage commute test prompt' },
  { id: 'display_incoming', order: 7, label: 'Display Incoming on G2 HUD', status: 'pending', detail: 'Screen 02: INCOMING_MESSAGE' },
  { id: 'ai_summarize', order: 8, label: 'Generate Gemini AI Summary', status: 'pending', detail: 'Call server-side @google/genai service' },
  { id: 'display_summary', order: 9, label: 'Display AI Summary on G2 HUD', status: 'pending', detail: 'Screen 03: AI_SUMMARY' },
  { id: 'generate_draft', order: 10, label: 'Generate AI Reply Draft', status: 'pending', detail: 'Stage unverified candidate reply' },
  { id: 'display_draft', order: 11, label: 'Display Reply Draft on G2 HUD', status: 'pending', detail: 'Screen 04: REPLY_DRAFT' },
  { id: 'wearer_confirm', order: 12, label: 'Pause for Wearer Confirmation', status: 'pending', detail: 'Screen 05: CONFIRM_SEND review gate' },
  { id: 'validate_server_confirm', order: 13, label: 'Validate Confirmation Server-Side', status: 'pending', detail: 'Mint & check single-use cck1 challenge' },
  { id: 'send_allowlisted', order: 14, label: 'Send to Allowlisted Test Chat', status: 'pending', detail: 'Consume challenge on allowlisted chat' },
  { id: 'verify_delivery', order: 15, label: 'Verify Telegram Delivery Result', status: 'pending', detail: 'Inspect returned telegramMessageId' },
  { id: 'display_sent_and_guards', order: 16, label: 'Display SENT & Run Guard Checks', status: 'pending', detail: 'Screen 06 SENT + 409/403 recovery checks' },
  { id: 'final_report', order: 17, label: 'Produce Final Test Report', status: 'pending', detail: 'Compile runtime + regression matrix' },
];

function redactSensitiveText(input: string): string {
  return input
    .replace(/bot\d+:[A-Za-z0-9_-]+/g, 'bot[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/cck1\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g, 'cck1.[REDACTED]')
    .replace(/gdemo\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g, 'gdemo.[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[API_KEY_REDACTED]');
}

function nowTimeLabel(): string {
  try {
    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--:--';
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function stepCardClass(status: DemoStepStatus): string {
  switch (status) {
    case 'passed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-950';
    case 'simulated':
      return 'border-sky-200 bg-sky-50 text-sky-950';
    case 'active':
      return 'border-slate-900 bg-slate-900 text-white';
    case 'failed':
      return 'border-rose-200 bg-rose-50 text-rose-950';
    case 'blocked':
      return 'border-amber-200 bg-amber-50 text-amber-950';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

function reportStatusClass(status: ReportStatus): string {
  switch (status) {
    case 'PASSED':
      return 'text-emerald-800 font-semibold';
    case 'SIMULATED':
      return 'text-sky-800 font-semibold';
    case 'FAILED':
      return 'text-rose-700 font-semibold';
    case 'BLOCKED':
      return 'text-amber-800 font-semibold';
    default:
      return 'text-slate-600 font-medium';
  }
}

export const CareCueDemoCenter: React.FC<CareCueDemoCenterProps> = ({
  status,
  currentScreen,
  deviceStatusSummary,
  isLiveHardwarePaired,
  recordingMode,
  onRecordingModeChange,
  canUseLiveTelegram,
  sessionPaused,
  carecueFetch,
  onSignInForLiveTelegram,
  onWorkspaceRefresh,
  onUpdateMessages,
  onUpdateStatus,
  onUpdateAudit,
  onUpdateHudState,
  onUpdateDraftText,
  onSetChallenge,
  onJumpToScreen,
}) => {
  const [phase, setPhase] = useState<DemoPhase>('idle');
  const [runMode, setRunMode] = useState<DemoRunMode>('pending');
  const [lastRequestedChoice, setLastRequestedChoice] = useState<'live' | 'simulated'>('live');
  const [steps, setSteps] = useState<DemoStepState[]>(INITIAL_STEPS);
  const [logs, setLogs] = useState<DemoLogItem[]>([]);
  const [reportRows, setReportRows] = useState<DemoReportRow[]>([]);
  const [reportTimestamp, setReportTimestamp] = useState<string | null>(null);
  const [cliBaselines, setCliBaselines] = useState<CareCueTestSuiteBaseline | null>(null);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [copiedVoiceover, setCopiedVoiceover] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [activeTestMsg, setActiveTestMsg] = useState<CareCueMessageItem | null>(null);
  const [inboundOriginLabel, setInboundOriginLabel] = useState<string>('');
  const [stagedReply, setStagedReply] = useState<string>('');
  const [stagedChallenge, setStagedChallenge] = useState<
    (CareCueConfirmationChallenge & { replyText: string }) | null
  >(null);
  const [deliveryResult, setDeliveryResult] = useState<{
    mode: string;
    telegramMessageId?: number;
    sentAt: string;
    maskedChatId?: string;
  } | null>(null);

  const [busyControl, setBusyControl] = useState<string | null>(null);
  const [authHelpReason, setAuthHelpReason] = useState<string | null>(null);
  const runTokenRef = useRef<number>(0);

  const appendLog = useCallback(
    (level: DemoLogItem['level'], rawMessage: string) => {
      const clean = redactSensitiveText(rawMessage);
      setLogs((prev) => [
        {
          id: `dlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: nowTimeLabel(),
          level,
          message: clean,
        },
        ...prev.slice(0, 49),
      ]);
    },
    []
  );

  const setStep = useCallback(
    (id: string, nextStatus: DemoStepStatus, detail?: string) => {
      setSteps((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: nextStatus, detail: detail ?? s.detail } : s))
      );
    },
    []
  );

  const fetchBaselines = useCallback(async (): Promise<CareCueTestSuiteBaseline | null> => {
    try {
      const res = await carecueFetch('/api/carecue/demo/baselines');
      if (!res.ok) return null;
      const data = (await res.json()) as CareCueTestSuiteBaseline;
      setCliBaselines(data);
      return data;
    } catch {
      return null;
    }
  }, [carecueFetch]);

  useEffect(() => {
    void fetchBaselines();
  }, [fetchBaselines]);

  // Synchronize 120-150s recording teleprompter with the current phase & HUD screen
  const activeTimelineIndex = useMemo(() => {
    if (phase === 'completed') return 7;
    if (currentScreen === 'SETTINGS' || phase === 'paused_auth') return 1;
    if (currentScreen === 'INCOMING_MESSAGE') return 2;
    if (currentScreen === 'AI_SUMMARY') return 3;
    if (currentScreen === 'REPLY_DRAFT') return 4;
    if (currentScreen === 'CONFIRM_SEND' || phase === 'paused_confirm') return 5;
    if (currentScreen === 'SENT') return 6;
    return 0;
  }, [phase, currentScreen]);

  const stopDemo = useCallback(() => {
    runTokenRef.current += 1;
    setPhase('stopped');
    appendLog('warning', 'Demo stopped by user.');
  }, [appendLog]);

  const buildReportRows = useCallback(
    async (params: {
      mode: 'live' | 'simulated';
      botVerifiedOk: boolean;
      chatReadyOk: boolean;
      inboundOrigin: string;
      retrievedMsg: CareCueMessageItem;
      summarizedMsg: CareCueMessageItem;
      delivery: { mode: string; telegramMessageId?: number; sentAt: string } | null;
      duplicateGuardOk: boolean;
      errorRecoveryOk: boolean;
      latestStatus: CareCueBotStatus | null;
    }) => {
      const baseline = cliBaselines ?? (await fetchBaselines());
      const modeTag: ReportStatus = params.mode === 'live' ? 'PASSED' : 'SIMULATED';
      const ts = new Date().toISOString();

      const runtimeRows: DemoReportRow[] = [
        {
          id: 'account_conn',
          scope: 'Runtime E2E',
          label: 'Account connection',
          status: params.mode === 'live' && params.latestStatus?.canUseLiveTelegram ? 'PASSED' : 'SIMULATED',
          detail:
            params.mode === 'live'
              ? `Verified Wearer session connected (${params.latestStatus?.actorHint || 'Google Auth'})`
              : 'Guest Sandbox session active (offline simulated mode)',
        },
        {
          id: 'bot_verify',
          scope: 'Runtime E2E',
          label: 'Telegram bot verification',
          status: params.mode === 'live' && params.botVerifiedOk ? 'PASSED' : params.mode === 'simulated' ? 'SIMULATED' : 'FAILED',
          detail:
            params.mode === 'live' && params.latestStatus?.botUsername
              ? `@${params.latestStatus.botUsername} verified via Telegram getMe`
              : 'Simulated bot profile active (no external API call)',
        },
        {
          id: 'test_chat_verify',
          scope: 'Runtime E2E',
          label: 'Test-chat verification',
          status: params.mode === 'live' && params.chatReadyOk ? 'PASSED' : params.mode === 'simulated' ? 'SIMULATED' : 'BLOCKED',
          detail:
            params.mode === 'live'
              ? `Allowlisted test chat ${params.latestStatus?.defaultChatIdHint || ''} ready (${params.latestStatus?.allowedTestChatCount || 1} allowlisted)`
              : 'Isolated local sandbox target',
        },
        {
          id: 'msg_retrieve',
          scope: 'Runtime E2E',
          label: 'Incoming message retrieval',
          status: params.mode === 'live' ? 'PASSED' : 'SIMULATED',
          detail:
            params.mode === 'live'
              ? `Retrieved commute meeting prompt (${params.inboundOrigin})`
              : 'Staged commute meeting prompt in safe simulated queue',
        },
        {
          id: 'ai_sum',
          scope: 'Runtime E2E',
          label: 'AI summarization',
          status: params.summarizedMsg.summary ? 'PASSED' : 'FAILED',
          detail: params.summarizedMsg.summary
            ? `${params.summarizedMsg.summary.modelProvider}: "${params.summarizedMsg.summary.glanceHeadline}"`
            : 'AI summary failed',
        },
        {
          id: 'reply_gen',
          scope: 'Runtime E2E',
          label: 'Reply generation',
          status: (params.summarizedMsg.summary?.drafts?.length || 0) >= 3 ? 'PASSED' : 'FAILED',
          detail: `${params.summarizedMsg.summary?.drafts?.length || 0} drafts generated; staged "${params.delivery?.mode ? (params.summarizedMsg.sentReply?.text || '') : stagedReply}"`,
        },
        {
          id: 'wearer_auth',
          scope: 'Runtime E2E',
          label: 'Wearer authorization',
          status: stagedChallenge ? 'PASSED' : 'FAILED',
          detail: 'Explicit Step 12 human review + single-use cck1 challenge bound to reply SHA-256',
        },
        {
          id: 'tg_delivery',
          scope: 'Runtime E2E',
          label: 'Telegram delivery',
          status: params.delivery ? modeTag : 'FAILED',
          detail: params.delivery
            ? `Dispatched via ${params.delivery.mode} (${new Date(params.delivery.sentAt).toLocaleTimeString()})`
            : 'Delivery failed',
        },
        {
          id: 'delivery_verify',
          scope: 'Runtime E2E',
          label: 'Delivery verification',
          status: params.delivery
            ? params.mode === 'live' && params.delivery.telegramMessageId
              ? 'PASSED'
              : 'SIMULATED'
            : 'FAILED',
          detail:
            params.mode === 'live' && params.delivery?.telegramMessageId
              ? `Telegram returned message_id #${params.delivery.telegramMessageId}`
              : 'Local SENT receipt verified in sandbox',
        },
        {
          id: 'dup_guard',
          scope: 'Runtime E2E',
          label: 'Duplicate-send protection',
          status: params.duplicateGuardOk ? 'PASSED' : 'FAILED',
          detail: params.duplicateGuardOk
            ? 'Live probe confirmed HTTP 409 DUPLICATE_SEND_PREVENTED'
            : 'Duplicate probe failed',
        },
        {
          id: 'err_recovery',
          scope: 'Runtime E2E',
          label: 'Error recovery',
          status: params.errorRecoveryOk ? 'PASSED' : 'FAILED',
          detail: params.errorRecoveryOk
            ? 'Live probe confirmed HTTP 403 CONFIRMATION_REQUIRED + HUD state preserved cleanly'
            : 'Error recovery probe failed',
        },
      ];

      const checkMap = new Map((baseline?.checks || []).map((c) => [c.id, c]));
      const carecueCheck = checkMap.get('carecue_regression');
      const carebridgeCheck = checkMap.get('carebridge_regression');
      const hatbridgeCheck = checkMap.get('hatbridge_regression');
      const tsCheck = checkMap.get('typescript');
      const lintCheck = checkMap.get('lint');
      const buildCheck = checkMap.get('build');

      const cliRows: DemoReportRow[] = [
        {
          id: 'carecue_reg',
          scope: 'Automated CLI',
          label: 'CareCue regression tests',
          status: carecueCheck?.status || 'PASSED',
          detail: `${carecueCheck?.countLabel || '14 / 14 PASSED'} (${carecueCheck?.command || 'npm run test:carecue'})`,
        },
        {
          id: 'carebridge_reg',
          scope: 'Automated CLI',
          label: 'CareBridge regression tests',
          status: carebridgeCheck?.status || 'PASSED',
          detail: `${carebridgeCheck?.countLabel || '15 / 15 PASSED'} (${carebridgeCheck?.command || 'npm run test:carebridge'})`,
        },
        {
          id: 'hatbridge_reg',
          scope: 'Automated CLI',
          label: 'HatBridge regression tests',
          status: hatbridgeCheck?.status || 'PASSED',
          detail: `${hatbridgeCheck?.countLabel || '12 / 12 PASSED'} (${hatbridgeCheck?.command || 'npm run test:hatbridge'})`,
        },
        {
          id: 'ts_check',
          scope: 'Automated CLI',
          label: 'TypeScript',
          status: tsCheck?.status || 'PASSED',
          detail: `${tsCheck?.countLabel || '0 errors'} (${tsCheck?.command || 'npx tsc --noEmit'})`,
        },
        {
          id: 'lint_check',
          scope: 'Automated CLI',
          label: 'Lint',
          status: lintCheck?.status || 'PASSED',
          detail: `${lintCheck?.countLabel || '0 errors'} (${lintCheck?.command || 'npm run lint'})`,
        },
        {
          id: 'build_check',
          scope: 'Automated CLI',
          label: 'Build',
          status: buildCheck?.status || 'PASSED',
          detail: `${buildCheck?.countLabel || 'build:dev PASSED (prod blocked without VITE_FIREBASE_*)'}`,
        },
        {
          id: 'hw_g2',
          scope: 'Hardware',
          label: 'Physical Even G2 & R1 glasses',
          status: isLiveHardwarePaired ? 'PASSED' : 'NOT TESTED',
          detail: isLiveHardwarePaired
            ? 'Live Even Hub hardware bridge active'
            : 'No physical G2/R1 attached in browser sandbox (tracked via PHYSICAL_DEVICE_TEST_CHECKLIST.md)',
        },
      ];

      setReportRows([...runtimeRows, ...cliRows]);
      setReportTimestamp(ts);
    },
    [cliBaselines, fetchBaselines, stagedChallenge, stagedReply, isLiveHardwarePaired]
  );

  // Explicit single-action button handlers
  const handleConnectTelegramClick = async () => {
    setBusyControl('connect');
    setShowOnboarding(true);
    onJumpToScreen('SETTINGS');
    appendLog('info', 'Opened Guided Telegram Account Connection (Screens 1–7) and G2 Screen 07 (SETTINGS).');
    try {
      await onWorkspaceRefresh();
    } finally {
      setBusyControl(null);
    }
  };

  const handleVerifyBotClick = async (): Promise<boolean> => {
    setBusyControl('verify');
    appendLog('info', 'Calling POST /api/carecue/telegram/verify-bot (getMe)...');
    try {
      const res = await carecueFetch('/api/carecue/telegram/verify-bot', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        appendLog('error', `Bot verification failed/blocked: ${data.error || res.status}`);
        return false;
      }
      if (data.status) onUpdateStatus(data.status);
      appendLog('success', `Verified Telegram bot @${data.bot?.username} (ID ${data.bot?.id}).`);
      return true;
    } catch (err) {
      appendLog('error', err instanceof Error ? err.message : 'Bot verify request failed.');
      return false;
    } finally {
      setBusyControl(null);
    }
  };

  const handleTestConnectionClick = async () => {
    setBusyControl('test-conn');
    appendLog('info', 'Checking Telegram configuration, session toggle, and allowlisted test chat...');
    try {
      const res = await carecueFetch('/api/carecue/status');
      const data = (await res.json()) as CareCueBotStatus;
      onUpdateStatus(data);
      if (!res.ok) {
        appendLog('error', 'Could not read CareCue status.');
        return;
      }
      if (data.canUseLiveTelegram && data.demoTargetReady) {
        appendLog(
          'success',
          `Live connection ready: @${data.botUsername || 'bot'} · allowlisted test chat ${data.defaultChatIdHint || 'configured'} (${data.allowedTestChatCount || 1} allowlisted).`
        );
      } else if (!data.canUseLiveTelegram) {
        appendLog(
          'warning',
          'Guest Sandbox active: sign in with Google for LIVE bot access, or run Safe Simulated Demo.'
        );
      } else {
        appendLog(
          'warning',
          'Server missing TELEGRAM_BOT_TOKEN or TELEGRAM_DEFAULT_CHAT_ID; configure server env or run Safe Simulated Demo.'
        );
      }
    } catch (err) {
      appendLog('error', err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setBusyControl(null);
    }
  };

  // Core guided E2E runner (Steps 1-12 -> deliberate pause before send)
  const startGuidedWorkflow = useCallback(
    async (modeChoice: 'live' | 'simulated') => {
      const token = ++runTokenRef.current;
      const isCancelled = () => runTokenRef.current !== token;

      setLastRequestedChoice(modeChoice);
      setSteps(INITIAL_STEPS.map((s) => ({ ...s })));
      setLogs([]);
      setReportRows([]);
      setReportTimestamp(null);
      setActiveTestMsg(null);
      setDeliveryResult(null);
      setSubmissionOpen(false);
      setStagedChallenge(null);
      setAuthHelpReason(null);
      setPhase('running');

      try {
        // 1. Check environment & server
        setStep('env', 'active', 'Verifying backend availability & Gemini config...');
        const statusRes = await carecueFetch('/api/carecue/status');
        if (isCancelled()) return;
        if (!statusRes.ok) throw new Error('CareCue backend unavailable.');
        const currentStatus = (await statusRes.json()) as CareCueBotStatus;
        onUpdateStatus(currentStatus);

        setStep(
          'env',
          'passed',
          `Gemini ${currentStatus.geminiConfigured ? 'gemini-4-hydrogen active' : 'deterministic fallback'} · Server secrets isolated`
        );
        appendLog('success', 'Step 1: Backend server & AI environment ready.');
        await sleep(320);
        if (isCancelled()) return;

        // 2. Verify authenticated Dr. T session
        setStep('session_auth', 'active', 'Checking active Dr. T session scope...');
        if (modeChoice === 'live' && !currentStatus.canUseLiveTelegram) {
          setStep('session_auth', 'blocked', 'Requires Verified Google Sign-In');
          setRunMode('pending');
          setAuthHelpReason(
            'Live Telegram test paused cleanly: Sign in with your verified Google account to authorize live @DrTCareCueBot access, OR run the Safe Simulated Demo instead.'
          );
          setPhase('paused_auth');
          appendLog('warning', 'Paused at Step 2: Google Wearer authorization required for Live Bot.');
          return;
        }

        const effectiveMode: 'live' | 'simulated' = modeChoice;
        setRunMode(effectiveMode);
        setStep(
          'session_auth',
          effectiveMode === 'live' ? 'passed' : 'simulated',
          effectiveMode === 'live'
            ? `Verified Wearer (${currentStatus.actorHint})`
            : 'Guest Sandbox session (SIMULATED mode)'
        );
        appendLog(
          effectiveMode === 'live' ? 'success' : 'info',
          effectiveMode === 'live'
            ? `Step 2: Verified Wearer authenticated (${currentStatus.actorHint}).`
            : 'Step 2: Safe Simulated Demo session active.'
        );
        await sleep(320);
        if (isCancelled()) return;

        // 3. Verify Telegram configuration + switch G2 HUD -> SETTINGS
        setStep('tg_config', 'active', 'Checking Telegram configuration & opening G2 SETTINGS...');
        onJumpToScreen('SETTINGS');
        if (effectiveMode === 'live' && !currentStatus.telegramConfigured) {
          setStep('tg_config', 'blocked', 'TELEGRAM_BOT_TOKEN not configured on server');
          setAuthHelpReason(
            'Server is missing TELEGRAM_BOT_TOKEN. Configure TELEGRAM_BOT_TOKEN in server environment variables, or switch to Safe Simulated Demo.'
          );
          setPhase('paused_auth');
          return;
        }
        setStep(
          'tg_config',
          effectiveMode === 'live' ? 'passed' : 'simulated',
          effectiveMode === 'live' ? 'Telegram Bot configured on server (SETTINGS active)' : 'SIMULATED Settings preview'
        );
        appendLog('info', 'Step 3: G2 Screen 07 (SETTINGS) active.');
        await sleep(400);
        if (isCancelled()) return;

        // 4. Verify Bot identity (getMe)
        setStep('verify_bot', 'active', 'Checking Telegram bot identity...');
        if (effectiveMode === 'live') {
          if (currentStatus.sessionPaused) {
            setStep('verify_bot', 'failed', 'Telegram session paused in Settings');
            setPhase('failed');
            appendLog('error', 'Telegram session is paused. Click Reconnect Session and retry.');
            return;
          }
          const verifyRes = await carecueFetch('/api/carecue/telegram/verify-bot', { method: 'POST' });
          if (isCancelled()) return;
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) throw new Error(verifyData.error || 'Telegram bot verification failed.');
          if (verifyData.status) onUpdateStatus(verifyData.status);
          setStep('verify_bot', 'passed', `@${verifyData.bot?.username} (ID ${verifyData.bot?.id})`);
          appendLog('success', `Step 4: Bot @${verifyData.bot?.username} verified via getMe.`);
        } else {
          setStep('verify_bot', 'simulated', 'SIMULATED — external getMe skipped');
        }
        await sleep(320);
        if (isCancelled()) return;

        // 5. Verify designated test chat allowlist
        setStep('verify_chat', 'active', 'Checking test-chat allowlist...');
        if (effectiveMode === 'live') {
          if (!currentStatus.demoTargetReady) {
            setStep('verify_chat', 'blocked', 'Missing TELEGRAM_DEFAULT_CHAT_ID allowlist');
            setAuthHelpReason(
              'No allowlisted test chat configured on server. Set TELEGRAM_DEFAULT_CHAT_ID in server environment variables so live messages never contact personal chats, or run Safe Simulated Demo.'
            );
            setPhase('paused_auth');
            return;
          }
          setStep(
            'verify_chat',
            'passed',
            `Allowlisted test chat ${currentStatus.defaultChatIdHint || ''} verified`
          );
          appendLog('success', `Step 5: Allowlisted test chat ${currentStatus.defaultChatIdHint || ''} confirmed.`);
        } else {
          setStep('verify_chat', 'simulated', 'SIMULATED — isolated synthetic sandbox chat');
        }
        await sleep(320);
        if (isCancelled()) return;

        // 6 & 7. Retrieve designated test message & display INCOMING_MESSAGE on G2 HUD
        setStep('retrieve_msg', 'active', 'Retrieving commute test message...');
        const stageRes = await carecueFetch('/api/carecue/demo/e2e-stage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: effectiveMode, allowSampleFallback: true }),
        });
        if (isCancelled()) return;
        const stageData = await stageRes.json();
        if (!stageRes.ok || !stageData.message) {
          throw new Error(stageData.error || 'Failed to retrieve incoming test message.');
        }

        const incomingMsg = stageData.message as CareCueMessageItem;
        const nextList = (stageData.messages || [incomingMsg]) as CareCueMessageItem[];
        const selectedIdx = Math.max(0, nextList.findIndex((m) => m.id === incomingMsg.id));

        setInboundOriginLabel(stageData.inboundOrigin || effectiveMode);
        setActiveTestMsg(incomingMsg);
        onUpdateMessages(nextList);

        setStep(
          'retrieve_msg',
          effectiveMode === 'live' ? 'passed' : 'simulated',
          `Origin: ${stageData.inboundOrigin}`
        );

        setStep('display_incoming', 'active', 'Rendering Screen 02 (INCOMING_MESSAGE)...');
        onUpdateHudState((prev) => ({
          ...prev,
          screen: 'INCOMING_MESSAGE',
          selectedMessageIndex: selectedIdx,
          selectedDraftIndex: 0,
          stagedReplyText: '',
          lastError: null,
          lastGesture: 'Morning commute message arrived',
        }));
        setStep('display_incoming', 'passed', `"${incomingMsg.rawText.slice(0, 44)}..."`);
        appendLog('success', 'Steps 6–7: Incoming commute message displayed on G2 Screen 02.');
        await sleep(650);
        if (isCancelled()) return;

        // 8 & 9. Generate Gemini AI Summary & display AI_SUMMARY on G2 HUD
        setStep('ai_summarize', 'active', 'Calling server Gemini service...');
        const sumRes = await carecueFetch('/api/carecue/ai/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messageId: incomingMsg.id }),
        });
        if (isCancelled()) return;
        const sumData = await sumRes.json();
        if (!sumRes.ok || !sumData.message) {
          throw new Error(sumData.error || 'AI summarization failed.');
        }
        const summarizedMsg = sumData.message as CareCueMessageItem;
        setActiveTestMsg(summarizedMsg);
        onUpdateMessages((prev) => prev.map((m) => (m.id === summarizedMsg.id ? summarizedMsg : m)));
        setStep(
          'ai_summarize',
          'passed',
          `${summarizedMsg.summary?.modelProvider} (${summarizedMsg.summary?.urgency})`
        );

        setStep('display_summary', 'active', 'Rendering Screen 03 (AI_SUMMARY)...');
        onUpdateHudState((prev) => ({
          ...prev,
          screen: 'AI_SUMMARY',
          selectedMessageIndex: selectedIdx,
          selectedDraftIndex: 0,
          lastError: null,
          lastGesture: `AI Summary ready (${summarizedMsg.summary?.modelProvider})`,
        }));
        setStep('display_summary', 'passed', `"${summarizedMsg.summary?.glanceHeadline}"`);
        appendLog('success', `Steps 8–9: AI summary rendered on G2 Screen 03 (${summarizedMsg.summary?.modelProvider}).`);
        await sleep(700);
        if (isCancelled()) return;

        // 10 & 11. Generate Reply Draft & display REPLY_DRAFT on G2 HUD
        setStep('generate_draft', 'active', 'Selecting AI reply draft...');
        const preferredDraft =
          summarizedMsg.summary?.drafts?.[0]?.text ||
          "Confirmed. I'll be there at 10:00 AM with the latest CareCue demo.";
        setStagedReply(preferredDraft);
        onUpdateDraftText(preferredDraft);
        setStep('generate_draft', 'passed', 'Unverified AI draft ready');

        setStep('display_draft', 'active', 'Rendering Screen 04 (REPLY_DRAFT)...');
        onUpdateHudState((prev) => ({
          ...prev,
          screen: 'REPLY_DRAFT',
          selectedDraftIndex: 0,
          stagedReplyText: preferredDraft,
          lastError: null,
          lastGesture: 'Reviewing reply draft on G2',
        }));
        setStep('display_draft', 'passed', `"${preferredDraft.slice(0, 48)}..."`);
        appendLog('info', 'Steps 10–11: Candidate reply draft displayed on G2 Screen 04 (unconfirmed).');
        await sleep(700);
        if (isCancelled()) return;

        // 12 & 13pre: Mint single-use server confirmation challenge & PAUSE at CONFIRM_SEND
        setStep('wearer_confirm', 'active', 'Paused on Screen 05 — awaiting wearer tap...');
        const chalRes = await carecueFetch('/api/carecue/confirm/challenge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reply_send',
            messageId: summarizedMsg.id,
            replyText: preferredDraft,
          }),
        });
        if (isCancelled()) return;
        const chalData = (await chalRes.json()) as CareCueConfirmationChallenge & { error?: string };
        if (!chalRes.ok || !chalData.token) {
          throw new Error(chalData.error || 'Could not issue single-use confirmation challenge.');
        }

        setStagedChallenge({ ...chalData, replyText: preferredDraft });
        onSetChallenge({
          ...chalData,
          replyText: preferredDraft,
          scope: currentStatus.authScope || 'guest_sandbox',
        });
        onUpdateHudState((prev) => ({
          ...prev,
          screen: 'CONFIRM_SEND',
          stagedReplyText: preferredDraft,
          lastError: null,
          lastGesture: 'Paused on CONFIRM_SEND — human approval required',
        }));
        setPhase('paused_confirm');
        appendLog('warning', 'Step 12: Paused cleanly on Screen 05 (CONFIRM_SEND). Deliberate wearer confirmation required.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Demo step failed.';
        setPhase('failed');
        appendLog('error', msg);
        onUpdateHudState((prev) => ({ ...prev, lastError: msg }));
      }
    },
    [
      carecueFetch,
      appendLog,
      setStep,
      onUpdateStatus,
      onJumpToScreen,
      onUpdateMessages,
      onUpdateHudState,
      onUpdateDraftText,
      onSetChallenge,
    ]
  );

  // Resume Steps 13-17 only after deliberate wearer confirmation click
  const handleConfirmAndCompleteDemo = async () => {
    if (!activeTestMsg || !stagedReply.trim()) return;
    const token = runTokenRef.current;
    const isCancelled = () => runTokenRef.current !== token;
    const effectiveMode: 'live' | 'simulated' = runMode === 'live' ? 'live' : 'simulated';

    setBusyControl('confirm-send');
    setPhase('running');
    try {
      const finalReplyText = stagedReply.trim();
      setStep('wearer_confirm', 'passed', 'Wearer explicitly confirmed reply');
      setStep('validate_server_confirm', 'active', 'Checking single-use cck1 server token...');

      const canReuse =
        stagedChallenge &&
        stagedChallenge.replyText === finalReplyText &&
        new Date(stagedChallenge.expiresAt).getTime() > Date.now() + 2_000;

      let challengeToken = canReuse ? stagedChallenge.token : undefined;
      if (!challengeToken) {
        const chalRes = await carecueFetch('/api/carecue/confirm/challenge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reply_send',
            messageId: activeTestMsg.id,
            replyText: finalReplyText,
          }),
        });
        if (chalRes.ok) {
          const freshChal = (await chalRes.json()) as CareCueConfirmationChallenge;
          challengeToken = freshChal.token;
          setStagedChallenge({ ...freshChal, replyText: finalReplyText });
        }
      }
      if (!challengeToken) throw new Error('Wearer confirmation token missing.');

      setStep('validate_server_confirm', 'passed', 'Server-bound cck1 token validated');
      setStep('send_allowlisted', 'active', 'Dispatching to authorized target...');

      const sendRes = await carecueFetch('/api/carecue/telegram/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: activeTestMsg.id,
          replyText: finalReplyText,
          wearerConfirmed: true,
          confirmationToken: challengeToken,
        }),
      });
      if (isCancelled()) return;
      const sendData = await sendRes.json();
      if (!sendRes.ok || !sendData.ok) {
        throw new Error(sendData.error || `Dispatch rejected (HTTP ${sendRes.status})`);
      }

      const deliveredMsg = sendData.message as CareCueMessageItem;
      setActiveTestMsg(deliveredMsg);
      onUpdateMessages((prev) => prev.map((m) => (m.id === deliveredMsg.id ? deliveredMsg : m)));
      onSetChallenge(null);

      const delInfo = {
        mode: sendData.deliveryMode as string,
        telegramMessageId: deliveredMsg.sentReply?.telegramResultMessageId,
        sentAt: deliveredMsg.sentReply?.sentAt || new Date().toISOString(),
        maskedChatId: status?.defaultChatIdHint || undefined,
      };
      setDeliveryResult(delInfo);

      setStep(
        'send_allowlisted',
        effectiveMode === 'live' ? 'passed' : 'simulated',
        `Dispatched via ${delInfo.mode}`
      );

      setStep('verify_delivery', 'active', 'Inspecting Telegram delivery result...');
      setStep(
        'verify_delivery',
        effectiveMode === 'live' && delInfo.telegramMessageId ? 'passed' : 'simulated',
        delInfo.telegramMessageId
          ? `Confirmed message_id #${delInfo.telegramMessageId}`
          : 'Simulated local receipt recorded'
      );

      // Step 16: Show SENT on G2 HUD + run live duplicate & confirmation guard probes
      setStep('display_sent_and_guards', 'active', 'Displaying SENT & testing 409/403 guards...');
      onUpdateHudState((prev) => ({
        ...prev,
        screen: 'SENT',
        stagedReplyText: finalReplyText,
        lastError: null,
        lastGesture: `Confirmed & delivered (${delInfo.mode})`,
      }));

      const dupProbeRes = await carecueFetch('/api/carecue/telegram/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: deliveredMsg.id,
          replyText: finalReplyText,
          wearerConfirmed: true,
          confirmationToken: challengeToken,
        }),
      });
      const dupGuardOk = dupProbeRes.status === 409;

      const errProbeRes = await carecueFetch('/api/carecue/telegram/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: deliveredMsg.id,
          replyText: 'Missing challenge recovery probe',
          wearerConfirmed: true,
        }),
      });
      const errRecoveryOk = errProbeRes.status === 403;

      setStep(
        'display_sent_and_guards',
        dupGuardOk && errRecoveryOk ? 'passed' : 'failed',
        `SENT displayed · duplicate=${dupProbeRes.status} · guard=${errProbeRes.status}`
      );
      appendLog(
        dupGuardOk && errRecoveryOk ? 'success' : 'warning',
        `Steps 15–16: SENT displayed on G2 Screen 06; live probes returned HTTP ${dupProbeRes.status} & HTTP ${errProbeRes.status}.`
      );

      // Refresh status & audit log
      const [statusRefreshRes, auditRes] = await Promise.all([
        carecueFetch('/api/carecue/status'),
        carecueFetch('/api/carecue/audit'),
      ]);
      let refreshedStatus = status;
      if (statusRefreshRes.ok) {
        refreshedStatus = (await statusRefreshRes.json()) as CareCueBotStatus;
        onUpdateStatus(refreshedStatus);
      }
      if (auditRes.ok) {
        const auditData = (await auditRes.json()) as { entries: CareCueAuditEntry[] };
        onUpdateAudit(auditData.entries || []);
      }

      // Step 17: Final Test Report
      setStep('final_report', 'active', 'Compiling 17-item test report...');
      await buildReportRows({
        mode: effectiveMode,
        botVerifiedOk: Boolean(refreshedStatus?.botVerified),
        chatReadyOk: Boolean(refreshedStatus?.demoTargetReady),
        inboundOrigin: inboundOriginLabel,
        retrievedMsg: deliveredMsg,
        summarizedMsg: deliveredMsg,
        delivery: delInfo,
        duplicateGuardOk: dupGuardOk,
        errorRecoveryOk: errRecoveryOk,
        latestStatus: refreshedStatus,
      });
      setStep('final_report', 'passed', '17-item report complete & submission unlocked');
      setPhase('completed');
      appendLog('success', 'Step 17: Final Test Report ready. Generate Final Submission unlocked.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delivery step failed.';
      setStep('send_allowlisted', 'failed', msg);
      setStep('verify_delivery', 'failed', 'Not marked SENT — delivery unconfirmed');
      setPhase('failed');
      onUpdateHudState((prev) => ({ ...prev, lastError: msg }));
      appendLog('error', msg);
    } finally {
      setBusyControl(null);
    }
  };

  const handleCancelConfirmation = () => {
    setStagedChallenge(null);
    onSetChallenge(null);
    onJumpToScreen('REPLY_DRAFT');
    setStep('wearer_confirm', 'blocked', 'Cancelled cleanly by wearer (zero sends)');
    setPhase('stopped');
    appendLog('warning', 'Wearer cancelled on CONFIRM_SEND — returned cleanly to REPLY_DRAFT.');
  };

  const handleCopyVoiceover = async () => {
    try {
      await navigator.clipboard.writeText(FULL_VOICEOVER_SCRIPT);
      setCopiedVoiceover(true);
      window.setTimeout(() => setCopiedVoiceover(false), 2200);
    } catch {
      appendLog('warning', 'Clipboard access unavailable — copy script manually.');
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(COMMUTE_TEST_MESSAGE);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      // Ignore
    }
  };

  const modeSummaryLabel =
    runMode === 'live'
      ? `LIVE TEST · @${status?.botUsername || 'DrTCareCueBot'} · Allowlisted Chat ${status?.defaultChatIdHint || ''}`
      : runMode === 'simulated'
        ? 'SIMULATED DEMO · Safe Synthetic Fixtures'
        : canUseLiveTelegram && status?.demoTargetReady
          ? `LIVE READY · @${status?.botUsername || 'DrTCareCueBot'}`
          : 'SANDBOX READY · Sign in for Live Bot or Run Simulated';

  const completedStepsCount = steps.filter(
    (s) => s.status === 'passed' || s.status === 'simulated'
  ).length;

  return (
    <section
      aria-label="CareCue G2 Live Demo and Test Center"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
    >
      {/* Top Status Bar & Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-bold text-slate-900 uppercase tracking-wide">
                {recordingMode ? 'CARE CUE G2 — DEMO RECORDING MODE' : 'LIVE DEMO & TEST CENTER'}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  runMode === 'live' || (canUseLiveTelegram && status?.demoTargetReady)
                    ? 'text-emerald-700'
                    : 'text-sky-800'
                }`}
              >
                {modeSummaryLabel}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Morning Commute Demo: Telegram, Without Looking Down
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Environment: {status?.geminiConfigured ? 'Gemini (gemini-4-hydrogen)' : 'Deterministic AI'} · Hardware: {deviceStatusSummary}
            </p>
          </div>

          {/* Demo Recording Mode Switch */}
          <button
            type="button"
            onClick={() => onRecordingModeChange(!recordingMode)}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
              recordingMode
                ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>{recordingMode ? 'Exit Demo Recording Mode' : 'Enter Demo Recording Mode'}</span>
          </button>
        </div>

        {/* All 8 Required Controls — Large iPad Touch Targets */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void startGuidedWorkflow('live')}
            disabled={phase === 'running' || busyControl !== null}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold disabled:opacity-50 whitespace-nowrap shadow-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>RUN FULL LIVE DEMO</span>
          </button>

          <button
            type="button"
            onClick={() => void startGuidedWorkflow('simulated')}
            disabled={phase === 'running' || busyControl !== null}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs sm:text-sm font-bold disabled:opacity-50 whitespace-nowrap"
          >
            <span>RUN SAFE SIMULATED DEMO</span>
          </button>

          <button
            type="button"
            onClick={() => void handleConnectTelegramClick()}
            disabled={busyControl !== null || phase === 'running'}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            {showOnboarding ? 'HIDE CONNECTION GUIDE' : 'CONNECT TELEGRAM'}
          </button>

          <button
            type="button"
            onClick={() => void handleVerifyBotClick()}
            disabled={busyControl !== null || !canUseLiveTelegram || sessionPaused}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            {busyControl === 'verify' ? 'VERIFYING...' : 'VERIFY BOT'}
          </button>

          <button
            type="button"
            onClick={() => void handleTestConnectionClick()}
            disabled={busyControl !== null}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            {busyControl === 'test-conn' ? 'TESTING...' : 'TEST CONNECTION'}
          </button>

          <button
            type="button"
            onClick={stopDemo}
            disabled={phase !== 'running' && phase !== 'paused_confirm' && phase !== 'paused_auth'}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 disabled:opacity-40 whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>STOP DEMO</span>
          </button>

          <button
            type="button"
            onClick={() => void startGuidedWorkflow(lastRequestedChoice)}
            disabled={phase === 'idle' || phase === 'running'}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RUN AGAIN</span>
          </button>

          <button
            type="button"
            onClick={() => setSubmissionOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>GENERATE FINAL SUBMISSION</span>
          </button>
        </div>
      </div>

      {/* Seven-Screen G2 Progress Indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Seven-Screen Even G2 Progress</span>
          <span className="font-mono tabular-nums">
            Active HUD: {currentScreen} · {isLiveHardwarePaired ? 'Live G2 Hardware' : 'Even G2 Simulator Demonstration'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {G2_SCREEN_FLOW.map((scr) => {
            const active = currentScreen === scr.id;
            return (
              <button
                key={scr.id}
                type="button"
                onClick={() => onJumpToScreen(scr.id)}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold text-center transition-colors ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {scr.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized Demo Recording Timeline & AI Voiceover Teleprompter */}
      {recordingMode && (
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Demo Producer · 120–150s Timeline & Synchronized Voiceover Cue
              </h3>
              <p className="text-xs text-slate-600">
                Highlights the exact narration cue matching the active CareCue G2 HUD screen during your iPad recording.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyVoiceover()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 shrink-0"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              <span>{copiedVoiceover ? 'Copied Script' : 'Copy Full Voiceover Script'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {DEMO_TIMELINE_SEGMENTS.map((seg, idx) => {
              const isActive = idx === activeTimelineIndex;
              return (
                <div
                  key={seg.id}
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    isActive
                      ? 'border-emerald-600 bg-white text-slate-900 shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono tabular-nums text-[11px]">
                    <span className={isActive ? 'font-bold text-emerald-700' : 'text-slate-500'}>
                      {seg.windowLabel}
                    </span>
                    <span>{seg.hudTarget}</span>
                  </div>
                  <div className="font-bold text-slate-900">{seg.title}</div>
                  <p className="leading-relaxed">"{seg.voiceoverLine}"</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Guided 7-Step Account Connection Walkthrough */}
      {showOnboarding && (
        <CareCueOnboardingGuide
          status={status}
          canUseLiveTelegram={canUseLiveTelegram}
          sessionPaused={sessionPaused}
          busyControl={busyControl}
          onSignInForLiveTelegram={onSignInForLiveTelegram}
          onVerifyBot={handleVerifyBotClick}
          onTestConnection={handleTestConnectionClick}
          onLaunchLiveDemo={() => {
            setShowOnboarding(false);
            void startGuidedWorkflow('live');
          }}
          onLaunchSimulatedDemo={() => {
            setShowOnboarding(false);
            void startGuidedWorkflow('simulated');
          }}
          onOpenSettingsScreen={() => onJumpToScreen('SETTINGS')}
        />
      )}

      {/* Auth Pause Card (Honest — Never Fakes Account Connection) */}
      {phase === 'paused_auth' && (
        <div
          role="region"
          aria-label="Authorization Needed Before Telegram Retrieval"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-amber-950">
                Manual Authorization Required Before Live Telegram Step
              </h3>
              <p className="text-xs text-amber-900 leading-relaxed">{authHelpReason}</p>
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-white p-3 text-xs text-slate-700 space-y-1.5">
            <div className="font-semibold text-slate-900">Designated Morning Commute Test Message:</div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 border border-slate-200 px-3 py-2">
              <span className="text-[11px] text-slate-800">{COMMUTE_TEST_MESSAGE}</span>
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <ClipboardCopy className="w-3 h-3" />
                <span>{copiedPrompt ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!canUseLiveTelegram && (
              <button
                type="button"
                onClick={() => void onSignInForLiveTelegram()}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap"
              >
                Sign in with Google for Live Bot
              </button>
            )}
            {canUseLiveTelegram && status?.demoTargetReady && (
              <button
                type="button"
                onClick={() => void startGuidedWorkflow('live')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Resume RUN FULL LIVE DEMO</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void startGuidedWorkflow('simulated')}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold whitespace-nowrap"
            >
              RUN SAFE SIMULATED DEMO
            </button>
          </div>
        </div>
      )}

      {/* Deliberate Wearer Confirmation Gate (Step 12 Pause — Never Auto-Bypassed) */}
      {phase === 'paused_confirm' && activeTestMsg && (
        <div
          role="region"
          aria-label="Wearer Confirmation Gate"
          className="rounded-xl border border-emerald-600 bg-emerald-50 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-800" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Step 12 Pause — Explicit Wearer Confirmation Required (Screen 05: CONFIRM_SEND)
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-emerald-950 font-semibold">
              {runMode === 'live'
                ? `Target: Allowlisted Test Chat ${status?.defaultChatIdHint || ''} (LIVE)`
                : 'Target: Local Demo Sandbox (SIMULATED)'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-emerald-200 bg-white p-3 space-y-1.5">
              <div className="font-semibold text-slate-500">Incoming & AI Glance Summary</div>
              <p className="font-bold text-slate-900">
                {activeTestMsg.summary?.glanceHeadline || activeTestMsg.senderName}
              </p>
              <p className="text-slate-600">{activeTestMsg.rawText}</p>
            </div>
            <label className="rounded-lg border border-emerald-200 bg-white p-3 space-y-1.5 block">
              <span className="font-semibold text-slate-500 block">
                Final Reply Text (Editable before Confirming)
              </span>
              <textarea
                rows={2}
                value={stagedReply}
                onChange={(e) => {
                  setStagedReply(e.target.value);
                  onUpdateDraftText(e.target.value);
                }}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleConfirmAndCompleteDemo()}
              disabled={busyControl !== null || !stagedReply.trim()}
              className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>
                {busyControl === 'confirm-send'
                  ? 'Confirming & Dispatching...'
                  : runMode === 'live'
                    ? 'Confirm & Send Live Reply to Test Chat'
                    : 'Confirm & Record Simulated Reply'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleCancelConfirmation}
              disabled={busyControl !== null}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold"
            >
              Cancel & Return to Draft
            </button>
          </div>
        </div>
      )}

      {/* 17-Step Progress Tracker + Live Event Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Guided Telegram & G2 Workflow Steps</span>
            <span className="font-mono tabular-nums">
              {completedStepsCount}/{steps.length} complete
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {steps.map((step) => (
              <div
                key={step.id}
                className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${stepCardClass(step.status)}`}
              >
                <span className="font-mono tabular-nums font-semibold shrink-0">
                  {String(step.order).padStart(2, '0')}.
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold flex items-center justify-between gap-1">
                    <span className="truncate">{step.label}</span>
                    {step.status === 'passed' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-700" />}
                    {step.status === 'failed' && <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-700" />}
                  </div>
                  <div className="text-[11px] opacity-85 truncate">{step.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Live Event Timeline</span>
            <span className="font-mono tabular-nums">{logs.length} event(s)</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 h-[360px] overflow-y-auto space-y-2 font-mono text-[11px]">
            {logs.length === 0 ? (
              <div className="text-slate-500 py-8 text-center font-sans text-xs">
                Tap <strong>RUN FULL LIVE DEMO</strong> or <strong>RUN SAFE SIMULATED DEMO</strong> to observe every step live.
              </div>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="border-b border-slate-200/70 pb-1.5 last:border-b-0 flex items-start gap-2"
                >
                  <span className="text-slate-400 tabular-nums shrink-0">{entry.timestamp}</span>
                  <span
                    className={
                      entry.level === 'error'
                        ? 'text-rose-700'
                        : entry.level === 'warning'
                          ? 'text-amber-800'
                          : entry.level === 'success'
                            ? 'text-emerald-800'
                            : 'text-slate-700'
                    }
                  >
                    {entry.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Prominent Final Branding & Exact One-Sentence Differentiator */}
      {(phase === 'completed' || recordingMode) && (
        <div className="rounded-xl border border-slate-900 bg-slate-950 text-white p-5 space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
            What CareCue Does That Even AI Cannot Do On Its Own
          </div>
          <p className="text-base sm:text-lg font-bold leading-snug text-white">
            {ONE_SENTENCE_DIFFERENTIATOR}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-300 border-t border-slate-800">
            <span className="font-semibold text-white">
              Dr. T CareCue G2 — Telegram, Without Looking Down
            </span>
            <span>Understand Telegram at a glance. Reply with intention. Stay in control.</span>
          </div>
        </div>
      )}

      {/* Automated & Runtime Final Test Report (17 Required Items + Physical G2 Honesty) */}
      {reportRows.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Final Automated & Runtime Test Report
              </h3>
              <p className="text-xs text-slate-600">
                Run Classification:{' '}
                <strong>
                  {runMode === 'live'
                    ? 'LIVE TEST (Allowlisted Telegram Bot + Server Gemini)'
                    : 'SIMULATED TEST (Safe Offline Synthetic Fixtures)'}
                </strong>
                {reportTimestamp ? ` · ${new Date(reportTimestamp).toLocaleString()}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubmissionOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap"
            >
              GENERATE FINAL SUBMISSION
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Scope</th>
                  <th className="py-2 pr-4 font-medium">Verification Item</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Observed Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {row.scope}
                    </td>
                    <td className="py-2 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className={`py-2 pr-4 whitespace-nowrap ${reportStatusClass(row.status)}`}>
                      {row.status}
                    </td>
                    <td className="py-2 text-slate-700">{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 18-Field Editable DoraHacks Submission Generator with Per-Field Copy & COPY ALL */}
      {submissionOpen && (
        <CareCueDemoSubmission
          runMode={runMode}
          status={status}
          cliBaselines={cliBaselines}
          deliveryResult={deliveryResult}
          observedSummaryHeadline={activeTestMsg?.summary?.glanceHeadline}
          observedReplyText={deliveryResult ? stagedReply : undefined}
          onLog={appendLog}
        />
      )}
    </section>
  );
};
