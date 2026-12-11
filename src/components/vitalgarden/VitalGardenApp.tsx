import React, { useCallback, useEffect, useState } from 'react';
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
  type VitalGardenSessionMode,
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
  const [sessionInitialMode, setSessionInitialMode] = useState<VitalGardenSessionMode>('live');
  const [readiness, setReadiness] = useState<VitalGardenSdkReadiness | null>(null);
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

  const refreshAll = useCallback(async () => {
    const [sdkStatus, consentRec] = await Promise.all([
      VitalGardenClientService.getSdkReadiness(),
      VitalGardenPrivacyService.loadConsent(),
    ]);
    const sessionList = await VitalGardenSessionService.getSessions(
      'all',
      consentRec.retentionDays ?? 30
    );
    setReadiness(sdkStatus);
    setConsent(consentRec);
    setSessions(sessionList);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const progression = evaluateGardenProgression(sessions);

  const navButtons: Array<{ id: VitalGardenSubView; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Sanctuary Home', icon: <Home className="w-4 h-4" /> },
    { id: 'session', label: 'Live & Demo Garden', icon: <Camera className="w-4 h-4" /> },
    { id: 'mindfulness', label: 'Mindfulness Studio', icon: <Wind className="w-4 h-4" /> },
    { id: 'achievements', label: 'Goals & Seeds', icon: <Award className="w-4 h-4" /> },
    { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
    { id: 'consent', label: 'Consent Gate', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'settings', label: 'Privacy & Access', icon: <Settings className="w-4 h-4" /> },
    { id: 'help', label: 'Help & Scope', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#0A1310] text-slate-100 py-6 px-3 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* VitalGarden Internal Navigation Bar */}
        <header className="rounded-2xl border border-emerald-400/20 bg-[#101E19] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight">
                Presage VitalGarden <span className="text-[10px] font-mono text-emerald-300/80">v{VITALGARDEN_APP_VERSION}</span>
              </div>
              <div className="text-[11px] text-emerald-300/90">Non-Diagnostic Living Sanctuary</div>
            </div>
          </div>

          <nav aria-label="VitalGarden sections" className="flex flex-wrap items-center gap-1.5">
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
                  }`}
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
            onStartLiveFlow={() => {
              setSessionInitialMode('live');
              setSubView('session');
            }}
            onStartDemoFlow={() => {
              setSessionInitialMode('demo');
              setSubView('session');
            }}
            onStartMindfulness={() => setSubView('mindfulness')}
            onOpenConsent={() => setSubView('consent')}
            onOpenAchievements={() => setSubView('achievements')}
            onOpenHelp={() => setSubView('help')}
          />
        )}

        {subView === 'session' && (
          <VitalGardenSession
            initialMode={sessionInitialMode}
            readiness={readiness}
            consent={consent}
            progression={progression}
            a11y={a11y}
            onChangeA11y={(next) => {
              VitalGardenPrivacyService.saveAccessibility(next);
              setA11y(next);
            }}
            onConsentChange={setConsent}
            onSessionSaved={refreshAll}
            onEnterMindfulness={() => setSubView('mindfulness')}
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
              const updated = await VitalGardenPrivacyService.withdrawConsent();
              setConsent(updated);
            }}
            onEnterDemoMode={() => {
              setSessionInitialMode('demo');
              setSubView('session');
            }}
            onEnterMindfulness={() => setSubView('mindfulness')}
          />
        )}

        {subView === 'settings' && (
          <VitalGardenSettings
            consent={consent}
            a11y={a11y}
            onUpdateConsent={async (updates) => {
              const updated = await VitalGardenPrivacyService.saveConsent(updates);
              setConsent(updated);
              if (updates.retentionDays !== undefined) {
                await refreshAll();
              }
            }}
            onWithdrawConsent={async () => {
              const updated = await VitalGardenPrivacyService.withdrawConsent();
              setConsent(updated);
            }}
            onChangeA11y={(next) => {
              VitalGardenPrivacyService.saveAccessibility(next);
              setA11y(next);
            }}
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
