import React, { useState } from 'react';
import {
  AppliedActionRecord,
  BuildingId,
  CollectiveTownState,
  TownBuildingState,
  TownIndicators,
  ZenActionId,
} from '../engine/types';

export interface ZenTownDioramaProps {
  town: CollectiveTownState;
  activeIndicators: TownIndicators;
  highlightedBuilding?: BuildingId | null;
  onSelectBuilding?: (building: TownBuildingState) => void;
  onTriggerAction?: (actionId: ZenActionId, buildingId: BuildingId) => void;
  actionDisabled?: boolean;
  shiftCompleted?: boolean;
  onViewOutcome?: () => void;
  onGoToPlayToday?: () => void;
  touchedBuildings?: BuildingId[];
  lastAction?: AppliedActionRecord | null;
  compact?: boolean;
  isLiveShiftPreview?: boolean;
  getActionBlockReason?: (actionId: ZenActionId) => string | null;
}

const BUILDING_POSITIONS: Record<
  BuildingId,
  { x: number; y: number; roofColor: string; wallColor: string; accent: string }
> = {
  bakery: { x: 165, y: 155, roofColor: '#E07A5F', wallColor: '#FFF7ED', accent: '#B45309' },
  market: { x: 325, y: 115, roofColor: '#D97706', wallColor: '#FEFCE8', accent: '#047857' },
  garden: { x: 475, y: 165, roofColor: '#10B981', wallColor: '#ECFDF5', accent: '#065F46' },
  workshop: { x: 480, y: 270, roofColor: '#0284C7', wallColor: '#F0F9FF', accent: '#0369A1' },
  treasury: { x: 155, y: 275, roofColor: '#475569', wallColor: '#F8FAFC', accent: '#B45309' },
  lab: { x: 325, y: 315, roofColor: '#0D9488', wallColor: '#F0FDFA', accent: '#0F766E' },
  plaza: { x: 320, y: 215, roofColor: '#F59E0B', wallColor: '#FFFBEB', accent: '#92400E' },
};

