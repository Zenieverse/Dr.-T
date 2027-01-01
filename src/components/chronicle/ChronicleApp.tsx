import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  Check,
  Download,
  Link2,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ARCHIVE_META,
  ARCHIVE_PROJECTS,
  CHRONICLE_CATEGORIES,
  CHRONICLE_CHAPTERS,
  CHRONICLE_STATUSES,
  CURATED_LESSONS,
  STATUS_LABELS,
  VISION_2027_HORIZONS,
  deriveChronicleStats,
} from './archiveData';
import type {
  ChronicleArchiveExport,
  ChronicleCategory,
  ChronicleProject,
  ChronicleStatus,
  SavedReflectionEntry,
} from './types';
import { ChroniclePlate } from './ChroniclePlate';
import { ProjectDetailModal } from './ProjectDetailModal';
import { ReflectWithGeminiPanel } from './ReflectWithGeminiPanel';

const STORAGE_KEY = 'zenieverse_chronicle_2026_reflections_v1';

interface ChronicleAppProps {
  standalone?: boolean;
  onReturnHome?: () => void;
}

const NAV_LINKS = [
  { id: 'chronicle-timeline', label: 'Timeline' },
  { id: 'chronicle-archive', label: 'Archive' },
  { id: 'chronicle-reflections', label: 'Reflections' },
  { id: 'chronicle-poems', label: 'Poems' },
  { id: 'chronicle-metrics', label: 'Metrics' },
  { id: 'chronicle-2027', label: '2027' },
] as const;

