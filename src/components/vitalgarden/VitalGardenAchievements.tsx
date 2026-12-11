import React, { useState } from 'react';
import { Award, CheckCircle2, Compass, Lock, Sprout, Trees, Target, Flame } from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  SEED_CATALOG,
  TREE_STAGES,
  ZONE_CATALOG,
} from '../../services/vitalGardenSessionService';
import type {
  GardenProgressionSnapshot,
  VitalGardenUserGoals,
} from '../../types/vitalGarden';

interface VitalGardenAchievementsProps {
  progression: GardenProgressionSnapshot;
  goals?: VitalGardenUserGoals;
  onSaveGoals?: (goals: VitalGardenUserGoals) => void;
}

export const VitalGardenAchievements: React.FC<VitalGardenAchievementsProps> = ({
  progression,
  goals,
  onSaveGoals,
}) => {
  const [dailyMinutes, setDailyMinutes] = useState<number>(goals?.dailyMinutesGoal ?? 5);
  const [weeklySessions, setWeeklySessions] = useState<number>(goals?.weeklySessionsGoal ?? 4);
  const [focusIntention, setFocusIntention] = useState<string>(
    goals?.focusIntention ?? 'Take unhurried breathing pauses away from screen rush.'
  );
  const [savedFlag, setSavedFlag] = useState(false);

  const todayMinutes = Math.round((progression.todaySeconds / 60) * 10) / 10;
  const dailyGoalPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, dailyMinutes)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Personal Goals & Gentle Consistency Card */}
      <section className="rounded-2xl border border-emerald-400/20 bg-[#12211C] p-6 text-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-400" />
              <span>Your Gentle Daily &amp; Weekly Sanctuary Goals</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Set self-chosen mindfulness time goals. Progress tracks presence only—never physiological metrics.
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/30 border border-white/10 text-xs font-semibold text-amber-200">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>{progression.dailyStreakDays}-day streak · {todayMinutes}m today</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Today&apos;s Sanctuary Presence</span>
            <span className="font-mono tabular-nums">
              {todayMinutes} / {dailyMinutes} min ({dailyGoalPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/40 border border-white/10 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${dailyGoalPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Daily Goal (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
              className="w-full min-h-[38px] rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Weekly Sessions Target
            </label>
            <input
              type="number"
              min={1}
              max={21}
              value={weeklySessions}
              onChange={(e) => setWeeklySessions(Math.max(1, Math.min(21, Number(e.target.value) || 1)))}
              className="w-full min-h-[38px] rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div className="sm:col-span-2 flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Personal Intention
              </label>
              <input
                type="text"
                maxLength={140}
                value={focusIntention}
                onChange={(e) => setFocusIntention(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-xs text-white"
              />
            </div>
            {onSaveGoals && (
              <button
                type="button"
                onClick={() => {
                  onSaveGoals({
                    dailyMinutesGoal: dailyMinutes,
                    weeklySessionsGoal: weeklySessions,
                    focusIntention,
                  });
                  setSavedFlag(true);
                  window.setTimeout(() => setSavedFlag(false), 2000);
                }}
                className="px-4 py-2 min-h-[38px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer shrink-0"
              >
                {savedFlag ? 'Saved' : 'Save Goals'}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-white/10 bg-[#12211C] p-6 text-slate-100">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Trees className="w-5 h-5 text-emerald-400" />
          <span>Grow Your Living Garden — Participation Progression</span>
        </h2>
        <p className="text-xs text-slate-300 mt-1 max-w-3xl">
          Every seed, blossom, tree stage, and sanctuary zone unlocks through showing up and completing mindful sessions—never by hitting heart rate or HRV targets.
        </p>

        {/* 5 Tree Growth Stages */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {TREE_STAGES.map((st) => {
            const reached = progression.treeGrowthStage >= st.stage;
            return (
              <div
                key={st.stage}
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  reached
                    ? 'border-emerald-400/40 bg-emerald-500/10'
                    : 'border-white/10 bg-black/25 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className={reached ? 'text-emerald-300' : 'text-slate-400'}>
                    Stage {st.stage}
                  </span>
                  {reached ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </div>
                <div className="text-sm font-bold text-white">{st.label}</div>
                <p className="text-[11px] text-slate-300">{st.description}</p>
                <div className="text-[10px] font-mono text-slate-400 pt-1">
                  {st.minTotalSeconds === 0 ? 'Starter' : `${Math.round(st.minTotalSeconds / 60)} min cumulative`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Seeds & Zones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-white/10 bg-[#12211C] p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sprout className="w-4 h-4 text-emerald-400" />
            Botanical Seeds ({progression.unlockedSeeds.length}/{SEED_CATALOG.length})
          </h3>
          <div className="space-y-2.5">
            {SEED_CATALOG.map((seed) => {
              const unlocked = progression.unlockedSeeds.includes(seed.id);
              return (
                <div
                  key={seed.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{seed.name}</div>
                    <div className="text-[11px] italic text-slate-400">{seed.botanicalName}</div>
                  </div>
                  <div className="text-right">
                    {unlocked ? (
                      <span className="text-xs font-semibold text-emerald-300">Unlocked</span>
                    ) : (
                      <span className="text-[11px] text-slate-400">{seed.unlockRule}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#12211C] p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-teal-300" />
            Sanctuary Zones ({progression.unlockedZones.length}/{ZONE_CATALOG.length})
          </h3>
          <div className="space-y-2.5">
            {ZONE_CATALOG.map((zone) => {
              const unlocked = progression.unlockedZones.includes(zone.id);
              return (
                <div
                  key={zone.id}
                  className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{zone.name}</span>
                    <span className={`text-xs font-semibold ${unlocked ? 'text-emerald-300' : 'text-slate-400'}`}>
                      {unlocked ? 'Unlocked' : `${zone.minCompletedSessions} sessions`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{zone.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Achievements & Unlocked Flora */}
      <section className="rounded-2xl border border-white/10 bg-[#12211C] p-6 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-300" />
          Participation Milestones ({progression.achievementsUnlocked.length}/{ACHIEVEMENTS_CATALOG.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const done = progression.achievementsUnlocked.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-3.5 space-y-1 ${
                  done
                    ? 'border-amber-400/40 bg-amber-500/10'
                    : 'border-white/10 bg-black/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{ach.title}</span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-300">{ach.requirementText}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
