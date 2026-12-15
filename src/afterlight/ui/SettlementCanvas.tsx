import React, { useState } from 'react';
import {
  Droplets,
  Flame,
  Hammer,
  HeartPulse,
  Pickaxe,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Trees,
  Wheat,
  Wrench,
} from 'lucide-react';
import settlementDawnArt from '../../assets/images/afterlight_settlement_dawn_1797227477127.jpg';
import { BUILDINGS, RESOURCE_NODES } from '../engine/gameData';
import { AfterlightState, BuildingId, RawResourceKey } from '../engine/types';

interface FloatingBurst {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface SettlementCanvasProps {
  state: AfterlightState;
  onGatherNode: (nodeId: string) => void;
  onSelectBuilding: (buildingId: BuildingId) => void;
  selectedBuilding: BuildingId;
}

function getSkyGradient(weather: AfterlightState['weather']): string {
  switch (weather) {
    case 'Ash Squall':
      return 'from-[#2A2622] via-[#3A3532] to-[#1D2421]';
    case 'Early Frost':
      return 'from-[#1B2B38] via-[#2C4252] to-[#172320]';
    case 'Heatwave':
      return 'from-[#5A341B] via-[#8A5423] to-[#282B1E]';
    case 'Clear Horizon':
      return 'from-[#183C47] via-[#2F6A62] to-[#23382B]';
    default:
      return 'from-[#1A2D2F] via-[#385346] to-[#233227]';
  }
}

function getResourceIcon(resource: RawResourceKey) {
  switch (resource) {
    case 'food':
      return <Wheat className="w-4 h-4 text-amber-300" />;
    case 'water':
      return <Droplets className="w-4 h-4 text-sky-300" />;
    case 'wood':
      return <Trees className="w-4 h-4 text-emerald-300" />;
    case 'stone':
      return <Pickaxe className="w-4 h-4 text-stone-300" />;
    case 'metal':
      return <Wrench className="w-4 h-4 text-orange-300" />;
  }
}

function getBuildingIcon(id: BuildingId, level: number) {
  const cls = level > 0 ? 'w-4 h-4 text-amber-200' : 'w-3.5 h-3.5 text-stone-400';
  switch (id) {
    case 'shelter':
      return <Shield className={cls} />;
    case 'waterFilter':
      return <Droplets className={cls} />;
    case 'greenhouse':
      return <Sprout className={cls} />;
    case 'timberMill':
      return <Hammer className={cls} />;
    case 'forge':
      return <Flame className={cls} />;
    case 'clinic':
      return <HeartPulse className={cls} />;
    case 'beacon':
      return level >= 3 ? (
        <Sun className="w-5 h-5 text-amber-300" />
      ) : (
        <Sparkles className={cls} />
      );
  }
}

export const SettlementCanvas: React.FC<SettlementCanvasProps> = ({
  state,
  onGatherNode,
  onSelectBuilding,
  selectedBuilding,
}) => {
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);
  const [imgError, setImgError] = useState(false);

