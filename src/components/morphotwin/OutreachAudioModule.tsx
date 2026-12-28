import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  TriangleAlert,
} from 'lucide-react';
import type {
  AudioSegment,
  CompatibilityResult,
  MorphoTwinProfile,
  OutreachRecord,
  OutreachStage,
  OutreachTrack,
  PerfusionResult,
  RheologyResult,
} from './types';
import {
  buildLocalCopilotFallback,
  buildOutreachCsv,
  generateAudioScriptSegments,
  triggerFileDownload,
} from './engine';

interface OutreachAudioModuleProps {
  profile: MorphoTwinProfile;
  compat: CompatibilityResult;
  rheology: RheologyResult;
  perfusion: PerfusionResult;
  outreach: OutreachRecord[];
  geminiConfigured: boolean | null;
  onUpdateOutreach: (id: string, patch: Partial<OutreachRecord>) => void;
  onAddOutreach: (record: OutreachRecord) => void;
}

const RATES = [1.0, 1.25, 1.5, 1.75, 2.0];
const STAGES: OutreachStage[] = ['Targeted', 'Contacted', 'Technical Call', 'MTA / LOI', 'Submitted', 'Won', 'Parked'];

export const OutreachAudioModule: React.FC<OutreachAudioModuleProps> = ({
  profile,
  compat,
  rheology,
  perfusion,
  outreach,
  geminiConfigured,
  onUpdateOutreach,
  onAddOutreach,
}) => {
  const [trackFilter, setTrackFilter] = useState<'all' | OutreachTrack>('all');
  const [selectedId, setSelectedId] = useState<string>(outreach[0]?.id || '');
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftBanner, setDraftBanner] = useState<string | null>(null);
  const [draftSource, setDraftSource] = useState<'gemini' | 'local_fallback' | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newOrg, setNewOrg] = useState('');
  const [newName, setNewName] = useState('');
  const [newTrack, setNewTrack] = useState<OutreachTrack>('perfusion_core');

  // Audio Hub state
  const [segments, setSegments] = useState<AudioSegment[]>(() =>
    generateAudioScriptSegments(profile, compat, rheology, perfusion, outreach)
  );
  const [activeSegIdx, setActiveSegIdx] = useState(0);
  const [rate, setRate] = useState(1.25);
  const [speechState, setSpeechState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [speechSupported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
  );
  const manualStopRef = useRef(false);

  const filtered = useMemo(
    () => (trackFilter === 'all' ? outreach : outreach.filter((o) => o.track === trackFilter)),
    [outreach, trackFilter]
  );

  const selectedRecord = outreach.find((o) => o.id === selectedId) || filtered[0] || outreach[0];

  // Clean up speechSynthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = () => {
    manualStopRef.current = true;
    if (speechSupported) window.speechSynthesis.cancel();
    setSpeechState('idle');
  };

  const speakSegment = (index: number, playbackRate = rate) => {
    const seg = segments[index];
    if (!seg || !speechSupported) return;
    manualStopRef.current = true;
    window.speechSynthesis.cancel();
    setActiveSegIdx(index);

    const utter = new SpeechSynthesisUtterance(`${seg.title}. ${seg.text}`);
    utter.rate = playbackRate;
    utter.pitch = 1.0;

    manualStopRef.current = false;
    utter.onend = () => {
      if (manualStopRef.current) return;
      if (index < segments.length - 1) {
        speakSegment(index + 1, playbackRate);
      } else {
        setSpeechState('idle');
      }
    };
    utter.onerror = () => {
      setSpeechState('idle');
    };

    window.speechSynthesis.speak(utter);
    setSpeechState('playing');
  };

  const handlePlayPause = () => {
    if (!speechSupported) return;
    if (speechState === 'playing') {
      window.speechSynthesis.pause();
      setSpeechState('paused');
    } else if (speechState === 'paused') {
      window.speechSynthesis.resume();
      setSpeechState('playing');
    } else {
      speakSegment(activeSegIdx, rate);
    }
  };

  const handleRateChange = (nextRate: number) => {
    setRate(nextRate);
    if (speechState === 'playing') {
      speakSegment(activeSegIdx, nextRate);
    }
  };

  const handleStep = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(segments.length - 1, activeSegIdx + delta));
    setActiveSegIdx(nextIdx);
    if (speechState === 'playing') {
      speakSegment(nextIdx, rate);
    }
  };

  const handleRegenerateScript = () => {
    stopAudio();
    const fresh = generateAudioScriptSegments(profile, compat, rheology, perfusion, outreach);
    setSegments(fresh);
    setActiveSegIdx(0);
  };

  const handleGenerateDraft = async () => {
    if (!selectedRecord) return;
    setDraftLoading(true);
    setDraftBanner(null);

    try {
      const resp = await fetch('/api/morphotwin/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'outreach_draft',
          profileName: profile.name,
          contextSummary: `${profile.tagline}. Wedge: ${profile.beachhead.applicationWedge}. Score: ${compat.overallScore}/100. O2 diffusion radius: ${perfusion.maxDiffusionRadiusUm} µm.`,
          metricsSummary: `Viability: ${rheology.predictedViabilityPct}% (${rheology.viabilityRiskBand}), Shear: ${rheology.wallShearStressPa} Pa, COGS: $${perfusion.cogsPerConstructUsd}/construct.`,
          recipient: {
            name: selectedRecord.name,
            organization: selectedRecord.organization,
            track: selectedRecord.track,
            stage: selectedRecord.stage,
          },
          prompt: `Focus area: ${selectedRecord.focusArea}. Funding/Value: ${selectedRecord.fundingOrValue}. Notes: ${selectedRecord.notes}`,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data?.ok && data?.text) {
        onUpdateOutreach(selectedRecord.id, { lastDraft: data.text });
        setDraftSource('gemini');
      } else {
        const fallback = buildLocalCopilotFallback('outreach_draft', profile, rheology, perfusion, compat, {
          name: selectedRecord.name,
          organization: selectedRecord.organization,
          track: selectedRecord.track,
          stage: selectedRecord.stage,
        });
        onUpdateOutreach(selectedRecord.id, { lastDraft: fallback });
        setDraftSource('local_fallback');
        setDraftBanner(
          data?.error || 'Server Gemini key is not configured. Generated deterministic local outreach draft.'
        );
      }
    } catch {
      const fallback = buildLocalCopilotFallback('outreach_draft', profile, rheology, perfusion, compat, {
        name: selectedRecord.name,
        organization: selectedRecord.organization,
        track: selectedRecord.track,
        stage: selectedRecord.stage,
      });
      onUpdateOutreach(selectedRecord.id, { lastDraft: fallback });
      setDraftSource('local_fallback');
      setDraftBanner('Copilot endpoint unavailable. Generated deterministic local outreach draft.');
    } finally {
      setDraftLoading(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newOrg.trim()) return;
    const id = `out-${Date.now()}`;
    onAddOutreach({
      id,
      name: newName.trim(),
      organization: newOrg.trim(),
      track: newTrack,
      stage: 'Targeted',
      followUpDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      fundingOrValue: 'TBD Scope',
      focusArea: profile.beachhead.applicationWedge,
      templateSubject: `Collaboration Inquiry — ${profile.shortLabel} Benchmark`,
      templateBody: `Hello ${newName.trim()},\n\nWe are developing ${profile.name} and would welcome a brief 20-minute scoping call on collaboration criteria.\n\nBest regards,\nMorphoTwin Translational Team`,
      notes: '',
    });
    setSelectedId(id);
    setNewName('');
    setNewOrg('');
    setShowAddForm(false);
  };

  const activeSeg = segments[activeSegIdx] || segments[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Grants, Consortia, Cores &amp; Web Speech Briefings
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            Outreach, Grants &amp; Fast-Listen Audio Hub
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Manage NIH/NIBIB SBIR, ARPA-H PRINT, Horizon Europe, perfusion cores, and CRO outreach alongside hands-free briefing playback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => triggerFileDownload('morphotwin-outreach-pipeline.csv', buildOutreachCsv(outreach), 'text/csv;charset=utf-8')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Partner
          </button>
        </div>
      </div>

      {/* Fast-Listen Audio Hub */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono uppercase text-cyan-700 dark:text-cyan-400">
              Fast-Listen Audio Hub · Web Speech API
            </span>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {activeSeg?.title} ({activeSegIdx + 1}/{segments.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={handleRegenerateScript}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Regenerate Script from Active Brief
          </button>
        </div>

        {!speechSupported && (
          <div className="border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            This browser does not expose window.speechSynthesis. You can still read and regenerate the briefing script below.
          </div>
        )}

        <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 leading-relaxed">
          {activeSeg?.text}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={activeSegIdx === 0}
              aria-label="Previous segment"
              className="p-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handlePlayPause}
              disabled={!speechSupported}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {speechState === 'playing' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {speechState === 'playing' ? 'Pause' : speechState === 'paused' ? 'Resume' : 'Play'}
            </button>
            <button
              type="button"
              onClick={stopAudio}
              disabled={!speechSupported || speechState === 'idle'}
              aria-label="Stop playback"
              className="p-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              disabled={activeSegIdx >= segments.length - 1}
              aria-label="Next segment"
              className="p-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Speed Selector */}
          <div className="flex items-center gap-1 font-mono text-xs">
            <span className="text-slate-500 mr-1.5">Speed</span>
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRateChange(r)}
                className={`px-2 py-1 border tabular-nums ${
                  rate === r
                    ? 'border-slate-900 dark:border-cyan-400 bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {r.toFixed(r % 1 === 0 ? 1 : 2).replace(/0$/, '')}x
              </button>
            ))}
          </div>
        </div>

        {/* Segment Jump Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          {segments.map((seg, idx) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => {
                setActiveSegIdx(idx);
                if (speechState === 'playing') speakSegment(idx, rate);
              }}
              className={`text-left px-3 py-2 border text-xs transition-colors ${
                idx === activeSegIdx
                  ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/20 text-slate-900 dark:text-slate-50'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <div className="font-mono text-[10px] uppercase text-slate-500">0{idx + 1} · {seg.category}</div>
              <div className="font-medium truncate mt-0.5">{seg.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Add Partner Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input
            type="text"
            placeholder="Program or Contact Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            placeholder="Organization"
            value={newOrg}
            onChange={(e) => setNewOrg(e.target.value)}
            className="px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <select
            value={newTrack}
            onChange={(e) => setNewTrack(e.target.value as OutreachTrack)}
            className="px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="grant">Grant</option>
            <option value="consortium">Consortium</option>
            <option value="perfusion_core">Perfusion Core</option>
            <option value="bioink_cro">Bioink / CRO</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950"
          >
            Save to Pipeline
          </button>
        </form>
      )}

      {/* Pipeline Filter & Split View */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All'],
                ['grant', 'Grants'],
                ['consortium', 'Consortia'],
                ['perfusion_core', 'Perfusion Cores'],
                ['bioink_cro', 'Bioink / CRO'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTrackFilter(id)}
                className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  trackFilter === id
                    ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((item) => {
              const active = selectedRecord?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`p-4 cursor-pointer transition-colors ${
                    active ? 'bg-cyan-50/50 dark:bg-cyan-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {item.organization} · {item.fundingOrValue}
                      </div>
                    </div>
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={item.stage}
                        onChange={(e) => onUpdateOutreach(item.id, { stage: e.target.value as OutreachStage })}
                        className="px-2 py-1 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={item.followUpDate}
                        onChange={(e) => onUpdateOutreach(item.id, { followUpDate: e.target.value })}
                        className="px-2 py-1 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Record Template & Draft */}
        {selectedRecord && (
          <div className="xl:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase text-slate-500">
                  {selectedRecord.track.replace('_', ' ')} · Follow-up {selectedRecord.followUpDate}
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedRecord.organization}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleGenerateDraft}
                disabled={draftLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {draftLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Draft with AI
              </button>
            </div>

            {(draftBanner || geminiConfigured === false) && (
              <div className="border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <TriangleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  {draftBanner || 'No server Gemini key configured — Draft with AI uses a transparent deterministic local template.'}
                </span>
              </div>
            )}

            <label className="block space-y-1 text-xs">
              <span className="text-slate-500">Template Subject</span>
              <input
                type="text"
                value={selectedRecord.templateSubject}
                onChange={(e) => onUpdateOutreach(selectedRecord.id, { templateSubject: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-slate-500">Editable Outreach Body</span>
              <textarea
                rows={7}
                value={selectedRecord.lastDraft ?? selectedRecord.templateBody}
                onChange={(e) =>
                  onUpdateOutreach(
                    selectedRecord.id,
                    selectedRecord.lastDraft !== undefined
                      ? { lastDraft: e.target.value }
                      : { templateBody: e.target.value }
                  )
                }
                className="w-full px-3 py-2 font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 leading-relaxed"
              />
            </label>
            {draftSource && (
              <div className="text-[11px] font-mono text-slate-500">
                Draft source: {draftSource === 'gemini' ? 'Live Gemini (gemini-helium)' : 'Deterministic local fallback'}
              </div>
            )}
            <label className="block space-y-1 text-xs">
              <span className="text-slate-500">Call / Grant Notes</span>
              <textarea
                rows={2}
                value={selectedRecord.notes}
                onChange={(e) => onUpdateOutreach(selectedRecord.id, { notes: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
