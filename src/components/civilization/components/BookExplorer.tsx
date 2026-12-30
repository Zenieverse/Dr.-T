import React, { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, ChevronRight, Compass, Play, Search } from 'lucide-react';
import { BOOK_SECTIONS, LEARNING_PATH_LEVELS, VIDEO_FORMAT_LABELS } from '../data/curriculum';
import { ACADEMY_LESSONS } from '../data/lessons';
import { CivLang, CivViewId } from '../types';

interface BookExplorerProps {
  mode: 'book' | 'paths' | 'sections';
  lang: CivLang;
  selectedSectionId: number;
  bookmarkedSectionIds: number[];
  onSelectSection: (sectionId: number) => void;
  onToggleBookmark: (sectionId: number) => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigate: (view: CivViewId) => void;
}

export const BookExplorer: React.FC<BookExplorerProps> = ({
  mode,
  lang,
  selectedSectionId,
  bookmarkedSectionIds,
  onSelectSection,
  onToggleBookmark,
  onOpenLesson,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<number | 'all'>('all');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOOK_SECTIONS.filter((section) => {
      if (levelFilter !== 'all' && section.levelId !== levelFilter) return false;
      if (!q) return true;
      return (
        section.code.includes(q) ||
        section.title.en.toLowerCase().includes(q) ||
        section.title.vi.toLowerCase().includes(q) ||
        section.overview.en.toLowerCase().includes(q) ||
        section.overview.vi.toLowerCase().includes(q) ||
        section.keyTerms.some(
          (t) => t.en.toLowerCase().includes(q) || t.vi.toLowerCase().includes(q)
        )
      );
    });
  }, [query, levelFilter]);

  const activeSection =
    BOOK_SECTIONS.find((s) => s.id === selectedSectionId) || filteredSections[0] || BOOK_SECTIONS[0];
  const activeLevel = LEARNING_PATH_LEVELS.find((l) => l.id === activeSection.levelId);
  const activeLesson = ACADEMY_LESSONS.find((l) => l.sectionId === activeSection.id);
  const isBookmarked = bookmarkedSectionIds.includes(activeSection.id);

  if (mode === 'paths') {
    return (
      <div className="space-y-6">
        <div className="border-b border-[#0B1526]/12 pb-4">
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
            {lang === 'vi' ? 'Cấu trúc 8 Lộ trình Học tập' : 'Eight Learning Paths'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
            {lang === 'vi'
              ? 'Trình tự phát triển từ sinh tồn đến văn minh hiện đại'
              : 'Progressive curriculum from survival foundations to civic society'}
          </h2>
        </div>

        <div className="space-y-5">
          {LEARNING_PATH_LEVELS.map((level) => {
            const sections = BOOK_SECTIONS.filter((s) => level.sectionIds.includes(s.id));
            return (
              <section
                key={level.id}
                className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-3xl">
                    <p className="font-mono text-xs text-[#8B6A21] tabular-nums">
                      LEVEL 0{level.id} · {level.estimatedMinutes} {lang === 'vi' ? 'phút' : 'min'} ·{' '}
                      {sections.length} {lang === 'vi' ? 'chương' : 'sections'}
                    </p>
                    <h3 className="text-xl font-semibold text-[#0B1526]">{level.title[lang]}</h3>
                    <p className="font-sans text-sm text-[#475569] leading-relaxed">
                      {level.summary[lang]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('maps')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1526]/20 px-3 py-2 text-xs font-sans font-semibold text-[#0B1526] hover:bg-[#F7F2E7] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#8B6A21]" />
                    <span>{lang === 'vi' ? 'Mở bản đồ' : 'Knowledge map'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-[#0B1526]/8">
                  {sections.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(sec.id);
                        onNavigate('sections');
                      }}
                      className="text-left rounded-xl border border-[#0B1526]/10 hover:border-[#C9A24B] bg-[#FBF9F4] hover:bg-white p-4 transition-colors space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-mono text-[#8B6A21] tabular-nums">
                        <span>CH {sec.code}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#64748B]" />
                      </div>
                      <h4 className="font-sans text-sm font-bold text-[#0B1526]">{sec.title[lang]}</h4>
                      <p className="font-sans text-xs text-[#475569] leading-relaxed">{sec.subtitle[lang]}</p>
                    </button>
                  ))}
                </div>

                <p className="font-sans text-xs text-[#334155]">
                  <span className="font-semibold text-[#0B1526]">
                    {lang === 'vi' ? 'Cột mốc hoàn thành:' : 'Milestone:'}
                  </span>{' '}
                  {level.milestone[lang]}
                </p>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B1526]/12 pb-4">
        <div>
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
            {mode === 'book'
              ? lang === 'vi'
                ? 'Trình Khám phá Sách · 23 Mục Song ngữ'
                : 'Book Explorer · All 23 Bilingual Sections'
              : lang === 'vi'
              ? 'Chi tiết Chương học'
              : 'Section Reader & Terminology'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
            {lang === 'vi' ? 'Từ 01 Khởi đầu đến 23 Xã hội' : '01 First Things through 23 Society'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'vi' ? 'Tìm chương, thuật ngữ...' : 'Search sections or terms...'}
              aria-label={lang === 'vi' ? 'Tìm chương học' : 'Search sections'}
              className="pl-9 pr-3 py-2 rounded-xl border border-[#0B1526]/20 bg-white text-sm font-sans text-[#0B1526] placeholder:text-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#C9A24B]"
            />
          </div>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            aria-label={lang === 'vi' ? 'Lọc theo cấp độ' : 'Filter by learning path'}
            className="rounded-xl border border-[#0B1526]/20 bg-white px-3 py-2 text-sm font-sans text-[#0B1526] focus:outline-hidden focus:ring-2 focus:ring-[#C9A24B]"
          >
            <option value="all">{lang === 'vi' ? 'Tất cả 8 lộ trình' : 'All 8 paths'}</option>
            {LEARNING_PATH_LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                L0{l.id}: {l.title[lang]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Section index rail */}
        <aside className="lg:col-span-4 rounded-2xl bg-white border border-[#0B1526]/12 overflow-hidden max-h-[680px] overflow-y-auto">
          <div className="divide-y divide-[#0B1526]/8">
            {filteredSections.map((sec) => {
              const selected = sec.id === activeSection.id;
              const saved = bookmarkedSectionIds.includes(sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectSection(sec.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected ? 'bg-[#0B1526] text-[#F7F2E7]' : 'hover:bg-[#F7F2E7]/70 text-[#0B1526]'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[11px] font-mono tabular-nums ${
                        selected ? 'text-[#C9A24B]' : 'text-[#8B6A21]'
                      }`}
                    >
                      {sec.code} · {sec.eraLabel[lang]}
                    </div>
                    <div className="font-sans text-sm font-semibold truncate">{sec.title[lang]}</div>
                  </div>
                  {saved && (
                    <BookmarkCheck
                      className={`w-4 h-4 shrink-0 ${selected ? 'text-[#C9A24B]' : 'text-[#8B6A21]'}`}
                    />
                  )}
                </button>
              );
            })}
            {filteredSections.length === 0 && (
              <div className="p-6 text-center text-sm font-sans text-[#64748B]">
                {lang === 'vi' ? 'Không tìm thấy mục phù hợp.' : 'No matching sections found.'}
              </div>
            )}
          </div>
        </aside>

        {/* Active Section Reader */}
        <article className="lg:col-span-8 rounded-2xl bg-white border border-[#0B1526]/12 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0B1526]/10 pb-5">
            <div className="space-y-1.5">
              <p className="font-mono text-xs text-[#8B6A21] tabular-nums">
                SECTION {activeSection.code} · LEVEL 0{activeSection.levelId} · {activeSection.eraLabel[lang]}
              </p>
              <h3 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
                {activeSection.title[lang]}
              </h3>
              <p className="font-sans text-sm text-[#475569]">{activeSection.subtitle[lang]}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleBookmark(activeSection.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1526]/20 hover:bg-[#F7F2E7] px-3.5 py-2 text-xs font-sans font-semibold text-[#0B1526] whitespace-nowrap cursor-pointer"
              >
                {isBookmarked ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-[#8B6A21]" />
                    <span>{lang === 'vi' ? 'Đã lưu' : 'Saved'}</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>{lang === 'vi' ? 'Lưu mục' : 'Bookmark'}</span>
                  </>
                )}
              </button>
              {activeLesson && (
                <button
                  type="button"
                  onClick={() => onOpenLesson(activeLesson.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1526] hover:bg-[#14233C] px-4 py-2 text-xs font-sans font-semibold text-[#F7F2E7] whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#C9A24B]" />
                  <span>{lang === 'vi' ? 'Mở bài học' : 'Open lesson'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h4 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
                {lang === 'vi' ? 'Tổng quan' : 'Overview'}
              </h4>
              <p className="font-sans text-sm text-[#334155] leading-relaxed">
                {activeSection.overview[lang]}
              </p>
            </div>
            <div className="space-y-2 rounded-xl bg-[#F7F2E7] p-4">
              <h4 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#8B6A21]">
                {lang === 'vi' ? 'Vì sao quan trọng' : 'Why It Matters'}
              </h4>
              <p className="font-sans text-sm text-[#0B1526] leading-relaxed">
                {activeSection.whyItMatters[lang]}
              </p>
            </div>
          </div>

          {/* Core Principles */}
          <div className="space-y-2.5">
            <h4 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
              {lang === 'vi' ? 'Nguyên tắc cốt lõi' : 'Core Principles'}
            </h4>
            <ol className="space-y-2 font-sans text-sm text-[#334155] list-decimal list-inside">
              {activeSection.corePrinciples.map((principle, idx) => (
                <li key={idx} className="leading-relaxed">
                  {principle[lang]}
                </li>
              ))}
            </ol>
          </div>

          {/* Bilingual Terminology */}
          <div className="space-y-3 pt-4 border-t border-[#0B1526]/10">
            <h4 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
              {lang === 'vi' ? 'Thuật ngữ song ngữ EN / VI' : 'Bilingual Key Terminology (EN / VI)'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeSection.keyTerms.map((term, idx) => (
                <div key={idx} className="rounded-xl border border-[#0B1526]/10 bg-[#FBF9F4] p-3.5 space-y-1">
                  <div className="font-sans text-sm font-bold text-[#0B1526]">
                    {term.en} <span className="text-[#8B6A21] font-medium">/ {term.vi}</span>
                  </div>
                  <p className="font-sans text-xs text-[#475569] leading-relaxed">
                    {term.definition[lang]}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#0B1526]/8 text-xs font-sans text-[#64748B]">
            <span>
              {activeLevel?.title[lang]} ·{' '}
              {VIDEO_FORMAT_LABELS[activeSection.videoFormat]?.[lang] || activeSection.videoFormat}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="font-semibold text-[#0B1526] hover:text-[#8B6A21] cursor-pointer"
            >
              {lang === 'vi' ? 'Xem nguồn nghiên cứu →' : 'Inspect research sources →'}
            </button>
          </div>
        </article>
      </div>
    </div>
  );
};