export const ChronicleApp: React.FC<ChronicleAppProps> = ({
  standalone = false,
  onReturnHome,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ChronicleCategory | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<ChronicleStatus | 'ALL'>('ALL');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [reflectTargetId, setReflectTargetId] = useState<string>(ARCHIVE_PROJECTS[0].id);
  const [reflections, setReflections] = useState<Record<string, SavedReflectionEntry>>({});
  const [shareCopied, setShareCopied] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Hydrate filters + deep-linked project from URL on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('q');
      const cat = params.get('category') as ChronicleCategory | null;
      const st = params.get('status') as ChronicleStatus | null;
      const proj = params.get('project');
      if (q) setSearchQuery(q);
      if (cat && CHRONICLE_CATEGORIES.includes(cat)) setSelectedCategory(cat);
      if (st && CHRONICLE_STATUSES.includes(st)) setSelectedStatus(st);
      if (proj && ARCHIVE_PROJECTS.some((p) => p.id === proj)) {
        setActiveProjectId(proj);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, []);

  // Load saved personal reflections from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        setReflections(parsed as Record<string, SavedReflectionEntry>);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist URL query parameters for shareable archive views
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (!standalone && url.searchParams.get('tab') !== 'chronicle') {
        url.searchParams.set('tab', 'chronicle');
      }
      if (searchQuery.trim()) url.searchParams.set('q', searchQuery.trim());
      else url.searchParams.delete('q');

      if (selectedCategory !== 'ALL') url.searchParams.set('category', selectedCategory);
      else url.searchParams.delete('category');

      if (selectedStatus !== 'ALL') url.searchParams.set('status', selectedStatus);
      else url.searchParams.delete('status');

      if (activeProjectId) url.searchParams.set('project', activeProjectId);
      else url.searchParams.delete('project');

      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore history errors in sandboxed iframes
    }
  }, [searchQuery, selectedCategory, selectedStatus, activeProjectId, standalone]);

  const stats = useMemo(() => deriveChronicleStats(ARCHIVE_PROJECTS), []);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ARCHIVE_PROJECTS.filter((project) => {
      if (selectedCategory !== 'ALL' && !project.categories.includes(selectedCategory)) {
        return false;
      }
      if (selectedStatus !== 'ALL' && project.status !== selectedStatus) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        project.title,
        project.subtitle,
        project.summary,
        project.accessionNumber,
        project.primaryCategory,
        project.categories.join(' '),
        project.stack.join(' '),
        project.status,
        project.challengeContext || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [searchQuery, selectedCategory, selectedStatus]);

  const activeProject = useMemo(
    () => ARCHIVE_PROJECTS.find((p) => p.id === activeProjectId) ?? null,
    [activeProjectId]
  );

  const handleSaveReflection = useCallback((entry: SavedReflectionEntry) => {
    setReflections((prev) => {
      const next = { ...prev, [entry.targetId]: entry };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const handleDeleteReflection = useCallback((targetId: string) => {
    setReflections((prev) => {
      const next = { ...prev };
      delete next[targetId];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyShareLink = async (projectId?: string) => {
    try {
      const url = new URL(window.location.href);
      if (!standalone) url.searchParams.set('tab', 'chronicle');
      if (projectId) url.searchParams.set('project', projectId);
      await navigator.clipboard.writeText(url.toString());
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      // silent fallback
    }
  };

  const handleExportArchiveJson = () => {
    const payload: ChronicleArchiveExport = {
      schemaVersion: '1.0.0',
      archiveTitle: ARCHIVE_META.fullTitle,
      subtitle: ARCHIVE_META.subtitle,
      exportedAt: new Date().toISOString(),
      evidencePolicy: ARCHIVE_META.evidencePolicy,
      derivedStats: stats,
      chapters: CHRONICLE_CHAPTERS,
      projects: ARCHIVE_PROJECTS,
      curatedLessons: CURATED_LESSONS,
      reflections,
      vision2027: VISION_2027_HORIZONS,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'zenieverse-2026-chronicle-archive.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleJumpToReflect = (project: ChronicleProject) => {
    setReflectTargetId(project.id);
    scrollToSection('chronicle-reflections');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedStatus('ALL');
  };

  const isFiltered =
    searchQuery.trim().length > 0 || selectedCategory !== 'ALL' || selectedStatus !== 'ALL';

  return (
    <div className="min-h-screen w-full bg-[#07090F] text-[#F4EFE6] selection:bg-[#D4AF6A]/30 selection:text-[#F4EFE6]">
      {/* Scoped editorial motion & reduced-motion rules */}
      <style>{`
        @keyframes chronicleFadeRise {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .chronicle-enter {
          animation: chronicleFadeRise 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .chronicle-enter-delay-1 { animation-delay: 0.12s; }
        .chronicle-enter-delay-2 { animation-delay: 0.24s; }
        @media (prefers-reduced-motion: reduce) {
          .chronicle-enter,
          .chronicle-enter-delay-1,
          .chronicle-enter-delay-2 {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* 3-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-40 h-16 w-full bg-[#07090F]/88 backdrop-blur-md border-b border-white/10">
        <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-4 min-w-0">
            {!standalone && onReturnHome && (
              <button
                type="button"
                onClick={onReturnHome}
                aria-label="Return to Dr. T platform"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#F4EFE6]/60 hover:text-[#E5C98E] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <a
              href="#chronicle-top"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('chronicle-top');
              }}
              className="whitespace-nowrap shrink-0 font-serif text-lg sm:text-xl tracking-[-0.01em] text-[#F4EFE6] hover:text-[#E5C98E] transition-colors"
            >
              Zenieverse <span className="text-[#D4AF6A] font-mono text-xs tracking-[0.16em] ml-1.5">2026</span>
            </a>
          </div>

          {/* Zone 2: 5 Single-line Navigation Links */}
          <nav
            aria-label="Chronicle sections"
            className="hidden md:flex items-center gap-7 lg:gap-9"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="whitespace-nowrap shrink-0 text-xs font-mono uppercase tracking-[0.16em] text-[#F4EFE6]/68 hover:text-[#E5C98E] transition-colors py-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportArchiveJson}
              className="min-h-[40px] whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2 border border-[#D4AF6A]/60 text-[#E5C98E] text-xs font-mono uppercase tracking-[0.12em] hover:bg-[#D4AF6A] hover:text-[#07090F] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E5C98E]"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export JSON</span>
              <span className="sm:hidden">JSON</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              className="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F4EFE6]/80 hover:text-[#E5C98E]"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile chronicle sections"
            className="md:hidden border-b border-white/10 bg-[#0A0E17] px-5 py-3 flex flex-col divide-y divide-white/8"
          >
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="min-h-[44px] text-left font-mono text-xs uppercase tracking-[0.18em] text-[#F4EFE6]/80 hover:text-[#E5C98E]"
              >
                {link.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main id="chronicle-top">
        {/* ================================================================ */}
        {/* 1. OPENING CINEMATIC HERO                                        */}
        {/* ================================================================ */}
        <section className="relative min-h-[82dvh] sm:min-h-[88dvh] flex items-end overflow-hidden border-b border-white/10">
          {/* Full-bleed atmospheric museum plate */}
          {!heroImgFailed ? (
            <img
              src="./assets/chronicle/hero-museum.jpg"
              alt="Dark midnight architectural gallery illuminated by warm golden museum lighting"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div
              className="absolute inset-0 bg-[radial-gradient(circle_at_68%_36%,rgba(212,175,106,0.22),rgba(7,9,15,0.98)_65%)]"
              aria-hidden="true"
            />
          )}

          {/* Measured scrim for crisp WCAG AA+ editorial legibility */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/72 to-[#07090F]/38"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#07090F]/88 via-[#07090F]/45 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1380px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24 lg:py-28">
            <div className="max-w-3xl space-y-6">
              <p className="chronicle-enter font-mono text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#D4AF6A]">
                {ARCHIVE_META.eyebrow}
              </p>

              <h1
                className="chronicle-enter chronicle-enter-delay-1 font-serif font-medium tracking-[-0.025em] leading-[1.03] text-[#F4EFE6]"
                style={{
                  fontSize: 'clamp(2.55rem, 6.2vw, 5.25rem)',
                  textWrap: 'balance',
                }}
              >
                {ARCHIVE_META.cinematicHeadline}
              </h1>

              <p className="chronicle-enter chronicle-enter-delay-2 text-base sm:text-lg lg:text-xl leading-[1.6] text-[#F4EFE6]/82 max-w-[60ch] font-light">
                {ARCHIVE_META.cinematicDeck}
              </p>

              <div className="chronicle-enter chronicle-enter-delay-2 flex flex-wrap items-center gap-6 pt-4">
                <button
                  type="button"
                  onClick={() => scrollToSection('chronicle-timeline')}
                  className="min-h-[48px] inline-flex items-center gap-2.5 px-7 py-3 bg-[#D4AF6A] text-[#07090F] text-sm font-semibold tracking-[0.02em] hover:bg-[#E5C98E] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E5C98E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07090F]"
                >
                  Explore Timeline
                  <ArrowDownRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyShareLink()}
                  className="min-h-[48px] inline-flex items-center gap-2 text-sm text-[#F4EFE6]/78 hover:text-[#E5C98E] transition-colors border-b border-white/25 hover:border-[#E5C98E] pb-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                >
                  {shareCopied ? (
                    <>
                      <Check className="w-4 h-4 text-[#E5C98E]" />
                      Archive link copied
                    </>
                  ) : (
                    <>
                      <Link2 className="w-4 h-4" />
                      Share archive
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quiet accession footer strip derived live */}
            <div className="mt-14 pt-6 border-t border-white/12 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/60 tabular-nums">
              <span>{ARCHIVE_META.fullTitle}</span>
              <span>·</span>
              <span>{stats.totalProjects} Documented Entries</span>
              <span>·</span>
              <span>{stats.distinctCategoriesCovered} Disciplines</span>
              <span>·</span>
              <span>{stats.totalMilestones} Recorded Milestones</span>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. INTERACTIVE CHRONOLOGICAL TIMELINE OF 2026                    */}
        {/* ================================================================ */}
        <section
          id="chronicle-timeline"
          aria-labelledby="timeline-heading"
          className="scroll-mt-20 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/10"
        >
          <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-14 border-b border-white/10">
            <div className="lg:col-span-5 space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A]">
                Chronology · 2026
              </div>
              <h2
                id="timeline-heading"
                className="font-serif text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-[#F4EFE6]"
              >
                Four chapters of a year in motion
              </h2>
            </div>
            <p className="lg:col-span-7 lg:self-end text-base sm:text-lg leading-[1.7] text-[#F4EFE6]/72 max-w-[62ch]">
              From hardening the Dr. T foundation through late-year sprints across spatial audio,
              wearable reminders, enterprise care navigation, and open agentic networks. Select any
              entry to open its verified accession dossier.
            </p>
          </header>

          <div className="divide-y divide-white/10">
            {CHRONICLE_CHAPTERS.map((chapter) => {
              const chapterProjects = chapter.projectIds
                .map((id) => ARCHIVE_PROJECTS.find((p) => p.id === id))
                .filter((p): p is ChronicleProject => Boolean(p));

              return (
                <article
                  key={chapter.id}
                  className="py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12"
                >
                  {/* Sticky Era Marker */}
                  <div className="lg:col-span-4 space-y-3">
                    <div className="lg:sticky lg:top-24 space-y-3">
                      <div className="flex items-baseline gap-4">
                        <span className="font-serif text-4xl sm:text-5xl text-[#D4AF6A]/90">
                          {chapter.romanNumeral}
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4EFE6]/55">
                          {chapter.periodLabel}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl sm:text-3xl text-[#F4EFE6] leading-snug">
                        {chapter.title}
                      </h3>
                      <p className="font-serif italic text-base text-[#E5C98E]/80 leading-relaxed pt-1">
                        “{chapter.epigraph}”
                      </p>
                      <p className="text-sm text-[#F4EFE6]/66 leading-[1.7] pt-1">
                        {chapter.narrative}
                      </p>
                    </div>
                  </div>

                  {/* Chronological Entries */}
                  <div className="lg:col-span-8">
                    <ul className="divide-y divide-white/10 border-t border-b border-white/10">
                      {chapterProjects.map((project) => (
                        <li key={project.id}>
                          <button
                            type="button"
                            onClick={() => setActiveProjectId(project.id)}
                            className="group w-full py-6 text-left grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline hover:bg-[#0D131E]/60 transition-colors px-2 -mx-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                          >
                            <div className="sm:col-span-3 font-mono text-xs text-[#D4AF6A]/85 tabular-nums">
                              {project.displayDate}
                            </div>
                            <div className="sm:col-span-7 space-y-1.5">
                              <div className="font-serif text-xl sm:text-2xl text-[#F4EFE6] group-hover:text-[#E5C98E] transition-colors">
                                {project.title}
                              </div>
                              <p className="text-sm text-[#F4EFE6]/68 leading-relaxed">
                                {project.subtitle}
                              </p>
                              <div className="font-mono text-[11px] text-[#F4EFE6]/50 tracking-[0.06em] pt-0.5">
                                {project.accessionNumber} · {project.primaryCategory} ·{' '}
                                {STATUS_LABELS[project.status]}
                              </div>
                            </div>
                            <div className="sm:col-span-2 sm:text-right font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/45 group-hover:text-[#E5C98E] transition-colors">
                              Dossier →
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. PROJECT GALLERIES + SEARCH & FILTERING                        */}
        {/* ================================================================ */}
        <section
          id="chronicle-archive"
          aria-labelledby="archive-heading"
          className="scroll-mt-20 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/10"
        >
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-white/10">
            <div className="space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A]">
                Collection Gallery
              </div>
              <h2
                id="archive-heading"
                className="font-serif text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-[#F4EFE6]"
              >
                The 2026 Archive
              </h2>
            </div>

            {/* Search bar */}
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F4EFE6]/45"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, stack, category, or status..."
                aria-label="Search archive projects"
                className="w-full min-h-[44px] pl-10 pr-4 bg-[#0D111A] border border-white/15 text-sm text-[#F4EFE6] placeholder:text-[#F4EFE6]/38 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
              />
            </div>
          </header>

          {/* Filter controls: clean underline/hairline buttons, zero pill clutter */}
          <div className="py-7 space-y-5 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6]/45 mr-1">
                Category
              </span>
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`min-h-[36px] text-xs font-mono uppercase tracking-[0.12em] border-b transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${
                  selectedCategory === 'ALL'
                    ? 'border-[#D4AF6A] text-[#E5C98E]'
                    : 'border-transparent text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
                }`}
              >
                All ({ARCHIVE_PROJECTS.length})
              </button>
              {CHRONICLE_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[36px] text-xs font-mono uppercase tracking-[0.12em] border-b transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${
                    selectedCategory === category
                      ? 'border-[#D4AF6A] text-[#E5C98E]'
                      : 'border-transparent text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6]/45 mr-1">
                  Status
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStatus('ALL')}
                  className={`min-h-[36px] text-xs font-mono uppercase tracking-[0.12em] border-b transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${
                    selectedStatus === 'ALL'
                      ? 'border-[#D4AF6A] text-[#E5C98E]'
                      : 'border-transparent text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
                  }`}
                >
                  All Statuses
                </button>
                {CHRONICLE_STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedStatus(status)}
                    className={`min-h-[36px] text-xs font-mono uppercase tracking-[0.12em] border-b transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${
                      selectedStatus === status
                        ? 'border-[#D4AF6A] text-[#E5C98E]'
                        : 'border-transparent text-[#F4EFE6]/60 hover:text-[#F4EFE6]'
                    }`}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4 font-mono text-xs text-[#F4EFE6]/55 tabular-nums">
                <span>
                  Showing {filteredProjects.length} of {ARCHIVE_PROJECTS.length}
                </span>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[#E5C98E] underline underline-offset-4 hover:text-[#F4EFE6]"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Gallery results */}
          {filteredProjects.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <p className="font-serif text-2xl text-[#F4EFE6]/85">
                No archive entries match those filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-5 py-2 border border-[#D4AF6A]/60 text-sm text-[#E5C98E] hover:bg-[#D4AF6A]/10"
              >
                Show all {ARCHIVE_PROJECTS.length} entries
              </button>
            </div>
          ) : (
            <div className="pt-12 space-y-16">
              {/* Asymmetric lead showcase when unfiltered */}
              {!isFiltered && filteredProjects.length > 0 && (
                <article
                  onClick={() => setActiveProjectId(filteredProjects[0].id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveProjectId(filteredProjects[0].id);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Open accession dossier for ${filteredProjects[0].title}`}
                  className="group cursor-pointer grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-14 border-b border-white/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                >
                  <div className="lg:col-span-7 aspect-[4/3] w-full overflow-hidden border border-white/10">
                    <ChroniclePlate
                      image={filteredProjects[0].image}
                      imageAlt={filteredProjects[0].imageAlt}
                      plateVariant={filteredProjects[0].plateVariant}
                      accessionNumber={filteredProjects[0].accessionNumber}
                      title={filteredProjects[0].title}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="lg:col-span-5 space-y-5">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A] tabular-nums">
                      Lead Exhibit · {filteredProjects[0].accessionNumber}
                    </div>
                    <h3 className="font-serif text-3xl sm:text-4xl lg:text-5xl tracking-[-0.02em] leading-[1.08] text-[#F4EFE6] group-hover:text-[#E5C98E] transition-colors">
                      {filteredProjects[0].title}
                    </h3>
                    <p className="text-base text-[#F4EFE6]/74 leading-[1.7]">
                      {filteredProjects[0].summary}
                    </p>
                    <div className="font-mono text-xs text-[#F4EFE6]/55 tracking-[0.06em]">
                      {filteredProjects[0].categories.join(' · ')} ·{' '}
                      {STATUS_LABELS[filteredProjects[0].status]} ·{' '}
                      {filteredProjects[0].displayDate}
                    </div>
                    <div className="pt-2 font-mono text-xs uppercase tracking-[0.16em] text-[#E5C98E]">
                      Inspect dossier &amp; evidence →
                    </div>
                  </div>
                </article>
              )}

              {/* Responsive gallery grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
                {(isFiltered ? filteredProjects : filteredProjects.slice(1)).map((project) => (
                  <article
                    key={project.id}
                    onClick={() => setActiveProjectId(project.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveProjectId(project.id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open accession dossier for ${project.title}`}
                    className="group cursor-pointer flex flex-col focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border border-white/10 mb-5">
                      <ChroniclePlate
                        image={project.image}
                        imageAlt={project.imageAlt}
                        plateVariant={project.plateVariant}
                        accessionNumber={project.accessionNumber}
                        title={project.title}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D4AF6A]/85 tabular-nums mb-2">
                      {project.accessionNumber} · {project.displayDate}
                    </div>
                    <h3 className="font-serif text-2xl leading-snug text-[#F4EFE6] group-hover:text-[#E5C98E] transition-colors mb-2">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#F4EFE6]/68 leading-[1.65] mb-4 flex-1">
                      {project.subtitle}
                    </p>
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 font-mono text-[11px] text-[#F4EFE6]/55">
                      <span className="truncate">
                        {project.primaryCategory} · {STATUS_LABELS[project.status]}
                      </span>
                      <span className="shrink-0 text-[#E5C98E]/80 group-hover:translate-x-0.5 transition-transform">
                        Open →
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* 4. PERSONAL REFLECTIONS, LESSONS & GEMINI PANEL                  */}
        {/* ================================================================ */}
        <section
          id="chronicle-reflections"
          aria-labelledby="reflections-heading"
          className="scroll-mt-20 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/10 space-y-16"
        >
          <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-white/10">
            <div className="lg:col-span-5 space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A]">
                Field Notes &amp; Lessons
              </div>
              <h2
                id="reflections-heading"
                className="font-serif text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-[#F4EFE6]"
              >
                Reflections &amp; lessons learned
              </h2>
            </div>
            <p className="lg:col-span-7 lg:self-end text-base sm:text-lg leading-[1.7] text-[#F4EFE6]/72 max-w-[62ch]">
              Four enduring lessons distilled directly from building, testing, and occasionally
              holding back ten 2026 projects—paired with an interactive reflection studio.
            </p>
          </header>

          {/* 4 Curated lessons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
            {CURATED_LESSONS.map((lesson) => {
              const target = ARCHIVE_PROJECTS.find((p) => p.id === lesson.relatedProjectId);
              return (
                <article
                  key={lesson.id}
                  className="pt-6 border-t border-white/12 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="font-mono text-xs tracking-[0.18em] text-[#D4AF6A] tabular-nums">
                      Lesson {lesson.index}
                    </div>
                    <h3 className="font-serif text-2xl text-[#F4EFE6]">{lesson.title}</h3>
                    <p className="text-sm sm:text-base leading-[1.72] text-[#F4EFE6]/72">
                      {lesson.reflection}
                    </p>
                  </div>
                  {target && (
                    <button
                      type="button"
                      onClick={() => handleJumpToReflect(target)}
                      className="self-start inline-flex items-center gap-1.5 pt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#E5C98E]/85 hover:text-[#E5C98E] border-b border-transparent hover:border-[#E5C98E] transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Reflect on {target.title}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {/* Interactive Gemini / Offline Notebook */}
          <ReflectWithGeminiPanel
            projects={ARCHIVE_PROJECTS}
            chapters={CHRONICLE_CHAPTERS}
            selectedTargetId={reflectTargetId}
            onSelectTarget={setReflectTargetId}
            reflections={reflections}
            onSaveReflection={handleSaveReflection}
            onDeleteReflection={handleDeleteReflection}
          />
        </section>

        {/* ================================================================ */}
        {/* 5. THE HUMAN POEM ARCHIVE                                        */}
        {/* ================================================================ */}
        <section
          id="chronicle-poems"
          aria-labelledby="poems-heading"
          className="scroll-mt-20 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/10"
        >
          <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-white/10">
            <div className="lg:col-span-5 space-y-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A]">
                Personal Works · 2026—2027
              </div>
              <h2 id="poems-heading" className="font-serif text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-[#F4EFE6]">
                Two poems. One turning point.
              </h2>
            </div>
            <p className="lg:col-span-7 lg:self-end text-base sm:text-lg leading-[1.7] text-[#F4EFE6]/72 max-w-[62ch]">
              A personal interlude in the Chronicle: gratitude for the people and care that carried a difficult year, followed by a promise to begin again.
            </p>
          </header>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="relative overflow-hidden border border-[#D4AF6A]/30 bg-[radial-gradient(circle_at_50%_0%,rgba(212,175,106,0.18),rgba(10,14,23,0.98)_70%)] p-7 sm:p-10 min-h-[330px] flex flex-col justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">2026 · Gratitude & survival</div>
              <div className="py-10 text-center">
                <div className="mx-auto mb-6 h-px w-16 bg-[#D4AF6A]/70" />
                <h3 className="font-serif text-3xl sm:text-4xl text-[#F4EFE6]">To Blessed Dears</h3>
                <p className="mt-4 text-sm leading-[1.8] text-[#F4EFE6]/72 max-w-[42ch] mx-auto">
                  A poem of gratitude shaped by a life-threatening health crisis and the care that helped its author survive. That experience became part of the inspiration behind Dr. T.
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4EFE6]/55">
                <span>Original poem · Zen</span><span>2026</span>
              </div>
            </article>

            <article className="relative overflow-hidden border border-[#D4AF6A]/30 bg-[radial-gradient(circle_at_50%_0%,rgba(89,150,142,0.18),rgba(10,14,23,0.98)_70%)] p-7 sm:p-10 min-h-[330px] flex flex-col justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">2027 · Resolutions & renewal</div>
              <div className="py-10 text-center">
                <div className="mx-auto mb-6 h-px w-16 bg-[#D4AF6A]/70" />
                <h3 className="font-serif text-3xl sm:text-4xl text-[#F4EFE6]">Happy New G.O.A.T</h3>
                <p className="mt-4 text-sm leading-[1.8] text-[#F4EFE6]/72 max-w-[42ch] mx-auto">
                  A New Year poem looking toward a fresh start, with resolutions for a year shaped by care, joy, love, and new possibilities.
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4EFE6]/55">
                <span>Original poem · Zen</span><span>2027</span>
              </div>
            </article>
          </div>
          <p className="mt-6 text-xs leading-relaxed text-[#F4EFE6]/45">
            The original poster images are not yet embedded in this repository snapshot. These exhibit entries preserve the titles and context; the original artwork can be attached when the source image files are available.
          </p>
        </section>

        {/* ================================================================ */}
        {/* 6. YEAR-END STATISTICS (DERIVED LIVE FROM ARCHIVE DATA)          */}
        {/* ================================================================ */}
        <section
          id="chronicle-metrics"
          aria-labelledby="metrics-heading"
          className="scroll-mt-20 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/10"
        >
          <header className="space-y-3 pb-12 border-b border-white/10">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A]">
              Derived Archive Counts
            </div>
            <h2
              id="metrics-heading"
              className="font-serif text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-[#F4EFE6]"
            >
              2026 in verified figures
            </h2>
            <p className="text-sm sm:text-base text-[#F4EFE6]/66 max-w-[64ch] pt-1 leading-relaxed">
              Every count below is calculated dynamically from the {stats.totalProjects} structured
              entries in this archive—zero synthetic user counts, revenue figures, or awards.
            </p>
          </header>

          {/* Headline tabular figures */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            {[
              { value: stats.totalProjects, label: 'Documented Entries' },
              { value: stats.totalMilestones, label: 'Recorded Milestones' },
              { value: stats.totalEvidencePaths, label: 'Evidence References' },
              { value: stats.shippedOrSubmittedCount, label: 'Shipped or Submitted' },
            ].map((item) => (
              <div key={item.label} className="py-10 px-4 sm:px-8 space-y-2">
                <div className="font-serif text-5xl sm:text-6xl text-[#E5C98E] tabular-nums tracking-[-0.03em]">
                  {item.value}
                </div>
                <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6]/60">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          {/* Hairline bar breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 pt-14">
            <div className="space-y-6">
              <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
                <h3 className="font-serif text-2xl text-[#F4EFE6]">By Discipline</h3>
                <span className="font-mono text-[11px] text-[#F4EFE6]/45">
                  Multi-tag coverage
                </span>
              </div>
              <ul className="space-y-4">
                {stats.categoryCounts.map((row) => (
                  <li key={row.category} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-[#F4EFE6]/85">{row.category}</span>
                      <span className="font-mono text-xs text-[#E5C98E] tabular-nums">
                        {row.count} {row.count === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>
                    <div className="h-[2px] w-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF6A] transition-all duration-700"
                        style={{
                          width: `${
                            stats.totalProjects > 0
                              ? Math.max(4, Math.round((row.count / stats.totalProjects) * 100))
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-6">
              <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
                <h3 className="font-serif text-2xl text-[#F4EFE6]">By Verification Status</h3>
                <span className="font-mono text-[11px] text-[#F4EFE6]/45">
                  Current state
                </span>
              </div>
              <ul className="space-y-4">
                {stats.statusCounts.map((row) => (
                  <li key={row.status} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-[#F4EFE6]/85">{STATUS_LABELS[row.status]}</span>
                      <span className="font-mono text-xs text-[#E5C98E] tabular-nums">
                        {row.count} ({row.share}%)
                      </span>
                    </div>
                    <div className="h-[2px] w-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#E5C98E]/80 transition-all duration-700"
                        style={{ width: `${row.share}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="pt-4 text-xs text-[#F4EFE6]/50 leading-relaxed">
                Public links recorded across entries:{' '}
                <span className="font-mono tabular-nums text-[#F4EFE6]/75">
                  {stats.totalPublicLinks}
                </span>
                . Local saved reflections in this browser:{' '}
                <span className="font-mono tabular-nums text-[#F4EFE6]/75">
                  {Object.keys(reflections).length}
                </span>
                .
              </p>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6. 2027 VISION CHAPTER                                           */}
        {/* ================================================================ */}
        <section
          id="chronicle-2027"
          aria-labelledby="vision-heading"
          className="scroll-mt-20 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/10"
        >
          <div className="mx-auto max-w-[68ch] space-y-8">
            <div className="space-y-3 text-center">
              <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                Chapter V · Forward Look
              </div>
              <h2
                id="vision-heading"
                className="font-serif text-4xl sm:text-5xl lg:text-6xl tracking-[-0.02em] leading-[1.06] text-[#F4EFE6]"
              >
                2027: Fewer worlds, deeper roots
              </h2>
            </div>

            <p className="text-base sm:text-lg leading-[1.8] text-[#F4EFE6]/82 first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-6xl first-letter:leading-[0.82] first-letter:text-[#D4AF6A]">
              If 2026 proved that one builder working alongside modern AI can sketch across ten
              disciplines—from bioprinting interfaces and optical glasses to spatial music and open
              care networks—then 2027 asks a quieter question: which of these sketches deserve to
              become enduring rooms people actually inhabit?
            </p>

            <blockquote className="my-10 py-8 border-y border-[#D4AF6A]/28 text-center">
              <p className="font-serif italic text-2xl sm:text-3xl leading-[1.35] text-[#E5C98E]">
                “The measure of a builder’s year is not how many prototypes opened, but how honestly
                each doorway was labeled.”
              </p>
            </blockquote>

            <p className="text-base sm:text-lg leading-[1.8] text-[#F4EFE6]/76">
              The roadmap below starts directly from open engineering tasks recorded in the Dr. T
              repository at the close of December 2026—not vague ambitions, but concrete closures.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
            {VISION_2027_HORIZONS.map((horizon) => (
              <article
                key={horizon.id}
                className="pt-7 border-t border-white/15 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-serif text-3xl text-[#D4AF6A]">{horizon.index}</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4EFE6]/55">
                    {horizon.horizon}
                  </span>
                </div>
                <h3 className="font-serif text-2xl text-[#F4EFE6]">{horizon.title}</h3>
                <p className="text-sm sm:text-base leading-[1.7] text-[#F4EFE6]/70">
                  {horizon.summary}
                </p>
                <dl className="pt-3 text-xs space-y-1.5 font-mono text-[#F4EFE6]/55">
                  <div className="flex justify-between gap-4">
                    <dt className="uppercase tracking-[0.12em]">Anchor</dt>
                    <dd className="text-right text-[#E5C98E]/85">{horizon.anchorProject}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="uppercase tracking-[0.12em] shrink-0">Next Gate</dt>
                    <dd className="text-right text-[#F4EFE6]/75">{horizon.openMilestone}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Museum Footer */}
      <footer className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-white/10">
          <div className="space-y-2.5 max-w-xl">
            <div className="font-serif text-2xl text-[#F4EFE6]">
              {ARCHIVE_META.fullTitle}
            </div>
            <p className="text-xs leading-[1.7] text-[#F4EFE6]/55">
              {ARCHIVE_META.evidencePolicy} No private health records, personal identity files, or
              API credentials are bundled inside this archive.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleCopyShareLink()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-white/15 text-xs font-mono uppercase tracking-[0.12em] text-[#F4EFE6]/80 hover:border-[#D4AF6A] hover:text-[#E5C98E] transition-colors"
            >
              {shareCopied ? <Check className="w-3.5 h-3.5 text-[#E5C98E]" /> : <Link2 className="w-3.5 h-3.5" />}
              {shareCopied ? 'Link Copied' : 'Copy Share Link'}
            </button>
            <button
              type="button"
              onClick={handleExportArchiveJson}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 bg-[#D4AF6A] text-[#07090F] text-xs font-mono uppercase tracking-[0.12em] font-semibold hover:bg-[#E5C98E] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Archive JSON
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/45">
          <span>
            <a
              href={ARCHIVE_META.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#E5C98E] transition-colors"
            >
              github.com/Zenieverse/Dr.-T
            </a>
          </span>
          {!standalone && onReturnHome ? (
            <button
              type="button"
              onClick={onReturnHome}
              className="hover:text-[#E5C98E] transition-colors"
            >
              Return to Dr. T Platform
            </button>
          ) : (
            <span>Standalone Static Archive Edition</span>
          )}
        </div>
      </footer>

      {/* Accession Dossier Modal */}
      <ProjectDetailModal
        project={activeProject}
        onClose={() => setActiveProjectId(null)}
        onReflect={handleJumpToReflect}
        onCopyShareLink={(id) => handleCopyShareLink(id)}
      />
    </div>
  );
};
