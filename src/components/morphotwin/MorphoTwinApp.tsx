import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CalendarCheck,
  Compass,
  Download,
  FlaskConical,
  Headphones,
  Layers,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type {
  BeachheadInputs,
  LotReleaseItem,
  MorphoTwinModuleId,
  MorphoTwinWorkspaceState,
  OutreachRecord,
  PerfusionInputs,
  QcBatchRecord,
  RheologyInputs,
} from './types';
import { createInitialWorkspaceState, MORPHOTWIN_STORAGE_KEY } from './seedData';
import { calculateCompatibility, calculatePerfusion, calculateRheology } from './engine';
import { BeachheadModule } from './BeachheadModule';
import { RheologyCopilotModule } from './RheologyCopilotModule';
import { PerfusionTwinModule } from './PerfusionTwinModule';
import { QcVaultModule } from './QcVaultModule';
import { OutreachAudioModule } from './OutreachAudioModule';
import { TrackerModule } from './TrackerModule';
import { ExportWebhookDrawer, PricingDrawer } from './CommercialDrawers';

const NAV_ITEMS: Array<{ id: MorphoTwinModuleId; label: string; shortLabel: string; icon: React.ReactNode }> = [
  { id: 'beachhead', label: 'Beachhead Gate', shortLabel: 'Beachhead', icon: <Compass className="w-4 h-4 shrink-0" /> },
  { id: 'rheology', label: 'Rheology & 4D Copilot', shortLabel: 'Rheology', icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
  { id: 'perfusion', label: 'Perfusion Twin', shortLabel: 'Perfusion', icon: <Activity className="w-4 h-4 shrink-0" /> },
  { id: 'qc', label: 'QC & Lot-Release', shortLabel: 'QC Vault', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
  { id: 'outreach', label: 'Outreach & Audio Hub', shortLabel: 'Audio / Grants', icon: <Headphones className="w-4 h-4 shrink-0" /> },
  { id: 'tracker', label: '42-Day / 24-Week', shortLabel: 'Tracker', icon: <CalendarCheck className="w-4 h-4 shrink-0" /> },
];

function loadWorkspace(): MorphoTwinWorkspaceState {
  try {
    if (typeof window === 'undefined') return createInitialWorkspaceState();
    const raw = window.localStorage.getItem(MORPHOTWIN_STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();
    const parsed = JSON.parse(raw) as Partial<MorphoTwinWorkspaceState>;
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      return createInitialWorkspaceState();
    }
    const base = createInitialWorkspaceState();
    return {
      ...base,
      ...parsed,
      profiles: parsed.profiles,
      outreach: Array.isArray(parsed.outreach) && parsed.outreach.length ? parsed.outreach : base.outreach,
      curriculum: Array.isArray(parsed.curriculum) && parsed.curriculum.length ? parsed.curriculum : base.curriculum,
      sprintDays: Array.isArray(parsed.sprintDays) && parsed.sprintDays.length ? parsed.sprintDays : base.sprintDays,
      completedDates: Array.isArray(parsed.completedDates) ? parsed.completedDates : base.completedDates,
    };
  } catch {
    return createInitialWorkspaceState();
  }
}

export const MorphoTwinApp: React.FC = () => {
  const [state, setState] = useState<MorphoTwinWorkspaceState>(loadWorkspace);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [exportsOpen, setExportsOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Persist edits automatically to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(MORPHOTWIN_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Check server Gemini configuration without exposing any key
  useEffect(() => {
    let active = true;
    fetch('/api/morphotwin/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        if (active) setGeminiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0],
    [state.profiles, state.activeProfileId]
  );

  const compat = useMemo(() => calculateCompatibility(activeProfile.beachhead), [activeProfile.beachhead]);
  const rheology = useMemo(() => calculateRheology(activeProfile.rheology), [activeProfile.rheology]);
  const perfusion = useMemo(
    () => calculatePerfusion(activeProfile.perfusion, activeProfile.beachhead.matrixChemistry),
    [activeProfile.perfusion, activeProfile.beachhead.matrixChemistry]
  );

  const updateActiveProfile = (updater: (profile: typeof activeProfile) => typeof activeProfile) => {
    setState((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? updater(p) : p)),
    }));
  };

  const handleUpdateBeachhead = (patch: Partial<BeachheadInputs>) => {
    updateActiveProfile((p) => ({
      ...p,
      beachhead: { ...p.beachhead, ...patch },
      perfusion: patch.targetThicknessUm !== undefined ? { ...p.perfusion, constructThicknessUm: patch.targetThicknessUm } : p.perfusion,
    }));
  };

  const handleUpdateRheology = (patch: Partial<RheologyInputs>) => {
    updateActiveProfile((p) => ({ ...p, rheology: { ...p.rheology, ...patch } }));
  };

  const handleUpdatePerfusion = (patch: Partial<PerfusionInputs>) => {
    updateActiveProfile((p) => ({
      ...p,
      perfusion: { ...p.perfusion, ...patch },
      beachhead: patch.constructThicknessUm !== undefined ? { ...p.beachhead, targetThicknessUm: patch.constructThicknessUm } : p.beachhead,
    }));
  };

  const handleUpdateQc = (patch: Partial<QcBatchRecord>) => {
    updateActiveProfile((p) => ({ ...p, qc: { ...p.qc, ...patch } }));
  };

  const handleUpdateChecklistItem = (itemId: string, patch: Partial<LotReleaseItem>) => {
    updateActiveProfile((p) => ({
      ...p,
      qc: {
        ...p.qc,
        checklist: p.qc.checklist.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
      },
    }));
  };

  const handleAddChecklistItem = (item: LotReleaseItem) => {
    updateActiveProfile((p) => ({
      ...p,
      qc: { ...p.qc, checklist: [...p.qc.checklist, item] },
    }));
  };

  const handleDeleteChecklistItem = (itemId: string) => {
    updateActiveProfile((p) => ({
      ...p,
      qc: { ...p.qc, checklist: p.qc.checklist.filter((c) => c.id !== itemId) },
    }));
  };

  const handleUpdateOutreach = (id: string, patch: Partial<OutreachRecord>) => {
    setState((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      outreach: prev.outreach.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));
  };

  const handleAddOutreach = (record: OutreachRecord) => {
    setState((prev) => ({
      ...prev,
      lastSavedAt: new Date().toISOString(),
      outreach: [record, ...prev.outreach],
    }));
  };

  const recordTodayActivity = (prevDates: string[]): string[] => {
    const today = new Date().toISOString().slice(0, 10);
    return prevDates.includes(today) ? prevDates : [...prevDates, today];
  };

  const handleToggleDay = (day: number) => {
    setState((prev) => {
      const nextDays = prev.sprintDays.map((d) => (d.day === day ? { ...d, completed: !d.completed } : d));
      const toggled = nextDays.find((d) => d.day === day);
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        sprintDays: nextDays,
        completedDates: toggled?.completed ? recordTodayActivity(prev.completedDates) : prev.completedDates,
      };
    });
  };

  const handleToggleWeek = (week: number) => {
    setState((prev) => {
      const nextWeeks = prev.curriculum.map((w) => (w.week === week ? { ...w, completed: !w.completed } : w));
      const toggled = nextWeeks.find((w) => w.week === week);
      return {
        ...prev,
        lastSavedAt: new Date().toISOString(),
        curriculum: nextWeeks,
        completedDates: toggled?.completed ? recordTodayActivity(prev.completedDates) : prev.completedDates,
      };
    });
  };

  const handleResetToSeed = () => {
    const fresh = createInitialWorkspaceState();
    setState({ ...fresh, theme: state.theme });
    try {
      window.localStorage.setItem(MORPHOTWIN_STORAGE_KEY, JSON.stringify({ ...fresh, theme: state.theme }));
    } catch {
      // ignore
    }
    setSaveNotice('Workspace reset to seeded profiles.');
    window.setTimeout(() => setSaveNotice(null), 2400);
  };

  const isDark = state.theme === 'dark';

  return (
    <div className={`morphotwin-root ${isDark ? 'dark' : ''} min-h-[calc(100vh-4rem)]`}>
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 transition-colors">
        {/* Top Scientific Command Bar */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0E17] sticky top-0 z-30">
          <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-2 shrink-0">
                <Layers className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                <span className="font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
                  MorphoTwin OS
                </span>
              </div>
              <span className="hidden md:inline text-slate-300 dark:text-slate-700">|</span>

              {/* Profile Switcher */}
              <div className="hidden sm:flex items-center gap-1.5 min-w-0">
                <label htmlFor="mt-profile-select" className="text-[11px] font-mono uppercase text-slate-500 hidden lg:inline shrink-0">
                  Profile
                </label>
                <select
                  id="mt-profile-select"
                  value={activeProfile.id}
                  onChange={(e) => setState((prev) => ({ ...prev, activeProfileId: e.target.value }))}
                  className="max-w-[260px] truncate px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {state.profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExportsOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exports / API</span>
              </button>
              <button
                type="button"
                onClick={() => setPricingOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Plans
              </button>
              <button
                type="button"
                onClick={handleResetToSeed}
                title="Reset workspace to seed profiles"
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))}
                aria-label="Toggle light and dark theme"
                className="p-1.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Profile Switcher + Quick Tab Bar */}
          <div className="sm:hidden px-4 pb-2 flex items-center gap-2">
            <select
              value={activeProfile.id}
              onChange={(e) => setState((prev) => ({ ...prev, activeProfileId: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {state.profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <nav className="lg:hidden border-t border-slate-200 dark:border-slate-800 flex overflow-x-auto px-2">
            {NAV_ITEMS.map((item) => {
              const active = state.activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, activeModule: item.id }))}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-cyan-500 text-slate-900 dark:text-slate-50'
                      : 'border-transparent text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.icon}
                  {item.shortLabel}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Body Layout */}
        <div className="max-w-[1440px] mx-auto flex">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0E17] min-h-[calc(100vh-7.5rem)] justify-between">
            <div className="p-4 space-y-6">
              <div className="space-y-1">
                <div className="px-2.5 pb-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Workspace Modules
                </div>
                {NAV_ITEMS.map((item) => {
                  const active = state.activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, activeModule: item.id }))}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors text-left ${
                        active
                          ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Profile Live Summary */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 px-2 space-y-2 text-xs">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Active Twin Readout</div>
                <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">{activeProfile.shortLabel}</div>
                <div className="space-y-1 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Diffusion R:</span>
                    <span className="text-slate-900 dark:text-slate-100">{perfusion.maxDiffusionRadiusUm} µm</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Viability Est.:</span>
                    <span className="text-slate-900 dark:text-slate-100">{rheology.predictedViabilityPct}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Unit COGS:</span>
                    <span className="text-slate-900 dark:text-slate-100">${perfusion.cogsPerConstructUsd.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gate Score:</span>
                    <span className="text-slate-900 dark:text-slate-100">{compat.overallScore}/100</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Non-clinical research decision support only. Not medical advice or regulatory approval.
            </div>
          </aside>

          {/* Main Workspace Canvas */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-5">
            {saveNotice && (
              <div className="border border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/30 px-4 py-2 text-xs text-cyan-900 dark:text-cyan-200 font-mono">
                {saveNotice}
              </div>
            )}

            {/* Compliance Note (visible across modules) */}
            <div className="text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span>
                Research Decision Support · Non-clinical bioprinting workspace (not medical advice or regulatory approval)
              </span>
              <span className="font-mono tabular-nums">
                {activeProfile.shortLabel} · Saved locally
              </span>
            </div>

            {state.activeModule === 'beachhead' && (
              <BeachheadModule
                profile={activeProfile}
                compat={compat}
                perfusion={perfusion}
                onUpdateBeachhead={handleUpdateBeachhead}
              />
            )}

            {state.activeModule === 'rheology' && (
              <RheologyCopilotModule
                profile={activeProfile}
                rheology={rheology}
                perfusion={perfusion}
                compat={compat}
                geminiConfigured={geminiConfigured}
                onUpdateRheology={handleUpdateRheology}
                onUpdateCustomPrompt={(val) => updateActiveProfile((p) => ({ ...p, customCopilotPrompt: val }))}
              />
            )}

            {state.activeModule === 'perfusion' && (
              <PerfusionTwinModule
                profile={activeProfile}
                perfusion={perfusion}
                onUpdatePerfusion={handleUpdatePerfusion}
              />
            )}

            {state.activeModule === 'qc' && (
              <QcVaultModule
                profile={activeProfile}
                perfusion={perfusion}
                rheology={rheology}
                onUpdateQc={handleUpdateQc}
                onUpdateChecklistItem={handleUpdateChecklistItem}
                onAddChecklistItem={handleAddChecklistItem}
                onDeleteChecklistItem={handleDeleteChecklistItem}
              />
            )}

            {state.activeModule === 'outreach' && (
              <OutreachAudioModule
                profile={activeProfile}
                compat={compat}
                rheology={rheology}
                perfusion={perfusion}
                outreach={state.outreach}
                geminiConfigured={geminiConfigured}
                onUpdateOutreach={handleUpdateOutreach}
                onAddOutreach={handleAddOutreach}
              />
            )}

            {state.activeModule === 'tracker' && (
              <TrackerModule
                curriculum={state.curriculum}
                sprintDays={state.sprintDays}
                completedDates={state.completedDates}
                onToggleDay={handleToggleDay}
                onToggleWeek={handleToggleWeek}
              />
            )}
          </main>
        </div>

        <PricingDrawer open={pricingOpen} onClose={() => setPricingOpen(false)} />
        <ExportWebhookDrawer
          open={exportsOpen}
          onClose={() => setExportsOpen(false)}
          state={state}
          profile={activeProfile}
          compat={compat}
          rheology={rheology}
          perfusion={perfusion}
          onUpdateWebhookUrl={(url) => setState((prev) => ({ ...prev, webhookUrlPlaceholder: url }))}
          onResetToSeed={handleResetToSeed}
        />
      </div>
    </div>
  );
};
