import React from 'react';
import { Cloud, HardDrive, LogIn, LogOut, RotateCcw } from 'lucide-react';
import { ACADEMY_LESSONS } from '../data/lessons';
import { BOOK_SECTIONS } from '../data/curriculum';
import { EXPERIMENTS } from '../data/quizzesAndExperiments';
import { CivLang, CivilizationProgressState } from '../types';

interface ProgressViewProps {
  lang: CivLang;
  userEmail: string | null;
  isAuthenticated: boolean;
  storageSource: 'guest_local' | 'firestore' | 'auth_local_fallback';
  progress: CivilizationProgressState;
  onSignIn: () => void;
  onSignOut: () => void;
  onResetProgress: () => void;
  onOpenSection: (sectionId: number) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  lang,
  userEmail,
  isAuthenticated,
  storageSource,
  progress,
  onSignIn,
  onSignOut,
  onResetProgress,
  onOpenSection,
}) => {
  const pctLessons = Math.round((progress.completedLessonIds.length / ACADEMY_LESSONS.length) * 100);
  const quizEntries = Object.entries(progress.quizScores);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#0B1526]/12 pb-4">
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
          {lang === 'vi' ? 'Tiến độ Học tập & Cách ly Dữ liệu' : 'Learning Progress & Storage Isolation'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
          {lang === 'vi'
            ? 'Tách biệt hoàn toàn dữ liệu Khách và tài khoản Firestore'
            : 'Strict separation between Guest sandbox and authenticated Firestore'}
        </h2>
      </div>

      {/* Account Isolation Banner */}
      <section className="rounded-2xl bg-[#0B1526] text-[#F7F2E7] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-sans uppercase tracking-wider text-[#C9A24B] font-semibold">
            {isAuthenticated ? <Cloud className="w-4 h-4" /> : <HardDrive className="w-4 h-4" />}
            <span>
              {isAuthenticated
                ? storageSource === 'firestore'
                  ? 'Authenticated Firestore (civilization_progress)'
                  : 'Authenticated Account (Local Offline Cache)'
                : lang === 'vi'
                ? 'Chế độ Khách (Chỉ lưu trình duyệt cục bộ)'
                : 'Guest Sandbox (Browser Local Only)'}
            </span>
          </div>
          <p className="font-sans text-sm text-[#E2E8F0]">
            {isAuthenticated
              ? `${lang === 'vi' ? 'Đăng nhập với' : 'Signed in as'} ${userEmail || 'Firebase User'}. ${
                  lang === 'vi'
                    ? 'Tiến độ giáo dục được lưu riêng khỏi hồ sơ lâm sàng/FHIR.'
                    : 'Educational records are stored separately from clinical/FHIR collections.'
                }`
              : lang === 'vi'
              ? 'Tiến độ của bạn hiện chỉ lưu trên thiết bị này. Đăng nhập để đồng bộ qua Firebase Firestore.'
              : 'Your progress is currently saved only on this device. Sign in to sync via Firebase Firestore.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F7F2E7]/25 hover:bg-[#F7F2E7]/10 px-4 py-2 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Đăng xuất' : 'Sign Out'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C9A24B] hover:bg-[#B8903D] px-4 py-2 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Đăng nhập đồng bộ' : 'Sign in to Sync'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F7F2E7]/20 hover:bg-[#F7F2E7]/10 px-3 py-2 text-xs font-sans text-[#CBD5E1] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
          </button>
        </div>
      </section>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-1">
          <div className="font-sans text-xs text-[#64748B]">{lang === 'vi' ? 'Bài học hoàn thành' : 'Lessons Completed'}</div>
          <div className="font-mono text-2xl font-bold text-[#0B1526] tabular-nums">
            {progress.completedLessonIds.length} / {ACADEMY_LESSONS.length}
          </div>
          <div className="font-sans text-xs text-[#8B6A21]">{pctLessons}%</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-1">
          <div className="font-sans text-xs text-[#64748B]">{lang === 'vi' ? 'Chương đã đánh dấu' : 'Bookmarked Sections'}</div>
          <div className="font-mono text-2xl font-bold text-[#0B1526] tabular-nums">
            {progress.bookmarkedSectionIds.length} / {BOOK_SECTIONS.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-1">
          <div className="font-sans text-xs text-[#64748B]">{lang === 'vi' ? 'Thí nghiệm hoàn tất' : 'Experiments Logged'}</div>
          <div className="font-mono text-2xl font-bold text-[#0B1526] tabular-nums">
            {progress.completedExperimentIds.length} / {EXPERIMENTS.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-1">
          <div className="font-sans text-xs text-[#64748B]">{lang === 'vi' ? 'Bài kiểm tra đã chấm' : 'Saved Quiz Scores'}</div>
          <div className="font-mono text-2xl font-bold text-[#0B1526] tabular-nums">{quizEntries.length}</div>
        </div>
      </div>

      {/* Bookmarked sections */}
      <section className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-3">
        <h3 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
          {lang === 'vi' ? 'Mục đã đánh dấu' : 'Bookmarked Book Sections'}
        </h3>
        {progress.bookmarkedSectionIds.length === 0 ? (
          <p className="font-sans text-sm text-[#64748B]">
            {lang === 'vi' ? 'Chưa có mục nào được lưu.' : 'No sections bookmarked yet.'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {progress.bookmarkedSectionIds.map((sid) => {
              const sec = BOOK_SECTIONS.find((s) => s.id === sid);
              if (!sec) return null;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => onOpenSection(sid)}
                  className="rounded-xl border border-[#0B1526]/15 bg-[#FBF9F4] hover:border-[#C9A24B] px-3 py-1.5 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer"
                >
                  CH {sec.code}: {sec.title[lang]}
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
