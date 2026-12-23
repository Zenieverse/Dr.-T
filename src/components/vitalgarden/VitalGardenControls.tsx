import React from 'react';
import {
  Camera,
  Square,
  Play,
  Pause,
  Wind,
  Accessibility,
  Contrast,
  Sprout,
  Compass,
  CloudSun,
} from 'lucide-react';
import {
  SEED_CATALOG,
  WEATHER_CATALOG,
  ZONE_CATALOG,
} from '../../services/vitalGardenSessionService';
import type {
  GardenSeedType,
  GardenWeatherId,
  GardenZoneId,
  VitalGardenAccessibilitySettings,
  VitalGardenSessionMode,
} from '../../types/vitalGarden';

interface VitalGardenControlsProps {
  mode: VitalGardenSessionMode;
  isActive: boolean;
  isStarting?: boolean;
  isPaused?: boolean;
  cameraConsentGranted: boolean;
  sdkReadyForLive: boolean;
  selectedSeed: GardenSeedType;
  unlockedSeeds: GardenSeedType[];
  selectedZone: GardenZoneId;
  unlockedZones: GardenZoneId[];
  selectedWeather: GardenWeatherId;
  a11y: VitalGardenAccessibilitySettings;
  onSelectSeed: (seed: GardenSeedType) => void;
  onSelectZone: (zone: GardenZoneId) => void;
  onSelectWeather: (weather: GardenWeatherId) => void;
  onChangeA11y: (next: VitalGardenAccessibilitySettings) => void;
  onStartLive: () => void;
  onPauseSession?: () => void;
  onResumeSession?: () => void;
  onStopSession: () => void;
}

export const VitalGardenControls: React.FC<VitalGardenControlsProps> = ({
  mode,
  isActive,
  isStarting = false,
  isPaused = false,
  cameraConsentGranted,
  sdkReadyForLive,
  selectedSeed,
  unlockedSeeds,
  selectedZone,
  unlockedZones,
  selectedWeather,
  a11y,
  onSelectSeed,
  onSelectZone,
  onSelectWeather,
  onChangeA11y,
  onStartLive,
  onPauseSession,
  onResumeSession,
  onStopSession,
}) => {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#12211C] p-5 text-slate-100 space-y-5">
      {/* Primary Session Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          {!isActive ? (
            <button
              type="button"
              disabled={isStarting}
              onClick={onStartLive}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-bold text-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
            >
              <Camera className="w-4 h-4" />
              <span>
                {isStarting
                  ? 'Initializing Live Camera...'
                  : cameraConsentGranted
                    ? sdkReadyForLive
                      ? 'Start Live Camera Session'
                      : 'Check Live SDK Readiness'
                    : 'Review Consent & Start Live'}
              </span>
            </button>
          ) : (
            <>
              {(onPauseSession || onResumeSession) && (
                <button
                  type="button"
                  onClick={isPaused ? onResumeSession : onPauseSession}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-white/15 bg-black/35 hover:bg-black/50 text-white font-semibold text-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span>{isPaused ? 'Resume Session' : 'Pause Session'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onStopSession}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop {mode === 'mindfulness' ? 'Session' : 'Camera Session'}</span>
              </button>
            </>
          )}
        </div>

        {/* Accessibility & Guided Pacer Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={a11y.guidedBreathingEnabled}
            onClick={() =>
              onChangeA11y({ ...a11y, guidedBreathingEnabled: !a11y.guidedBreathingEnabled })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C] ${
              a11y.guidedBreathingEnabled
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                : 'bg-black/25 border-white/10 text-slate-300'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>Breathing Guide</span>
          </button>

          <button
            type="button"
            aria-pressed={a11y.reducedMotion}
            onClick={() => onChangeA11y({ ...a11y, reducedMotion: !a11y.reducedMotion })}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C] ${
              a11y.reducedMotion
                ? 'bg-teal-500/20 border-teal-400/40 text-teal-200'
                : 'bg-black/25 border-white/10 text-slate-300'
            }`}
          >
            <Accessibility className="w-3.5 h-3.5" />
            <span>Reduced Motion</span>
          </button>

          <button
            type="button"
            aria-pressed={a11y.highContrast}
            onClick={() => onChangeA11y({ ...a11y, highContrast: !a11y.highContrast })}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C] ${
              a11y.highContrast
                ? 'bg-white text-black border-white'
                : 'bg-black/25 border-white/10 text-slate-300'
            }`}
          >
            <Contrast className="w-3.5 h-3.5" />
            <span>High Contrast</span>
          </button>
        </div>
      </div>

      {/* Botanical Customization (Participation Unlocks Only) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label htmlFor="vitalgarden-seed" className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
            <Sprout className="w-3.5 h-3.5" />
            <span>Botanical Seed Variety</span>
          </label>
          <select
            id="vitalgarden-seed"
            value={selectedSeed}
            onChange={(e) => onSelectSeed(e.target.value as GardenSeedType)}
            className="w-full min-h-[42px] rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
          >
            {SEED_CATALOG.map((seed) => {
              const unlocked = unlockedSeeds.includes(seed.id);
              return (
                <option key={seed.id} value={seed.id} disabled={!unlocked}>
                  {seed.name} {unlocked ? '' : `(Unlock: ${seed.unlockRule})`}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="vitalgarden-zone" className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Garden Sanctuary Zone</span>
          </label>
          <select
            id="vitalgarden-zone"
            value={selectedZone}
            onChange={(e) => onSelectZone(e.target.value as GardenZoneId)}
            className="w-full min-h-[42px] rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
          >
            {ZONE_CATALOG.map((zone) => {
              const unlocked = unlockedZones.includes(zone.id);
              return (
                <option key={zone.id} value={zone.id} disabled={!unlocked}>
                  {zone.name} {unlocked ? '' : `(Complete ${zone.minCompletedSessions} sessions)`}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="vitalgarden-weather" className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
            <CloudSun className="w-3.5 h-3.5" />
            <span>Garden Atmosphere</span>
          </label>
          <select
            id="vitalgarden-weather"
            value={selectedWeather}
            onChange={(e) => onSelectWeather(e.target.value as GardenWeatherId)}
            className="w-full min-h-[42px] rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
          >
            {WEATHER_CATALOG.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
