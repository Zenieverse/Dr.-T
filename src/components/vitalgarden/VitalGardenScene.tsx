import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Square,
  Pause,
  Play,
  Wind,
  AlertTriangle,
  Sparkles,
  CloudRain,
  Sun,
  Moon,
  CloudFog,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  getValidationCoaching,
  type GardenSeedType,
  type GardenWeatherId,
  type GardenZoneId,
  type VitalGardenLiveSignals,
  type VitalGardenSessionMode,
} from '../../types/vitalGarden';

interface VitalGardenSceneProps {
  mode: VitalGardenSessionMode;
  isActive: boolean;
  isPaused?: boolean;
  cameraActive: boolean;
  videoRef?: React.RefObject<HTMLVideoElement>;
  signals: VitalGardenLiveSignals;
  treeStage: 1 | 2 | 3 | 4 | 5;
  treeStageLabel: string;
  seedType: GardenSeedType;
  zoneId: GardenZoneId;
  weatherId: GardenWeatherId;
  unlockedFlowers: string[];
  elapsedSeconds: number;
  guidedBreathingEnabled: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  onPauseSession?: () => void;
  onResumeSession?: () => void;
  onStopSession?: () => void;
}

const SEED_PALETTES: Record<
  GardenSeedType,
  { foliagePrimary: string; foliageSecondary: string; blossom: string; glow: string }
> = {
  sage_sapling: {
    foliagePrimary: '#34D399',
    foliageSecondary: '#059669',
    blossom: '#A7F3D0',
    glow: 'rgba(52, 211, 153, 0.22)',
  },
  moon_lotus: {
    foliagePrimary: '#2DD4BF',
    foliageSecondary: '#0F766E',
    blossom: '#67E8F9',
    glow: 'rgba(103, 232, 249, 0.24)',
  },
  sun_fern: {
    foliagePrimary: '#65A30D',
    foliageSecondary: '#3F6212',
    blossom: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.22)',
  },
  starlight_orchid: {
    foliagePrimary: '#34D399',
    foliageSecondary: '#065F46',
    blossom: '#C4B5FD',
    glow: 'rgba(196, 181, 253, 0.24)',
  },
  cedar_ancient: {
    foliagePrimary: '#10B981',
    foliageSecondary: '#064E3B',
    blossom: '#FDE68A',
    glow: 'rgba(110, 231, 183, 0.26)',
  },
};