  const handleNodeClick = (nodeId: string, mapX: number, mapY: number, label: string) => {
    if (state.actionPoints < 1 || state.phase !== 'PLAYING') return;
    onGatherNode(nodeId);
    const id = `${Date.now()}-${Math.random()}`;
    setBursts((prev) => [...prev.slice(-4), { id, x: mapX, y: mapY, label }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
  };

  const wildflowerCount = Math.min(14, Math.floor((state.hope + state.era * 12) / 10));
  const beaconLit = state.buildings.beacon >= 3;
  const beaconStage = state.buildings.beacon;

  return (
    <div
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-b ${getSkyGradient(
        state.weather
      )} select-none`}
      aria-label="Afterlight Valley Settlement Map"
    >
      {/* Atmospheric Dawn Art Backdrop Layer */}
      {!imgError && (
        <img
          src={settlementDawnArt}
          alt="Overgrown valley settlement with river and timber shelters"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-luminosity pointer-events-none"
        />
      )}

      {/* Living Vector Settlement Terrain */}
      <svg
        viewBox="0 0 800 450"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="beaconGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="riverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Sun / Horizon */}
        <circle
          cx="400"
          cy="110"
          r={state.era === 3 ? 64 : 46}
          fill="#F59E0B"
          opacity={state.weather === 'Ash Squall' ? 0.16 : 0.28}
        />

        {/* Distant Mountains */}
        <path
          d="M0 220 L135 125 L265 185 L410 108 L555 180 L690 122 L800 205 L800 450 L0 450 Z"
          fill="#1B2A24"
          opacity="0.72"
        />

        {/* Era 2+ Distant Wind Turbines */}
        {state.era >= 2 && (
          <g stroke="#B8D8C8" strokeWidth="2.5" opacity="0.75">
            <line x1="120" y1="158" x2="120" y2="122" />
            <circle cx="120" cy="122" r="2.5" fill="#FDE68A" />
            <path d="M120 122 L109 109 M120 122 L134 119 M120 122 L118 138" />

            <line x1="680" y1="155" x2="680" y2="119" />
            <circle cx="680" cy="119" r="2.5" fill="#FDE68A" />
            <path d="M680 119 L669 106 M680 119 L694 116 M680 119 L678 135" />
          </g>
        )}

        {/* Rolling Green Terraces */}
        <path
          d="M0 260 Q 210 215 415 248 T 800 232 L 800 450 L 0 450 Z"
          fill="#22382B"
        />
        <path
          d="M0 320 Q 240 280 490 315 T 800 302 L 800 450 L 0 450 Z"
          fill="#2B4635"
        />

        {/* Winding Snowmelt River */}
        <path
          d="M360 190 C 315 245, 390 295, 325 355 C 295 385, 255 418, 225 450 L 295 450 C 325 410, 365 372, 385 335 C 425 268, 370 235, 395 190 Z"
          fill="url(#riverGrad)"
        />

        {/* Beacon Glow & Tower Silhouette */}
        {beaconStage > 0 && (
          <g>
            {beaconLit && <circle cx="400" cy="96" r="105" fill="url(#beaconGlow)" />}
            <rect
              x="386"
              y={beaconStage >= 2 ? 78 : 96}
              width="28"
              height={beaconStage >= 2 ? 62 : 44}
              rx="4"
              fill={beaconStage >= 2 ? '#B45309' : '#78716C'}
              stroke="#FDE68A"
              strokeWidth={beaconLit ? '2' : '1'}
            />
            {beaconLit && (
              <polygon points="400,48 416,78 384,78" fill="#FEF3C7" opacity="0.95" />
            )}
          </g>
        )}

        {/* Wildflowers growing with Hope */}
        {Array.from({ length: wildflowerCount }).map((_, idx) => {
          const fx = 65 + ((idx * 53) % 670);
          const fy = 295 + ((idx * 37) % 125);
          return (
            <circle
              key={idx}
              cx={fx}
              cy={fy}
              r="3"
              fill={idx % 2 === 0 ? '#FBBF24' : '#6EE7B7'}
              opacity="0.75"
            />
          );
        })}

        {/* Central Settlement Hearth Ember */}
        <circle cx="458" cy="272" r="16" fill="#F97316" opacity="0.24" />
        <circle cx="458" cy="272" r="5" fill="#FDBA74" />
      </svg>

      {/* Top Subtle Map Legend Bar */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs border border-white/10 text-[11px] font-medium text-stone-100">
          Era {state.era} Settlement · {state.weather}
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs border border-white/10 text-[11px] font-mono tabular-nums text-amber-200">
          Actions Left: {state.actionPoints}/{state.maxActionPoints}
        </div>
      </div>

      {/* Interactive Resource Nodes */}
      {RESOURCE_NODES.map((node) => {
        const disabled = state.actionPoints < node.energyCost || state.phase !== 'PLAYING';
        return (
          <button
            key={node.id}
            type="button"
            disabled={disabled}
            onClick={() => handleNodeClick(node.id, node.mapX, node.mapY, `+${node.baseYield} ${node.resource}`)}
            style={{ left: `${node.mapX}%`, top: `${node.mapY}%` }}
            title={`${node.name}: Gather ${node.resource}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-xl border transition-transform duration-150 flex items-center gap-1.5 shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
              disabled
                ? 'bg-[#17211C]/75 border-white/10 text-stone-400 cursor-not-allowed'
                : 'bg-[#182620]/90 hover:bg-[#23372E] active:scale-95 border-emerald-400/35 text-stone-100 cursor-pointer'
            }`}
          >
            {getResourceIcon(node.resource)}
            <span className="text-[11px] font-semibold whitespace-nowrap hidden sm:inline">
              {node.name}
            </span>
          </button>
        );
      })}

      {/* Interactive Settlement Buildings */}
      {(Object.keys(BUILDINGS) as BuildingId[]).map((buildingId) => {
        const b = BUILDINGS[buildingId];
        const level = state.buildings[buildingId] ?? 0;
        const isSelected = selectedBuilding === buildingId;
        return (
          <button
            key={buildingId}
            type="button"
            onClick={() => onSelectBuilding(buildingId)}
            style={{ left: `${b.mapX}%`, top: `${b.mapY}%` }}
            title={`${b.name} (Level ${level}/${b.maxLevel})`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] px-2 py-1 rounded-xl border transition-all duration-150 flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isSelected
                ? 'bg-amber-950/90 border-amber-400 text-amber-100 scale-105 shadow-lg'
                : level > 0
                  ? 'bg-[#1D2D24]/90 hover:bg-[#283E32] border-amber-300/35 text-stone-100'
                  : 'bg-[#141C18]/80 hover:bg-[#1E2A24] border-white/15 border-dashed text-stone-300'
            }`}
          >
            {getBuildingIcon(buildingId, level)}
            <span className="text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap">
              {level > 0 ? `L${level}` : '+'}
            </span>
          </button>
        );
      })}

      {/* Floating Gather Feedback */}
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: `${burst.x}%`, top: `${Math.max(10, burst.y - 8)}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none px-2 py-0.5 rounded bg-emerald-500/95 text-slate-950 text-xs font-bold font-mono tabular-nums shadow animate-bounce"
        >
          {burst.label}
        </div>
      ))}
    </div>
  );
};
