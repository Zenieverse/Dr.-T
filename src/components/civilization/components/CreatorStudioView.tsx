import React, { useState } from 'react';
import { CheckCircle2, Download, Plus, Save, Trash2 } from 'lucide-react';
import { BOOK_SECTIONS, VIDEO_FORMAT_LABELS } from '../data/curriculum';
import { RESEARCH_SOURCES } from '../data/researchLibrary';
import {
  buildSrtContent,
  buildVttContent,
  isSafeExternalUrl,
  triggerTextDownload,
} from '../services/civilizationService';
import {
  CivLang,
  CreatorStudioDraft,
  ProductionStatus,
  VideoFormatType,
} from '../types';

interface CreatorStudioViewProps {
  lang: CivLang;
  userId: string | null;
  drafts: CreatorStudioDraft[];
  storageSource: 'guest_local' | 'firestore' | 'auth_local_fallback';
  onSaveDraft: (draft: CreatorStudioDraft) => Promise<void>;
  onDeleteDraft: (draftId: string) => Promise<void>;
}

const PIPELINE_STEPS: Array<{ num: number; en: string; vi: string }> = [
  { num: 1, en: 'Select section', vi: 'Chọn chương' },
  { num: 2, en: 'Research links', vi: 'Nguồn nghiên cứu' },
  { num: 3, en: 'Bilingual script', vi: 'Kịch bản EN/VI' },
  { num: 4, en: 'Storyboard scenes', vi: 'Storyboard từng cảnh' },
  { num: 5, en: 'Visual prompts', vi: 'Gợi ý hình ảnh' },
  { num: 6, en: 'Narration text', vi: 'Lời dẫn thu âm' },
  { num: 7, en: 'Export SRT/VTT', vi: 'Xuất phụ đề SRT/VTT' },
  { num: 8, en: 'Editing status', vi: 'Trạng thái dựng phim' },
  { num: 9, en: 'Factual checklist', vi: 'Kiểm duyệt sự thật' },
  { num: 10, en: 'Publish gate', vi: 'Cổng xuất bản' },
];

function makeNewDraft(userId: string | null, sectionId = 1): CreatorStudioDraft {
  const sec = BOOK_SECTIONS.find((s) => s.id === sectionId) || BOOK_SECTIONS[0];
  const now = new Date().toISOString();
  return {
    id: `civ-draft-${Date.now()}`,
    userId: userId || 'guest',
    sectionId: sec.id,
    title: `${sec.code} — ${sec.title.en}`,
    topicNotes: sec.whyItMatters.en,
    format: sec.videoFormat,
    status: 'draft',
    scriptEn: `Hook: Why does ${sec.title.en} matter?\nCore Idea: ${sec.overview.en}`,
    scriptVi: `Mở đầu: Vì sao ${sec.title.vi} quan trọng?\nÝ chính: ${sec.overview.vi}`,
    narrationEn: sec.overview.en,
    narrationVi: sec.overview.vi,
    scenes: [
      {
        sceneNumber: 1,
        durationSeconds: 30,
        visualPrompt: `Deep navy and parchment diagram introducing ${sec.title.en}`,
        narrationEn: sec.whyItMatters.en,
        narrationVi: sec.whyItMatters.vi,
        subtitleCue: sec.subtitle.en,
      },
    ],
    factualChecklist: {
      sourcesVerified: false,
      noCopyrightedText: false,
      bilingualTermsChecked: false,
      noFabricatedMedia: true,
    },
    videoUrlOverride: '',
    createdAt: now,
    updatedAt: now,
  };
}

