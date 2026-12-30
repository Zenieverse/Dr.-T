import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FlaskConical,
  Globe,
  HelpCircle,
  Home,
  Layers,
  Library,
  Map as MapIcon,
  MessageSquare,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  createEmptyProgress,
  deleteCreatorDraft,
  loadCivilizationProgress,
  loadCreatorDrafts,
  saveCivilizationProgress,
  saveCreatorDraft,
} from './services/civilizationService';
import { AcademyHome } from './components/AcademyHome';
import { BookExplorer } from './components/BookExplorer';
import { VideoAcademy } from './components/VideoAcademy';
import { KnowledgeMapsView } from './components/KnowledgeMapsView';
import { ResearchLibraryView } from './components/ResearchLibraryView';
import { AiTutorView } from './components/AiTutorView';
import { ExperimentsView } from './components/ExperimentsView';
import { QuizzesView } from './components/QuizzesView';
import { ProgressView } from './components/ProgressView';
import { CreatorStudioView } from './components/CreatorStudioView';
import {
  CivLang,
  CivViewId,
  CivilizationProgressState,
  CreatorStudioDraft,
} from './types';

interface CivilizationAcademyModuleProps {
  onReturnHome?: () => void;
}

const NAV_ITEMS: Array<{
  id: CivViewId;
  icon: React.ComponentType<{ className?: string }>;
  en: string;
  vi: string;
}> = [
  { id: 'home', icon: Home, en: 'Home', vi: 'Trang chủ' },
  { id: 'book', icon: BookOpen, en: 'Book Explorer', vi: 'Khám phá' },
  { id: 'paths', icon: Layers, en: '8 Paths', vi: '8 Lộ trình' },
  { id: 'sections', icon: Compass, en: '23 Sections', vi: '23 Mục' },
  { id: 'videos', icon: Play, en: 'Video Academy', vi: 'Video' },
  { id: 'maps', icon: MapIcon, en: 'Maps', vi: 'Bản đồ' },
  { id: 'library', icon: Library, en: 'Library', vi: 'Thư viện' },
  { id: 'tutor', icon: MessageSquare, en: 'AI Tutor', vi: 'Gia sư AI' },
  { id: 'simulations', icon: FlaskConical, en: 'Labs', vi: 'Thí nghiệm' },
  { id: 'quizzes', icon: HelpCircle, en: 'Quizzes', vi: 'Ôn tập' },
  { id: 'progress', icon: Award, en: 'Progress', vi: 'Tiến độ' },
  { id: 'studio', icon: Sparkles, en: 'Studio', vi: 'Xưởng' },
];