export const ZenTownDiorama: React.FC<ZenTownDioramaProps> = ({
  town,
  activeIndicators,
  highlightedBuilding,
  onSelectBuilding,
  onTriggerAction,
  actionDisabled = false,
  shiftCompleted = false,
  onViewOutcome,
  onGoToPlayToday,
  touchedBuildings = [],
  lastAction = null,
  compact = false,
  isLiveShiftPreview = false,
  getActionBlockReason,
}) => {
  const [selectedId, setSelectedId] = useState<BuildingId>('plaza');
  const activeId = highlightedBuilding ?? selectedId;
  const selectedBuilding = town.buildings.find((b) => b.id === activeId) ?? town.buildings[0];
  const touchedSet = new Set(touchedBuildings);
  const selectedNextLevelXp = selectedBuilding.level * 100;
  const selectedXpPct =
    selectedBuilding.level >= 4
      ? 100
      : Math.min(100, Math.round((selectedBuilding.xp / Math.max(1, selectedNextLevelXp)) * 100));
  const selectedXpStatus =
    selectedBuilding.level >= 4
      ? `${selectedBuilding.xp} XP (Max Level)`
      : `${selectedBuilding.xp}/${selectedNextLevelXp} XP to Lv.${selectedBuilding.level + 1}`;
  const isSelectedTouched = touchedSet.has(selectedBuilding.id);
  const selectedActionBlockReason = shiftCompleted
    ? 'Shift Completed Today'
    : (getActionBlockReason?.(selectedBuilding.bonusAction) ?? null);
  const isBuildingTriggerDisabled =
    shiftCompleted || actionDisabled || Boolean(selectedActionBlockReason);

  const showBakerySteam = activeIndicators.supplies >= 45;
  const showSolarGleam = activeIndicators.innovation >= 50;
  const lushCanopy = activeIndicators.sustainability >= 55;
  const festivalLanterns =
    activeIndicators.happiness >= 58 ||
    town.season === 'Golden Harvest' ||
    town.season === 'Lantern Solstice';

  const handleBuildingClick = (building: TownBuildingState) => {
    setSelectedId(building.id);
    onSelectBuilding?.(building);
  };

  return (
    <div
      className={`rounded-2xl border border-amber-200/80 bg-gradient-to-b from-sky-100 via-amber-50/70 to-emerald-50/80 shadow-xs ${
        compact ? 'p-3' : 'p-3 sm:p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-1.5 font-medium">
          <span className="font-semibold text-slate-900">{town.townName}</span>
          <span aria-hidden="true">·</span>
          <span>Level {town.townLevel}</span>
          <span aria-hidden="true">·</span>
          <span>{town.season}</span>
          {isLiveShiftPreview && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700">Live shift response</span>
            </>
          )}
        </div>
        <div className="text-slate-600 tabular-nums">
          {town.dailyParticipants} neighbor{town.dailyParticipants === 1 ? '' : 's'} joined today
        </div>
      </div>

      {/* Interactive Isometric SVG Miniature Village */}
      <div className="relative overflow-hidden rounded-xl border border-amber-200/60 bg-gradient-to-b from-[#DBEAFE] via-[#FEF3C7] to-[#D1FAE5]">
        <svg
          viewBox="0 0 640 390"
          role="img"
          aria-label="Interactive isometric miniature map of Zen Town"
          className={`w-full h-auto block select-none ${compact ? '' : 'max-h-[430px]'}`}
        >
          <defs>
            <radialGradient id="ztSunriseGlow" cx="78%" cy="18%" r="48%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#FDBA74" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ztIslandBase" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#A7F3D0" />
            </linearGradient>
            <linearGradient id="ztPath" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#FCD34D" />
            </linearGradient>
          </defs>

          {/* Morning Sky & Rising Sun */}
          <rect x="0" y="0" width="640" height="390" fill="url(#ztSunriseGlow)" />
          <circle cx="510" cy="64" r="36" fill="#FBBF24" opacity="0.9" />
          <circle cx="510" cy="64" r="50" fill="#FDE68A" opacity="0.35" />

          {/* Soft Drifting Morning Clouds */}
          <g opacity="0.82" className="motion-safe:animate-[pulse_6s_ease-in-out_infinite]">
            <ellipse cx="110" cy="52" rx="34" ry="13" fill="#FFFFFF" />
            <ellipse cx="132" cy="46" rx="22" ry="12" fill="#FFFFFF" />
            <ellipse cx="320" cy="42" rx="28" ry="10" fill="#FFFFFF" />
            <ellipse cx="338" cy="37" rx="18" ry="9" fill="#FFFFFF" />
          </g>

          {/* Distant Rolling Hills */}
          <path
            d="M0 165 Q160 110 340 155 T640 140 L640 390 L0 390 Z"
            fill="#BBF7D0"
            opacity="0.6"
          />

          {/* Isometric Town Platform */}
          <polygon
            points="320,76 592,212 320,352 48,212"
            fill="url(#ztIslandBase)"
            stroke="#6EE7B7"
            strokeWidth="3"
          />
          {/* Platform Earth Rim */}
          <polygon points="48,212 320,352 320,374 48,234" fill="#B45309" opacity="0.72" />
          <polygon points="320,352 592,212 592,234 320,374" fill="#92400E" opacity="0.82" />

          {/* Cobblestone Village Crossroads */}
          <polygon points="155,155 485,275 468,287 138,167" fill="url(#ztPath)" opacity="0.88" />
          <polygon points="150,275 480,158 494,169 164,286" fill="url(#ztPath)" opacity="0.88" />

          {/* Town Pond */}
          <ellipse cx="520" cy="215" rx="32" ry="16" fill="#7DD3FC" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="514" cy="213" r="3" fill="#FFFFFF" opacity="0.7" />

          {/* Lush Trees (scale visually with Sustainability indicator) */}
          {[
            { cx: 105, cy: 205 },
            { cx: 235, cy: 118 },
            { cx: 412, cy: 118 },
            { cx: 245, cy: 300 },
            { cx: 410, cy: 315 },
          ].map((tree, idx) => (
            <g key={idx} transform={`translate(${tree.cx}, ${tree.cy})`}>
              <rect x="-3" y="4" width="6" height="12" rx="2" fill="#78350F" />
              <circle
                cx="0"
                cy="-2"
                r={lushCanopy ? 15 : 11}
                fill={idx % 2 === 0 ? '#16A34A' : '#22C55E'}
              />
              {lushCanopy && <circle cx="-4" cy="-6" r="5" fill="#FDE047" opacity="0.75" />}
            </g>
          ))}

          {/* Festival Lantern Strings (appear as Happiness / Season advances) */}
          {festivalLanterns && (
            <g>
              <path
                d="M175 162 Q320 198 468 172"
                fill="none"
                stroke="#92400E"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
              {[225, 275, 325, 375, 425].map((lx, i) => (
                <circle
                  key={lx}
                  cx={lx}
                  cy={178 + (i === 2 ? 7 : i === 1 || i === 3 ? 4 : 0)}
                  r="4.5"
                  fill={i % 2 === 0 ? '#F59E0B' : '#EF4444'}
                  stroke="#FFFBEB"
                  strokeWidth="1"
                />
              ))}
            </g>
          )}

          {/* 7 Interactive Miniature Buildings */}
          {town.buildings.map((b) => {
            const pos = BUILDING_POSITIONS[b.id];
            const isSelected = b.id === activeId;
            const isWorked = touchedSet.has(b.id);
            const isLatestTarget = lastAction?.targetBuilding === b.id;
            const scaleBoost = 1 + (b.level - 1) * 0.05;
            const lastFeedbackText = isLatestTarget
              ? lastAction.synergyBonusApplied
                ? `${lastAction.actionId} SYNERGY!`
                : `${lastAction.actionId} +25 XP`
              : null;
            return (
              <g
                key={b.id}
                transform={`translate(${pos.x}, ${pos.y}) scale(${scaleBoost})`}
                role="button"
                tabIndex={0}
                aria-label={`${b.name}, level ${b.level}, ${b.condition}. Select building.`}
                aria-pressed={isSelected}
                onClick={() => handleBuildingClick(b)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    handleBuildingClick(b);
                  }
                }}
                className="cursor-pointer transition-transform duration-200 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"
              >
                {/* Worked Today Subtle Emerald Ring */}
                {isWorked && !isSelected && (
                  <ellipse
                    cx="0"
                    cy="24"
                    rx="37"
                    ry="16"
                    fill="#10B981"
                    opacity="0.16"
                    stroke="#059669"
                    strokeWidth="1.5"
                  />
                )}

                {/* Selection / Active Action Halo */}
                {isSelected && (
                  <ellipse
                    cx="0"
                    cy="24"
                    rx="40"
                    ry="18"
                    fill={isLatestTarget ? '#34D399' : '#FBBF24'}
                    opacity="0.35"
                    stroke={isLatestTarget ? '#059669' : '#D97706'}
                    strokeWidth="2.2"
                  />
                )}

                {/* Building Shadow */}
                <ellipse cx="0" cy="24" rx="31" ry="12" fill="#064E3B" opacity="0.18" />

                {/* Left & Right Isometric Walls */}
                <polygon
                  points="-26,-4 0,10 0,28 -26,14"
                  fill={pos.wallColor}
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                <polygon
                  points="0,10 26,-4 26,14 0,28"
                  fill="#E2E8F0"
                  stroke="#334155"
                  strokeWidth="1.5"
                />

                {/* Pitched Roof */}
                <polygon
                  points="-30,-4 0,-26 30,-4 0,12"
                  fill={pos.roofColor}
                  stroke="#1E293B"
                  strokeWidth="1.5"
                />

                {/* Level 2+ Architectural Awning & Pennant Trim */}
                {b.level >= 2 && (
                  <g>
                    <line
                      x1="-25"
                      y1="-1"
                      x2="-2"
                      y2="11"
                      stroke="#FDE047"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <line x1="16" y1="-16" x2="16" y2="-31" stroke="#334155" strokeWidth="1.5" />
                    <polygon points="16,-31 27,-27 16,-23" fill="#F59E0B" />
                  </g>
                )}

                {/* Level 3+ Warm Side Window & Rooftop Star */}
                {b.level >= 3 && (
                  <g>
                    <rect
                      x="14"
                      y="2"
                      width="6"
                      height="7"
                      rx="1"
                      fill="#FDE047"
                      stroke="#475569"
                      strokeWidth="0.8"
                    />
                    <circle cx="0" cy="-29" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
                  </g>
                )}

                {/* Warm Door & Glowing Windows */}
                <rect
                  x="-15"
                  y="4"
                  width="7"
                  height="9"
                  rx="1.5"
                  fill="#FDE047"
                  stroke="#475569"
                  strokeWidth="1"
                />
                <rect
                  x="8"
                  y="4"
                  width="8"
                  height="14"
                  rx="2"
                  fill={pos.accent}
                  stroke="#1E293B"
                  strokeWidth="1"
                />

                {/* Special Building Visual Evolution Details */}
                {b.id === 'bakery' && showBakerySteam && (
                  <g opacity="0.85">
                    <rect x="-16" y="-27" width="6" height="12" fill="#9A3412" />
                    <circle cx="-13" cy="-35" r="4" fill="#FFFFFF" />
                    <circle cx="-10" cy="-43" r="5.5" fill="#FFFFFF" opacity="0.7" />
                  </g>
                )}

                {b.id === 'workshop' && showSolarGleam && (
                  <polygon
                    points="-12,-14 8,-14 14,-5 -6,-5"
                    fill="#38BDF8"
                    stroke="#0F172A"
                    strokeWidth="1"
                  />
                )}

                {b.id === 'plaza' && (
                  <circle cx="0" cy="-28" r="5" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
                )}

                {/* Floating Action Feedback Chip on the Building Just Worked */}
                {lastFeedbackText && (
                  <g transform="translate(0, -40)">
                    <rect
                      x="-44"
                      y="-13"
                      width="88"
                      height="17"
                      rx="6"
                      fill="#065F46"
                      stroke="#A7F3D0"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="-1.5"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      {lastFeedbackText}
                    </text>
                  </g>
                )}

                {/* Crisp Building Name Label */}
                <rect
                  x="-42"
                  y="30"
                  width="84"
                  height="16"
                  rx="4"
                  fill={isSelected ? '#1E293B' : '#FFFFFF'}
                  fillOpacity={isSelected ? '0.94' : '0.9'}
                />
                <text
                  x="0"
                  y="41"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill={isSelected ? '#FFFFFF' : '#1E293B'}
                >
                  {b.name} · Lv.{b.level}
                </text>
              </g>
            );
          })}

          {/* Cheerful Neighbor Characters Along Roads */}
          <g transform="translate(245, 200)">
            <circle cx="0" cy="-8" r="5" fill="#F97316" />
            <rect x="-4" y="-2" width="8" height="9" rx="3" fill="#0EA5E9" />
          </g>
          <g transform="translate(390, 222)">
            <circle cx="0" cy="-8" r="5" fill="#EA580C" />
            <rect x="-4" y="-2" width="8" height="9" rx="3" fill="#10B981" />
          </g>
        </svg>
      </div>

      {/* Selected Building Inspector Strip */}
      <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-white/95 border border-slate-200/80 px-3.5 py-2.5 text-xs">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold text-slate-900">
            <span>
              {selectedBuilding.name} — Level {selectedBuilding.level}
            </span>
            <span className="text-slate-500 font-normal">({selectedBuilding.condition})</span>
            {isSelectedTouched && (
              <span className="text-emerald-700 font-semibold">
                {shiftCompleted ? '· Improved today (+25 XP)' : '· Worked today (+25 XP on finish)'}
              </span>
            )}
          </div>
          <div className="text-slate-600 mt-0.5">
            Steward: {selectedBuilding.stewardName} · {selectedBuilding.roleLabel}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-slate-600 tabular-nums">
            <div className="w-24 h-1.5 rounded-full bg-slate-200 overflow-hidden shrink-0">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${selectedXpPct}%` }}
              />
            </div>
            <span>
              <strong className="text-slate-800">{selectedXpStatus}</strong> · Bonus:{' '}
              <strong className="text-amber-800">{selectedBuilding.bonusAction}</strong>
            </span>
          </div>
        </div>
        {onTriggerAction && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isBuildingTriggerDisabled}
              aria-disabled={isBuildingTriggerDisabled}
              onClick={() => onTriggerAction(selectedBuilding.bonusAction, selectedBuilding.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                isBuildingTriggerDisabled
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              {shiftCompleted
                ? 'Shift Completed Today'
                : selectedActionBlockReason
                  ? `Run ${selectedBuilding.bonusAction} (${selectedActionBlockReason})`
                  : `Run ${selectedBuilding.bonusAction} Here`}
            </button>
            {shiftCompleted && onViewOutcome && (
              <button
                type="button"
                onClick={onViewOutcome}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold transition-colors whitespace-nowrap"
              >
                View Today’s Outcome
              </button>
            )}
            {!shiftCompleted && onGoToPlayToday && (
              <button
                type="button"
                onClick={onGoToPlayToday}
                className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold transition-colors whitespace-nowrap"
              >
                All 6 Actions
              </button>
            )}
          </div>
        )}
      </div>

      {/* Interactive 7-Building Town Directory */}
      {!compact && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {town.buildings.map((b) => {
            const isSelected = b.id === activeId;
            const isTouched = touchedSet.has(b.id);
            const nextThreshold = b.level * 100;
            const xpPct =
              b.level >= 4
                ? 100
                : Math.min(100, Math.round((b.xp / Math.max(1, nextThreshold)) * 100));
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleBuildingClick(b)}
                aria-pressed={isSelected}
                className={`min-h-[44px] text-left rounded-xl border px-3 py-2 text-xs transition ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/90 shadow-xs'
                    : 'border-slate-200/90 bg-white/90 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 font-semibold text-slate-900">
                  <span className="truncate">{b.name}</span>
                  <span className="tabular-nums text-[11px] text-slate-700 shrink-0">
                    Lv.{b.level} · {b.level >= 4 ? `${b.xp} XP` : `${b.xp}/${nextThreshold}`}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600 truncate">{b.roleLabel}</div>
                <div className="mt-1.5 h-1 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isTouched ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-amber-800">{b.bonusAction}</span>
                  <span className={isTouched ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
                    {isTouched ? (shiftCompleted ? '+25 XP today' : 'Boosted today') : b.condition}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

