import React, { useState } from 'react';
import { Bot, Cpu, Shield, Wrench } from 'lucide-react';
import { OPENCARE_AGENTS_DATA } from '../data/opencareData';

export const AgentExplorer: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(OPENCARE_AGENTS_DATA[0].id);
  const selected = OPENCARE_AGENTS_DATA.find((a) => a.id === selectedId) || OPENCARE_AGENTS_DATA[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center justify-between px-1 mb-1">
          <h3 className="text-sm font-bold text-slate-900">OpenCare Agent Roster ({OPENCARE_AGENTS_DATA.length})</h3>
          <span className="text-xs text-slate-500">From opencare.network.json</span>
        </div>
        {OPENCARE_AGENTS_DATA.map((agent) => {
          const isActive = agent.id === selected.id;
          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => setSelectedId(agent.id)}
              className={`w-full text-left rounded-xl border p-4 transition-colors ${
                isActive
                  ? 'border-teal-700 bg-teal-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {agent.role === 'front_man' ? (
                    <Cpu className="h-4 w-4 text-teal-700 shrink-0" />
                  ) : (
                    <Bot className="h-4 w-4 text-slate-600 shrink-0" />
                  )}
                  <span className="text-sm font-bold text-slate-900">{agent.name}</span>
                </div>
                <span className="text-[11px] font-medium text-slate-500 capitalize">
                  {agent.role === 'front_man' ? 'Orchestrator' : 'Specialist'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{agent.description}</p>
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 sticky top-20">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-mono text-teal-700">{selected.id}</p>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">{selected.name}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{selected.description}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-start gap-2.5">
            <Shield className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-900">Safety & Authority Boundary</p>
              <p className="mt-0.5 text-xs text-slate-600">{selected.boundaryNote}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 mb-2.5">
              <Wrench className="h-3.5 w-3.5 text-slate-600" />
              Declared Tools & Delegation Targets ({selected.tools.length})
            </div>
            <div className="space-y-1.5">
              {selected.tools.map((tool) => (
                <div
                  key={tool}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-mono text-slate-800 break-all"
                >
                  {tool}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div>
              <p className="font-semibold text-slate-500">Input Schema</p>
              <p className="mt-1 font-mono text-slate-800">{JSON.stringify(selected.inputSchema)}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-500">Availability</p>
              <p className="mt-1 font-semibold text-emerald-700 capitalize">{selected.availability}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