export const CivilizationAcademyModule: React.FC<CivilizationAcademyModuleProps> = ({
  onReturnHome,
}) => {
  const [view, setView] = useState<CivViewId>('home');
  const [lang, setLang] = useState<CivLang>('en');
  const [selectedSectionId, setSelectedSectionId] = useState<number>(1);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('lesson-01-start-again');

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [progress, setProgress] = useState<CivilizationProgressState>(() => createEmptyProgress(null));
  const [storageSource, setStorageSource] = useState<'guest_local' | 'firestore' | 'auth_local_fallback'>('guest_local');
  const [drafts, setDrafts] = useState<CreatorStudioDraft[]>([]);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    import('../../services/firebase')
      .then(({ subscribeAuthState }) => {
        if (!active) return;
        const unsub = subscribeAuthState((user) => {
          setUserId(user?.uid || null);
          setUserEmail(user?.email || null);
        });
        if (typeof unsub === 'function') unsubscribe = unsub;
      })
      .catch(() => {
        // Keep Guest sandbox active when Firebase client config is unavailable
      });
    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [progRes, draftRes] = await Promise.all([
        loadCivilizationProgress(userId),
        loadCreatorDrafts(userId),
      ]);
      if (!active) return;
      setProgress(progRes.progress);
      setStorageSource(progRes.source);
      setDrafts(draftRes.drafts);
      if (progRes.progress.preferredLanguage === 'vi' || progRes.progress.preferredLanguage === 'en') {
        setLang(progRes.progress.preferredLanguage);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const persistProgress = async (next: CivilizationProgressState) => {
    setProgress(next);
    const source = await saveCivilizationProgress(userId, next);
    setStorageSource(source);
  };

  const handleToggleLang = () => {
    const nextLang: CivLang = lang === 'en' ? 'vi' : 'en';
    setLang(nextLang);
    void persistProgress({ ...progress, preferredLanguage: nextLang });
  };

  const handleOpenLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setView('videos');
  };

  const handleOpenSection = (sectionId: number) => {
    setSelectedSectionId(sectionId);
    setView('sections');
  };

  const handleToggleBookmark = (sectionId: number) => {
    const exists = progress.bookmarkedSectionIds.includes(sectionId);
    const nextIds = exists
      ? progress.bookmarkedSectionIds.filter((id) => id !== sectionId)
      : [...progress.bookmarkedSectionIds, sectionId];
    void persistProgress({ ...progress, bookmarkedSectionIds: nextIds });
  };

  const handleToggleLessonComplete = (lessonId: string) => {
    const exists = progress.completedLessonIds.includes(lessonId);
    const nextIds = exists
      ? progress.completedLessonIds.filter((id) => id !== lessonId)
      : [...progress.completedLessonIds, lessonId];
    void persistProgress({ ...progress, completedLessonIds: nextIds });
  };

  const handleCompleteExperiment = (experimentId: string) => {
    const nextIds = progress.completedExperimentIds.includes(experimentId)
      ? progress.completedExperimentIds
      : [...progress.completedExperimentIds, experimentId];
    void persistProgress({ ...progress, completedExperimentIds: nextIds });
  };

  const handleRecordQuizScore = (lessonId: string, score: number, total: number) => {
    void persistProgress({
      ...progress,
      quizScores: {
        ...progress.quizScores,
        [lessonId]: { score, total, updatedAt: new Date().toISOString() },
      },
    });
  };

  const handleResetProgress = () => {
    void persistProgress(createEmptyProgress(userId, lang));
  };

  const handleSaveDraft = async (draft: CreatorStudioDraft) => {
    const res = await saveCreatorDraft(userId, draft);
    setDrafts(res.drafts);
    setStorageSource(res.source);
  };

  const handleDeleteDraft = async (draftId: string) => {
    const next = await deleteCreatorDraft(userId, draftId);
    setDrafts(next);
  };

  return (
    <div className="min-h-screen bg-[#F7F2E7] text-[#0B1526] font-sans">
      {/* Top Sub-Navigation Bar */}
      <header className="sticky top-0 z-20 bg-[#0B1526] text-[#F7F2E7] border-b border-[#C9A24B]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#C9A24B] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-[#0B1526]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-base sm:text-lg font-semibold leading-tight text-[#F7F2E7] truncate">
                {lang === 'vi' ? 'Học viện Văn minh' : 'Civilization Academy'}
              </h1>
              <p className="text-[11px] font-sans text-[#CBD5E1] truncate">
                {lang === 'vi' ? 'Dr. T bởi Zenieverse · 8 Lộ trình · 23 Mục' : 'Dr. T by Zenieverse · 8 Paths · 23 Sections'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleLang}
              aria-label="Toggle language between English and Vietnamese"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C9A24B]/50 hover:bg-[#C9A24B]/15 px-3 py-1.5 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-[#C9A24B]" />
              <span>{lang === 'en' ? 'EN / Tiếng Việt' : 'VI / English'}</span>
            </button>
            {onReturnHome && (
              <button
                type="button"
                onClick={onReturnHome}
                className="hidden sm:inline-flex items-center rounded-xl border border-[#F7F2E7]/20 hover:bg-[#F7F2E7]/10 px-3 py-1.5 text-xs font-sans font-semibold text-[#CBD5E1] cursor-pointer whitespace-nowrap"
              >
                {lang === 'vi' ? '← Dr. T' : '← Dr. T'}
              </button>
            )}
          </div>
        </div>

        {/* 12 Section Tabs — Scrollable single line */}
        <nav
          aria-label="Civilization Academy Sections"
          className="max-w-7xl mx-auto px-4 sm:px-6 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-sans font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C9A24B] text-[#0B1526]'
                    : 'text-[#E2E8F0] hover:bg-[#F7F2E7]/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? item.vi : item.en}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {view === 'home' && (
          <AcademyHome
            lang={lang}
            progress={progress}
            onNavigate={setView}
            onOpenLesson={handleOpenLesson}
            onOpenSection={handleOpenSection}
          />
        )}
        {(view === 'book' || view === 'paths' || view === 'sections') && (
          <BookExplorer
            mode={view}
            lang={lang}
            selectedSectionId={selectedSectionId}
            bookmarkedSectionIds={progress.bookmarkedSectionIds}
            onSelectSection={setSelectedSectionId}
            onToggleBookmark={handleToggleBookmark}
            onOpenLesson={handleOpenLesson}
            onNavigate={setView}
          />
        )}
        {view === 'videos' && (
          <VideoAcademy
            lang={lang}
            selectedLessonId={selectedLessonId}
            progress={progress}
            onSelectLesson={setSelectedLessonId}
            onToggleComplete={handleToggleLessonComplete}
            onRecordQuizScore={handleRecordQuizScore}
            onOpenLibrary={() => setView('library')}
          />
        )}
        {view === 'maps' && (
          <KnowledgeMapsView
            lang={lang}
            onOpenSection={handleOpenSection}
            onOpenLesson={handleOpenLesson}
          />
        )}
        {view === 'library' && (
          <ResearchLibraryView lang={lang} onOpenSection={handleOpenSection} />
        )}
        {view === 'tutor' && (
          <AiTutorView
            lang={lang}
            selectedSectionId={selectedSectionId}
            onOpenLesson={handleOpenLesson}
          />
        )}
        {view === 'simulations' && (
          <ExperimentsView
            lang={lang}
            completedExperimentIds={progress.completedExperimentIds}
            onCompleteExperiment={handleCompleteExperiment}
          />
        )}
        {view === 'quizzes' && (
          <QuizzesView
            lang={lang}
            progress={progress}
            onRecordQuizScore={handleRecordQuizScore}
          />
        )}
        {view === 'progress' && (
          <ProgressView
            lang={lang}
            userEmail={userEmail}
            isAuthenticated={Boolean(userId)}
            storageSource={storageSource}
            progress={progress}
            onSignIn={() => {
              void import('../../services/firebase').then((m) => m.signInWithGoogle());
            }}
            onSignOut={() => {
              void import('../../services/firebase').then((m) => m.signOutUser());
            }}
            onResetProgress={handleResetProgress}
            onOpenSection={handleOpenSection}
          />
        )}
        {view === 'studio' && (
          <CreatorStudioView
            lang={lang}
            userId={userId}
            drafts={drafts}
            storageSource={storageSource}
            onSaveDraft={handleSaveDraft}
            onDeleteDraft={handleDeleteDraft}
          />
        )}
      </main>
    </div>
  );
};
