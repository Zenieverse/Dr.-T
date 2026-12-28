import React, { useMemo, useState } from 'react';
import { Calendar, Check } from 'lucide-react';
import type { CurriculumWeek, SprintDayTask } from './types';
import { SCHEDULE_TEMPLATES } from './seedData';
import { computeStreakDays } from './engine';

interface TrackerModuleProps {
  curriculum: CurriculumWeek[];
  sprintDays: SprintDayTask[];
  completedDates: string[];
  onToggleWeek: (week: number) => void;
  onToggleDay: (day: number) => void;
}

export const TrackerModule: React.FC<TrackerModuleProps> = ({
  curriculum,
  sprintDays,
  completedDates,
  onToggleWeek,
  onToggleDay,
}) => {
  const [view, setView] = useState<'sprint' | 'curriculum' | 'cadence'>('sprint');
  const [dayFilter, setDayFilter] = useState<'all' | SprintDayTask['checkType']>('all');

  const doneDays = sprintDays.filter((d) => d.completed).length;
  const doneWeeks = curriculum.filter((w) => w.completed).length;
  const streak = computeStreakDays(completedDates);

  const groupedStages = useMemo(() => {
    const map = new Map<number, { title: string; weeks: CurriculumWeek[] }>();
    curriculum.forEach((w) => {
      const existing = map.get(w.stageIndex);
      if (existing) existing.weeks.push(w);
      else map.set(w.stageIndex, { title: w.stageTitle, weeks: [w] });
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [curriculum]);

  const filteredDays = useMemo(
    () => (dayFilter === 'all' ? sprintDays : sprintDays.filter((d) => d.checkType === dayFilter)),
    [sprintDays, dayFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Execution Cadence · Inside-Out Curriculum
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            42-Day Venture Sprint &amp; 24-Week Tracker
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Run daily compatibility, unit-economics/IP, evidence-logging, and outreach loops paired with the 6-stage curriculum.
          </p>
        </div>

        <div className="flex items-center border border-slate-200 dark:border-slate-700 text-xs font-medium">
          {(
            [
              ['sprint', '42-Day Loop'],
              ['curriculum', '24-Week Stages'],
              ['cadence', 'Mon/Tue/Fri Templates'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`px-3 py-1.5 whitespace-nowrap shrink-0 ${
                view === id
                  ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Strip */}
      <div className="grid grid-cols-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">42-Day Sprint</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {doneDays}<span className="text-xs font-normal text-slate-500">/42</span>
          </div>
          <div className="mt-2 h-1.5 bg-slate-100 dark:bg-slate-800">
            <div className="h-full bg-cyan-600" style={{ width: `${(doneDays / 42) * 100}%` }} />
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">24-Week Curriculum</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {doneWeeks}<span className="text-xs font-normal text-slate-500">/24</span>
          </div>
          <div className="mt-2 h-1.5 bg-slate-100 dark:bg-slate-800">
            <div className="h-full bg-blue-600" style={{ width: `${(doneWeeks / 24) * 100}%` }} />
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-mono uppercase text-slate-500">Active Streak</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {streak} <span className="text-xs font-normal text-slate-500">day{streak === 1 ? '' : 's'}</span>
          </div>
          <div className="text-xs font-mono text-slate-500 mt-1">Persisted locally</div>
        </div>
      </div>

      {view === 'sprint' && (
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Days'],
                ['compatibility', 'Compatibility Check'],
                ['economics_ip', 'Unit Econ / IP'],
                ['evidence_log', 'Evidence Log'],
                ['outreach', 'Outreach'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDayFilter(id)}
                className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  dayFilter === id
                    ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
            {filteredDays.map((task) => (
              <label
                key={task.day}
                className={`flex items-center gap-3 px-4 py-3 text-sm cursor-pointer transition-colors ${
                  task.completed ? 'bg-slate-50/70 dark:bg-slate-900/40' : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleDay(task.day)}
                  aria-label={`Toggle day ${task.day}`}
                  className={`w-4 h-4 border flex items-center justify-center shrink-0 ${
                    task.completed
                      ? 'bg-cyan-600 border-cyan-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                  }`}
                >
                  {task.completed && <Check className="w-3 h-3" />}
                </button>
                <span className="font-mono text-xs tabular-nums text-slate-500 w-12 shrink-0">Day {task.day}</span>
                <span className={`flex-1 ${task.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-200'}`}>
                  {task.title}
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-500 whitespace-nowrap">
                  {task.phase} · {task.checkType.replace('_', '/')}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {view === 'curriculum' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {groupedStages.map(([idx, group]) => (
            <div key={idx} className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{group.title}</h3>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {group.weeks.filter((w) => w.completed).length}/{group.weeks.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {group.weeks.map((wk) => (
                  <div key={wk.week} className="flex items-start gap-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onToggleWeek(wk.week)}
                      aria-label={`Toggle week ${wk.week}`}
                      className={`mt-0.5 w-4 h-4 border flex items-center justify-center shrink-0 ${
                        wk.completed
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                      }`}
                    >
                      {wk.completed && <Check className="w-3 h-3" />}
                    </button>
                    <div>
                      <div className={wk.completed ? 'line-through text-slate-400' : 'font-medium text-slate-900 dark:text-slate-100'}>
                        Week {wk.week}: {wk.title}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                        Deliverable: {wk.deliverable}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'cadence' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {SCHEDULE_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Calendar className="w-4 h-4 text-cyan-600" />
                  {tpl.dayLabel}
                </div>
                <span className="text-[11px] font-mono text-slate-500">{tpl.durationMin} min</span>
              </div>
              <div className="text-xs font-medium text-cyan-700 dark:text-cyan-400">{tpl.theme}</div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {tpl.blocks.map((block) => (
                  <li key={block} className="border-t border-slate-100 dark:border-slate-800/80 pt-2">
                    {block}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