export const CreatorStudioView: React.FC<CreatorStudioViewProps> = ({
  lang,
  userId,
  drafts,
  storageSource,
  onSaveDraft,
  onDeleteDraft,
}) => {
  const [draft, setDraft] = useState<CreatorStudioDraft>(
    () => drafts[0] || makeNewDraft(userId, 1)
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const sectionSources = RESEARCH_SOURCES.filter((s) => s.sectionIds.includes(draft.sectionId));
  const allChecksPassed = Object.values(draft.factualChecklist).every(Boolean);
  const canPublish = allChecksPassed && isSafeExternalUrl(draft.videoUrlOverride);

  const handleSave = async () => {
    const safeStatus: ProductionStatus =
      draft.status === 'published' && !canPublish ? 'reviewed' : draft.status;
    const toSave = { ...draft, status: safeStatus, updatedAt: new Date().toISOString() };
    setDraft(toSave);
    await onSaveDraft(toSave);
    setSavedNotice(
      lang === 'vi'
        ? `Đã lưu (${storageSource === 'firestore' ? 'Firestore' : 'Cục bộ'}).`
        : `Saved (${storageSource === 'firestore' ? 'Firestore' : 'Local storage'}).`
    );
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleAddScene = () => {
    setDraft((prev) => ({
      ...prev,
      scenes: [
        ...prev.scenes,
        {
          sceneNumber: prev.scenes.length + 1,
          durationSeconds: 30,
          visualPrompt: '',
          narrationEn: '',
          narrationVi: '',
          subtitleCue: '',
        },
      ],
    }));
  };

  const handleExportSubtitles = (format: 'srt' | 'vtt') => {
    let cursor = 0;
    const cues = draft.scenes.map((scene) => {
      const startSeconds = cursor;
      cursor += Math.max(5, scene.durationSeconds);
      return {
        startSeconds,
        endSeconds: cursor,
        en: scene.narrationEn || scene.subtitleCue || draft.title,
        vi: scene.narrationVi || scene.subtitleCue || draft.title,
      };
    });
    const content = format === 'srt' ? buildSrtContent(cues, lang) : buildVttContent(cues, lang);
    triggerTextDownload(`${draft.id}-${lang}.${format}`, content);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B1526]/12 pb-4">
        <div>
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
            {lang === 'vi' ? 'Xưởng Biên tập · Quy trình Sản xuất 10 Bước' : 'Creator Studio · 10-Step Production Pipeline'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
            {lang === 'vi'
              ? 'Phân biệt rõ bản thảo, đã duyệt, đã dựng và đã xuất bản'
              : 'Distinct states for draft, reviewed, rendered, and published lessons'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDraft(makeNewDraft(userId, draft.sectionId))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1526]/20 bg-white px-3.5 py-2 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Bản thảo mới' : 'New Draft'}</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1526] hover:bg-[#14233C] px-4 py-2 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#C9A24B]" />
            <span>{lang === 'vi' ? 'Lưu bản thảo' : 'Save Draft'}</span>
          </button>
        </div>
      </div>

      {/* 10-step indicator bar */}
      <div className="flex flex-wrap gap-2 text-[11px] font-sans">
        {PIPELINE_STEPS.map((st) => (
          <span
            key={st.num}
            className="rounded-lg bg-white border border-[#0B1526]/12 px-2.5 py-1 text-[#334155] tabular-nums"
          >
            <strong className="text-[#8B6A21]">{st.num}.</strong> {st[lang]}
          </span>
        ))}
      </div>

      {savedNotice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-2 text-xs font-sans font-semibold text-emerald-900">
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved drafts rail */}
        <aside className="lg:col-span-3 rounded-2xl bg-white border border-[#0B1526]/12 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#0B1526]/10 bg-[#FBF9F4] text-xs font-sans font-bold uppercase tracking-wider text-[#0B1526]">
            {lang === 'vi' ? `Bản thảo (${drafts.length})` : `Saved Drafts (${drafts.length})`}
          </div>
          <div className="divide-y divide-[#0B1526]/8 max-h-[420px] overflow-y-auto">
            {drafts.length === 0 ? (
              <p className="p-4 text-xs font-sans text-[#64748B]">
                {lang === 'vi' ? 'Chưa có bản thảo đã lưu.' : 'No drafts saved yet.'}
              </p>
            ) : (
              drafts.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 flex items-start justify-between gap-2 ${
                    item.id === draft.id ? 'bg-[#F7F2E7]' : 'hover:bg-[#FBF9F4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setDraft(item)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="font-sans text-xs font-bold text-[#0B1526] truncate">{item.title}</div>
                    <div className="font-mono text-[10px] uppercase text-[#8B6A21]">{item.status}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(item.id)}
                    aria-label="Delete draft"
                    className="text-[#64748B] hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Editor */}
        <div className="lg:col-span-9 rounded-2xl bg-white border border-[#0B1526]/12 p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
              <span>{lang === 'vi' ? '1. Chương liên kết' : '1. Section'}</span>
              <select
                value={draft.sectionId}
                onChange={(e) => setDraft({ ...draft, sectionId: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#0B1526]/20 px-3 py-2 text-sm"
              >
                {BOOK_SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.title[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
              <span>{lang === 'vi' ? 'Định dạng video' : 'Format'}</span>
              <select
                value={draft.format}
                onChange={(e) => setDraft({ ...draft, format: e.target.value as VideoFormatType })}
                className="w-full rounded-xl border border-[#0B1526]/20 px-3 py-2 text-sm"
              >
                {Object.entries(VIDEO_FORMAT_LABELS).map(([key, labels]) => (
                  <option key={key} value={key}>
                    {labels[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
              <span>{lang === 'vi' ? '8. Trạng thái sản xuất' : '8. Production Status'}</span>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as ProductionStatus })}
                className="w-full rounded-xl border border-[#0B1526]/20 px-3 py-2 text-sm"
              >
                <option value="draft">draft</option>
                <option value="reviewed">reviewed</option>
                <option value="rendered">rendered</option>
                <option value="published" disabled={!canPublish}>
                  published {!canPublish ? '(locked)' : ''}
                </option>
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
            <span>{lang === 'vi' ? 'Tiêu đề bài học' : 'Lesson Working Title'}</span>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full rounded-xl border border-[#0B1526]/20 px-3 py-2 text-sm"
            />
          </label>

          <div className="text-xs font-sans text-[#475569] rounded-xl bg-[#FBF9F4] p-3 border border-[#0B1526]/8">
            <strong className="text-[#0B1526]">{lang === 'vi' ? '2. Nguồn nghiên cứu gợi ý:' : '2. Linked research references:'}</strong>{' '}
            {sectionSources.map((s) => s.publisher).join(', ') || 'Hungry Minds'}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
              <span>3. Script (EN)</span>
              <textarea
                rows={4}
                value={draft.scriptEn}
                onChange={(e) => setDraft({ ...draft, scriptEn: e.target.value })}
                className="w-full rounded-xl border border-[#0B1526]/20 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-sans font-semibold text-[#0B1526]">
              <span>3. Kịch bản (VI)</span>
              <textarea
                rows={4}
                value={draft.scriptVi}
                onChange={(e) => setDraft({ ...draft, scriptVi: e.target.value })}
                className="w-full rounded-xl border border-[#0B1526]/20 px-3 py-2 text-sm font-normal"
              />
            </label>
          </div>

          {/* Scenes */}
          <div className="space-y-3 pt-2 border-t border-[#0B1526]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#0B1526]">
                {lang === 'vi' ? '4–6. Storyboard, Hình ảnh & Lời dẫn' : '4–6. Storyboard, Visual Prompts & Narration'}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddScene}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#0B1526]/20 px-2.5 py-1 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'vi' ? 'Thêm cảnh' : 'Add Scene'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportSubtitles('srt')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F7F2E7] px-2.5 py-1 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#8B6A21]" />
                  <span>7. SRT</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportSubtitles('vtt')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F7F2E7] px-2.5 py-1 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#8B6A21]" />
                  <span>7. VTT</span>
                </button>
              </div>
            </div>

            {draft.scenes.map((scene, idx) => (
              <div key={idx} className="rounded-xl border border-[#0B1526]/10 bg-[#FBF9F4] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#8B6A21]">
                  <span>SCENE {scene.sceneNumber}</span>
                  <span>{scene.durationSeconds}s</span>
                </div>
                <input
                  type="text"
                  placeholder={lang === 'vi' ? '5. Gợi ý tạo hình ảnh...' : '5. Visual generation prompt...'}
                  value={scene.visualPrompt}
                  onChange={(e) => {
                    const next = [...draft.scenes];
                    next[idx] = { ...scene, visualPrompt: e.target.value };
                    setDraft({ ...draft, scenes: next });
                  }}
                  className="w-full rounded-lg border border-[#0B1526]/15 bg-white px-3 py-1.5 text-xs font-sans"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="6. Narration (EN)"
                    value={scene.narrationEn}
                    onChange={(e) => {
                      const next = [...draft.scenes];
                      next[idx] = { ...scene, narrationEn: e.target.value };
                      setDraft({ ...draft, scenes: next });
                    }}
                    className="rounded-lg border border-[#0B1526]/15 bg-white px-3 py-1.5 text-xs font-sans"
                  />
                  <input
                    type="text"
                    placeholder="6. Lời dẫn (VI)"
                    value={scene.narrationVi}
                    onChange={(e) => {
                      const next = [...draft.scenes];
                      next[idx] = { ...scene, narrationVi: e.target.value };
                      setDraft({ ...draft, scenes: next });
                    }}
                    className="rounded-lg border border-[#0B1526]/15 bg-white px-3 py-1.5 text-xs font-sans"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 9-10 Factual checklist + publish gate */}
          <div className="rounded-xl bg-[#F7F2E7] border border-[#C9A24B]/35 p-4 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-[#8B6A21]">
              {lang === 'vi' ? '9–10. Kiểm duyệt & Cổng Xuất bản' : '9–10. Factual Review Checklist & Publish Gate'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-sans text-[#0B1526]">
              {[
                { key: 'sourcesVerified' as const, en: 'Primary/institutional sources verified', vi: 'Đã kiểm chứng nguồn gốc' },
                { key: 'noCopyrightedText' as const, en: 'Zero copyrighted book text or art copied', vi: 'Không sao chép văn bản/tranh bản quyền' },
                { key: 'bilingualTermsChecked' as const, en: 'EN/VI terminology reviewed', vi: 'Đã rà soát thuật ngữ EN/VI' },
                { key: 'noFabricatedMedia' as const, en: 'No fabricated YouTube IDs or claims', vi: 'Không gắn mã YouTube giả' },
              ].map((chk) => (
                <label key={chk.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.factualChecklist[chk.key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        factualChecklist: { ...draft.factualChecklist, [chk.key]: e.target.checked },
                      })
                    }
                    className="accent-[#0B1526]"
                  />
                  <span>{chk[lang]}</span>
                </label>
              ))}
            </div>
            <input
              type="url"
              placeholder={
                lang === 'vi'
                  ? 'URL video chính thức HTTPS (chỉ bắt buộc khi chuyển sang published)'
                  : 'Authorized HTTPS video URL (required to unlock published status)'
              }
              value={draft.videoUrlOverride}
              onChange={(e) => setDraft({ ...draft, videoUrlOverride: e.target.value })}
              className="w-full rounded-lg border border-[#0B1526]/20 bg-white px-3 py-2 text-xs font-sans"
            />
            <p className="inline-flex items-center gap-1.5 text-[11px] font-sans text-[#475569]">
              <CheckCircle2 className={`w-3.5 h-3.5 ${canPublish ? 'text-emerald-700' : 'text-[#8B6A21]'}`} />
              <span>
                {canPublish
                  ? lang === 'vi'
                    ? 'Đủ điều kiện đánh dấu published.'
                    : 'Ready to mark as published.'
                  : lang === 'vi'
                  ? 'A script is NOT a finished video. Complete all 4 checks and attach a verified HTTPS video URL to publish.'
                  : 'A script is NOT a finished video. Complete all 4 checks and attach a verified HTTPS video URL to unlock publishing.'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
