import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  Library,
  Map as MapIcon,
  MessageSquare,
  Play,
  Sparkles,
} from 'lucide-react';
import { BOOK_SECTIONS, LEARNING_PATH_LEVELS } from '../data/curriculum';
import { ACADEMY_LESSONS } from '../data/lessons';
import { KNOWLEDGE_MAPS } from '../data/knowledgeMaps';
import { RESEARCH_SOURCES } from '../data/researchLibrary';
import { CivLang, CivViewId, CivilizationProgressState } from '../types';

interface AcademyHomeProps {
  lang: CivLang;
  progress: CivilizationProgressState;
  onNavigate: (view: CivViewId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenSection: (sectionId: number) => void;
}

export const AcademyHome: React.FC<AcademyHomeProps> = ({
  lang,
  progress,
  onNavigate,
  onOpenLesson,
  onOpenSection,
}) => {
  const pilots = ACADEMY_LESSONS.filter((l) => l.isPilot);
  const completedCount = progress.completedLessonIds.length;
  const pct = Math.round((completedCount / ACADEMY_LESSONS.length) * 100);

  return (
    <div className="space-y-10">
      {/* Editorial Hero — Deep Navy + Antique Gold + Bespoke Atlas Plate */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0B1526] text-[#F7F2E7] shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="font-sans text-xs uppercase tracking-[0.18em] text-[#C9A24B]">
                {lang === 'vi'
                  ? 'Học viện Văn minh · Song ngữ EN / VI · Hệ thống Giáo dục Mở'
                  : 'Civilization Academy · Bilingual EN / VI · Video-First Encyclopedia'}
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.08] tracking-tight text-[#F7F2E7]">
                {lang === 'vi'
                  ? 'Cách loài người xây dựng và gìn giữ văn minh.'
                  : 'How humanity builds, preserves, and rebuilds civilization.'}
              </h2>
              <p className="font-sans text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-2xl">
                {lang === 'vi'
                  ? 'Lấy cảm hứng cấu trúc từ The Book: The Ultimate Guide to Rebuilding Civilization (ấn bản Hungry Minds). Toàn bộ bài học, kịch bản, sơ đồ và trích dẫn đều là nội dung giáo dục nguyên bản, không sao chép văn bản hay tranh minh họa có bản quyền.'
                  : 'Structurally inspired by The Book: The Ultimate Guide to Rebuilding Civilization (Hungry Minds edition). Every lesson, diagram, script, and citation here is original educational material with zero copyrighted text or artwork reproduced.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLesson(pilots[0]?.id || 'lesson-01-start-again')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C9A24B] hover:bg-[#B8903D] px-5 py-3 text-sm font-sans font-semibold text-[#0B1526] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#0B1526]" />
                <span>{lang === 'vi' ? 'Mở Bài học Thí điểm 1' : 'Open Pilot Lesson 1'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#F7F2E7]/25 hover:bg-[#F7F2E7]/10 px-5 py-3 text-sm font-sans font-semibold text-[#F7F2E7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#C9A24B]" />
                <span>{lang === 'vi' ? 'Khám phá 23 Chương' : 'Explore 23 Sections'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tutor')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#F7F2E7]/20 hover:bg-[#F7F2E7]/10 px-4 py-3 text-sm font-sans font-medium text-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-[#C9A24B]" />
                <span>{lang === 'vi' ? 'Gia sư AI Song ngữ' : 'Ask Bilingual Tutor'}</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#F7F2E7]/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-sans text-[#CBD5E1] tabular-nums">
              <span>{LEARNING_PATH_LEVELS.length} {lang === 'vi' ? 'Lộ trình học' : 'Learning Paths'}</span>
              <span aria-hidden="true">·</span>
              <span>{BOOK_SECTIONS.length} {lang === 'vi' ? 'Chương bách khoa' : 'Book Sections'}</span>
              <span aria-hidden="true">·</span>
              <span>{KNOWLEDGE_MAPS.length} {lang === 'vi' ? 'Bản đồ tri thức' : 'Knowledge Maps'}</span>
              <span aria-hidden="true">·</span>
              <span>{RESEARCH_SOURCES.length} {lang === 'vi' ? 'Nguồn nghiên cứu' : 'Verified Sources'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#C9A24B] font-semibold">
                {pct}% {lang === 'vi' ? 'tiến độ' : 'completed'} ({completedCount}/{ACADEMY_LESSONS.length})
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#10203A]">
            <img
              src="/assets/civilization/hero-atlas.jpg"
              alt={lang === 'vi' ? 'Minh họa Học viện Văn minh' : 'Civilization Academy encyclopedic atlas plate'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1526]/80 via-[#0B1526]/20 to-transparent lg:bg-gradient-to-r lg:from-[#0B1526] lg:via-[#0B1526]/20 lg:to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-xs font-sans text-[#F7F2E7]/90">
              <span className="font-mono text-[#C9A24B]">PLATE 00</span> ·{' '}
              {lang === 'vi'
                ? 'Minh họa nguyên bản cho Học viện Văn minh · 3 bài học thí điểm đã sẵn sàng bản thảo'
                : 'Original Academy plate · 3 pilot lessons reviewed, 20 production briefs staged'}
            </div>
          </div>
        </div>
      </section>

      {/* Pilot Lessons Showcase */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#0B1526]/12 pb-3">
          <div>
            <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
              {lang === 'vi' ? 'Tập thí điểm nổi bật' : 'Featured Pilot Lessons'}
            </p>
            <h3 className="text-2xl font-semibold text-[#0B1526]">
              {lang === 'vi'
                ? 'Ba tập khởi đầu với phụ đề EN/VI, chương mục và câu hỏi ôn tập'
                : 'Three reviewed pilot modules with EN/VI subtitles, chapters, and quizzes'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('videos')}
            className="inline-flex items-center gap-1.5 text-sm font-sans font-semibold text-[#0B1526] hover:text-[#8B6A21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{lang === 'vi' ? 'Xem toàn bộ 23 tập' : 'Browse all 23 episodes'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pilots.map((lesson) => {
            const section = BOOK_SECTIONS.find((s) => s.id === lesson.sectionId);
            const isDone = progress.completedLessonIds.includes(lesson.id);
            return (
              <article
                key={lesson.id}
                className="group rounded-2xl overflow-hidden bg-white border border-[#0B1526]/12 hover:border-[#C9A24B] transition-colors flex flex-col"
              >
                <div className="relative aspect-video bg-[#0B1526] overflow-hidden">
                  {lesson.aspectImage && (
                    <img
                      src={lesson.aspectImage}
                      alt={lesson.title[lang]}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1526]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-sans text-[#F7F2E7]">
                    <span className="font-mono tabular-nums">
                      CH {section?.code} · {lesson.durationMinutes} min
                    </span>
                    <span className="uppercase tracking-wider text-[#C9A24B] font-semibold">
                      {lesson.video16x9Url
                        ? lang === 'vi'
                          ? 'Đã xuất bản'
                          : 'Published'
                        : lang === 'vi'
                        ? 'Bản thảo · Chưa quay'
                        : 'Reviewed · Unpublished'}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h4 className="font-serif text-lg font-semibold text-[#0B1526] leading-snug">
                      {lesson.title[lang]}
                    </h4>
                    <p className="font-sans text-sm text-[#475569] leading-relaxed">
                      {lesson.tagline[lang]}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#0B1526]/8">
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-sans font-semibold text-[#0B1526] hover:text-[#8B6A21] cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{lang === 'vi' ? 'Mở bài học' : 'Open lesson'}</span>
                    </button>
                    <span className="text-[11px] font-sans text-[#64748B]">
                      {isDone
                        ? lang === 'vi'
                          ? '✓ Đã hoàn thành'
                          : '✓ Completed'
                        : `${lesson.chapters.length} ${lang === 'vi' ? 'chương' : 'chapters'}`}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 8 Learning Paths Timeline Preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#0B1526]/12 pb-3">
          <div>
            <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
              {lang === 'vi' ? 'Hành trình 8 cấp độ' : 'Eight Progressive Learning Paths'}
            </p>
            <h3 className="text-2xl font-semibold text-[#0B1526]">
              {lang === 'vi'
                ? 'Từ sinh tồn căn bản đến xã hội công dân'
                : 'From first-day survival to civic institutions'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('paths')}
            className="inline-flex items-center gap-1.5 text-sm font-sans font-semibold text-[#0B1526] hover:text-[#8B6A21] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{lang === 'vi' ? 'Xem chi tiết lộ trình' : 'View full roadmap'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LEARNING_PATH_LEVELS.map((level) => (
            <button
              key={level.id}
              type="button"
              onClick={() => onOpenSection(level.sectionIds[0])}
              className="text-left rounded-xl bg-white border border-[#0B1526]/12 hover:border-[#C9A24B] p-4 space-y-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-mono text-[#8B6A21] tabular-nums">
                <span>LEVEL 0{level.id}</span>
                <span>
                  {level.sectionIds.length} {lang === 'vi' ? 'mục' : 'sec'} · {level.estimatedMinutes}m
                </span>
              </div>
              <h4 className="font-sans text-sm font-bold text-[#0B1526] leading-snug">
                {level.title[lang]}
              </h4>
              <p className="font-sans text-xs text-[#475569] leading-relaxed line-clamp-3">
                {level.summary[lang]}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Workbenches */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            id: 'maps' as CivViewId,
            icon: MapIcon,
            title: { en: 'Knowledge Maps', vi: 'Bản đồ Tri thức' },
            desc: {
              en: '8 interactive SVG dependency maps linking lessons.',
              vi: '8 bản đồ SVG tương tác nối liền các bài học.',
            },
          },
          {
            id: 'simulations' as CivViewId,
            icon: FlaskConical,
            title: { en: 'Experiments Lab', vi: 'Phòng Thí nghiệm' },
            desc: {
              en: '4 hands-on simulators: water, levers, plants, society.',
              vi: '4 mô phỏng tương tác: nước, đòn bẩy, thực vật, xã hội.',
            },
          },
          {
            id: 'library' as CivViewId,
            icon: Library,
            title: { en: 'Research Library', vi: 'Thư viện Nghiên cứu' },
            desc: {
              en: '14 verified publishers including WHO, NASA, FAO, MIT OCW.',
              vi: '14 tổ chức uy tín gồm WHO, NASA, FAO, MIT OCW.',
            },
          },
          {
            id: 'studio' as CivViewId,
            icon: Sparkles,
            title: { en: 'Creator Studio', vi: 'Xưởng Biên tập' },
            desc: {
              en: '10-step bilingual script, storyboard, and subtitle pipeline.',
              vi: 'Quy trình 10 bước tạo kịch bản, storyboard và phụ đề.',
            },
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="text-left rounded-xl bg-[#0B1526] hover:bg-[#13223D] text-[#F7F2E7] p-5 space-y-2 transition-colors cursor-pointer"
            >
              <Icon className="w-5 h-5 text-[#C9A24B]" />
              <h4 className="font-sans text-sm font-bold text-[#F7F2E7]">{card.title[lang]}</h4>
              <p className="font-sans text-xs text-[#CBD5E1] leading-relaxed">{card.desc[lang]}</p>
            </button>
          );
        })}
      </section>

      {/* Honest Editorial Disclosure */}
      <footer className="rounded-xl border border-[#0B1526]/12 bg-white/80 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs font-sans text-[#475569]">
        <div className="flex items-start gap-2.5 max-w-3xl">
          <Compass className="w-4 h-4 text-[#8B6A21] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {lang === 'vi'
              ? 'Lưu ý bản quyền & độ trung thực: Mọi bài viết, từ vựng và sơ đồ đều được biên soạn nguyên bản theo cấu trúc 23 mục. Video thí điểm đang ở trạng thái bản thảo đã duyệt (chưa xuất bản tệp video công khai) và tuyệt đối không gắn mã YouTube giả.'
              : 'Copyright & transparency note: All text, diagrams, and simulations are original educational assets inspired by the 23-chapter structure. Pilot lessons are in reviewed script state (no published video files yet) with zero fabricated YouTube IDs.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="text-xs font-semibold text-[#0B1526] hover:text-[#8B6A21] whitespace-nowrap cursor-pointer"
        >
          {lang === 'vi' ? 'Kiểm tra tiến độ →' : 'View my progress →'}
        </button>
      </footer>
    </div>
  );
};
