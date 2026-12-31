import React, { useEffect, useRef, useState } from 'react';
import { X, ArrowUpRight, Check, Link2, Sparkles, FileText } from 'lucide-react';
import type { ChronicleProject } from './types';
import { STATUS_LABELS } from './archiveData';
import { ChroniclePlate } from './ChroniclePlate';

interface ProjectDetailModalProps {
  project: ChronicleProject | null;
  onClose: () => void;
  onReflect: (project: ChronicleProject) => void;
  onCopyShareLink: (projectId: string) => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  project,
  onClose,
  onReflect,
  onCopyShareLink,
}) => {
  const [copied, setCopied] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const handleCopy = () => {
    onCopyShareLink(project.id);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#04060B]/82 backdrop-blur-md p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chronicle-detail-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-[#0D111A] border border-[#D4AF6A]/22 text-[#F4EFE6] shadow-[0_32px_90px_rgba(0,0,0,0.72)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 sm:px-8 py-4 bg-[#0D111A]/95 backdrop-blur-md border-b border-white/10">
          <div className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#D4AF6A] tabular-nums">
            {project.accessionNumber} · {project.displayDate}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close dossier"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F4EFE6]/75 hover:text-[#E5C98E] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero plate */}
        <div className="aspect-[16/9] w-full border-b border-white/10">
          <ChroniclePlate
            image={project.image}
            imageAlt={project.imageAlt}
            plateVariant={project.plateVariant}
            accessionNumber={project.accessionNumber}
            title={project.title}
            className="w-full h-full"
            priority
          />
        </div>

        {/* Editorial content */}
        <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-10">
          <header className="space-y-4">
            <div className="font-mono text-xs text-[#F4EFE6]/60 tracking-[0.08em]">
              {project.categories.join(' · ')}
            </div>
            <h2
              id="chronicle-detail-title"
              className="text-3xl sm:text-4xl lg:text-5xl font-serif font-medium tracking-[-0.02em] leading-[1.08] text-[#F4EFE6]"
            >
              {project.title}
            </h2>
            <p className="text-lg text-[#E5C98E]/90 font-light max-w-2xl">
              {project.subtitle}
            </p>
            <p className="text-base leading-[1.7] text-[#F4EFE6]/80 max-w-2xl pt-2">
              {project.summary}
            </p>
          </header>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pb-8 border-b border-white/10">
            <button
              type="button"
              onClick={() => {
                onReflect(project);
                onClose();
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF6A] text-[#07090F] text-sm font-semibold hover:bg-[#E5C98E] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E5C98E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D111A]"
            >
              <Sparkles className="w-4 h-4" />
              Reflect on this entry
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 border border-white/20 text-[#F4EFE6] text-sm hover:border-[#D4AF6A] hover:text-[#E5C98E] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
            >
              {copied ? <Check className="w-4 h-4 text-[#E5C98E]" /> : <Link2 className="w-4 h-4" />}
              {copied ? 'Share link copied' : 'Copy share link'}
            </button>
            {project.links.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 border border-white/15 text-[#F4EFE6]/85 text-sm hover:border-[#D4AF6A] hover:text-[#E5C98E] transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
              >
                {link.label}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>

          {/* Museum catalog metadata dl */}
          <section aria-label="Accession metadata" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5">
              <dl className="divide-y divide-white/10 border-t border-b border-white/10 text-sm">
                <div className="py-3.5 flex justify-between gap-4">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/50">
                    Status
                  </dt>
                  <dd className="text-right text-[#E5C98E] font-medium">
                    {STATUS_LABELS[project.status]}
                  </dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/50">
                    Date
                  </dt>
                  <dd className="text-right font-mono tabular-nums text-[#F4EFE6]/90">
                    {project.displayDate}
                  </dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/50">
                    Role
                  </dt>
                  <dd className="text-right text-[#F4EFE6]/90">{project.role}</dd>
                </div>
                {project.challengeContext && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/50 shrink-0">
                      Context
                    </dt>
                    <dd className="text-right text-[#F4EFE6]/85">{project.challengeContext}</dd>
                  </div>
                )}
                {project.commitRef && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/50 shrink-0">
                      Commit
                    </dt>
                    <dd className="text-right font-mono text-xs text-[#F4EFE6]/80 break-all">
                      {project.commitRef.slice(0, 12)}
                    </dd>
                  </div>
                )}
                <div className="py-3.5 space-y-1.5">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EFE6]/50">
                    Stack
                  </dt>
                  <dd className="text-[#F4EFE6]/80 leading-relaxed">
                    {project.stack.join(' · ')}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A] mb-3">
                  Curatorial Note
                </h3>
                <p className="text-base leading-[1.72] text-[#F4EFE6]/82">
                  {project.curatorialNote}
                </p>
              </div>
              <div className="pt-5 border-t border-white/10">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4EFE6]/55 mb-2">
                  Scope &amp; Verification Disclosure
                </h3>
                <p className="text-sm leading-[1.68] text-[#F4EFE6]/72">
                  {project.statusNote}
                </p>
                <p className="text-sm leading-[1.68] text-[#E5C98E]/80 mt-2">
                  {project.limitationDisclosure}
                </p>
              </div>
            </div>
          </section>

          {/* Milestones */}
          <section aria-label="Documented milestones" className="pt-6 border-t border-white/10">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A] mb-5">
              Documented Milestones
            </h3>
            <ol className="divide-y divide-white/10 border-t border-b border-white/10">
              {project.milestones.map((m, idx) => (
                <li
                  key={`${m.title}-${idx}`}
                  className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6"
                >
                  <div className="sm:col-span-3 font-mono text-xs text-[#E5C98E]/85 tabular-nums">
                    {m.date}
                  </div>
                  <div className="sm:col-span-9 space-y-1">
                    <div className="text-sm font-medium text-[#F4EFE6]">{m.title}</div>
                    <p className="text-sm text-[#F4EFE6]/68 leading-relaxed">{m.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Evidence paths */}
          <section aria-label="Verified repository evidence" className="space-y-3">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F4EFE6]/55">
              Repository Evidence Files
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-[#F4EFE6]/72">
              {project.evidencePaths.map((ep) => (
                <li key={ep} className="flex items-start gap-2 py-1.5 border-b border-white/6">
                  <FileText className="w-3.5 h-3.5 mt-0.5 text-[#D4AF6A]/70 shrink-0" />
                  <span className="break-all">{ep}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#F4EFE6]/45 pt-1">{project.plateCaption}</p>
          </section>
        </div>
      </div>
    </div>
  );
};
