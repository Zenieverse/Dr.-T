import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Copy,
  Flame,
  Hammer,
  HeartHandshake,
  HelpCircle,
  LayoutGrid,
  Leaf,
  Lightbulb,
  Map as MapIcon,
  Package,
  PiggyBank,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Sunrise,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActionDefinition,
  BuildingId,
  DailyChallenge,
  GameSnapshotResponse,
  TownBuildingState,
  TownIndicators,
  ZenActionId,
  ZenIndicatorKey,
} from '../engine/types';
import { INDICATOR_META } from '../engine/gameEngine';
import { ZenTownDiorama } from './ZenTownDiorama';
import { playZenTone } from './soundFx';

export type ZenTownScreen =
  | 'home'
  | 'town'
  | 'play'
  | 'ledger'
  | 'results'
  | 'ranks'
  | 'profile';

export interface ZenTownGameProps {
  runtimeContext: 'reddit_devvit' | 'drt_host';
  standalone?: boolean;
  assetBaseOverride?: string;
  webViewMode?: 'inline' | 'expanded';
  onRequestExpandedMode?: (event: React.MouseEvent<HTMLElement>) => void;
  onExitExpandedMode?: (event: React.MouseEvent<HTMLElement>) => void;
}

interface StrategicHintPayload {
  recommendedAction: ZenActionId;
  hintText: string;
  microbizReasoning: string;
  source: 'gemma' | 'gemini' | 'deterministic_fallback';
  modelUsed: string;
}

const TOKEN_STORAGE_KEY = 'zen_town_session_token_v1';
const PENDING_SCREEN_STORAGE_KEY = 'zen_town_pending_screen_v1';

const VALID_PENDING_SCREENS = new Set<ZenTownScreen>([
  'home',
  'town',
  'play',
  'ledger',
  'results',
  'ranks',
  'profile',
]);

const INDICATOR_ORDER: Array<{
  key: ZenIndicatorKey;
  label: string;
  barClass: string;
  textClass: string;
}> = [
  { key: 'prosperity', label: 'Prosperity', barClass: 'bg-amber-500', textClass: 'text-amber-700' },
  { key: 'happiness', label: 'Happiness', barClass: 'bg-rose-500', textClass: 'text-rose-700' },
  { key: 'supplies', label: 'Supplies', barClass: 'bg-sky-500', textClass: 'text-sky-700' },
  {
    key: 'sustainability',
    label: 'Sustainability',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-700',
  },
  { key: 'innovation', label: 'Innovation', barClass: 'bg-indigo-500', textClass: 'text-indigo-700' },
];

function getActionIcon(actionId: ZenActionId) {
  switch (actionId) {
    case 'BUILD':
      return <Hammer className="w-4 h-4 text-amber-600" />;
    case 'TRADE':
      return <Store className="w-4 h-4 text-emerald-600" />;
    case 'SAVE':
      return <PiggyBank className="w-4 h-4 text-sky-600" />;
    case 'HELP':
      return <HeartHandshake className="w-4 h-4 text-rose-600" />;
    case 'INNOVATE':
      return <Lightbulb className="w-4 h-4 text-indigo-600" />;
    case 'RESTOCK':
      return <Package className="w-4 h-4 text-teal-600" />;
  }
}

function buildFallbackMarkdown(snapshot: GameSnapshotResponse): string {
  const { challenge, dailyRun, town, player } = snapshot;
  const path = dailyRun.actions.map((a) => a.actionId).join(' -> ');
  const objLabel = dailyRun.objectiveMet ? 'Objective Met' : 'Town Supported';
  return [
    `**Zen Town: Rise and Shine** — Day ${challenge.dayKey}`,
    `**Challenge:** ${challenge.title} (${objLabel})`,
    `**Score:** ${dailyRun.contributionScore} pts (Strategy ${dailyRun.strategyScore} | Coop ${dailyRun.cooperationScore} | MicroBiz ${dailyRun.microbizEfficiencyBonus}) | **Streak:** ${player.currentStreak} day${player.currentStreak === 1 ? '' : 's'}`,
    `**Route:** ${path}`,
    `**Town Now:** Prosperity ${town.indicators.prosperity} | Happiness ${town.indicators.happiness} | Supplies ${town.indicators.supplies} | Sustainability ${town.indicators.sustainability} | Innovation ${town.indicators.innovation}`,
    `*Build together. Rise together. Make every day count.*`,
  ].join('\n\n');
}

