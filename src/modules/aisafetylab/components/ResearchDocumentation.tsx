import React, { useState } from 'react';
import { BookOpen, Info } from 'lucide-react';
import { RESEARCH_DOCUMENTATION } from '../data/documentation';

export const ResearchDocumentation: React.FC = () => {
  const [activeId, setActiveId] = useState(RESEARCH_DOCUMENTATION[0]?.id || 'proposal');
  const activeSection = RESEARCH_DOCUMENTATION.find((s) => s.id === activeId) || RESEARCH_DOCUMENTATION[0];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
      <nav aria-label="Research documentation sections" className="rounded-2xl border border-slate-200 bg-white p-3 lg:col-span-1">
        <div className="mb-2 flex items-center gap-2 px-2 py-1 text-xs font-bold uppercase tracking-wide text-slate-500">
          <BookOpen className="h-3.5 w-3.5" />
          Documentation ({RESEARCH_DOCUMENTATION.length})
        </div>
        <ul className="space-y-1">
          {RESEARCH_DOCUMENTATION.map((section) => {
            const isSelected = section.id === activeSection.id;
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(section.id)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {section.title}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-3">
        <header className="border-b border-slate-100 pb-4">
          <h2 className="text-xl font-bold text-slate-900">{activeSection.title}</h2>
          <p className="mt-1 text-xs text-slate-500">{activeSection.summary}</p>
        </header>

        <div className="space-y-3 text-sm leading-relaxed text-slate-700">
          {activeSection.content.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {activeSection.bullets && activeSection.bullets.length > 0 && (
          <ul className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
            {activeSection.bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        )}

        {activeSection.note && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{activeSection.note}</span>
          </div>
        )}
      </article>
    </div>
  );
};
