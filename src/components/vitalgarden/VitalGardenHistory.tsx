import React, { useState } from 'react';
import { History, Trash2, ShieldCheck, AlertTriangle, Wind, Download } from 'lucide-react';
import { getSeedDisplayName, getZoneDisplayName } from '../../services/vitalGardenService';
import type {
  VitalGardenSessionMode,
  VitalGardenSessionRecord,
} from '../../types/vitalGarden';

interface VitalGardenHistoryProps {
  sessions: VitalGardenSessionRecord[];
  onDeleteSession: (sessionId: string) => Promise<void>;
  onDeleteAll: () => Promise<void>;
  onExportData?: () => Promise<void>;
}

export const VitalGardenHistory: React.FC<VitalGardenHistoryProps> = ({
  sessions,
  onDeleteSession,
  onDeleteAll,
  onExportData,
}) => {
  const [filter, setFilter] = useState<'all' | VitalGardenSessionMode>('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const visible =
    filter === 'all' ? sessions : sessions.filter((s) => s.sessionMode === filter);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12211C] p-6 text-slate-100 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-400" />
            <span>Minimalist Session Archive</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Only minimal participation summaries and consent records are stored—never video frames or raw physiological traces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'live', 'mindfulness'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                filter === tab
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-black/25 text-slate-300 border-white/10 hover:bg-black/40'
              }`}
            >
              {tab === 'all'
                ? `All (${sessions.length})`
                : tab === 'live'
                  ? 'Live Camera'
                  : 'Mindfulness Studio'}
            </button>
          ))}

          {onExportData && (
            <button
              type="button"
              onClick={() => void onExportData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-teal-200 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          )}

          {sessions.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-semibold transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All</span>
            </button>
          )}

          {confirmClearAll && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onDeleteAll();
                  setConfirmClearAll(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-black/20 py-12 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-200">No recorded VitalGarden sessions yet.</p>
          <p className="text-xs text-slate-400">
            Complete a Live Camera Garden or Mindfulness Studio session and save your summary to see your garden timeline.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <div
              key={item.sessionId}
              className="rounded-xl border border-white/10 bg-black/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {item.sessionMode === 'demo' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                      <AlertTriangle className="w-3 h-3" />
                      DEMO SIMULATED
                    </span>
                  ) : item.sessionMode === 'mindfulness' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-500/20 border border-teal-400/40 text-teal-200 text-[10px] font-bold">
                      <Wind className="w-3 h-3" />
                      MINDFULNESS STUDIO
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" />
                      LIVE SESSION
                    </span>
                  )}

                  <span className="text-sm font-bold text-white">
                    {getSeedDisplayName(item.gardenProgress.seedPlanted)} · {getZoneDisplayName(item.gardenProgress.zoneVisited)}
                  </span>
                </div>

                <div className="text-xs text-slate-300 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                  <span>{new Date(item.startedAt).toLocaleString()}</span>
                  <span>Duration: {item.durationSeconds}s</span>
                  <span>Signal Quality: <code className="text-emerald-300">{item.signalQualityStatus}</code></span>
                  <span>Consent: <code className="text-slate-400">{item.consentVersion}</code></span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void onDeleteSession(item.sessionId)}
                aria-label={`Delete session ${item.sessionId}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-rose-400/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-xs font-semibold transition cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