export const ZenTownGame: React.FC<ZenTownGameProps> = ({
  runtimeContext,
  standalone = false,
  assetBaseOverride,
  webViewMode = 'expanded',
  onRequestExpandedMode,
  onExitExpandedMode,
}) => {
  const assetBase = assetBaseOverride ?? (runtimeContext === 'reddit_devvit' ? '.' : '/zen-town');

  const [screen, setScreen] = useState<ZenTownScreen>(() => {
    if (typeof window === 'undefined' || runtimeContext !== 'reddit_devvit' || webViewMode !== 'expanded') {
      return 'home';
    }
    try {
      const pending = window.sessionStorage.getItem(PENDING_SCREEN_STORAGE_KEY) as ZenTownScreen | null;
      if (pending) {
        window.sessionStorage.removeItem(PENDING_SCREEN_STORAGE_KEY);
        if (VALID_PENDING_SCREENS.has(pending)) {
          return pending;
        }
      }
    } catch {
      // Ignore storage access failures in restricted WebViews.
    }
    return 'home';
  });
  const [snapshot, setSnapshot] = useState<GameSnapshotResponse | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(() => {
    if (typeof window === 'undefined' || runtimeContext === 'reddit_devvit') return null;
    try {
      return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [busyAction, setBusyAction] = useState<
    ZenActionId | 'COMPLETE' | 'HINT' | 'SHARE' | 'NEW_GUEST' | 'SWITCH_HANDLE' | null
  >(null);
  const [authRequired, setAuthRequired] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hoveredAction, setHoveredAction] = useState<ZenActionId | null>(null);
  const [highlightedBuilding, setHighlightedBuilding] = useState<TownBuildingState['id'] | null>(
    null
  );
  const [hint, setHint] = useState<StrategicHintPayload | null>(null);
  const [shareMarkdown, setShareMarkdown] = useState<string | null>(null);
  const [shareStatusNote, setShareStatusNote] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [rankTab, setRankTab] = useState<'daily' | 'allTime' | 'streaks'>('daily');
  const [muted, setMuted] = useState<boolean>(false);
  const [nicknameDraft, setNicknameDraft] = useState<string>('');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [walkthroughDismissed, setWalkthroughDismissed] = useState(false);
  const initialLoadStarted = useRef(false);
  const mutationInFlightRef = useRef(false);

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }));
  };

  const buildHeaders = useCallback(
    (tokenOverride?: string | null): Record<string, string> => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const effectiveToken = tokenOverride ?? authToken;
      if (effectiveToken && runtimeContext !== 'reddit_devvit') {
        headers.Authorization = `Bearer ${effectiveToken}`;
      }
      return headers;
    },
    [authToken, runtimeContext]
  );

  const ensureSessionAndLoad = useCallback(
    async (desiredHandle?: string, forceNewToken = false) => {
      setLoading(true);
      setErrorMessage(null);
      setAuthRequired(false);
      try {
        let activeToken = forceNewToken ? null : authToken;

        if (runtimeContext !== 'reddit_devvit' && (!activeToken || desiredHandle)) {
          const authRes = await fetch('/api/zen-town/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(desiredHandle ? { username: desiredHandle } : {}),
          });
          if (!authRes.ok) {
            throw new Error(`Could not initialize player session (${authRes.status}).`);
          }
          const authData = (await authRes.json()) as { token?: string };
          if (authData.token) {
            activeToken = authData.token;
            setAuthToken(activeToken);
            try {
              window.sessionStorage.setItem(TOKEN_STORAGE_KEY, activeToken);
            } catch {
              // ignore session storage restrictions
            }
          }
        }

        let stateRes = await fetch('/api/zen-town/state', {
          method: 'GET',
          headers: buildHeaders(activeToken),
        });

        if (stateRes.status === 401 && runtimeContext !== 'reddit_devvit') {
          const retryAuth = await fetch('/api/zen-town/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(desiredHandle ? { username: desiredHandle } : {}),
          });
          if (retryAuth.ok) {
            const retryData = (await retryAuth.json()) as { token?: string };
            if (retryData.token) {
              activeToken = retryData.token;
              setAuthToken(activeToken);
              try {
                window.sessionStorage.setItem(TOKEN_STORAGE_KEY, activeToken);
              } catch {
                // ignore
              }
              stateRes = await fetch('/api/zen-town/state', {
                method: 'GET',
                headers: buildHeaders(activeToken),
              });
            }
          }
        }

        if (!stateRes.ok) {
          const errJson = (await stateRes.json().catch(() => ({}))) as {
            message?: string;
            error?: string;
          };
          if (
            runtimeContext === 'reddit_devvit' &&
            (stateRes.status === 401 || errJson.error === 'UNAUTHENTICATED_SESSION')
          ) {
            setAuthRequired(true);
            throw new Error(
              errJson.message ||
                'Sign in to Reddit to play Zen Town, save your daily streak, and contribute to the town.'
            );
          }
          throw new Error(errJson.message || errJson.error || `State fetch failed (${stateRes.status})`);
        }

        const data = (await stateRes.json()) as GameSnapshotResponse;
        setSnapshot(data);
        setNicknameDraft(data.player.username);
        if (data.dailyRun.status === 'COMPLETED') {
          setShareMarkdown(buildFallbackMarkdown(data));
        } else {
          setShareMarkdown(null);
        }
        return true;
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to connect to Zen Town server.');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [authToken, buildHeaders, runtimeContext]
  );

  useEffect(() => {
    if (initialLoadStarted.current) return;
    initialLoadStarted.current = true;
    void ensureSessionAndLoad();
  }, [ensureSessionAndLoad]);

  const handleNewGuestRun = async () => {
    if (
      runtimeContext !== 'drt_host' ||
      !standalone ||
      mutationInFlightRef.current ||
      busyAction !== null
    ) {
      return;
    }

    mutationInFlightRef.current = true;
    setErrorMessage(null);
    setToastMessage(null);
    setHint(null);
    setShareMarkdown(null);
    setShareStatusNote(null);
    setCopiedSummary(false);
    setHighlightedBuilding(null);
    setBusyAction('NEW_GUEST');
    try {
      try {
        window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch {
        // A fresh server session is still requested if storage is unavailable.
      }

      if (await ensureSessionAndLoad(undefined, true)) {
        setWalkthroughDismissed(false);
        setScreen('play');
        setToastMessage('Started a new guest run. Your previous result remains in town history.');
      }
    } finally {
      mutationInFlightRef.current = false;
      setBusyAction(null);
    }
  };

  const handleSwitchHandle = async () => {
    if (
      runtimeContext === 'reddit_devvit' ||
      mutationInFlightRef.current ||
      busyAction !== null
    ) {
      return;
    }

    const trimmed = nicknameDraft.trim();
    if (!trimmed) {
      setErrorMessage('Enter a neighbor handle before switching profiles.');
      return;
    }

    mutationInFlightRef.current = true;
    setErrorMessage(null);
    setToastMessage(null);
    setHint(null);
    setShareMarkdown(null);
    setShareStatusNote(null);
    setCopiedSummary(false);
    setHighlightedBuilding(null);
    setBusyAction('SWITCH_HANDLE');
    try {
      if (await ensureSessionAndLoad(trimmed, true)) {
        setWalkthroughDismissed(false);
        setToastMessage(`Switched neighbor session to ${trimmed}.`);
      }
    } finally {
      mutationInFlightRef.current = false;
      setBusyAction(null);
    }
  };

  const handleAction = async (actionId: ZenActionId, buildingId?: BuildingId) => {
    if (!snapshot || mutationInFlightRef.current || busyAction !== null) return;
    mutationInFlightRef.current = true;
    setErrorMessage(null);
    setToastMessage(null);
    setBusyAction(actionId);
    try {
      const res = await fetch('/api/zen-town/action', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(buildingId ? { actionId, buildingId } : { actionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        playZenTone('error', muted);
        setErrorMessage(data.message || data.error || 'Action could not be applied.');
        return;
      }

      const updatedRun = data.dailyRun;
      const latestRecord = updatedRun.actions[updatedRun.actions.length - 1];
      const affectedBuildingName =
        snapshot.town.buildings.find((b) => b.id === latestRecord?.targetBuilding)?.name ??
        latestRecord?.targetBuilding;
      setSnapshot((prev) => (prev ? { ...prev, dailyRun: updatedRun } : prev));
      setHighlightedBuilding(latestRecord?.targetBuilding ?? null);

      const indicatorChanges = INDICATOR_ORDER.flatMap(({ key, label }) => {
        const change =
          updatedRun.localIndicators[key] - snapshot.dailyRun.localIndicators[key];
        return change === 0 ? [] : [`${label} ${change > 0 ? '+' : ''}${change}`];
      });
      const cashChange = latestRecord?.cashDelta ?? 0;
      const supplyChange = latestRecord?.supplyUnitsDelta ?? 0;
      if (latestRecord?.synergyBonusApplied) {
        playZenTone('synergy', muted);
        setToastMessage(
          [
            latestRecord.synergyNote || `${actionId} synergy bonus triggered.`,
            affectedBuildingName ? `Building: ${affectedBuildingName}` : null,
            indicatorChanges.length > 0 ? `Town: ${indicatorChanges.join(', ')}` : null,
            `Cash ${cashChange > 0 ? '+' : ''}${cashChange} ZC`,
            `Crates ${supplyChange > 0 ? '+' : ''}${supplyChange}`,
            `${updatedRun.remainingAp} AP remaining`,
          ]
            .filter(Boolean)
            .join(' · ')
        );
      } else {
        playZenTone('action', muted);
        setToastMessage(
          [
            `Applied ${actionId}${affectedBuildingName ? ` at ${affectedBuildingName}` : ''}`,
            indicatorChanges.length > 0 ? `Town: ${indicatorChanges.join(', ')}` : null,
            `Cash ${cashChange > 0 ? '+' : ''}${cashChange} ZC`,
            `Crates ${supplyChange > 0 ? '+' : ''}${supplyChange}`,
            `${updatedRun.remainingAp} AP remaining`,
          ]
            .filter(Boolean)
            .join(' · ')
        );
      }
      setHint(null);
    } catch (err) {
      playZenTone('error', muted);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to execute action.');
    } finally {
      mutationInFlightRef.current = false;
      setBusyAction(null);
    }
  };

  const handleCompleteShift = async () => {
    if (!snapshot || mutationInFlightRef.current || busyAction !== null) return;
    mutationInFlightRef.current = true;
    setErrorMessage(null);
    setToastMessage(null);
    setBusyAction('COMPLETE');
    try {
      const res = await fetch('/api/zen-town/complete', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        playZenTone('error', muted);
        setErrorMessage(data.message || data.error || 'Could not finalize shift.');
        return;
      }

      playZenTone('complete', muted);
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              dailyRun: data.dailyRun,
              player: data.player,
              town: data.town,
              leaderboards: data.leaderboards,
              weeklyMilestonePercent: Math.min(
                100,
                Math.round(
                  (data.town.weeklyProgressPoints / Math.max(1, data.town.weeklyMilestoneGoal)) * 100
                )
              ),
            }
          : prev
      );
      if (data.shareMarkdown) {
        setShareMarkdown(data.shareMarkdown);
      }
      setToastMessage('Shift finalized and added to Zen Town collective progress.');
      setScreen('results');
    } catch (err) {
      playZenTone('error', muted);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to submit shift.');
    } finally {
      mutationInFlightRef.current = false;
      setBusyAction(null);
    }
  };

  const handleAskHint = async () => {
    if (!snapshot || mutationInFlightRef.current || busyAction !== null) return;
    mutationInFlightRef.current = true;
    setErrorMessage(null);
    setBusyAction('HINT');
    try {
      const res = await fetch('/api/zen-town/hint', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.message || data.error || 'Sunny advisor is temporarily unavailable.');
        return;
      }
      setHint(data as StrategicHintPayload);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to fetch strategic hint.');
    } finally {
      mutationInFlightRef.current = false;
      setBusyAction(null);
    }
  };

  const handlePostToReddit = async () => {
    if (!snapshot || mutationInFlightRef.current || busyAction !== null) return;
    mutationInFlightRef.current = true;
    setErrorMessage(null);
    setShareStatusNote(null);
    setBusyAction('SHARE');
    try {
      const res = await fetch('/api/zen-town/share-reddit', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ confirmedByPlayer: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.message || data.error || 'Unable to post summary.');
        return;
      }
      if (data.markdown) {
        setShareMarkdown(data.markdown);
      }
      if (data.commentId) {
        setSnapshot((prev) =>
          prev
            ? { ...prev, dailyRun: { ...prev.dailyRun, redditCommentId: data.commentId } }
            : prev
        );
      }
      setShareStatusNote(data.note || 'Summary prepared for Reddit sharing.');
      playZenTone('synergy', muted);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Share request failed.');
    } finally {
      mutationInFlightRef.current = false;
      setBusyAction(null);
    }
  };

  const handleCopySummary = async () => {
    if (!snapshot) return;
    const text = shareMarkdown || buildFallbackMarkdown(snapshot);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setShareStatusNote('Clipboard write was blocked; select and copy the summary card below.');
    }
  };

  const hoveredDef: ActionDefinition | null = useMemo(() => {
    if (!snapshot || !hoveredAction) return null;
    return snapshot.actionCatalog.find((a) => a.id === hoveredAction) ?? null;
  }, [hoveredAction, snapshot]);

  const previewIndicators: TownIndicators | null = useMemo(() => {
    if (!snapshot) return null;
    if (
      screen === 'town' &&
      (snapshot.dailyRun.status !== 'IN_PROGRESS' || snapshot.dailyRun.actions.length === 0)
    ) {
      return snapshot.town.indicators;
    }
    return snapshot.dailyRun.localIndicators;
  }, [screen, snapshot]);

  const canTakeAction = (def: ActionDefinition): boolean => {
    if (!snapshot) return false;
    const { dailyRun } = snapshot;
    if (dailyRun.status === 'COMPLETED') return false;
    if (dailyRun.remainingAp < def.apCost) return false;
    if (dailyRun.playerCash + def.cashDelta < 0) return false;
    if (dailyRun.playerSupplies + def.supplyUnitsDelta < 0) return false;
    return true;
  };

  const getActionBlockReason = (def: ActionDefinition): string | null => {
    if (!snapshot) return null;
    const { dailyRun } = snapshot;
    if (dailyRun.status === 'COMPLETED') return 'Shift completed';
    if (dailyRun.remainingAp < def.apCost) return `Needs ${def.apCost} AP`;
    if (dailyRun.playerCash + def.cashDelta < 0) return `Needs ${Math.abs(def.cashDelta)} ZC`;
    if (dailyRun.playerSupplies + def.supplyUnitsDelta < 0) {
      return `Needs ${Math.abs(def.supplyUnitsDelta)} crates`;
    }
    return null;
  };

  if (loading && !snapshot) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-8 text-center">
          <Sunrise className="w-8 h-8 text-amber-600 mx-auto mb-3" />
          <div className="text-base font-bold text-slate-900">Opening Zen Town Morning Gates</div>
          <div className="text-sm text-slate-600 mt-1">
            Loading today’s cooperative challenge, ledger, and neighborhood status...
          </div>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    const isRedditSignInRequired = runtimeContext === 'reddit_devvit' && authRequired;
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div
          className={`rounded-2xl border p-6 text-center ${
            isRedditSignInRequired
              ? 'border-amber-300 bg-amber-50'
              : 'border-rose-200 bg-rose-50'
          }`}
        >
          <div
            className={`text-base font-bold ${
              isRedditSignInRequired ? 'text-slate-900' : 'text-rose-900'
            }`}
          >
            {isRedditSignInRequired ? 'Sign in to Reddit to Play Zen Town' : 'Unable to load Zen Town'}
          </div>
          <p
            className={`text-sm mt-1.5 ${
              isRedditSignInRequired ? 'text-slate-700' : 'text-rose-700'
            }`}
          >
            {errorMessage || 'Server did not respond.'}
          </p>
          {isRedditSignInRequired && (
            <p className="text-xs text-slate-600 mt-2">
              Sign in with your Reddit account, then tap Reload below to start today’s shift.
            </p>
          )}
          <button
            type="button"
            onClick={() => void ensureSessionAndLoad()}
            className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition"
          >
            {isRedditSignInRequired ? 'Reload After Sign-In' : 'Retry Connection'}
          </button>
        </div>
      </div>
    );
  }

  const { challenge, town, dailyRun, player, leaderboards, achievementsCatalog } = snapshot;
  const targetValue = dailyRun.localIndicators[challenge.targetMetric];
  const targetMetricLabel =
    INDICATOR_ORDER.find((item) => item.key === challenge.targetMetric)?.label ??
    challenge.targetMetric;
  const targetPct = Math.min(100, Math.round((targetValue / Math.max(1, challenge.targetThreshold)) * 100));
  const touchedBuildingIds = Array.from(new Set(dailyRun.actions.map((a) => a.targetBuilding)));
  const latestRunAction =
    dailyRun.actions.length > 0 ? dailyRun.actions[dailyRun.actions.length - 1] : null;
  const canStartNewGuestRun = runtimeContext === 'drt_host' && standalone;
  const isDevvitInlineLauncher = runtimeContext === 'reddit_devvit' && webViewMode === 'inline';

  const handlePrimaryPlayAction = (event: React.MouseEvent<HTMLElement>) => {
    const targetScreen: ZenTownScreen = dailyRun.status === 'COMPLETED' ? 'results' : 'play';
    setScreen(targetScreen);
    if (isDevvitInlineLauncher && onRequestExpandedMode) {
      try {
        window.sessionStorage.setItem(PENDING_SCREEN_STORAGE_KEY, targetScreen);
      } catch {
        // Ignore storage access failures in restricted WebViews.
      }
      onRequestExpandedMode(event);
    }
  };

  if (isDevvitInlineLauncher) {
    const primaryDispatch = challenge.events[0];
    return (
      <div className="min-h-screen overflow-y-auto bg-[#FFFBF2] text-slate-900 p-2.5 sm:p-4 flex items-center justify-center">
        <div className="w-full max-w-3xl rounded-2xl border border-amber-200/90 bg-white overflow-hidden shadow-md">
          <div className="grid grid-cols-1 sm:grid-cols-12">
            {/* Sunlit Village Panorama & Primary Shift Action */}
            <div className="sm:col-span-7 flex flex-col">
              <div className="relative h-36 sm:h-44 bg-gradient-to-br from-amber-100 via-sky-100 to-emerald-100">
                {!brokenImages.hero ? (
                  <img
                    src={`${assetBase}/dawn-hero.jpg`}
                    alt="Isometric sunrise miniature diorama of Zen Town"
                    referrerPolicy="no-referrer"
                    onError={() => markImageBroken('hero')}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-center">
                    <Sunrise className="w-10 h-10 text-amber-600" />
                  </div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                    <span>
                      {challenge.dayKey} · {town.season} · Town Lv.{town.townLevel}
                    </span>
                    <span className="tabular-nums text-amber-800">
                      {dailyRun.remainingAp}/{dailyRun.maxAp} AP · {dailyRun.playerCash.toFixed(0)} ZC
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 leading-tight">
                    {challenge.aiFlavor?.morningHeadline || challenge.title}
                  </h1>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                    Goal: {challenge.objectiveLabel} ({targetValue}/{challenge.targetThreshold})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrimaryPlayAction}
                    className="min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold shadow-xs transition"
                  >
                    {dailyRun.status === 'COMPLETED'
                      ? 'View Today’s Outcome'
                      : `Play Today’s Shift (${dailyRun.remainingAp} AP)`}
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      setScreen('town');
                      if (onRequestExpandedMode) {
                        try {
                          window.sessionStorage.setItem(PENDING_SCREEN_STORAGE_KEY, 'town');
                        } catch {
                          // Ignore storage access failures in restricted WebViews.
                        }
                        onRequestExpandedMode(event);
                      }
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition"
                  >
                    Inspect Collective Town
                  </button>
                </div>
              </div>
            </div>

            {/* Sunny + Morning Dispatch + Collective Progress Indicators */}
            <div className="sm:col-span-5 border-t sm:border-t-0 sm:border-l border-amber-100 bg-amber-50/40 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-white p-2.5">
                  {!brokenImages.sunny ? (
                    <img
                      src={`${assetBase}/mascot-sunny.jpg`}
                      alt="Sunny the Sunrise Baker mascot"
                      referrerPolicy="no-referrer"
                      onError={() => markImageBroken('sunny')}
                      className="w-12 h-12 rounded-lg object-cover border border-amber-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center shrink-0 text-amber-700 font-bold">
                      S
                    </div>
                  )}
                  <div className="min-w-0 text-xs">
                    <div className="font-bold text-slate-900 truncate">
                      Good morning, {player.username}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                      {challenge.aiFlavor?.eventFlavorNote ||
                        `Focus: ${challenge.favoredAction} · Streak ${player.currentStreak}d`}
                    </p>
                  </div>
                </div>

                {primaryDispatch && (
                  <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-1 font-bold text-slate-900">
                      <span className="truncate">{primaryDispatch.title}</span>
                      <span className="uppercase text-[10px] text-emerald-700 shrink-0">
                        {primaryDispatch.tone}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                      {primaryDispatch.description}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums rounded-xl border border-slate-200 bg-white p-2.5">
                <div>
                  <span className="text-slate-500 block">Contributors</span>
                  <strong className="text-emerald-700">
                    {town.dailyParticipants} neighbor{town.dailyParticipants === 1 ? '' : 's'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Weekly Milestone</span>
                  <strong className="text-amber-700">{snapshot.weeklyMilestonePercent}%</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Town Treasury</span>
                  <strong className="text-slate-900">{town.treasuryBalance.toFixed(0)} ZC</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Supply Crates</span>
                  <strong className="text-sky-700">{dailyRun.playerSupplies} crates</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navTabs: Array<{ id: ZenTownScreen; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Sunrise className="w-4 h-4" /> },
    { id: 'town', label: 'Town', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'play', label: 'Play Today', icon: <Compass className="w-4 h-4" /> },
    { id: 'ledger', label: 'Ledger', icon: <Receipt className="w-4 h-4" /> },
    { id: 'results', label: 'Results', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'ranks', label: 'Ranks', icon: <Trophy className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  const renderChallengeHeader = (c: DailyChallenge) => (
    <div className="rounded-2xl border border-amber-200/80 bg-white p-4 sm:p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            Daily Challenge · {c.dayKey} · {c.difficulty}
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            {c.aiFlavor?.morningHeadline || c.title}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {c.aiFlavor?.storyNarration || c.storyPrompt}
          </p>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-slate-800 shrink-0">
          <div className="font-semibold text-amber-900">Today’s Objective</div>
          <div className="mt-0.5">{c.objectiveLabel}</div>
          <div className="mt-1 font-semibold tabular-nums text-emerald-700">
            Progress: {targetValue} / {c.targetThreshold} ({targetPct}%)
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen bg-[#FFFBF2] text-slate-900 ${
        standalone ? 'py-3 px-3 sm:px-5' : 'py-5 px-3 sm:px-6 lg:px-8'
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Clean Single-Row Top Bar */}
        <header className="rounded-2xl border border-amber-200/90 bg-white/95 px-4 py-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {!brokenImages.crest ? (
                <img
                  src={`${assetBase}/crest-emblem.jpg`}
                  alt="Zen Town Sunrise Crest"
                  referrerPolicy="no-referrer"
                  onError={() => markImageBroken('crest')}
                  className="w-10 h-10 rounded-xl object-cover border border-amber-200 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-emerald-500 flex items-center justify-center text-white shrink-0">
                  <Sunrise className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                  Zen Town: Rise and Shine
                </h1>
                <p className="text-xs text-slate-600 truncate">
                  Build together. Rise together. Make every day count.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-800 tabular-nums">
                AP {dailyRun.remainingAp}/{dailyRun.maxAp}
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 tabular-nums">
                {dailyRun.playerCash.toFixed(2)} ZC
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-800 tabular-nums">
                {dailyRun.playerSupplies} crates
              </div>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute game sounds' : 'Mute game sounds'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {runtimeContext === 'reddit_devvit' && webViewMode === 'expanded' && onExitExpandedMode && (
                <button
                  type="button"
                  onClick={onExitExpandedMode}
                  aria-label="Return to Reddit post"
                  className="min-h-[44px] px-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              )}
            </div>
          </div>

          {/* 7-Screen Primary Navigation */}
          <nav
            aria-label="Zen Town game navigation"
            className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto"
          >
            {navTabs.map((tab) => {
              const active = screen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScreen(tab.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-amber-50 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Feedback Banners */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 flex items-center justify-between gap-3"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="min-h-[44px] min-w-[44px] px-2 text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {toastMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between gap-3"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="min-h-[44px] min-w-[44px] px-2 text-xs font-semibold underline shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* SCREEN 1: HOME */}
        {screen === 'home' && (
          <div className="space-y-4">
            {/* Primary Sunlit Hero: Dawn Town Panorama + Sunny & Morning Dispatches Above the Fold */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 rounded-2xl border border-amber-200/80 bg-white overflow-hidden shadow-xs flex flex-col">
                <div className="relative h-52 sm:h-64 bg-gradient-to-br from-amber-100 via-sky-100 to-emerald-100">
                  {!brokenImages.hero ? (
                    <img
                      src={`${assetBase}/dawn-hero.jpg`}
                      alt="Isometric sunrise miniature diorama of Zen Town"
                      referrerPolicy="no-referrer"
                      onError={() => markImageBroken('hero')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-center">
                      <div>
                        <Sunrise className="w-12 h-12 text-amber-600 mx-auto mb-2" />
                        <div className="text-base font-bold text-slate-800">
                          Zen Town Morning Panorama
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Zenieverse × Dr. T · {town.season} · Town Level {town.townLevel}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                      {challenge.aiFlavor?.morningHeadline || challenge.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1.5">
                      {challenge.aiFlavor?.storyNarration || challenge.storyPrompt}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-amber-800 tabular-nums">
                      Today’s Goal: {challenge.objectiveLabel} · Focus: {challenge.favoredAction} (
                      {targetValue}/{challenge.targetThreshold})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handlePrimaryPlayAction}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-xs transition"
                    >
                      {dailyRun.status === 'COMPLETED'
                        ? 'View Today’s Outcome'
                        : `Play Today’s Shift (${dailyRun.remainingAp} AP)`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('town')}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition"
                    >
                      Inspect Collective Town
                    </button>
                    {canStartNewGuestRun && dailyRun.status === 'COMPLETED' && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleNewGuestRun()}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 text-white text-sm font-semibold transition"
                      >
                        {busyAction === 'NEW_GUEST' ? 'Starting...' : 'Replay Shift'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Sunny Welcome + Daily Briefing */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-xs flex items-start gap-3.5">
                  {!brokenImages.sunny ? (
                    <img
                      src={`${assetBase}/mascot-sunny.jpg`}
                      alt="Sunny the Sunrise Baker mascot"
                      referrerPolicy="no-referrer"
                      onError={() => markImageBroken('sunny')}
                      className="w-16 h-16 rounded-xl object-cover border border-amber-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-700 font-bold text-lg">
                      S
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">
                      Good morning, {player.username}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {challenge.aiFlavor?.eventFlavorNote ||
                        `Today's focus is ${challenge.favoredAction}: ${challenge.objectiveLabel}`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-slate-700 tabular-nums">
                      <span>Streak: {player.currentStreak}d</span>
                      <span>Rank: {player.titleRank}</span>
                    </div>
                  </div>
                </div>

                {/* Today's 3 Events */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex-1">
                  <div className="text-sm font-bold text-slate-900 mb-2.5">
                    Today’s Morning Dispatches
                  </div>
                  <div className="space-y-2.5">
                    {challenge.events.map((ev) => {
                      const toneClasses =
                        ev.tone === 'positive'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : ev.tone === 'challenging'
                            ? 'bg-rose-50 border-rose-200 text-rose-900'
                            : 'bg-slate-50 border-slate-200 text-slate-900';
                      return (
                        <div key={ev.id} className={`rounded-xl border p-3 text-xs ${toneClasses}`}>
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span>{ev.title}</span>
                            <span className="uppercase text-[10px]">{ev.tone}</span>
                          </div>
                          <p className="mt-1 opacity-90">{ev.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Collective Progress Summary Strip */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-3 text-center sm:text-left">
              <div>
                <div className="text-xs text-slate-500">Town Level</div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  Lv.{town.townLevel} ({town.totalTownXp} XP)
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Today’s Contributors</div>
                <div className="text-lg font-extrabold text-emerald-700 tabular-nums">
                  {town.dailyParticipants} neighbor{town.dailyParticipants === 1 ? '' : 's'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Weekly Milestone</div>
                <div className="text-lg font-extrabold text-amber-700 tabular-nums">
                  {snapshot.weeklyMilestonePercent}% ({town.weeklyProgressPoints}/{town.weeklyMilestoneGoal})
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Town Treasury</div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {town.treasuryBalance.toFixed(2)} ZC
                </div>
              </div>
            </div>

            {dailyRun.status === 'COMPLETED' && (
              <section
                aria-labelledby="zt-home-completed-title"
                className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                    Today’s shift recorded · {challenge.dayKey}
                  </p>
                  <h2 id="zt-home-completed-title" className="mt-0.5 text-base font-extrabold text-slate-900">
                    {dailyRun.objectiveMet ? 'Objective Met' : 'Objective Not Met'} ·{' '}
                    <span className="tabular-nums text-emerald-700">
                      {dailyRun.contributionScore} pts
                    </span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-700 tabular-nums">
                    {targetMetricLabel}: {targetValue} / {challenge.targetThreshold} target · Streak:{' '}
                    {player.currentStreak}d · Town Lv.{town.townLevel} ({town.totalTownXp} XP)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setScreen('results')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
                  >
                    Open Full Results
                  </button>
                  {canStartNewGuestRun && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleNewGuestRun()}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 text-white text-xs font-bold transition"
                    >
                      {busyAction === 'NEW_GUEST' ? 'Starting...' : 'New Guest Run'}
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Warm First-Shift Guide & How to Play Accordion (Supporting Context Below Hero) */}
            <section
              aria-labelledby="zt-first-shift-title"
              className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/80 via-white to-emerald-50/70 p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                    Your first shift
                  </p>
                  <h2
                    id="zt-first-shift-title"
                    className="mt-0.5 text-base font-extrabold text-slate-900"
                  >
                    {dailyRun.status === 'COMPLETED'
                      ? `Daily review · ${challenge.objectiveLabel}`
                      : `How today’s shift works · ${dailyRun.remainingAp} AP ready`}
                  </h2>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                    Spend Action Points directly on Town buildings or in Play Today. Reach{' '}
                    {targetMetricLabel} {challenge.targetThreshold} while keeping cash, crates,
                    and all five gauges balanced.
                  </p>
                </div>
                <ol className="grid gap-2 text-xs text-slate-700 sm:grid-cols-3">
                  <li className="rounded-xl border border-amber-200/70 bg-white/90 p-2.5">
                    <span className="font-bold text-slate-900 block">1. Inspect & Plan</span>
                    Check dispatches, treasury cash, and crates.
                  </li>
                  <li className="rounded-xl border border-amber-200/70 bg-white/90 p-2.5">
                    <span className="font-bold text-slate-900 block">2. Lift the Town</span>
                    SAVE earns ZC; RESTOCK buys crates; BUILD & TRADE lift gauges.
                  </li>
                  <li className="rounded-xl border border-amber-200/70 bg-white/90 p-2.5">
                    <span className="font-bold text-slate-900 block">3. Finish Shift</span>
                    Earn +25 building XP and score your daily contribution.
                  </li>
                </ol>
              </div>

              <details className="rounded-xl border border-amber-200/80 bg-white/90 p-3">
                <summary className="min-h-[44px] cursor-pointer py-2 text-xs sm:text-sm font-bold text-slate-900 flex items-center justify-between gap-2">
                  <span>How to Play · Five community indicators & the six town actions</span>
                  <span className="text-xs font-semibold text-amber-800">Expand guide</span>
                </summary>
                <div className="pt-3 border-t border-slate-100 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                      Five community indicators
                    </h3>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
                      {INDICATOR_ORDER.map((indicator) => (
                        <div
                          key={indicator.key}
                          className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                        >
                          <div className="text-xs font-bold text-slate-900">{indicator.label}</div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                            {INDICATOR_META[indicator.key].description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {snapshot.actionCatalog.map((action) => (
                      <article
                        key={action.id}
                        className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-black text-amber-900">
                            {action.id}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{action.label}</span>
                          <span className="text-[11px] text-slate-600 ml-auto">{action.apCost} AP</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                          {action.summary}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-emerald-800">
                          {INDICATOR_ORDER.map((indicator) => {
                            const delta = action.deltas[indicator.key];
                            return `${indicator.label} ${delta > 0 ? '+' : ''}${delta}`;
                          }).join(' · ')}
                        </p>
                      </article>
                    ))}
                  </div>
                </div>
              </details>
            </section>
          </div>
        )}

        {/* SCREEN 2: TOWN */}
        {screen === 'town' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200/80 bg-white px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-bold text-slate-900">
                  Interactive Village Map ·{' '}
                  {dailyRun.status === 'COMPLETED'
                    ? 'Shift recorded today'
                    : `${dailyRun.remainingAp} AP ready`}
                </span>
                <span className="text-slate-600 ml-2">
                  Tap any building to inspect its steward and run its specialty action right here.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="font-semibold text-amber-800 tabular-nums">
                  Goal: {targetMetricLabel} {targetValue}/{challenge.targetThreshold}
                </span>
                {dailyRun.status === 'IN_PROGRESS' &&
                  dailyRun.remainingAp === 0 &&
                  dailyRun.actions.length > 0 && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleCompleteShift()}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-600 text-white text-xs font-bold transition"
                    >
                      {busyAction === 'COMPLETE'
                        ? 'Finalizing Shift...'
                        : 'Finish Shift & See Outcome'}
                    </button>
                  )}
              </div>
            </div>

            <ZenTownDiorama
              town={town}
              activeIndicators={previewIndicators ?? town.indicators}
              highlightedBuilding={highlightedBuilding}
              touchedBuildings={touchedBuildingIds}
              lastAction={latestRunAction}
              isLiveShiftPreview={
                dailyRun.status === 'IN_PROGRESS' && dailyRun.actions.length > 0
              }
              onSelectBuilding={(b) => setHighlightedBuilding(b.id)}
              actionDisabled={busyAction !== null}
              shiftCompleted={dailyRun.status === 'COMPLETED'}
              getActionBlockReason={(actionId) => {
                const def = snapshot.actionCatalog.find((a) => a.id === actionId);
                return def ? getActionBlockReason(def) : null;
              }}
              onViewOutcome={() => setScreen('results')}
              onGoToPlayToday={() => setScreen('play')}
              onTriggerAction={(actionId, buildingId) => {
                if (dailyRun.status === 'COMPLETED') {
                  setScreen('results');
                  return;
                }
                void handleAction(actionId, buildingId);
              }}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    Collective Town Health Indicators
                  </h2>
                  {dailyRun.status === 'IN_PROGRESS' && dailyRun.actions.length > 0 && (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Showing live preview with today’s {dailyRun.actions.length} action
                      {dailyRun.actions.length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  {INDICATOR_ORDER.map((item) => {
                    const value =
                      dailyRun.status === 'IN_PROGRESS' && dailyRun.actions.length > 0
                        ? dailyRun.localIndicators[item.key]
                        : town.indicators[item.key];
                    return (
                      <div key={item.key}>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span id={`zt-town-indicator-${item.key}`} className="text-slate-700">
                            {item.label}
                          </span>
                          <span className={`${item.textClass} tabular-nums`}>{value} / 100</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            role="progressbar"
                            aria-labelledby={`zt-town-indicator-${item.key}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={value}
                            className={`h-full rounded-full ${item.barClass} transition-all`}
                            style={{ width: `${value}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-slate-900">Recent Town Helpers</h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    Weekly: {snapshot.weeklyMilestonePercent}%
                  </span>
                </div>
                {town.recentContributors.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Be the first neighbor to complete today’s shift and lift Zen Town!
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {town.recentContributors.map((c) => (
                      <li key={c.username} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-900">{c.username}</span>
                          <span className="text-slate-500 ml-2">({c.lastAction})</span>
                        </div>
                        <span className="font-bold text-emerald-700 tabular-nums">
                          +{c.dayScore} pts
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 3: PLAY TODAY */}
        {screen === 'play' && (
          <div className="space-y-4">
            {renderChallengeHeader(challenge)}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left 7 cols: 6 Strategic Actions + Sunny Advisor */}
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Choose Your Shift Actions
                      </h3>
                      <p className="text-xs text-slate-600">
                        Today’s focus: <strong className="text-amber-800">{challenge.favoredAction}</strong>{' '}
                        · Hover or tap any card to highlight its building in Zen Town.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAskHint()}
                      disabled={busyAction !== null || dailyRun.status === 'COMPLETED'}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>{busyAction === 'HINT' ? 'Asking Sunny...' : 'Sunny’s Hint'}</span>
                    </button>
                  </div>

                  {hint && (
                    <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-slate-800">
                      <div className="flex items-center justify-between gap-2 font-bold text-amber-900">
                        <span>Sunny Suggests: {hint.recommendedAction}</span>
                        <span className="text-[11px] font-normal text-amber-800">
                          {hint.source === 'deterministic_fallback'
                            ? 'Local Advisor'
                            : hint.modelUsed}
                        </span>
                      </div>
                      <p className="mt-1">{hint.hintText}</p>
                      <p className="mt-1 text-slate-600">{hint.microbizReasoning}</p>
                    </div>
                  )}

                  {dailyRun.status === 'IN_PROGRESS' &&
                    dailyRun.remainingAp === 0 &&
                    dailyRun.actions.length > 0 && (
                      <div
                        role="status"
                        className="mb-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-emerald-950">
                            All Action Points spent — ready to see today’s outcome
                          </div>
                          <p className="text-xs text-emerald-800 mt-0.5">
                            Lock in your shift to update Zen Town’s collective progress, building XP,
                            and your daily summary card.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => void handleCompleteShift()}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-600 text-white text-xs font-bold transition shrink-0"
                        >
                          {busyAction === 'COMPLETE'
                            ? 'Finalizing Shift...'
                            : 'Finish Shift & See Outcome'}
                        </button>
                      </div>
                    )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {snapshot.actionCatalog.map((def) => {
                      const playable = canTakeAction(def);
                      const blockReason = getActionBlockReason(def);
                      const isFavored = def.id === challenge.favoredAction;
                      const targetBuildingState = town.buildings.find(
                        (b) => b.id === def.targetBuilding
                      );
                      const effectSummary = INDICATOR_ORDER.filter(
                        (item) => def.deltas[item.key] !== 0
                      )
                        .map((item) => {
                          const effect = def.deltas[item.key];
                          return `${item.label} ${effect > 0 ? '+' : ''}${effect}`;
                        })
                        .join(' · ');
                      return (
                        <button
                          key={def.id}
                          type="button"
                          disabled={!playable || busyAction !== null}
                          onMouseEnter={() => {
                            setHoveredAction(def.id);
                            setHighlightedBuilding(def.targetBuilding);
                          }}
                          onMouseLeave={() => {
                            setHoveredAction(null);
                            setHighlightedBuilding(null);
                          }}
                          onFocus={() => {
                            setHoveredAction(def.id);
                            setHighlightedBuilding(def.targetBuilding);
                          }}
                          onBlur={() => {
                            setHoveredAction(null);
                            setHighlightedBuilding(null);
                          }}
                          onClick={() => void handleAction(def.id)}
                          className={`text-left rounded-xl border p-3.5 transition min-h-[112px] flex flex-col justify-between ${
                            playable
                              ? isFavored
                                ? 'border-amber-300 bg-amber-50/40 hover:bg-amber-50 hover:border-amber-400'
                                : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                              : 'border-slate-200 bg-slate-50 opacity-65 cursor-not-allowed'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                                {getActionIcon(def.id)}
                                <span className="text-[11px] font-black tracking-wide text-emerald-800">
                                  {def.id}
                                </span>
                                <span>{def.label}</span>
                              </div>
                              <span className="text-xs font-bold text-slate-700 tabular-nums">
                                {def.apCost} AP
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1.5">{def.summary}</p>
                            {targetBuildingState && (
                              <p className="text-[11px] font-semibold text-slate-700 mt-1">
                                Improves: {targetBuildingState.name} (Lv.{targetBuildingState.level})
                              </p>
                            )}
                            {effectSummary && (
                              <p className="text-[11px] font-medium text-emerald-800 mt-1">
                                {effectSummary}
                              </p>
                            )}
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tabular-nums">
                            <span
                              className={
                                def.cashDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }
                            >
                              {def.cashDelta >= 0 ? `+${def.cashDelta}` : def.cashDelta} ZC
                            </span>
                            <span
                              className={
                                def.supplyUnitsDelta >= 0 ? 'text-sky-700' : 'text-amber-700'
                              }
                            >
                              {def.supplyUnitsDelta >= 0
                                ? `+${def.supplyUnitsDelta}`
                                : def.supplyUnitsDelta}{' '}
                              Crates
                            </span>
                            {blockReason ? (
                              <span className="text-rose-700 font-bold">{blockReason}</span>
                            ) : isFavored ? (
                              <span className="text-amber-800 font-bold">Daily Focus</span>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Finish Shift Button */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-600">
                      {dailyRun.status === 'COMPLETED'
                        ? 'Today’s shift is locked and counted toward Zen Town.'
                        : dailyRun.actions.length === 0
                          ? 'Take at least 1 action above, then finish your shift.'
                          : `${dailyRun.actions.length} action${dailyRun.actions.length === 1 ? '' : 's'} queued · ${dailyRun.remainingAp} AP left.`}
                    </div>
                    {dailyRun.status === 'IN_PROGRESS' ? (
                      <button
                        type="button"
                        disabled={dailyRun.actions.length === 0 || busyAction !== null}
                        onClick={() => void handleCompleteShift()}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600 text-white text-sm font-bold transition"
                      >
                        {busyAction === 'COMPLETE'
                          ? 'Finalizing Shift...'
                          : 'Finish Shift & See Outcome'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setScreen('results')}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition"
                      >
                        Open Today’s Results
                      </button>
                    )}
                  </div>
                </div>

                {dailyRun.status === 'IN_PROGRESS' && !walkthroughDismissed && (
                  <section
                    aria-labelledby="zt-walkthrough-title"
                    className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                          First-time walkthrough ·{' '}
                          {dailyRun.actions.length === 0
                            ? 'Step 1 of 3 · Choose a town action'
                            : 'Step 2 of 3 · Review your town’s response'}
                        </p>
                        <h2
                          id="zt-walkthrough-title"
                          className="mt-0.5 text-sm font-extrabold text-slate-900"
                        >
                          Goal: {challenge.objectiveLabel}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700">
                          Tap any action above or click a building in the town map. Finish with 0 AP
                          or whenever ready to earn +25 XP on each worked building.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWalkthroughDismissed(true)}
                        className="min-h-[44px] shrink-0 rounded-lg px-2 text-xs font-semibold text-emerald-900 underline underline-offset-2"
                      >
                        Hide walkthrough
                      </button>
                    </div>
                  </section>
                )}
              </div>

              {/* Right 5 cols: Live Interactive Miniature Village + Gauges + Action History */}
              <div className="lg:col-span-5 space-y-4">
                <ZenTownDiorama
                  compact
                  town={town}
                  activeIndicators={dailyRun.localIndicators}
                  highlightedBuilding={highlightedBuilding}
                  touchedBuildings={touchedBuildingIds}
                  lastAction={latestRunAction}
                  isLiveShiftPreview={dailyRun.actions.length > 0}
                  onSelectBuilding={(b) => setHighlightedBuilding(b.id)}
                  actionDisabled={busyAction !== null}
                  shiftCompleted={dailyRun.status === 'COMPLETED'}
                  getActionBlockReason={(actionId) => {
                    const def = snapshot.actionCatalog.find((a) => a.id === actionId);
                    return def ? getActionBlockReason(def) : null;
                  }}
                  onViewOutcome={() => setScreen('results')}
                  onTriggerAction={(actionId, buildingId) => {
                    if (dailyRun.status === 'COMPLETED') {
                      setScreen('results');
                      return;
                    }
                    void handleAction(actionId, buildingId);
                  }}
                />

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-900">Your Shift Indicators</h3>
                    <div className="text-xs font-semibold text-slate-700 tabular-nums">
                      Stock: {dailyRun.playerSupplies} crates
                    </div>
                  </div>
                  <div className="space-y-3">
                    {INDICATOR_ORDER.map((item) => {
                      const current = dailyRun.localIndicators[item.key];
                      const delta = hoveredDef ? hoveredDef.deltas[item.key] : 0;
                      const isTarget = item.key === challenge.targetMetric;
                      return (
                        <div key={item.key}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span
                              id={`zt-${screen}-indicator-${item.key}`}
                              className="font-semibold text-slate-800"
                            >
                              {item.label}
                              {isTarget ? ` (Goal ${challenge.targetThreshold}+)` : ''}
                            </span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {current}
                              {delta !== 0 && (
                                <span
                                  className={`ml-1.5 ${
                                    delta > 0 ? 'text-emerald-600' : 'text-rose-600'
                                  }`}
                                >
                                  ({delta > 0 ? `+${delta}` : delta})
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              role="progressbar"
                              aria-labelledby={`zt-${screen}-indicator-${item.key}`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={current}
                              className={`h-full rounded-full ${item.barClass} transition-all`}
                              style={{ width: `${current}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Action Route History */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Today’s Shift Log</h3>
                  {dailyRun.actions.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No actions taken yet. Select a card on the left to begin your shift.
                    </p>
                  ) : (
                    <ol className="space-y-2 text-xs">
                      {dailyRun.actions.map((act) => {
                        const targetBuildingName =
                          town.buildings.find((b) => b.id === act.targetBuilding)?.name ??
                          act.targetBuilding;
                        return (
                          <li
                            key={act.step}
                            className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-bold text-slate-900">
                                #{act.step} {act.actionId}
                              </span>{' '}
                              <span className="text-slate-600">· {targetBuildingName}</span>
                              {act.synergyNote && (
                                <div className="text-emerald-700 mt-0.5">{act.synergyNote}</div>
                              )}
                            </div>
                            <span className="text-slate-600 tabular-nums shrink-0">
                              -{act.apSpent} AP
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: MICROBIZ LEDGER & INVOICE */}
        {screen === 'ledger' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    MicroBiz PayFlow Bridge
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                    Daily Vendor Invoice: {challenge.invoiceScenario.invoiceCode}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {challenge.invoiceScenario.vendorName} · {challenge.invoiceScenario.category} ·{' '}
                    {challenge.invoiceScenario.dueLabel}
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                  Suggests {challenge.invoiceScenario.recommendedAction}
                </span>
              </div>

              <p className="text-sm text-slate-700">{challenge.invoiceScenario.summary}</p>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Line Item</th>
                      <th className="py-2 font-semibold text-right">Qty</th>
                      <th className="py-2 font-semibold text-right">Unit</th>
                      <th className="py-2 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {challenge.invoiceScenario.items.map((item) => (
                      <tr key={item.label}>
                        <td className="py-2 text-slate-800 font-medium">{item.label}</td>
                        <td className="py-2 text-right tabular-nums">{item.quantity}</td>
                        <td className="py-2 text-right tabular-nums">
                          {item.unitCost.toFixed(2)} ZC
                        </td>
                        <td className="py-2 text-right font-semibold tabular-nums">
                          {(item.quantity * item.unitCost).toFixed(2)} ZC
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{challenge.invoiceScenario.computedSubtotal.toFixed(2)} ZC</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Co-op Discount ({challenge.invoiceScenario.discountPercent}%)</span>
                  <span>-{challenge.invoiceScenario.computedDiscount.toFixed(2)} ZC</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Civic Tax ({challenge.invoiceScenario.taxPercent}%)</span>
                  <span>+{challenge.invoiceScenario.computedTax.toFixed(2)} ZC</span>
                </div>
                <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
                  <span>Exact Invoice Total</span>
                  <span>{challenge.invoiceScenario.computedTotal.toFixed(2)} ZC</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-600" />
                <h2 className="text-lg font-bold text-slate-900">Cash-Flow & Sustainability Report</h2>
              </div>

              {dailyRun.ledgerReport ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Revenue</div>
                      <div className="text-base font-bold text-emerald-700 mt-0.5">
                        +{dailyRun.ledgerReport.totalRevenue.toFixed(2)} ZC
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Expenses</div>
                      <div className="text-base font-bold text-rose-700 mt-0.5">
                        -{dailyRun.ledgerReport.totalExpenses.toFixed(2)} ZC
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Closing Cash</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {dailyRun.ledgerReport.closingCash.toFixed(2)} ZC
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Working Ratio</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {dailyRun.ledgerReport.workingCapitalRatio.toFixed(2)}x
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Sustainability</div>
                      <div className="text-base font-bold text-emerald-700 mt-0.5">
                        {dailyRun.ledgerReport.sustainabilityScore} / 100
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Status</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {dailyRun.ledgerReport.liquidityStatus}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                      Steward Notes
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {dailyRun.ledgerReport.notes.map((n) => (
                        <li key={n} className="rounded-lg bg-emerald-50/60 border border-emerald-200 px-3 py-2">
                          {n}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-slate-700 space-y-3">
                  <p>
                    Your current live cash reserve is{' '}
                    <strong className="tabular-nums">{dailyRun.playerCash.toFixed(2)} ZC</strong>{' '}
                    with{' '}
                    <strong className="tabular-nums">{dailyRun.playerSupplies} crates</strong> in
                    stock.
                  </p>
                  <p className="text-xs text-slate-600">
                    Finish today’s shift on the Play Today tab to generate your finalized PayFlow
                    working-capital ratio and Sustainability Index.
                  </p>
                  <button
                    type="button"
                    onClick={() => setScreen('play')}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition"
                  >
                    Go to Play Today
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SCREEN 5: RESULTS & REDDIT SHARE CARD */}
        {screen === 'results' && (
          <div className="space-y-4">
            {dailyRun.status !== 'COMPLETED' ? (
              <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center space-y-3">
                <Sunrise className="w-8 h-8 text-amber-600 mx-auto" />
                <h2 className="text-lg font-bold text-slate-900">Shift Still In Progress</h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Play your Action Points and select Finish Shift & See Outcome to lock in today’s
                  score, streak, and shareable Reddit summary card.
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('play')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition"
                >
                  Return to Play Today
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        Daily Shift Complete · {challenge.dayKey}
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                        {dailyRun.outcomeHeadline}
                      </h2>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-2xl font-extrabold text-emerald-700">
                        {dailyRun.contributionScore} pts
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          dailyRun.objectiveMet ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {dailyRun.objectiveMet ? 'Objective Met' : 'Objective Not Met'}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {targetMetricLabel}: {targetValue} / {challenge.targetThreshold} target
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700">{dailyRun.outcomeExplanation}</p>

                  <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Strategy</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {dailyRun.strategyScore}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">Cooperation</div>
                      <div className="text-base font-bold text-emerald-700 mt-0.5">
                        {dailyRun.cooperationScore}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-slate-500">MicroBiz Bonus</div>
                      <div className="text-base font-bold text-amber-700 mt-0.5">
                        {dailyRun.microbizEfficiencyBonus}
                      </div>
                    </div>
                  </div>

                  {dailyRun.ledgerReport && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
                      <div className="font-bold text-slate-900">Resources Earned & Spent</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
                        <div>
                          <span className="text-slate-500 block">Cash Reserve</span>
                          <span className="font-semibold text-slate-900">
                            {dailyRun.ledgerReport.openingCash.toFixed(2)} →{' '}
                            {dailyRun.ledgerReport.closingCash.toFixed(2)} ZC (
                            {dailyRun.ledgerReport.netCashFlow >= 0 ? '+' : ''}
                            {dailyRun.ledgerReport.netCashFlow.toFixed(2)})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Supply Crates</span>
                          <span className="font-semibold text-slate-900">
                            {dailyRun.ledgerReport.openingSupplies} →{' '}
                            {dailyRun.ledgerReport.closingSupplies} crates
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Sustainability</span>
                          <span className="font-semibold text-emerald-700">
                            {dailyRun.ledgerReport.sustainabilityScore}/100 (
                            {dailyRun.ledgerReport.liquidityStatus})
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2 text-xs">
                    <div className="font-bold text-slate-900">Town & Steward Progression</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700 tabular-nums">
                      <span>
                        Town: <strong>Lv.{town.townLevel}</strong> ({town.totalTownXp} XP)
                      </span>
                      <span>
                        Weekly Milestone: <strong>{snapshot.weeklyMilestonePercent}%</strong>
                      </span>
                      <span>
                        Streak: <strong>{player.currentStreak}d</strong>
                      </span>
                      <span>
                        Rank: <strong>{player.titleRank}</strong>
                      </span>
                    </div>
                    {touchedBuildingIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {touchedBuildingIds.map((bId) => {
                          const b = town.buildings.find((item) => item.id === bId);
                          if (!b) return null;
                          return (
                            <span
                              key={b.id}
                              className="px-2 py-1 rounded-md bg-white border border-emerald-200 text-slate-800 font-semibold tabular-nums"
                            >
                              {b.name} Lv.{b.level} ({b.xp} XP · +25 XP)
                            </span>
                          );
                        })}
                        <span className="px-2 py-1 text-slate-600">+5 XP to other buildings</span>
                      </div>
                    )}
                  </div>

                  {dailyRun.newlyUnlockedAchievements.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                      <div className="text-xs font-bold text-amber-900 mb-2">
                        Unlocked Achievements Today
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {dailyRun.newlyUnlockedAchievements.map((achId) => {
                          const def = achievementsCatalog.find((a) => a.id === achId);
                          return (
                            <span
                              key={achId}
                              className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-slate-800"
                            >
                              {def?.title || achId}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reddit Share Card */}
                <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Share Daily Summary Card</h3>
                  <pre className="whitespace-pre-wrap text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 font-sans">
                    {shareMarkdown || buildFallbackMarkdown(snapshot)}
                  </pre>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopySummary()}
                      className="min-h-[44px] flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{copiedSummary ? 'Copied Summary' : 'Copy Summary'}</span>
                    </button>

                    {runtimeContext !== 'reddit_devvit' && (
                      <button
                        type="button"
                        disabled={busyAction !== null || Boolean(dailyRun.redditCommentId)}
                        onClick={() => void handlePostToReddit()}
                        className="min-h-[44px] flex-1 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 disabled:text-slate-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Send className="w-4 h-4" />
                        <span>
                          {dailyRun.redditCommentId
                            ? 'Posted to Thread'
                            : busyAction === 'SHARE'
                              ? 'Posting...'
                              : 'Post to Reddit'}
                        </span>
                      </button>
                    )}
                  </div>

                  {shareStatusNote && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      {shareStatusNote}
                    </p>
                  )}
                </div>

                <section
                  aria-labelledby="zt-shift-ending-title"
                  className="lg:col-span-12 rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-5 text-center shadow-xs sm:p-7"
                >
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">
                    Daily community shift recorded
                  </p>
                  <h2
                    id="zt-shift-ending-title"
                    className="mt-2 text-2xl font-extrabold text-slate-900"
                  >
                    Zen Town: Rise and Shine
                  </h2>
                  <p className="mt-1 text-sm italic text-slate-700">
                    Build together. Rise together. Make every day count.
                  </p>
                  <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                    Your choices changed real game state and contributed to the town’s shared
                    progress. Keep balancing resources, community well-being, and today’s goal.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    {canStartNewGuestRun && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleNewGuestRun()}
                        className="min-h-[44px] rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:bg-slate-400"
                      >
                        {busyAction === 'NEW_GUEST'
                          ? 'Starting new guest run...'
                          : 'Replay Shift (New Guest Run)'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setScreen('town')}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-900 transition hover:bg-slate-50"
                    >
                      Inspect Collective Town
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('home')}
                      className="min-h-[44px] rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
                    >
                      Return to Home
                    </button>
                  </div>
                  {canStartNewGuestRun ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Starts a fresh server-issued guest shift in standalone mode; this completed
                      result stays preserved in town history.
                    </p>
                  ) : (
                    <p className="mt-3 text-xs font-medium text-slate-600">
                      Daily shifts are one per player per day. Return tomorrow for a new run.
                    </p>
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* SCREEN 6: LEADERBOARD RANKS */}
        {screen === 'ranks' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Zen Town Leaderboards</h2>
                <p className="text-xs text-slate-500">
                  Deterministic server-scored rankings for {snapshot.todayKey}.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'daily', label: 'Today' },
                    { id: 'allTime', label: 'All Time' },
                    { id: 'streaks', label: 'Streaks' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRankTab(t.id)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      rankTab === t.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {leaderboards[rankTab].length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No completed shifts recorded yet for this board. Complete today’s shift to claim #1!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Rank</th>
                      <th className="py-2 font-semibold">Neighbor</th>
                      <th className="py-2 font-semibold">Title</th>
                      <th className="py-2 font-semibold text-right">Score</th>
                      <th className="py-2 font-semibold text-right">Coop</th>
                      <th className="py-2 font-semibold text-right">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboards[rankTab].map((entry) => (
                      <tr
                        key={`${rankTab}-${entry.username}`}
                        className={
                          entry.username === player.username ? 'bg-amber-50/70 font-semibold' : ''
                        }
                      >
                        <td className="py-2.5 tabular-nums font-bold">#{entry.rank}</td>
                        <td className="py-2.5 text-slate-900">{entry.username}</td>
                        <td className="py-2.5 text-slate-600">{entry.titleRank}</td>
                        <td className="py-2.5 text-right tabular-nums text-emerald-700 font-bold">
                          {entry.score}
                        </td>
                        <td className="py-2.5 text-right tabular-nums">{entry.cooperationScore}</td>
                        <td className="py-2.5 text-right tabular-nums">{entry.streak}d</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SCREEN 7: PROFILE & ACHIEVEMENTS */}
        {screen === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Steward Identity
                </div>
                <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{player.username}</h2>
                <div className="text-xs text-slate-600 mt-0.5">
                  Rank: <strong>{player.titleRank}</strong> ·{' '}
                  {player.isRedditUser ? 'Reddit Verified Account' : 'Dr. T Session Profile'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Total Score</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{player.totalScore}</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Cooperation</div>
                  <div className="text-base font-bold text-emerald-700 mt-0.5">
                    {player.cooperationScore}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Current Streak</div>
                  <div className="text-base font-bold text-amber-700 mt-0.5">
                    {player.currentStreak} day{player.currentStreak === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="text-slate-500">Days Played</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{player.daysPlayed}</div>
                </div>
              </div>

              {runtimeContext !== 'reddit_devvit' && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label
                    htmlFor="zt-handle-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Switch Neighbor Handle (Starts a fresh profile session)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="zt-handle-input"
                      type="text"
                      maxLength={24}
                      value={nicknameDraft}
                      onChange={(e) => setNicknameDraft(e.target.value)}
                      placeholder="e.g. SunnyBuilder"
                      className="flex-1 min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleSwitchHandle()}
                      className="min-h-[44px] px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{busyAction === 'SWITCH_HANDLE' ? 'Switching...' : 'Switch'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span>Steward Achievements</span>
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {player.unlockedAchievements.length} / {achievementsCatalog.length} unlocked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {achievementsCatalog.map((ach) => {
                  const unlocked = player.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-xl border p-3 text-xs ${
                        unlocked
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : 'border-slate-200 bg-slate-50 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold text-slate-900">
                        <span>{ach.title}</span>
                        <span
                          className={
                            unlocked ? 'text-emerald-700' : 'text-slate-500 font-normal'
                          }
                        >
                          {unlocked ? 'Unlocked' : ach.tier}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-1">{ach.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
