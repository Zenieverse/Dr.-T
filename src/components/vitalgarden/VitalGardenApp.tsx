import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Sprout,
  Home,
  Camera,
  Wind,
  History,
  Award,
  Settings,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { auth, signInWithGoogle, subscribeAuthState } from '../../services/firebase';
import { VitalGardenClientService } from '../../services/vitalGardenService';
import {
  VitalGardenPrivacyService,
  createDefaultConsentRecord,
  resolveVitalGardenUserId,
} from '../../services/vitalGardenPrivacyService';
import {
  VitalGardenSessionService,
  evaluateGardenProgression,
} from '../../services/vitalGardenSessionService';
import { VitalGardenHome } from './VitalGardenHome';
import { VitalGardenSession } from './VitalGardenSession';
import { VitalGardenMindfulness } from './VitalGardenMindfulness';
import { VitalGardenHistory } from './VitalGardenHistory';
import { VitalGardenAchievements } from './VitalGardenAchievements';
import { VitalGardenSettings } from './VitalGardenSettings';
import { VitalGardenConsent } from './VitalGardenConsent';
import { VitalGardenHelp } from './VitalGardenHelp';
import {
  VITALGARDEN_APP_VERSION,
  type VitalGardenAccessibilitySettings,
  type VitalGardenConsentRecord,
  type VitalGardenSdkReadiness,
  type VitalGardenSessionRecord,
  type VitalGardenUserGoals,
} from '../../types/vitalGarden';

type VitalGardenSubView =
  | 'home'
  | 'session'
  | 'mindfulness'
  | 'history'
  | 'achievements'
  | 'settings'
  | 'consent'
  | 'help';