const ZONE_BACKDROPS: Record<GardenZoneId, { skyTop: string; skyBottom: string; hill: string; water: string }> = {
  dewdrop_clearing: {
    skyTop: '#0A1714',
    skyBottom: '#132A23',
    hill: '#0F221C',
    water: '#133C3B',
  },
  whispering_stream: {
    skyTop: '#08151B',
    skyBottom: '#102B33',
    hill: '#0D2326',
    water: '#164E63',
  },
  lantern_meadow: {
    skyTop: '#121321',
    skyBottom: '#1E2530',
    hill: '#13201E',
    water: '#1E3A4A',
  },
  canopy_sanctuary: {
    skyTop: '#091A12',
    skyBottom: '#163527',
    hill: '#0C2118',
    water: '#114B44',
  },
};

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VitalGardenScene: React.FC<VitalGardenSceneProps> = ({
  mode,
  isActive,
  isPaused = false,
  cameraActive,
  videoRef,
  signals,
  treeStage,
  treeStageLabel,
  seedType,
  zoneId,
  weatherId,
  unlockedFlowers,
  elapsedSeconds,
  guidedBreathingEnabled,
  reducedMotion,
  highContrast,
  onPauseSession,
  onResumeSession,
  onStopSession,
}) => {
  const [animTick, setAnimTick] = useState(0);
  const [compactPreview, setCompactPreview] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    if (reducedMotion || !isActive || isPaused) {
      return;
    }
    let mounted = true;
    const step = () => {
      if (!mounted) return;
      setAnimTick((Date.now() - startTimeRef.current) / 1000);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      mounted = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion, isActive, isPaused]);

  const palette = SEED_PALETTES[seedType] || SEED_PALETTES.sage_sapling;
  const backdrop = ZONE_BACKDROPS[zoneId] || ZONE_BACKDROPS.dewdrop_clearing;

  const isLiveRunning = signals.state === 'LIVE_RUNNING';

  // Breathing-driven canopy expansion:
  // Uses verified live SmartSpectra upperTrace or breathingRate when present, or demo simulation phase in demo mode.
  // Falls back cleanly to calm visual pacer when signal is acquiring, paused, or in camera-free mindfulness mode.
  const hasBreathSignal =
    isLiveRunning &&
    (signals.breathingPhaseValue.value !== null || signals.breathingRate.value !== null);

  let breathFactor = 0.5;
  if (!reducedMotion && isActive && !isPaused) {
    if (signals.breathingPhaseValue.value !== null && (mode === 'demo' || isLiveRunning)) {
      breathFactor = Math.max(0, Math.min(1, signals.breathingPhaseValue.value));
    } else if (hasBreathSignal && signals.breathingRate.value) {
      const hz = signals.breathingRate.value / 60;
      breathFactor = (Math.sin(animTick * 2 * Math.PI * hz) + 1) / 2;
    } else if (guidedBreathingEnabled || mode === 'mindfulness') {
      // Gentle 10-second 4s inhale / 6s exhale ambient visual pacer
      const cycle = (animTick % 10) / 10;
      breathFactor = cycle < 0.4 ? cycle / 0.4 : 1 - (cycle - 0.4) / 0.6;
    }
  }

  // Pulse-driven pond ripple phase (only animates at pulse cadence when genuine live or demo pulse exists)
  const hasPulseSignal =
    signals.pulseRate.value !== null &&
    (signals.pulseRate.status === 'live_verified' || signals.pulseRate.status === 'demo_simulated');
  const pulseBpm = hasPulseSignal && signals.pulseRate.value ? signals.pulseRate.value : 60;
  const rippleScale =
    !reducedMotion && isActive && hasPulseSignal
      ? 1 + 0.16 * ((Math.sin(animTick * 2 * Math.PI * (pulseBpm / 60)) + 1) / 2)
      : 1;

  const canopyScale = 1 + (breathFactor - 0.5) * (reducedMotion ? 0 : 0.08);
  const treeSwayDeg = !reducedMotion && isActive ? Math.sin(animTick * 0.7) * 1.4 : 0;

  // Guided breathing phase label (10s cycle: 4s inhale, 6s exhale)
  const breathCyclePos = animTick % 10;
  const pacerPhaseLabel =
    breathCyclePos < 4 ? 'Inhale gently (4s)' : 'Exhale softly (6s)';

  const WeatherIcon =
    weatherId === 'gentle_rain'
      ? CloudRain
      : weatherId === 'golden_sunbeams'
        ? Sun
        : weatherId === 'twilight_fireflies'
          ? Moon
          : CloudFog;

  return (
    <section
      aria-label="VitalGarden Living Environment"
      className={`relative rounded-2xl overflow-hidden border transition-colors ${
        highContrast
          ? 'bg-black border-emerald-400 text-white'
          : 'border-emerald-300/20 text-slate-100 shadow-2xl'
      } focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]`}
      style={{
        background: highContrast
          ? '#050807'
          : `linear-gradient(180deg, ${backdrop.skyTop} 0%, ${backdrop.skyBottom} 68%, ${backdrop.hill} 100%)`,
      }}
    >
      {/* Permanent Unmistakable Mode Banner for Demo / Mindfulness */}
      {mode === 'demo' && (
        <div
          role="status"
          className="w-full bg-amber-500 text-slate-950 px-4 py-2 text-xs font-extrabold tracking-wide flex flex-wrap items-center justify-center gap-2 text-center border-b border-amber-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
          <span>DEMO MODE — SIMULATED DATA — NOT LIVE PRESAGE MEASUREMENTS</span>
        </div>
      )}

      {mode === 'mindfulness' && (
        <div
          role="status"
          className="w-full bg-teal-500/20 text-teal-100 px-4 py-2 text-xs font-bold tracking-wide flex flex-wrap items-center justify-center gap-2 text-center border-b border-teal-400/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
        >
          <Wind className="w-4 h-4 shrink-0 text-teal-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
          <span>CAMERA-FREE MINDFULNESS STUDIO — NO CAMERA · NO BIOMETRIC TRACKING</span>
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/25 backdrop-blur-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
        <div className="flex flex-wrap items-center gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          <div className="flex items-center gap-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-wide border ${
                mode === 'demo'
                  ? 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                  : mode === 'mindfulness'
                    ? 'bg-teal-500/20 text-teal-200 border-teal-400/40'
                    : isPaused
                      ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                      : signals.state === 'LIVE_RUNNING'
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                        : signals.state === 'SIGNAL_QUALITY_INSUFFICIENT'
                          ? 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                          : 'bg-slate-800/80 text-slate-200 border-white/15'
              } focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]`}
            >
              {mode === 'demo'
                ? isPaused
                  ? 'DEMO PAUSED'
                  : 'DEMO SIMULATION'
                : mode === 'mindfulness'
                  ? isPaused
                    ? 'MINDFULNESS PAUSED'
                    : 'MINDFULNESS STUDIO'
                  : isPaused
                    ? 'PAUSED'
                    : signals.state.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            {cameraActive ? (
              <>
                <Camera className="w-3.5 h-3.5 text-emerald-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                <span>{isPaused ? 'Camera paused' : 'Camera active (in-memory only)'}</span>
              </>
            ) : (
              <>
                <CameraOff className="w-3.5 h-3.5 text-slate-400 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                <span>Camera off</span>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <WeatherIcon className="w-3.5 h-3.5 text-teal-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
            <span>Stage {treeStage}: {treeStageLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
          <div className="text-xs font-mono tabular-nums text-emerald-200 bg-black/35 px-2.5 py-1 rounded-lg border border-white/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            {formatDuration(elapsedSeconds)}
          </div>
          {isActive && (onPauseSession || onResumeSession) && (
            <button
              type="button"
              onClick={isPaused ? onResumeSession : onPauseSession}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 text-xs font-bold transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
            >
              {isPaused ? <Play className="w-3.5 h-3.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> : <Pause className="w-3.5 h-3.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          )}
          {isActive && onStopSession && (
            <button
              type="button"
              onClick={onStopSession}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm transition cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              <Square className="w-3.5 h-3.5 fill-current focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
              <span>Stop Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Botanical SVG World */}
      <div className="relative w-full aspect-[16/9] min-h-[320px] sm:min-h-[380px] flex items-center justify-center overflow-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
        <svg
          viewBox="0 0 960 540"
          className="w-full h-full select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
          role="img"
          aria-label={`VitalGarden Stage ${treeStage} ${treeStageLabel} interactive botanical canvas`}
        >
          <defs>
            <radialGradient id="vg-aura" cx="50%" cy="46%" r="48%">
              <stop offset="0%" stopColor={palette.glow} />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
            <linearGradient id="vg-pond-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={backdrop.water} stopOpacity="0.92" />
              <stop offset="100%" stopColor="#091D21" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id="vg-trunk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C4433" />
              <stop offset="100%" stopColor="#3B2A1E" />
            </linearGradient>
          </defs>

          {/* Soft ambient celestial halo */}
          <circle cx="480" cy="245" r={175 + breathFactor * 28} fill="url(#vg-aura)" />

          {/* Weather atmosphere */}
          {weatherId === 'golden_sunbeams' && (
            <g opacity="0.16">
              <polygon points="180,0 320,0 520,540 310,540" fill="#FDE68A" />
              <polygon points="480,0 600,0 800,540 620,540" fill="#FDE68A" />
            </g>
          )}

          {weatherId === 'gentle_rain' && !reducedMotion && (
            <g stroke="#93C5FD" strokeWidth="1.2" opacity="0.28">
              {[120, 210, 310, 420, 560, 670, 790, 860].map((rx, idx) => {
                const ry = ((animTick * 180 + idx * 75) % 460);
                return <line key={rx} x1={rx} y1={ry} x2={rx - 10} y2={ry + 24} />;
              })}
            </g>
          )}

          {weatherId === 'twilight_fireflies' && (
            <g>
              {[
                { cx: 190, cy: 210, p: 0.4 },
                { cx: 290, cy: 150, p: 1.3 },
                { cx: 680, cy: 175, p: 2.1 },
                { cx: 760, cy: 260, p: 0.9 },
                { cx: 360, cy: 320, p: 1.8 },
                { cx: 610, cy: 290, p: 2.6 },
              ].map((mote, i) => {
                const dy = reducedMotion ? 0 : Math.sin(animTick * 1.4 + mote.p) * 10;
                const op = 0.45 + 0.4 * Math.sin(animTick * 2 + mote.p);
                return (
                  <circle
                    key={i}
                    cx={mote.cx}
                    cy={mote.cy + dy}
                    r="3.2"
                    fill="#FDE68A"
                    opacity={Math.max(0.2, op)}
                  />
                );
              })}
            </g>
          )}

          {/* Background hills */}
          <path
            d="M0 390 Q240 330 480 375 T960 365 L960 540 L0 540 Z"
            fill={backdrop.hill}
            opacity="0.82"
          />
          <path
            d="M0 430 Q300 390 620 425 T960 415 L960 540 L0 540 Z"
            fill="#0D1F19"
          />

          {/* Reflective Pond / Stream */}
          <ellipse cx="670" cy="458" rx="185" ry="42" fill="url(#vg-pond-grad)" stroke="rgba(167,243,208,0.2)" strokeWidth="1.5" />
          <ellipse
            cx="670"
            cy="458"
            rx={62 * rippleScale}
            ry={14 * rippleScale}
            fill="none"
            stroke="#67E8F9"
            strokeOpacity={hasPulseSignal ? 0.52 : 0.2}
            strokeWidth="1.4"
          />
          <ellipse
            cx="670"
            cy="458"
            rx={110 * (1 + (rippleScale - 1) * 0.6)}
            ry={24 * (1 + (rippleScale - 1) * 0.6)}
            fill="none"
            stroke="#67E8F9"
            strokeOpacity={hasPulseSignal ? 0.25 : 0.1}
            strokeWidth="1"
          />

          {/* Central Living Botanical Tree (scales across all 5 growth stages) */}
          <g transform={`translate(450, 420) rotate(${treeSwayDeg})`}>
            {/* Roots */}
            <path
              d="M-42 6 Q-18 0 -14 -24 L14 -24 Q18 0 42 6 Z"
              fill="#3B2A1E"
            />
            {/* Trunk */}
            <path
              d={`M-${8 + treeStage * 2} 0 Q-${5 + treeStage} -90 -${4 + treeStage} -${120 + treeStage * 18} L${4 + treeStage} -${120 + treeStage * 18} Q${5 + treeStage} -90 ${8 + treeStage * 2} 0 Z`}
              fill="url(#vg-trunk)"
            />
            {/* Secondary limbs on stage >= 2 */}
            {treeStage >= 2 && (
              <>
                <path
                  d={`M-4 -${95 + treeStage * 8} Q-44 -${130 + treeStage * 10} -74 -${155 + treeStage * 10}`}
                  stroke="#4B3627"
                  strokeWidth={4 + treeStage}
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M4 -${100 + treeStage * 8} Q48 -${135 + treeStage * 10} 78 -${158 + treeStage * 10}`}
                  stroke="#4B3627"
                  strokeWidth={4 + treeStage}
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            )}

            {/* Canopy clusters driven by breathing expansion */}
            <g transform={`translate(0, -${145 + treeStage * 16}) scale(${canopyScale})`}>
              {/* Base foliage */}
              <circle
                cx="0"
                cy="0"
                r={42 + treeStage * 12}
                fill={palette.foliageSecondary}
                opacity="0.92"
              />
              {treeStage >= 2 && (
                <>
                  <circle cx={-56 - treeStage * 4} cy="16" r={30 + treeStage * 6} fill={palette.foliagePrimary} opacity="0.88" />
                  <circle cx={58 + treeStage * 4} cy="14" r={30 + treeStage * 6} fill={palette.foliagePrimary} opacity="0.88" />
                </>
              )}
              {treeStage >= 3 && (
                <>
                  <circle cx="-26" cy={-38 - treeStage * 3} r={34 + treeStage * 5} fill={palette.foliagePrimary} opacity="0.9" />
                  <circle cx="30" cy={-35 - treeStage * 3} r={32 + treeStage * 5} fill={palette.foliageSecondary} opacity="0.9" />
                </>
              )}
              {treeStage >= 4 && (
                <g>
                  {[
                    [-48, -10],
                    [44, -18],
                    [-12, -52],
                    [18, 12],
                    [-68, 22],
                    [68, 20],
                  ].map(([bx, by], idx) => (
                    <circle
                      key={idx}
                      cx={bx}
                      cy={by}
                      r={treeStage === 5 ? 6.5 : 5}
                      fill={palette.blossom}
                      opacity="0.95"
                    />
                  ))}
                </g>
              )}
            </g>
          </g>

          {/* Ground Flora (blooms gently with verified live breathing session or Mindfulness pacer) */}
          {[
            { x: 170, y: 446, c: '#A7F3D0' },
            { x: 245, y: 465, c: '#67E8F9' },
            { x: 315, y: 438, c: '#FDE68A' },
            { x: 540, y: 442, c: '#C4B5FD' },
            { x: 845, y: 444, c: '#6EE7B7' },
            { x: 110, y: 468, c: '#FCD34D' },
          ].map((fl, i) => {
            const visible = i < Math.max(1, unlockedFlowers.length);
            if (!visible) return null;
            const canBloomLive =
              mode === 'live' && isActive && !isPaused && hasBreathSignal;
            const canBloomCalm =
              (mode === 'mindfulness' || mode === 'demo') && isActive && !isPaused;
            const petalOpen =
              !reducedMotion && (canBloomLive || canBloomCalm)
                ? 0.92 + breathFactor * 0.34
                : 1;
            return (
              <g key={i} transform={`translate(${fl.x}, ${fl.y})`}>
                <path d="M0 0 Q-3 -14 -8 -20" stroke="#34D399" strokeWidth="2" fill="none" />
                <path d="M0 0 Q4 -12 9 -18" stroke="#10B981" strokeWidth="2" fill="none" />
                <g transform={`translate(-8, -21) scale(${petalOpen})`}>
                  <circle cx="0" cy="0" r="4" fill={fl.c} />
                  {(canBloomLive || canBloomCalm) && (
                    <circle cx="0" cy="0" r="6.5" fill={fl.c} opacity="0.22" />
                  )}
                </g>
                <g transform={`translate(9, -19) scale(${petalOpen})`}>
                  <circle cx="0" cy="0" r="3.5" fill={palette.blossom} />
                </g>
              </g>
            );
          })}
        </svg>

        {/* Top-Left Visible Live Camera Self-View & Framing Guide (never display: none so browser decoding never stalls) */}
        {mode === 'live' && videoRef && (
          <div
            id="vitalgarden-camera-preview"
            className={
              cameraActive
                ? `absolute top-3 left-3 z-20 rounded-xl overflow-hidden border bg-slate-950/90 backdrop-blur-md shadow-xl transition-all ${
                    signals.validation?.code === 0
                      ? 'border-emerald-400/60'
                      : signals.validation && signals.validation.code !== 10
                        ? 'border-amber-400/70'
                        : 'border-sky-400/45'
                  } ${compactPreview ? 'w-24' : 'w-44 sm:w-52'}`
                : 'absolute top-0 left-0 w-px h-px opacity-0 pointer-events-none overflow-hidden'
            }
          >
            <div className="relative aspect-[4/3] w-full bg-black focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                aria-label="Live SmartSpectra camera alignment preview"
                className="w-full h-full object-cover -scale-x-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
              />
              {cameraActive && !compactPreview && (
                <>
                  {/* Subtle face + upper chest alignment guide */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-dashed border-emerald-300/75 shadow-[0_0_0_9999px_rgba(0,0,0,0.16)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                    <div className="mt-1 w-28 sm:w-32 h-7 rounded-t-2xl border-t border-x border-dashed border-teal-300/65 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                  </div>
                  <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-medium text-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                    <span className="truncate focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                      {signals.validation?.code === 0
                        ? 'Framing OK'
                        : signals.validation?.label || 'Center face & chest'}
                    </span>
                    <span className="font-mono text-emerald-300 shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                      {signals.diagnostics?.fps.captureFps ? `${signals.diagnostics.fps.captureFps}fps` : 'LIVE'}
                    </span>
                  </div>
                </>
              )}
              {cameraActive && (
                <button
                  type="button"
                  onClick={() => setCompactPreview((v) => !v)}
                  title={compactPreview ? 'Expand camera alignment guide' : 'Compact preview'}
                  aria-label={compactPreview ? 'Expand camera alignment guide' : 'Compact camera preview'}
                  aria-expanded={!compactPreview}
                  aria-controls="vitalgarden-camera-preview"
                  className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/65 hover:bg-black/85 text-slate-200 border border-white/15 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
                >
                  {compactPreview ? <Maximize2 className="w-3 h-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" /> : <Minimize2 className="w-3 h-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom-Left Guided Breathing Visual Pacer Overlay */}
        {guidedBreathingEnabled && (
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 bg-black/55 backdrop-blur-md border border-emerald-300/20 rounded-xl px-3.5 py-2.5 flex items-center gap-3 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
            <div
              className="w-7 h-7 rounded-full border-2 border-emerald-300/70 flex items-center justify-center transition-transform duration-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]"
              style={{
                transform: reducedMotion ? 'scale(1)' : `scale(${0.75 + breathFactor * 0.4})`,
                backgroundColor: 'rgba(52, 211, 153, 0.2)',
              }}
            >
              <Wind className="w-3.5 h-3.5 text-emerald-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-emerald-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                Optional 4–6 Breathing Guide
              </div>
              <div className="text-[11px] text-slate-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                {isActive ? pacerPhaseLabel : 'Available during session'}
              </div>
            </div>
          </div>
        )}

        {/* Bottom-Right Signal Context Hint & Actionable Framing Guidance */}
        {mode === 'live' && signals.validation && signals.validation.code !== 0 && (() => {
          const coaching = getValidationCoaching(signals.validation);
          return (
            <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 max-w-xs sm:max-w-sm bg-slate-950/90 backdrop-blur-md border border-amber-400/45 rounded-xl px-3.5 py-2.5 text-xs shadow-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
              <div className="font-semibold text-amber-200 flex items-center justify-between gap-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                <span className="flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]" />
                  <span>{coaching?.title || signals.validation.label}</span>
                </span>
                <span className="font-mono text-[10px] text-amber-300/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                  code {signals.validation.code}
                </span>
              </div>
              <p className="text-slate-200 mt-1 text-[11px] leading-snug focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                {coaching?.summary || signals.validation.hint}
              </p>
              {coaching?.actions?.[0] && (
                <p className="text-emerald-200/90 mt-1 text-[10px] leading-snug focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#12211C]">
                  Tip: {coaching.actions[0]}
                </p>
              )}
            </div>
          );
        })()}
      </div>
    </section>
  );
};
