import React, { useEffect, useRef, useState } from 'react';
import {
  Wind,
  Play,
  Pause,
  Square,
  CheckCircle2,
  Save,
  Sparkles,
  HeartHandshake,
} from 'lucide-react';
import {
  MINDFULNESS_PROGRAMS,
  VitalGardenSessionService,
} from '../../services/vitalGardenSessionService';
import { VITALGARDEN_CONSENT_VERSION } from '../../services/vitalGardenPrivacyService';
import {
  VitalGardenClientService,
  createUnavailableLiveSignals,
  getSeedDisplayName,
  getZoneDisplayName,
} from '../../services/vitalGardenService';
import { VitalGardenScene } from './VitalGardenScene';
import type {
  GardenProgressionSnapshot,
  GardenSeedType,
  GardenWeatherId,
  GardenZoneId,
  MindfulnessProgramId,
  VitalGardenAccessibilitySettings,
  VitalGardenConsentRecord,
  VitalGardenOptInReflection,
} from '../../types/vitalGarden';

interface VitalGardenMindfulnessProps {
  consent: VitalGardenConsentRecord;
  progression: GardenProgressionSnapshot;
  a11y: VitalGardenAccessibilitySettings;
  onSessionSaved: () => Promise<void>;
}

export const VitalGardenMindfulness: React.FC<VitalGardenMindfulnessProps> = ({
  consent,
  progression,
  a11y,
  onSessionSaved,
}) => {
  const [selectedProgramId, setSelectedProgramId] =
    useState<MindfulnessProgramId>('one_minute_pause');
  const [selectedSeed, setSelectedSeed] = useState<GardenSeedType>(progression.activeSeed);
  const [selectedZone, setSelectedZone] = useState<GardenZoneId>('dewdrop_clearing');
  const [selectedWeather, setSelectedWeather] = useState<GardenWeatherId>('morning_mist');

  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [journalNote, setJournalNote] = useState('');
  const [completedDuration, setCompletedDuration] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reflection, setReflection] = useState<VitalGardenOptInReflection | null>(null);
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [reflectionLoading, setReflectionLoading] = useState(false);

  const startedAtRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const activeProgram =
    MINDFULNESS_PROGRAMS.find((p) => p.id === selectedProgramId) || MINDFULNESS_PROGRAMS[0];

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const finishPractice = (durSec: number) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsActive(false);
    setIsPaused(false);
    setCompletedDuration(Math.max(1, durSec));
  };

  useEffect(() => {
    if (!isActive || isPaused) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= activeProgram.durationSeconds) {
          finishPractice(activeProgram.durationSeconds);
          return activeProgram.durationSeconds;
        }
        return next;
      });
    }, 1000);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isActive, isPaused, activeProgram.durationSeconds]);

  const startPractice = () => {
    setCompletedDuration(null);
    setSavedNotice(false);
    setReflection(null);
    setReflectionError(null);
    startedAtRef.current = new Date().toISOString();
    setElapsedSeconds(0);
    setIsPaused(false);
    setIsActive(true);
  };

  const handleSaveMindfulnessSession = async () => {
    if (completedDuration === null || savedNotice) return;
    setSaving(true);
    try {
      const endedAt = new Date().toISOString();
      await VitalGardenSessionService.saveSession({
        startedAt: startedAtRef.current || endedAt,
        endedAt,
        durationSeconds: completedDuration,
        consentVersion: consent.consentVersion || VITALGARDEN_CONSENT_VERSION,
        consentTimestamp: consent.updatedAt || endedAt,
        signalTypesAvailable: [],
        signalQualityStatus: 'unavailable',
        sessionMode: 'mindfulness',
        seedPlanted: selectedSeed,
        zoneVisited: selectedZone,
        weatherExperienced: selectedWeather,
        breathingGuideUsed: true,
        breathCyclesCompleted: Math.floor(completedDuration / 10),
        mindfulnessProgramId: selectedProgramId,
      });
      setSavedNotice(true);
      await onSessionSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateReflection = async () => {
    if (!consent.aiReflectionOptIn || completedDuration === null) return;
    setReflectionLoading(true);
    setReflectionError(null);
    try {
      const res = await VitalGardenClientService.requestOptInReflection({
        aiReflectionOptIn: true,
        sessionMode: 'mindfulness',
        durationSeconds: completedDuration,
        seedLabel: getSeedDisplayName(selectedSeed),
        zoneLabel: getZoneDisplayName(selectedZone),
        userReflectionNote: journalNote,
      });
      if (res.ok && res.data) {
        setReflection(res.data);
      } else {
        setReflectionError(res.error || 'Unable to generate optional reflection.');
      }
    } finally {
      setReflectionLoading(false);
    }
  };

  const quietSignals = createUnavailableLiveSignals(
    isPaused ? 'PAUSED' : isActive ? 'NOT_INITIALIZED' : 'SESSION_STOPPED'
  );
  quietSignals.mode = 'mindfulness';

  const progressPct = Math.min(
    100,
    Math.round((elapsedSeconds / Math.max(1, activeProgram.durationSeconds)) * 100)
  );

  return (
    <div className="space-y-5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
      <section className="rounded-2xl border border-teal-400/25 bg-[#12211C] p-6 text-slate-100 space-y-5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          <div className="space-y-1 max-w-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <HeartHandshake className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
              <span>Camera-Free Wellbeing Mode</span>
            </div>
            <h2 className="text-xl font-bold text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">Mindfulness Studio</h2>
            <p className="text-xs text-slate-300 leading-relaxed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              Guided breathing pauses and quiet sanctuary presence without camera hardware, optical tracking, or API credentials. Completing any session nurtures your garden purely through participation.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-lg border border-teal-400/35 bg-teal-500/10 text-xs font-semibold text-teal-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            Zero Camera · Zero Biometric Metrics
          </div>
        </div>

        {/* Guided Program Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          {MINDFULNESS_PROGRAMS.map((prog) => {
            const selected = prog.id === selectedProgramId;
            return (
              <button
                key={prog.id}
                type="button"
                disabled={isActive}
                onClick={() => setSelectedProgramId(prog.id)}
                className={`text-left rounded-xl border p-4 space-y-1.5 transition cursor-pointer disabled:opacity-75 ${
                  selected
                    ? 'border-teal-400 bg-teal-500/15'
                    : 'border-white/10 bg-black/25 hover:border-white/25'
                } focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]`}
              >
                <div className="flex items-center justify-between gap-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                  <span className="text-sm font-bold text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{prog.title}</span>
                  <span className="text-[11px] font-mono text-teal-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                    {Math.round(prog.durationSeconds / 60)}m
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-emerald-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{prog.cadenceLabel}</div>
                <p className="text-xs text-slate-300 leading-relaxed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{prog.description}</p>
              </button>
            );
          })}
        </div>

        {/* Garden Visual Customization & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          <div className="flex flex-wrap items-center gap-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            {!isActive ? (
              <button
                type="button"
                onClick={startPractice}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
              >
                <Play className="w-4 h-4 fill-current focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                <span>Start {activeProgram.title}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-white/15 bg-black/35 hover:bg-black/50 text-white font-semibold text-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
                >
                  {isPaused ? <Play className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> : <Pause className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => finishPractice(elapsedSeconds)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
                >
                  <Square className="w-4 h-4 fill-current focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                  <span>Complete Early</span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <select
              aria-label="Seed for mindfulness session"
              value={selectedSeed}
              disabled={isActive}
              onChange={(e) => setSelectedSeed(e.target.value as GardenSeedType)}
              className="min-h-[40px] rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
            >
              {progression.unlockedSeeds.map((sid) => (
                <option key={sid} value={sid}>
                  {getSeedDisplayName(sid)}
                </option>
              ))}
            </select>
            <select
              aria-label="Zone for mindfulness session"
              value={selectedZone}
              disabled={isActive}
              onChange={(e) => setSelectedZone(e.target.value as GardenZoneId)}
              className="min-h-[40px] rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
            >
              {progression.unlockedZones.map((zid) => (
                <option key={zid} value={zid}>
                  {getZoneDisplayName(zid)}
                </option>
              ))}
            </select>
            <select
              aria-label="Weather for mindfulness session"
              value={selectedWeather}
              onChange={(e) => setSelectedWeather(e.target.value as GardenWeatherId)}
              className="min-h-[40px] rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
            >
              <option value="morning_mist">Morning Mist</option>
              <option value="golden_sunbeams">Sunbeams</option>
              <option value="gentle_rain">Gentle Rain</option>
              <option value="twilight_fireflies">Twilight Fireflies</option>
            </select>
          </div>
        </div>

        {/* Progress Bar */}
        {isActive && (
          <div className="space-y-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <div className="flex items-center justify-between text-xs text-slate-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <span className="flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                <Wind className="w-3.5 h-3.5 text-teal-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                {activeProgram.title} ({activeProgram.cadenceLabel})
              </span>
              <span className="font-mono tabular-nums focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                {elapsedSeconds}s / {activeProgram.durationSeconds}s ({progressPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/40 overflow-hidden border border-white/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <div
                className="h-full bg-teal-400 transition-all duration-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      <VitalGardenScene
        mode="mindfulness"
        isActive={isActive}
        isPaused={isPaused}
        cameraActive={false}
        signals={quietSignals}
        treeStage={progression.treeGrowthStage}
        treeStageLabel={progression.treeStageLabel}
        seedType={selectedSeed}
        zoneId={selectedZone}
        weatherId={selectedWeather}
        unlockedFlowers={progression.unlockedFlowers}
        elapsedSeconds={elapsedSeconds}
        guidedBreathingEnabled={true}
        reducedMotion={a11y.reducedMotion}
        highContrast={a11y.highContrast}
        onPauseSession={() => setIsPaused(true)}
        onResumeSession={() => setIsPaused(false)}
        onStopSession={() => finishPractice(elapsedSeconds)}
      />

      {completedDuration !== null && (
        <section className="rounded-2xl border border-teal-400/35 bg-[#12211C] p-6 space-y-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                Mindfulness Pause Complete
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                {completedDuration} seconds spent quietly tending {getSeedDisplayName(selectedSeed)}
              </h3>
            </div>

            {!savedNotice ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveMindfulnessSession()}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
              >
                <Save className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                <span>{saving ? 'Saving...' : 'Save to Sanctuary Progress'}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                <CheckCircle2 className="w-4 h-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                Saved to Sanctuary Archive
              </span>
            )}
          </div>

          <div className="space-y-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <label htmlFor="vitalgarden-mindfulness-note" className="block text-xs font-semibold text-slate-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              Quiet Personal Intention / Note (optional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <input
                id="vitalgarden-mindfulness-note"
                type="text"
                value={journalNote}
                onChange={(e) => setJournalNote(e.target.value)}
                placeholder="Note a quiet thought from your pause..."
                className="flex-1 min-h-[40px] rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
              />
              {consent.aiReflectionOptIn && (
                <button
                  type="button"
                  disabled={reflectionLoading}
                  onClick={() => void handleGenerateReflection()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-emerald-500/20 border border-emerald-400/40 hover:bg-emerald-500/30 text-emerald-200 font-semibold text-xs transition cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
                >
                  <Sparkles className="w-3.5 h-3.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                  <span>{reflectionLoading ? 'Drafting...' : 'Opt-In AI Reflection'}</span>
                </button>
              )}
            </div>
            {reflectionError && <p className="text-xs text-amber-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{reflectionError}</p>}
            {reflection && (
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/30 p-3.5 space-y-1.5 text-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                <p className="text-slate-100 leading-relaxed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{reflection.reflection}</p>
                <p className="text-emerald-300 font-medium focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{reflection.gardenNote}</p>
                <p className="text-[11px] text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">{reflection.disclaimer}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
