import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Droplets,
  Flame,
  Hammer,
  HeartPulse,
  HelpCircle,
  Pause,
  Pickaxe,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Trees,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Wrench,
} from 'lucide-react';
import settlementDawnArt from '../../assets/images/afterlight_settlement_dawn_1797227477127.jpg';
import survivorPortraitArt from '../../assets/images/afterlight_survivor_portrait_1797227478747.jpg';
import crisisStormArt from '../../assets/images/afterlight_crisis_storm_1797227477487.jpg';
import beaconVictoryArt from '../../assets/images/afterlight_beacon_victory_1797227477315.jpg';
import { afterlightAudio } from '../audio/soundEngine';
import {
  BUILDING_ORDER,
  BUILDINGS,
  CRAFT_RECIPES,
  DIFFICULTY_SETTINGS,
  RESOURCE_NODES,
  TECHNOLOGIES,
} from '../engine/gameData';
import {
  advanceDay,
  assignWorkerRole,
  canBuildOrUpgrade,
  canChooseCrisisOption,
  canCraftRecipe,
  canUnlockTech,
  clearAfterlightState,
  constructOrUpgradeBuilding,
  craftItem,
  createInitialState,
  gatherFromNode,
  getCurrentObjective,
  getDailyProjection,
  loadAfterlightState,
  resolveCrisisChoice,
  saveAfterlightState,
  scoutExpedition,
  unlockTechnology,
  useHerbalMedicine,
} from '../engine/gameEngine';
import {
  AfterlightDifficulty,
  AfterlightState,
  BuildingId,
  ResourceInventory,
  WorkerRole,
} from '../engine/types';
import { AfterlightHorizonModal } from './AfterlightHorizonModal';
import { SettlementCanvas } from './SettlementCanvas';

type MobileTab = 'camp' | 'craft' | 'build' | 'tech';

export interface AfterlightGameProps {
  standalone?: boolean;
}

const TUTORIAL_STEPS = [
  {
    title: '01. Gather Core Supplies',
    body: 'Tap any resource node on the valley map (Orchard, Spring, Grove, Quarry, Ruins) or the gather buttons below to collect supplies.',
  },
  {
    title: '02. Craft Converted Goods',
    body: 'Open Craft to convert raw water and timber into Purified Water and Charcoal, raising camp Health and fuel.',
  },
  {
    title: '03. Construct Settlement Buildings',
    body: 'Open Build and construct a Shelter Quarter, Waterworks, or Greenhouse to automate daily survival production.',
  },
  {
    title: '04. End Day & Research Tech',
    body: 'Tap Advance Day to tick production, weather, and crises. Unlock technologies toward Era III and ignite the Great Solar Beacon.',
  },
];

function formatCostList(cost?: Partial<ResourceInventory>): string {
  if (!cost) return 'None';
  const labels: Record<keyof ResourceInventory, string> = {
    food: 'Food',
    water: 'Water',
    wood: 'Wood',
    stone: 'Stone',
    metal: 'Metal',
    purifiedWater: 'Purified Water',
    charcoal: 'Charcoal',
    tools: 'Tools',
    medicine: 'Medicine',
    solarGlass: 'Solar Glass',
  };
  return (Object.keys(cost) as Array<keyof ResourceInventory>)
    .filter((k) => (cost[k] ?? 0) > 0)
    .map((k) => `${cost[k]} ${labels[k]}`)
    .join(' · ');
}

function getHealthLabel(health: number): string {
  if (health >= 70) return 'Stable';
  if (health >= 40) return 'Strained';
  return 'Critical';
}

function getHopeLabel(hope: number): string {
  if (hope >= 70) return 'Inspired';
  if (hope >= 40) return 'Steady';
  return 'Wavering';
}