export const VitalGardenApp: React.FC = () => {
  const [subView, setSubView] = useState<VitalGardenSubView>('home');
  const [readiness, setReadiness] = useState<VitalGardenSdkReadiness | null>(null);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(() => Boolean(auth.currentUser));
  const [accountLabel, setAccountLabel] = useState<string>(() =>
    auth.currentUser?.email || auth.currentUser?.displayName || resolveVitalGardenUserId()
  );
  const [consent, setConsent] = useState<VitalGardenConsentRecord>(() =>
    createDefaultConsentRecord(resolveVitalGardenUserId())
  );
  const [sessions, setSessions] = useState<VitalGardenSessionRecord[]>([]);
  const [goals, setGoals] = useState<VitalGardenUserGoals>(() =>
    VitalGardenPrivacyService.loadUserGoals()
  );
  const [a11y, setA11y] = useState<VitalGardenAccessibilitySettings>(() =>
    VitalGardenPrivacyService.loadAccessibility()
  );
  // Each auth transition invalidates every in-flight account-scoped refresh.
  const refreshSequenceRef = useRef(0);

  const refreshAll = useCallback(async () => {
    const requestSequence = ++refreshSequenceRef.current;
    const [sdkStatus, consentRec] = await Promise.all([
      VitalGardenClientService.getSdkReadiness(),
      VitalGardenPrivacyService.loadConsent(),
    ]);
    const sessionList = await VitalGardenSessionService.getSessions(
      'all',
      consentRec.retentionDays ?? 30
    );

    // Never allow a slower response from a previous account to overwrite the current UI.
    if (requestSequence !== refreshSequenceRef.current) return;
    const currentUid = auth.currentUser?.uid || resolveVitalGardenUserId();
    if (consentRec.userId !== currentUid) return;

    setReadiness(sdkStatus);
    setConsent(consentRec);
    setSessions(sessionList);
    setGoals(VitalGardenPrivacyService.loadUserGoals(currentUid));
    setA11y(VitalGardenPrivacyService.loadAccessibility());
  }, []);

  useEffect(() => {
    void refreshAll();
    const unsubscribe = subscribeAuthState((user) => {
      // Leaving the live sub-view unmounts VitalGardenSession, whose cleanup stops
      // capture callbacks, camera tracks, in-flight batches and the native SDK session.
      setSubView('home');
      setReadiness(null);
      setConsent(createDefaultConsentRecord(user?.uid || resolveVitalGardenUserId()));
      setSessions([]);
      setGoals(VitalGardenPrivacyService.loadUserGoals(user?.uid || undefined));
      setIsSignedIn(Boolean(user));
      setAccountLabel(user?.email || user?.displayName || 'Guest');
      void refreshAll();
    });
    return () => {
      refreshSequenceRef.current += 1;
      unsubscribe();
    };
  }, [refreshAll]);

  const handleExportData = useCallback(async () => {
    const payload = await VitalGardenSessionService.exportUserData({ consent, goals });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vitalgarden-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [consent, goals]);

  const handleSignInGoogle = useCallback(async () => {
    await signInWithGoogle();
    await refreshAll();
  }, [refreshAll]);

  const progression = evaluateGardenProgression(sessions);

  const navButtons: Array<{ id: VitalGardenSubView; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Sanctuary Home', icon: <Home className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'session', label: 'Live Camera Garden', icon: <Camera className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'mindfulness', label: 'Mindfulness Studio', icon: <Wind className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'achievements', label: 'Goals & Seeds', icon: <Award className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'history', label: 'History', icon: <History className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'consent', label: 'Consent Gate', icon: <ShieldCheck className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'settings', label: 'Privacy & Access', icon: <Settings className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
    { id: 'help', label: 'Help & Scope', icon: <HelpCircle className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#0A1310] text-slate-100 py-6 px-3 sm:px-6 lg:px-8 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
      <div className="max-w-6xl mx-auto space-y-6 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
        {/* VitalGarden Internal Navigation Bar */}
        <header className="rounded-2xl border border-emerald-400/20 bg-[#101E19] px-4 py-3 flex flex-wrap items-center justify-between gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          <div className="flex items-center gap-2.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <Sprout className="w-5 h-5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                Presage VitalGarden <span className="text-[10px] font-mono text-emerald-300/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">v{VITALGARDEN_APP_VERSION}</span>
              </div>
              <div className="text-[11px] text-emerald-300/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                Non-Diagnostic Living Sanctuary · {isSignedIn ? 'Cloud Sync' : 'Local Sandbox'}
              </div>
            </div>
          </div>

          <nav aria-label="VitalGarden sections" className="flex flex-wrap items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            {navButtons.map((btn) => {
              const active = subView === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSubView(btn.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  } focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Sub-view Workspace */}
        {subView === 'home' && (
          <VitalGardenHome
            readiness={readiness}
            consent={consent}
            progression={progression}
            onStartLiveFlow={() => setSubView('session')}
            onStartMindfulness={() => setSubView('mindfulness')}
            onOpenConsent={() => setSubView('consent')}
            onOpenAchievements={() => setSubView('achievements')}
            onOpenHelp={() => setSubView('help')}
          />
        )}

        {subView === 'session' && (
          <VitalGardenSession
            readiness={readiness}
            consent={consent}
            progression={progression}
            a11y={a11y}
            onChangeA11y={(next) => {
              VitalGardenPrivacyService.saveAccessibility(next);
              setA11y(next);
            }}
            onConsentChange={setConsent}
            onReadinessChange={setReadiness}
            onSessionSaved={refreshAll}
            onEnterMindfulness={() => setSubView('mindfulness')}
            onOpenHelp={() => setSubView('help')}
          />
        )}

        {subView === 'mindfulness' && (
          <VitalGardenMindfulness
            consent={consent}
            progression={progression}
            a11y={a11y}
            onSessionSaved={refreshAll}
          />
        )}

        {subView === 'achievements' && (
          <VitalGardenAchievements
            progression={progression}
            goals={goals}
            onSaveGoals={(nextGoals) => {
              const saved = VitalGardenPrivacyService.saveUserGoals(nextGoals);
              setGoals(saved);
            }}
          />
        )}

        {subView === 'history' && (
          <VitalGardenHistory
            sessions={sessions}
            onDeleteSession={async (id) => {
              await VitalGardenSessionService.deleteSession(id);
              await refreshAll();
            }}
            onDeleteAll={async () => {
              await VitalGardenSessionService.deleteAllSessions();
              await refreshAll();
            }}
            onExportData={handleExportData}
          />
        )}

        {subView === 'consent' && (
          <VitalGardenConsent
            consent={consent}
            onGrantConsent={async (opts) => {
              const updated = await VitalGardenPrivacyService.grantCameraConsent(opts);
              setConsent(updated);
              await refreshAll();
            }}
            onWithdrawConsent={async () => {
              await VitalGardenClientService.revokeConsentOnServer();
              const updated = await VitalGardenPrivacyService.withdrawConsent();
              setConsent(updated);
            }}
            onEnterMindfulness={() => setSubView('mindfulness')}
          />
        )}

        {subView === 'settings' && (
          <VitalGardenSettings
            consent={consent}
            a11y={a11y}
            isSignedIn={isSignedIn}
            accountLabel={accountLabel}
            onSignInGoogle={handleSignInGoogle}
            onUpdateConsent={async (updates) => {
              const updated = await VitalGardenPrivacyService.saveConsent(updates);
              setConsent(updated);
              if (updates.retentionDays !== undefined) {
                await refreshAll();
              }
            }}
            onWithdrawConsent={async () => {
              await VitalGardenClientService.revokeConsentOnServer();
              const updated = await VitalGardenPrivacyService.withdrawConsent();
              setConsent(updated);
            }}
            onChangeA11y={(next) => {
              VitalGardenPrivacyService.saveAccessibility(next);
              setA11y(next);
            }}
            onExportData={handleExportData}
            onDeleteAllSessions={async () => {
              await VitalGardenSessionService.deleteAllSessions();
              await refreshAll();
            }}
          />
        )}

        {subView === 'help' && <VitalGardenHelp readiness={readiness} />}
      </div>
    </div>
  );
};

export default VitalGardenApp;
