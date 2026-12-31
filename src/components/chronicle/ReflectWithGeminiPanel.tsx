import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Save, Copy, Check, Download, RotateCcw, AlertCircle } from 'lucide-react';
import type {
  ChronicleChapter,
  ChronicleProject,
  GeminiReflectionOutput,
  SavedReflectionEntry,
} from './types';
import { STATUS_LABELS } from './archiveData';

interface ReflectWithGeminiPanelProps {
  projects: ChronicleProject[];
  chapters: ChronicleChapter[];
  selectedTargetId: string;
  onSelectTarget: (targetId: string) => void;
  reflections: Record<string, SavedReflectionEntry>;
  onSaveReflection: (entry: SavedReflectionEntry) => void;
  onDeleteReflection: (targetId: string) => void;
}

export const ReflectWithGeminiPanel: React.FC<ReflectWithGeminiPanelProps> = ({
  projects,
  chapters,
  selectedTargetId,
  onSelectTarget,
  reflections,
  onSaveReflection,
  onDeleteReflection,
}) => {
  const [achievement, setAchievement] = useState('');
  const [technicalLearning, setTechnicalLearning] = useState('');
  const [humanImpact, setHumanImpact] = useState('');
  const [personalNote, setPersonalNote] = useState('');
  const [aiMeta, setAiMeta] = useState<{ model?: string; generatedAt?: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const resolvedTarget = useMemo(() => {
    const project = projects.find((p) => p.id === selectedTargetId);
    if (project) {
      return {
        type: 'project' as const,
        id: project.id,
        title: project.title,
        subtitle: project.subtitle,
        summary: project.summary,
        statusLabel: STATUS_LABELS[project.status],
        displayDate: project.displayDate,
        categories: project.categories,
        milestones: project.milestones.map((m) => `${m.date}: ${m.title}`),
        limitationDisclosure: project.limitationDisclosure,
      };
    }
    const chapter = chapters.find((c) => c.id === selectedTargetId);
    if (chapter) {
      return {
        type: 'chapter' as const,
        id: chapter.id,
        title: `Chapter ${chapter.romanNumeral} — ${chapter.title}`,
        subtitle: chapter.periodLabel,
        summary: chapter.narrative,
        statusLabel: 'Chronicle Chapter',
        displayDate: chapter.periodLabel,
        categories: [] as string[],
        milestones: [chapter.epigraph],
        limitationDisclosure:
          'Chapter synthesis based solely on verified public archive entries.',
      };
    }
    const fallback = projects[0];
    return {
      type: 'project' as const,
      id: fallback.id,
      title: fallback.title,
      subtitle: fallback.subtitle,
      summary: fallback.summary,
      statusLabel: STATUS_LABELS[fallback.status],
      displayDate: fallback.displayDate,
      categories: fallback.categories,
      milestones: fallback.milestones.map((m) => `${m.date}: ${m.title}`),
      limitationDisclosure: fallback.limitationDisclosure,
    };
  }, [selectedTargetId, projects, chapters]);

  // Hydrate editor from saved reflections when switching target
  useEffect(() => {
    const existing = reflections[resolvedTarget.id];
    setErrorMessage(null);
    setSaveFeedback(null);
    if (existing) {
      setAchievement(existing.achievement);
      setTechnicalLearning(existing.technicalLearning);
      setHumanImpact(existing.humanImpact);
      setPersonalNote(existing.personalNote);
      setAiMeta(
        existing.isAiGenerated
          ? { model: existing.aiModel, generatedAt: existing.aiGeneratedAt }
          : null
      );
    } else {
      setAchievement('');
      setTechnicalLearning('');
      setHumanImpact('');
      setPersonalNote('');
      setAiMeta(null);
    }
  }, [resolvedTarget.id, reflections]);

  const handleGenerateReflection = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    setSaveFeedback(null);
    try {
      // Strictly send only public archive metadata for the selected entry
      const response = await fetch('/api/chronicle/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryType: resolvedTarget.type,
          title: resolvedTarget.title,
          subtitle: resolvedTarget.subtitle,
          summary: resolvedTarget.summary,
          status: resolvedTarget.statusLabel,
          displayDate: resolvedTarget.displayDate,
          categories: resolvedTarget.categories,
          milestones: resolvedTarget.milestones.slice(0, 6),
          limitationDisclosure: resolvedTarget.limitationDisclosure,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'The reflection server endpoint is not available in this static hosting view. You can write, save, and export your personal reflection offline below.'
        );
      }

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          payload?.error ||
            'Gemini reflection is currently unavailable. Your personal reflection notebook remains fully usable offline.'
        );
      }

      const data = payload as GeminiReflectionOutput;
      setAchievement(data.achievement || '');
      setTechnicalLearning(data.technicalLearning || '');
      setHumanImpact(data.humanImpact || '');
      setAiMeta({
        model: data.model || 'gemini-helium',
        generatedAt: data.generatedAt || new Date().toISOString(),
      });
      setSaveFeedback('AI interpretation drafted. Review or edit before saving.');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the Gemini reflection service. Write and save your reflection offline below.';
      setErrorMessage(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    const entry: SavedReflectionEntry = {
      targetId: resolvedTarget.id,
      targetTitle: resolvedTarget.title,
      targetType: resolvedTarget.type,
      achievement: achievement.trim(),
      technicalLearning: technicalLearning.trim(),
      humanImpact: humanImpact.trim(),
      personalNote: personalNote.trim(),
      isAiGenerated: Boolean(aiMeta),
      aiModel: aiMeta?.model,
      aiGeneratedAt: aiMeta?.generatedAt,
      updatedAt: new Date().toISOString(),
    };
    onSaveReflection(entry);
    setSaveFeedback('Saved locally to your browser archive.');
  };

  const handleReset = () => {
    onDeleteReflection(resolvedTarget.id);
    setAchievement('');
    setTechnicalLearning('');
    setHumanImpact('');
    setPersonalNote('');
    setAiMeta(null);
    setErrorMessage(null);
    setSaveFeedback('Cleared saved entry for this item.');
  };

  const buildMarkdown = () => {
    const originLine = aiMeta
      ? `_AI-generated interpretation (${aiMeta.model || 'Gemini'}) · ${new Date(
          aiMeta.generatedAt || Date.now()
        ).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}_`
      : '_Author reflection (written locally)_';

    return [
      `# ${resolvedTarget.title}`,
      `${resolvedTarget.displayDate} · ${resolvedTarget.statusLabel}`,
      originLine,
      '',
      '## Achievement',
      achievement.trim() || '—',
      '',
      '## Technical Learning',
      technicalLearning.trim() || '—',
      '',
      '## Human Impact',
      humanImpact.trim() || '—',
      '',
      '## Personal Note',
      personalNote.trim() || '—',
    ].join('\n');
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      setSaveFeedback('Clipboard copy blocked by browser; use Export JSON instead.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            targetId: resolvedTarget.id,
            targetTitle: resolvedTarget.title,
            targetType: resolvedTarget.type,
            achievement: achievement.trim(),
            technicalLearning: technicalLearning.trim(),
            humanImpact: humanImpact.trim(),
            personalNote: personalNote.trim(),
            isAiGenerated: Boolean(aiMeta),
            aiModel: aiMeta?.model,
            aiGeneratedAt: aiMeta?.generatedAt,
            exportedAt: new Date().toISOString(),
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zenieverse-reflection-${resolvedTarget.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasContent = Boolean(
    achievement.trim() || technicalLearning.trim() || humanImpact.trim() || personalNote.trim()
  );

  return (
    <div className="border border-white/12 bg-[#0B0F18]/90 p-6 sm:p-8 lg:p-10 space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-white/10">
        <div className="space-y-2 max-w-xl">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A]">
            Reflect with Gemini · Personal Notebook
          </div>
          <h3 className="text-2xl sm:text-3xl font-serif text-[#F4EFE6]">
            Interpret an entry, then make it your own
          </h3>
          <p className="text-sm text-[#F4EFE6]/65 leading-relaxed">
            Sends only the selected entry’s public archive metadata to generate a concise draft on
            achievement, technical learning, and human impact. On static GitHub Pages builds,
            reflection editing, local saving, and export work completely offline.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateReflection}
          disabled={isGenerating}
          className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#D4AF6A] text-[#07090F] text-sm font-semibold hover:bg-[#E5C98E] disabled:opacity-60 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E5C98E]"
        >
          <Sparkles className="w-4 h-4" />
          {isGenerating ? 'Drafting interpretation...' : 'Reflect with Gemini'}
        </button>
      </div>

      {/* Entry selector */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label
          htmlFor="chronicle-reflect-target"
          className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6]/55 shrink-0"
        >
          Archive Entry
        </label>
        <select
          id="chronicle-reflect-target"
          value={resolvedTarget.id}
          onChange={(e) => onSelectTarget(e.target.value)}
          className="w-full sm:max-w-md min-h-[44px] px-3.5 bg-[#121826] border border-white/15 text-sm text-[#F4EFE6] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
        >
          <optgroup label="2026 Projects">
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.accessionNumber} — {p.title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Timeline Chapters">
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                Chapter {c.romanNumeral} — {c.title}
              </option>
            ))}
          </optgroup>
        </select>
        {reflections[resolvedTarget.id] && (
          <span className="font-mono text-[11px] text-[#E5C98E]/80">Saved in browser</span>
        )}
      </div>

      {/* Honest AI label or unavailable notice */}
      {aiMeta && (
        <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 border-y border-[#D4AF6A]/25 text-xs text-[#E5C98E]">
          <span>
            AI-generated interpretation ({aiMeta.model || 'Gemini'}) — review and edit freely before
            publishing.
          </span>
          {aiMeta.generatedAt && (
            <span className="font-mono tabular-nums text-[#E5C98E]/70">
              {new Date(aiMeta.generatedAt).toLocaleString()}
            </span>
          )}
        </div>
      )}

      {errorMessage && (
        <div
          role="status"
          className="flex items-start gap-3 p-4 border border-amber-400/30 bg-amber-950/25 text-sm text-amber-100/90"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 text-amber-300 shrink-0" />
          <p className="leading-relaxed">{errorMessage}</p>
        </div>
      )}

      {/* Editable fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <label
            htmlFor="reflect-achievement"
            className="block font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4AF6A]"
          >
            Achievement
          </label>
          <textarea
            id="reflect-achievement"
            rows={5}
            value={achievement}
            onChange={(e) => setAchievement(e.target.value)}
            placeholder="What concrete artifact or milestone stands out?"
            className="w-full p-3.5 bg-[#101622] border border-white/12 text-sm leading-relaxed text-[#F4EFE6] placeholder:text-[#F4EFE6]/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="reflect-learning"
            className="block font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4AF6A]"
          >
            Technical Learning
          </label>
          <textarea
            id="reflect-learning"
            rows={5}
            value={technicalLearning}
            onChange={(e) => setTechnicalLearning(e.target.value)}
            placeholder="What architectural lesson will carry into 2027?"
            className="w-full p-3.5 bg-[#101622] border border-white/12 text-sm leading-relaxed text-[#F4EFE6] placeholder:text-[#F4EFE6]/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="reflect-impact"
            className="block font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4AF6A]"
          >
            Human Impact
          </label>
          <textarea
            id="reflect-impact"
            rows={5}
            value={humanImpact}
            onChange={(e) => setHumanImpact(e.target.value)}
            placeholder="Who does this help, and what care boundary matters?"
            className="w-full p-3.5 bg-[#101622] border border-white/12 text-sm leading-relaxed text-[#F4EFE6] placeholder:text-[#F4EFE6]/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="reflect-personal"
          className="block font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6]/60"
        >
          Personal Note (never sent to Gemini)
        </label>
        <textarea
          id="reflect-personal"
          rows={3}
          value={personalNote}
          onChange={(e) => setPersonalNote(e.target.value)}
          placeholder="Private journal note saved only in your browser localStorage..."
          className="w-full p-3.5 bg-[#101622] border border-white/12 text-sm leading-relaxed text-[#F4EFE6] placeholder:text-[#F4EFE6]/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasContent}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-[#D4AF6A]/60 text-[#E5C98E] text-sm hover:bg-[#D4AF6A]/10 disabled:opacity-40 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          >
            <Save className="w-4 h-4" />
            Save locally
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            disabled={!hasContent}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-white/15 text-[#F4EFE6]/85 text-sm hover:border-[#D4AF6A] hover:text-[#E5C98E] disabled:opacity-40 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          >
            {copiedMd ? <Check className="w-4 h-4 text-[#E5C98E]" /> : <Copy className="w-4 h-4" />}
            {copiedMd ? 'Copied Markdown' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={!hasContent}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-white/15 text-[#F4EFE6]/85 text-sm hover:border-[#D4AF6A] hover:text-[#E5C98E] disabled:opacity-40 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>
          {hasContent && (
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#F4EFE6]/55 hover:text-[#F4EFE6] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        {saveFeedback && (
          <p className="text-xs font-mono text-[#E5C98E]/85" role="status">
            {saveFeedback}
          </p>
        )}
      </div>
    </div>
  );
};