export const AfterlightGame: React.FC<AfterlightGameProps> = ({ standalone = false }) => {
  const [state, setState] = useState<AfterlightState>(() => {
    const saved = loadAfterlightState();
    return saved ?? createInitialState('standard', false);
  });
  const [selectedDifficulty, setSelectedDifficulty] = useState<AfterlightDifficulty>(
    state.difficulty
  );
  const [activeTab, setActiveTab] = useState<MobileTab>('camp');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId>('shelter');
  const [muted, setMuted] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showHorizonModal, setShowHorizonModal] = useState(false);
  const [imgFallbacks, setImgFallbacks] = useState<Record<string, boolean>>({});

  const hasSavedInProgress = useMemo(() => {
    const saved = loadAfterlightState();
    return Boolean(
      saved && saved.phase !== 'TITLE_MENU' && saved.phase !== 'VICTORY' && saved.phase !== 'GAME_OVER'
    );
  }, [state.phase]);

  useEffect(() => {
    saveAfterlightState(state);
  }, [state]);

  useEffect(() => {
    return () => {
      afterlightAudio.stopAmbient();
    };
  }, []);

  const projection = useMemo(() => getDailyProjection(state), [state]);
  const totalAssignedWorkers =
    state.workers.forager + state.workers.lumberjack + state.workers.crafter + state.workers.medic;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    afterlightAudio.setMuted(next);
    if (!next && state.phase === 'PLAYING') {
      afterlightAudio.startAmbient();
    }
  };

  const handleStartNewGame = (diff: AfterlightDifficulty) => {
    const fresh = createInitialState(diff, true);
    setState(fresh);
    setSelectedDifficulty(diff);
    setActiveTab('camp');
    setShowHowToPlay(false);
    if (!muted) {
      afterlightAudio.startAmbient();
      afterlightAudio.playDawn();
    }
  };

  const handleResumeSaved = () => {
    const saved = loadAfterlightState();
    if (saved) {
      setState({
        ...saved,
        phase: saved.activeCrisis ? 'CRISIS' : 'PLAYING',
      });
      if (!muted) {
        afterlightAudio.startAmbient();
        afterlightAudio.playDawn();
      }
    }
  };

  const handleGather = (nodeId: string) => {
    const node = RESOURCE_NODES.find((n) => n.id === nodeId);
    setState((prev) => {
      const next = gatherFromNode(prev, nodeId);
      if (next !== prev && node) {
        afterlightAudio.playGather(node.resource);
      }
      return next;
    });
  };

  const handleCraft = (recipeId: string) => {
    setState((prev) => {
      const next = craftItem(prev, recipeId);
      if (next !== prev) afterlightAudio.playCraft();
      return next;
    });
  };

  const handleBuild = (buildingId: BuildingId) => {
    setState((prev) => {
      const next = constructOrUpgradeBuilding(prev, buildingId);
      if (next !== prev) {
        if (next.phase === 'VICTORY') {
          afterlightAudio.playVictory();
        } else {
          afterlightAudio.playBuild();
        }
      }
      return next;
    });
  };

  const handleUnlockTech = (techId: Parameters<typeof unlockTechnology>[1]) => {
    setState((prev) => {
      const next = unlockTechnology(prev, techId);
      if (next !== prev) afterlightAudio.playTech();
      return next;
    });
  };

  const handleAdvanceDay = () => {
    setState((prev) => {
      const next = advanceDay(prev);
      if (next.phase === 'VICTORY') {
        afterlightAudio.playVictory();
      } else if (next.phase === 'GAME_OVER') {
        afterlightAudio.playGameOver();
      } else if (next.phase === 'CRISIS') {
        afterlightAudio.playCrisis();
      } else {
        afterlightAudio.playDawn();
      }
      return next;
    });
  };

  const handleCrisisChoice = (choiceId: string) => {
    setState((prev) => {
      const next = resolveCrisisChoice(prev, choiceId);
      if (next.phase === 'VICTORY') {
        afterlightAudio.playVictory();
      } else if (next.phase === 'GAME_OVER') {
        afterlightAudio.playGameOver();
      } else {
        afterlightAudio.playDawn();
      }
      return next;
    });
  };

  const handleSelectBuildingFromMap = (buildingId: BuildingId) => {
    setSelectedBuilding(buildingId);
    setActiveTab('build');
  };

  // =========================================================================
  // 1. INTERACTIVE TITLE SCREEN
  // =========================================================================
  if (state.phase === 'TITLE_MENU') {
    return (
      <div
        className={`${
          standalone ? 'min-h-screen' : 'min-h-[calc(100vh-4rem)]'
        } bg-[#0F1714] text-stone-100 flex flex-col`}
      >
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Left/Top Visual Hero */}
            <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/10 bg-[#16221D] min-h-[280px] sm:min-h-[380px] flex flex-col justify-end">
              {!imgFallbacks.dawn ? (
                <img
                  src={settlementDawnArt}
                  alt="Rebuilt valley settlement at golden sunrise"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallbacks((p) => ({ ...p, dawn: true }))}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#1C3227] via-[#2A493A] to-[#131D19]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1411] via-[#0D1411]/55 to-transparent" />

              <div className="relative z-10 p-6 sm:p-8 space-y-3">
                <div className="text-xs font-medium text-amber-300 tracking-wide">
                  Zenieverse · Survival & Civilization Management
                </div>
                <h1 className="text-4xl sm:text-5xl font-bold text-stone-50 tracking-tight text-balance">
                  Afterlight
                </h1>
                <p className="text-sm sm:text-base text-stone-200 max-w-xl leading-relaxed">
                  Rebuild the last civilization from overgrown valley ruins. Balance food, water,
                  timber, stone, and salvaged metal, craft essential gear, guide survivors through
                  escalating storms, and ignite the Great Solar Beacon.
                </p>
              </div>
            </div>

            {/* Right Briefing & Launch Panel */}
            <div className="lg:col-span-5 rounded-2xl bg-[#16211C] border border-white/10 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
                  {!imgFallbacks.portrait ? (
                    <img
                      src={survivorPortraitArt}
                      alt="Expedition Lead portrait"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFallbacks((p) => ({ ...p, portrait: true }))}
                      className="w-14 h-14 rounded-xl object-cover border border-amber-300/30 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-amber-500/20 border border-amber-300/30 flex items-center justify-center shrink-0">
                      <Sun className="w-6 h-6 text-amber-300" />
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-stone-100">
                      Expedition Charter
                    </div>
                    <div className="text-xs text-stone-400">
                      Start with 6 survivors · Ignite Beacon Level 3 before supplies collapse
                    </div>
                  </div>
                </div>

                {/* Difficulty Selector */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-stone-300">Select Difficulty</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['relaxed', 'standard', 'hardship'] as AfterlightDifficulty[]).map((diff) => {
                      const info = DIFFICULTY_SETTINGS[diff];
                      const active = selectedDifficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setSelectedDifficulty(diff)}
                          className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            active
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-[#1D2B25] text-stone-200 border-white/10 hover:bg-[#25362F]'
                          }`}
                        >
                          {info.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-stone-400">
                    {DIFFICULTY_SETTINGS[selectedDifficulty].subtitle}
                  </p>
                </div>

                {/* Expandable Quick Tutorial / Controls */}
                {showHowToPlay && (
                  <div className="p-3.5 rounded-xl bg-[#101915] border border-white/10 space-y-2 text-xs text-stone-300">
                    <div className="font-semibold text-amber-200">How to Rebuild</div>
                    <p>1. Tap map resource nodes each day (4 Action Points) to harvest raw materials.</p>
                    <p>2. Assign survivors to Forager, Lumber & Quarry, Salvage, or Medic duties.</p>
                    <p>3. Craft Purified Water, Charcoal, Tools, Medicine, and Solar Glass.</p>
                    <p>4. Upgrade buildings, research 8 technologies, survive crises, and ignite the Solar Beacon.</p>
                  </div>
                )}
              </div>

              {/* Primary Launch Controls */}
              <div className="space-y-2.5">
                {hasSavedInProgress && (
                  <button
                    type="button"
                    onClick={handleResumeSaved}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume Saved Settlement (Day {state.day})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleStartNewGame(selectedDifficulty)}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Compass className="w-4 h-4" />
                  <span>{hasSavedInProgress ? 'Start New Expedition' : 'Start Game'}</span>
                </button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowHowToPlay((v) => !v)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1D2B25] hover:bg-[#263830] border border-white/10 text-xs font-medium text-stone-200 flex items-center justify-center gap-1.5"
                  >
                    <HelpCircle className="w-4 h-4 text-amber-300" />
                    <span>{showHowToPlay ? 'Hide Rules' : 'How to Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHorizonModal(true)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1D2B25] hover:bg-[#263830] border border-white/10 text-xs font-medium text-stone-200 flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4 text-emerald-300" />
                    <span>Horizon Pack</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <AfterlightHorizonModal
          isOpen={showHorizonModal}
          onClose={() => setShowHorizonModal(false)}
        />
      </div>
    );
  }

  // =========================================================================
  // 2. SHARED IN-GAME HUD & WORKSPACE
  // =========================================================================
  const rawResourceBadges: Array<{
    key: keyof ResourceInventory;
    label: string;
    value: number;
    net: number;
    icon: React.ReactNode;
  }> = [
    {
      key: 'food',
      label: 'Food',
      value: state.resources.food,
      net: projection.foodNet,
      icon: <Wheat className="w-3.5 h-3.5 text-amber-300" />,
    },
    {
      key: 'water',
      label: 'Water',
      value: state.resources.water,
      net: projection.waterNet,
      icon: <Droplets className="w-3.5 h-3.5 text-sky-300" />,
    },
    {
      key: 'wood',
      label: 'Wood',
      value: state.resources.wood,
      net: projection.woodNet,
      icon: <Trees className="w-3.5 h-3.5 text-emerald-300" />,
    },
    {
      key: 'stone',
      label: 'Stone',
      value: state.resources.stone,
      net: projection.stoneNet,
      icon: <Pickaxe className="w-3.5 h-3.5 text-stone-300" />,
    },
    {
      key: 'metal',
      label: 'Metal',
      value: state.resources.metal,
      net: projection.metalNet,
      icon: <Wrench className="w-3.5 h-3.5 text-orange-300" />,
    },
  ];

  const renderRightCommandPanel = () => {
    if (activeTab === 'camp') {
      return (
        <div className="space-y-4">
          {/* Quick Resource Gather Grid for One-Handed Mobile Tapping */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-stone-100">Quick Gather (1 Action)</h3>
              <span className="text-xs font-mono tabular-nums text-amber-300">
                {state.actionPoints} AP left
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
              {RESOURCE_NODES.map((node) => {
                const disabled = state.actionPoints < node.energyCost || state.phase !== 'PLAYING';
                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleGather(node.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors ${
                      disabled
                        ? 'bg-[#131C18] border-white/5 text-stone-500 cursor-not-allowed'
                        : 'bg-[#1D2B24] hover:bg-[#25372E] active:scale-[0.98] border-white/10 text-stone-100'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{node.name}</div>
                    <div className="text-[11px] font-mono tabular-nums text-emerald-300">
                      +{node.baseYield} {node.resource}
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={state.actionPoints < 1 || state.scoutCooldown > 0 || state.phase !== 'PLAYING'}
                onClick={() => {
                  setState((prev) => {
                    const next = scoutExpedition(prev);
                    if (next !== prev) afterlightAudio.playDawn();
                    return next;
                  });
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors ${
                  state.actionPoints < 1 || state.scoutCooldown > 0 || state.phase !== 'PLAYING'
                    ? 'bg-[#131C18] border-white/5 text-stone-500 cursor-not-allowed'
                    : 'bg-[#262A1D] hover:bg-[#313726] active:scale-[0.98] border-amber-400/25 text-stone-100'
                }`}
              >
                <div className="text-xs font-semibold truncate">Scout Horizon</div>
                <div className="text-[11px] font-mono tabular-nums text-amber-300">
                  {state.scoutCooldown > 0 ? `Cooldown ${state.scoutCooldown}d` : 'Find Supplies'}
                </div>
              </button>
            </div>
          </div>

          {/* Survivor Assignments */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-stone-100">Crew Assignments</h3>
              <span className="text-xs font-mono tabular-nums text-stone-400">
                Assigned {totalAssignedWorkers}/{state.population}
              </span>
            </div>
            <div className="space-y-2">
              {(
                [
                  { role: 'forager', title: 'Foragers & Water', detail: '+Food & +Water daily' },
                  { role: 'lumberjack', title: 'Timber & Quarry', detail: '+Wood & +Stone daily' },
                  { role: 'crafter', title: 'Salvage Crew', detail: '+Metal daily' },
                  { role: 'medic', title: 'Camp Medics', detail: '+2 Health daily per medic' },
                ] as Array<{ role: WorkerRole; title: string; detail: string }>
              ).map((item) => (
                <div
                  key={item.role}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#1A2620] border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-100">{item.title}</div>
                    <div className="text-[11px] text-stone-400 truncate">{item.detail}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Remove worker from ${item.title}`}
                      disabled={state.workers[item.role] <= 0}
                      onClick={() => setState((prev) => assignWorkerRole(prev, item.role, -1))}
                      className="min-h-[44px] min-w-[44px] rounded-lg bg-[#111916] hover:bg-white/10 disabled:opacity-35 text-sm font-bold text-stone-200 border border-white/10"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-mono tabular-nums text-sm font-semibold text-stone-100">
                      {state.workers[item.role]}
                    </span>
                    <button
                      type="button"
                      aria-label={`Assign worker to ${item.title}`}
                      disabled={totalAssignedWorkers >= state.population}
                      onClick={() => setState((prev) => assignWorkerRole(prev, item.role, 1))}
                      className="min-h-[44px] min-w-[44px] rounded-lg bg-[#111916] hover:bg-white/10 disabled:opacity-35 text-sm font-bold text-stone-200 border border-white/10"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Crafted Reserves Quick Strip */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-stone-100">Crafted Reserves</h3>
              {state.resources.medicine > 0 && state.health < 95 && (
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => useHerbalMedicine(prev));
                    afterlightAudio.playCraft();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-xs font-semibold text-emerald-200"
                >
                  Use Medicine (+14 Health)
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
              {[
                { label: 'Purified', val: state.resources.purifiedWater },
                { label: 'Charcoal', val: state.resources.charcoal },
                { label: 'Tools', val: state.resources.tools },
                { label: 'Medicine', val: state.resources.medicine },
                { label: 'Solar Glass', val: state.resources.solarGlass },
              ].map((r) => (
                <div key={r.label} className="p-2 rounded-xl bg-[#111916] border border-white/10">
                  <div className="font-mono tabular-nums text-sm font-bold text-stone-100">
                    {r.val}
                  </div>
                  <div className="text-[10px] text-stone-400 truncate">{r.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'craft') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-100">Crafting & Conversion</h3>
            <span className="text-xs font-mono tabular-nums text-amber-300">
              {state.actionPoints} AP left
            </span>
          </div>
          {CRAFT_RECIPES.map((recipe) => {
            const check = canCraftRecipe(state, recipe);
            return (
              <div
                key={recipe.id}
                className="p-3.5 rounded-xl bg-[#1A2620] border border-white/10 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-stone-100">
                      {recipe.name} (+{recipe.outputAmount})
                    </div>
                    <p className="text-xs text-stone-400 mt-0.5">{recipe.description}</p>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-amber-200 shrink-0">
                    Owned: {state.resources[recipe.output]}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-xs text-stone-300 font-mono tabular-nums">
                    Cost: {formatCostList(recipe.inputs)}
                  </div>
                  <button
                    type="button"
                    disabled={!check.ok}
                    onClick={() => handleCraft(recipe.id)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                      check.ok
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-[#121B17] text-stone-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {check.ok ? 'Craft' : check.reason}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (activeTab === 'build') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-100">Settlement Construction</h3>
            <span className="text-xs text-stone-400">Zero Action Cost</span>
          </div>
          {BUILDING_ORDER.map((bId) => {
            const def = BUILDINGS[bId];
            const level = state.buildings[bId] ?? 0;
            const check = canBuildOrUpgrade(state, bId);
            const isSelected = selectedBuilding === bId;
            const currentName =
              level > 0 ? def.tierNames[level - 1] : 'Unbuilt Plot';
            const nextName =
              level < def.maxLevel ? def.tierNames[level] : 'Max Tier';

            return (
              <div
                key={bId}
                onClick={() => setSelectedBuilding(bId)}
                className={`p-3.5 rounded-xl border transition-colors space-y-2 ${
                  isSelected
                    ? 'bg-[#213128] border-amber-400/50'
                    : 'bg-[#1A2620] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-stone-100">
                      {def.name} · Level {level}/{def.maxLevel}
                    </div>
                    <div className="text-xs text-amber-200/90 mt-0.5">
                      {currentName}
                      {level < def.maxLevel ? ` -> ${nextName}` : ''}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-stone-400">{def.summary}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-xs font-mono tabular-nums text-stone-300">
                    {level < def.maxLevel
                      ? `Cost: ${formatCostList(check.cost)}`
                      : 'Complete'}
                  </div>
                  {level < def.maxLevel && (
                    <button
                      type="button"
                      disabled={!check.ok}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBuild(bId);
                      }}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                        check.ok
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-[#121B17] text-stone-500 border border-white/10 cursor-not-allowed'
                      }`}
                    >
                      {check.ok ? (level === 0 ? 'Build' : 'Upgrade') : check.reason}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Tech tab
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-100">Civilization Technologies</h3>
          <span className="text-xs text-amber-200 font-mono tabular-nums">
            {state.unlockedTechs.length}/{TECHNOLOGIES.length} Unlocked
          </span>
        </div>
        {TECHNOLOGIES.map((tech) => {
          const unlocked = state.unlockedTechs.includes(tech.id);
          const check = canUnlockTech(state, tech.id);
          return (
            <div
              key={tech.id}
              className={`p-3.5 rounded-xl border space-y-2 ${
                unlocked
                  ? 'bg-[#192D23] border-emerald-400/35'
                  : 'bg-[#1A2620] border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-stone-400">Era {tech.era}</div>
                  <div className="text-sm font-semibold text-stone-100">{tech.name}</div>
                </div>
                {unlocked && (
                  <span className="text-xs font-semibold text-emerald-300">Researched</span>
                )}
              </div>
              <p className="text-xs text-stone-300">{tech.effectSummary}</p>
              {!unlocked && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-mono tabular-nums text-stone-300">
                    Cost: {formatCostList(tech.cost)}
                  </span>
                  <button
                    type="button"
                    disabled={!check.ok}
                    onClick={() => handleUnlockTech(tech.id)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                      check.ok
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-[#121B17] text-stone-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {check.ok ? 'Research' : check.reason}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={`${
        standalone ? 'min-h-screen' : 'min-h-[calc(100vh-4rem)]'
      } bg-[#0F1714] text-stone-100 pb-24 lg:pb-8`}
    >
      {/* Compact Sticky Top HUD Bar (Strictly <= 15% mobile height) */}
      <div className="sticky top-0 z-30 bg-[#121C18]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-base font-bold text-stone-50 whitespace-nowrap">Afterlight</span>
            <span className="text-xs text-stone-400 font-mono tabular-nums whitespace-nowrap">
              Day {state.day}/{state.maxDays} · Era {state.era}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#1A2721] hover:bg-[#23342C] border border-white/10 text-stone-200"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  phase: prev.phase === 'PAUSED' ? 'PLAYING' : 'PAUSED',
                }))
              }
              aria-label="Pause or options"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#1A2721] hover:bg-[#23342C] border border-white/10 text-stone-200"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Responsive Workspace */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 space-y-4">
        {/* Survival Indicators + 5 Raw Resources Strip */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Population / Health / Hope */}
          <div className="md:col-span-5 grid grid-cols-3 gap-2">
            <div className="px-3 py-2 rounded-xl bg-[#16211C] border border-white/10">
              <div className="flex items-center gap-1 text-[11px] text-stone-400">
                <Users className="w-3.5 h-3.5 text-amber-300" />
                <span>Survivors</span>
              </div>
              <div className="text-sm font-bold font-mono tabular-nums text-stone-100 mt-0.5">
                {state.population}/{state.populationCapacity}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#16211C] border border-white/10">
              <div className="flex items-center gap-1 text-[11px] text-stone-400">
                <HeartPulse className="w-3.5 h-3.5 text-emerald-300" />
                <span>Health</span>
              </div>
              <div className="text-sm font-bold font-mono tabular-nums text-stone-100 mt-0.5">
                {state.health}% · {getHealthLabel(state.health)}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#16211C] border border-white/10">
              <div className="flex items-center gap-1 text-[11px] text-stone-400">
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span>Hope</span>
              </div>
              <div className="text-sm font-bold font-mono tabular-nums text-stone-100 mt-0.5">
                {state.hope}% · {getHopeLabel(state.hope)}
              </div>
            </div>
          </div>

          {/* 5 Core Resources */}
          <div className="md:col-span-7 grid grid-cols-5 gap-1.5 sm:gap-2">
            {rawResourceBadges.map((res) => (
              <div
                key={res.key}
                className="px-2 sm:px-3 py-2 rounded-xl bg-[#16211C] border border-white/10 flex flex-col justify-between"
              >
                <div className="flex items-center gap-1 text-[11px] text-stone-400 truncate">
                  {res.icon}
                  <span className="truncate">{res.label}</span>
                </div>
                <div className="flex items-baseline justify-between gap-1 mt-0.5">
                  <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-stone-50">
                    {res.value}
                  </span>
                  <span
                    className={`text-[10px] font-mono tabular-nums ${
                      res.net >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {res.net >= 0 ? `+${res.net}` : res.net}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Guided Tutorial Banner (Active on Day 1-2 until dismissed or completed) */}
        {state.tutorialStep < 4 && (
          <div className="px-4 py-3 rounded-xl bg-[#1B2B23] border border-amber-400/30 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-amber-200">
                {TUTORIAL_STEPS[state.tutorialStep].title}
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                {TUTORIAL_STEPS[state.tutorialStep].body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, tutorialStep: 4 }))}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-stone-200 whitespace-nowrap shrink-0"
            >
              Skip Guide
            </button>
          </div>
        )}

        {/* Primary 2-Column Command Layout (Desktop) / Single Flow (Mobile) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Interactive Settlement Environment + Action CTA + Chronicle */}
          <div className="lg:col-span-7 space-y-4">
            <SettlementCanvas
              state={state}
              onGatherNode={handleGather}
              onSelectBuilding={handleSelectBuildingFromMap}
              selectedBuilding={selectedBuilding}
            />

            {/* Primary Day Progression Bar */}
            <div className="p-3.5 rounded-2xl bg-[#16211C] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-stone-200">
                  Great Solar Beacon: Stage {state.buildings.beacon}/3
                </div>
                <div className="text-xs text-amber-200/90">
                  Objective: {getCurrentObjective(state)}
                </div>
                <div className="text-xs font-mono tabular-nums text-stone-400">
                  Daily forecast: {projection.foodNet >= 0 ? `+${projection.foodNet}` : projection.foodNet} Food ·{' '}
                  {projection.waterNet >= 0 ? `+${projection.waterNet}` : projection.waterNet} Water
                </div>
              </div>
              <button
                type="button"
                disabled={state.phase !== 'PLAYING'}
                onClick={handleAdvanceDay}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] disabled:opacity-50 text-slate-950 font-bold text-sm whitespace-nowrap shrink-0 transition"
              >
                Advance Day ({state.day + 1})
              </button>
            </div>

            {/* Expedition Chronicle */}
            <div className="p-4 rounded-2xl bg-[#16211C] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-100">Settlement Log</h3>
                <button
                  type="button"
                  onClick={() => setShowHorizonModal(true)}
                  className="text-xs text-amber-300 hover:underline font-medium"
                >
                  Horizon Studio Export
                </button>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {state.logs.slice(0, 8).map((entry) => (
                  <div
                    key={entry.id}
                    className="text-xs text-stone-300 py-1 border-b border-white/5 last:border-b-0"
                  >
                    <span className="font-mono tabular-nums text-stone-400 mr-2">
                      [Day {entry.day}]
                    </span>
                    <span>{entry.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Tabbed Command Deck */}
          <div className="lg:col-span-5 rounded-2xl bg-[#16211C] border border-white/10 p-4 space-y-4">
            {/* Desktop Segmented Navigation */}
            <div className="hidden lg:grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#101814] border border-white/10">
              {(
                [
                  { id: 'camp', label: 'Camp' },
                  { id: 'craft', label: 'Craft' },
                  { id: 'build', label: 'Build' },
                  { id: 'tech', label: 'Tech' },
                ] as Array<{ id: MobileTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {renderRightCommandPanel()}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Thumb-Zone Navigation (< lg) */}
      <nav
        aria-label="Mobile Game Controls"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#121C18]/95 backdrop-blur-md border-t border-white/10"
      >
        <div className="grid grid-cols-4 h-16">
          {(
            [
              { id: 'camp', label: 'Camp', icon: <Users className="w-5 h-5" /> },
              { id: 'craft', label: 'Craft', icon: <Flame className="w-5 h-5" /> },
              { id: 'build', label: 'Build', icon: <Hammer className="w-5 h-5" /> },
              { id: 'tech', label: 'Tech', icon: <Sparkles className="w-5 h-5" /> },
            ] as Array<{ id: MobileTab; label: string; icon: React.ReactNode }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${
                  active ? 'text-amber-300 font-semibold' : 'text-stone-400'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* =================================================================== */}
      {/* 3. ESCALATING CRISIS DECISION MODAL                                 */}
      {/* =================================================================== */}
      {state.phase === 'CRISIS' && state.activeCrisis && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crisis-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[#17201C] border border-amber-400/35 overflow-hidden shadow-2xl">
            <div className="relative h-44 bg-[#101815]">
              {!imgFallbacks.storm ? (
                <img
                  src={crisisStormArt}
                  alt="Storm gathering above settlement ridge"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallbacks((p) => ({ ...p, storm: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#2B2623] to-[#121A17]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#17201C] via-[#17201C]/45 to-transparent" />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Day {state.day} Event · {state.activeCrisis.severity}</span>
                  </div>
                  <h2 id="crisis-modal-title" className="text-xl font-bold text-stone-50 mt-0.5">
                    {state.activeCrisis.title}
                  </h2>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-stone-200 leading-relaxed">
                {state.activeCrisis.description}
              </p>

              <div className="space-y-2.5">
                {state.activeCrisis.choices.map((choice) => {
                  const available = canChooseCrisisOption(state, choice);
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={!available}
                      onClick={() => handleCrisisChoice(choice.id)}
                      className={`w-full min-h-[54px] p-3.5 rounded-xl border text-left transition ${
                        available
                          ? 'bg-[#1E2C25] hover:bg-[#273930] border-white/15 text-stone-100'
                          : 'bg-[#121916] border-white/5 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{choice.label}</span>
                        {choice.cost && (
                          <span className="text-xs font-mono tabular-nums text-amber-300 shrink-0">
                            {formatCostList(choice.cost)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-400 mt-1">{choice.summary}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 4. PAUSE / OPTIONS MODAL                                            */}
      {/* =================================================================== */}
      {state.phase === 'PAUSED' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#16211C] border border-white/15 p-6 space-y-4 text-center">
            <h2 id="pause-modal-title" className="text-xl font-bold text-stone-50">
              Expedition Paused
            </h2>
            <p className="text-xs text-stone-400">
              Day {state.day} · {DIFFICULTY_SETTINGS[state.difficulty].label} Mode
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, phase: 'PLAYING' }))}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
              >
                Resume Game
              </button>
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({ ...prev, phase: 'PLAYING', tutorialStep: 0 }))
                }
                className="w-full min-h-[44px] rounded-xl bg-[#1F2D26] hover:bg-[#273830] border border-white/10 text-stone-100 font-semibold text-sm"
              >
                Replay Tutorial
              </button>
              <button
                type="button"
                onClick={() => handleStartNewGame(state.difficulty)}
                className="w-full min-h-[44px] rounded-xl bg-[#1F2D26] hover:bg-[#273830] border border-white/10 text-stone-100 font-semibold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Settlement</span>
              </button>
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, phase: 'TITLE_MENU' }))}
                className="w-full min-h-[44px] rounded-xl bg-transparent hover:bg-white/5 border border-white/10 text-stone-300 font-medium text-sm"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. CAMPAIGN ENDING SCREEN (VICTORY / FAILURE + REPLAY)              */}
      {/* =================================================================== */}
      {(state.phase === 'VICTORY' || state.phase === 'GAME_OVER') && state.ending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ending-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[#16211C] border border-white/15 overflow-hidden shadow-2xl">
            <div className="relative h-48 bg-[#101815]">
              {!imgFallbacks.ending ? (
                <img
                  src={state.ending.victory ? beaconVictoryArt : crisisStormArt}
                  alt={state.ending.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallbacks((p) => ({ ...p, ending: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#2B493A] to-[#121C18]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#16211C] via-[#16211C]/45 to-transparent" />
              <div className="absolute bottom-3 left-6 right-6">
                <div className="text-xs font-semibold text-amber-300">
                  {state.ending.tier} · {state.ending.subtitle}
                </div>
                <h2 id="ending-modal-title" className="text-2xl font-bold text-stone-50 mt-0.5">
                  {state.ending.title}
                </h2>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm text-stone-200 leading-relaxed">{state.ending.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#101915] border border-white/10">
                  <div className="text-lg font-bold font-mono tabular-nums text-stone-50">
                    {state.day}
                  </div>
                  <div className="text-[11px] text-stone-400">Days Endured</div>
                </div>
                <div className="p-3 rounded-xl bg-[#101915] border border-white/10">
                  <div className="text-lg font-bold font-mono tabular-nums text-stone-50">
                    {state.peakPopulation}
                  </div>
                  <div className="text-[11px] text-stone-400">Peak Survivors</div>
                </div>
                <div className="p-3 rounded-xl bg-[#101915] border border-white/10">
                  <div className="text-lg font-bold font-mono tabular-nums text-stone-50">
                    {state.unlockedTechs.length}/{TECHNOLOGIES.length}
                  </div>
                  <div className="text-[11px] text-stone-400">Technologies</div>
                </div>
                <div className="p-3 rounded-xl bg-[#101915] border border-white/10">
                  <div className="text-lg font-bold font-mono tabular-nums text-stone-50">
                    {state.crisesResolvedCount}
                  </div>
                  <div className="text-[11px] text-stone-400">Crises Resolved</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearAfterlightState();
                    handleStartNewGame(state.difficulty);
                  }}
                  className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAfterlightState();
                    setState(createInitialState(state.difficulty, false));
                  }}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-[#1E2C25] hover:bg-[#273830] border border-white/10 text-stone-100 font-semibold text-sm"
                >
                  Change Difficulty
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AfterlightHorizonModal
        isOpen={showHorizonModal}
        onClose={() => setShowHorizonModal(false)}
      />
    </div>
  );
};
