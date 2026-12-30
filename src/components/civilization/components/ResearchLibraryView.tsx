import React, { useMemo, useState } from 'react';
import { ExternalLink, Search, ShieldCheck } from 'lucide-react';
import {
  REQUIRED_PUBLISHERS,
  RESEARCH_SOURCES,
  SOURCE_TYPE_LABELS,
  VERIFICATION_LABELS,
} from '../data/researchLibrary';
import { isSafeExternalUrl } from '../services/civilizationService';
import { CivLang } from '../types';

interface ResearchLibraryViewProps {
  lang: CivLang;
  onOpenSection: (sectionId: number) => void;
}

export const ResearchLibraryView: React.FC<ResearchLibraryViewProps> = ({
  lang,
  onOpenSection,
}) => {
  const [query, setQuery] = useState('');
  const [publisherFilter, setPublisherFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESEARCH_SOURCES.filter((src) => {
      if (publisherFilter !== 'all' && src.publisher !== publisherFilter) return false;
      if (typeFilter !== 'all' && src.sourceType !== typeFilter) return false;
      if (!q) return true;
      return (
        src.title.toLowerCase().includes(q) ||
        src.publisher.toLowerCase().includes(q) ||
        src.note.en.toLowerCase().includes(q) ||
        src.note.vi.toLowerCase().includes(q)
      );
    });
  }, [query, publisherFilter, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#0B1526]/12 pb-4 space-y-2">
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
          {lang === 'vi' ? 'Thư viện Nghiên cứu · 14 Tổ chức Uy tín' : 'Research Library · 14 Canonical Publishers'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
          {lang === 'vi'
            ? 'Tài liệu đối chiếu đã phân loại nguồn và trạng thái xác minh'
            : 'Verified educational references with transparent source typing'}
        </h2>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'vi' ? 'Tìm tên tài liệu, tổ chức...' : 'Search titles, publishers, notes...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#0B1526]/20 bg-white text-sm font-sans text-[#0B1526]"
          />
        </div>
        <select
          value={publisherFilter}
          onChange={(e) => setPublisherFilter(e.target.value)}
          aria-label={lang === 'vi' ? 'Lọc theo tổ chức' : 'Filter by publisher'}
          className="rounded-xl border border-[#0B1526]/20 bg-white px-3 py-2 text-sm font-sans text-[#0B1526]"
        >
          <option value="all">{lang === 'vi' ? 'Tất cả 14 tổ chức' : 'All 14 publishers'}</option>
          {REQUIRED_PUBLISHERS.map((pub) => (
            <option key={pub} value={pub}>
              {pub}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label={lang === 'vi' ? 'Lọc theo loại nguồn' : 'Filter by source type'}
          className="rounded-xl border border-[#0B1526]/20 bg-white px-3 py-2 text-sm font-sans text-[#0B1526]"
        >
          <option value="all">{lang === 'vi' ? 'Mọi loại nguồn' : 'All source types'}</option>
          {Object.entries(SOURCE_TYPE_LABELS).map(([k, labels]) => (
            <option key={k} value={k}>
              {labels[lang]}
            </option>
          ))}
        </select>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((src) => {
          const safeUrl = isSafeExternalUrl(src.url);
          return (
            <article
              key={src.id}
              className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans text-[#8B6A21]">
                  <span className="font-bold">{src.publisher}</span>
                  <span className="tabular-nums text-[#64748B]">
                    {src.publicationDate || (lang === 'vi' ? 'Cập nhật liên tục' : 'Rolling')}
                  </span>
                </div>
                <h3 className="font-sans text-base font-bold text-[#0B1526] leading-snug">
                  {src.title}
                </h3>
                <p className="font-sans text-sm text-[#475569] leading-relaxed">{src.note[lang]}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-sans text-[#334155]">
                  <span>{SOURCE_TYPE_LABELS[src.sourceType]?.[lang] || src.sourceType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#0B1526] font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#8B6A21]" />
                    {VERIFICATION_LABELS[src.verificationStatus]?.[lang] || src.verificationStatus}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{src.language}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#0B1526]/8">
                <div className="flex flex-wrap gap-1.5">
                  {src.sectionIds.slice(0, 5).map((sid) => (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => onOpenSection(sid)}
                      className="rounded-md bg-[#F7F2E7] hover:bg-[#C9A24B]/30 px-2 py-0.5 text-[11px] font-mono text-[#0B1526] cursor-pointer"
                    >
                      CH {String(sid).padStart(2, '0')}
                    </button>
                  ))}
                  {src.sectionIds.length > 5 && (
                    <span className="text-[11px] font-mono text-[#64748B]">
                      +{src.sectionIds.length - 5}
                    </span>
                  )}
                </div>

                {safeUrl && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-[#0B1526] hover:text-[#8B6A21] whitespace-nowrap"
                  >
                    <span>{lang === 'vi' ? 'Mở nguồn' : 'Open'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
