import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Info,
  Search,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BOOK_SECTIONS, VIDEO_FORMAT_LABELS } from '../data/curriculum';
import { ACADEMY_LESSONS } from '../data/lessons';
import { RESEARCH_SOURCES } from '../data/researchLibrary';
import { buildYouTubeEmbedUrl, validateYouTubeId } from '../../video/youtubeUtils';
import {
  buildSrtContent,
  buildVttContent,
  extractAuthorizedYouTubeId,
  isSafeExternalUrl,
  triggerTextDownload,
} from '../services/civilizationService';
import { CivLang, CivilizationProgressState } from '../types';

interface VideoAcademyProps {
  lang: CivLang;
  selectedLessonId: string;
  progress: CivilizationProgressState;
  onSelectLesson: (lessonId: string) => void;
  onToggleComplete: (lessonId: string) => void;
  onRecordQuizScore: (lessonId: string, score: number, total: number) => void;
  onOpenLibrary: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideoAcademy: React.FC<VideoAcademyProps> = ({
  lang,
  selectedLessonId,
  progress,
  onSelectLesson,
  onToggleComplete,
  onRecordQuizScore,
  onOpenLibrary,
}) => {
  const [aspectMode, setAspectMode] = useState<'16:9' | '9:16'>('16:9');
  const [subtitleLang, setSubtitleLang] = useState<'en' | 'vi' | 'off'>(lang);
  const [transcriptQuery, setTranscriptQuery] = useState('');
  const [activeCueIndex, setActiveCueIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const lesson = ACADEMY_LESSONS.find((l) => l.id === selectedLessonId) || ACADEMY_LESSONS[0];
  const section = BOOK_SECTIONS.find((s) => s.id === lesson.sectionId);
  const isCompleted = progress.completedLessonIds.includes(lesson.id);

  useEffect(() => {
    setSubtitleLang(lang);
  }, [lang]);

  useEffect(() => {
    setActiveCueIndex(0);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [lesson.id]);

  const rawMediaUrl = aspectMode === '16:9' ? lesson.video16x9Url : lesson.video9x16Url;
  const ytId = extractAuthorizedYouTubeId(rawMediaUrl);
  const validYtId = ytId ? validateYouTubeId(ytId) : null;
  const safeDirectVideoUrl = !validYtId && isSafeExternalUrl(rawMediaUrl) ? rawMediaUrl : null;

  const filteredCues = useMemo(() => {
    const q = transcriptQuery.trim().toLowerCase();
    if (!q) return lesson.subtitles;
    return lesson.subtitles.filter(
      (c) => c.en.toLowerCase().includes(q) || c.vi.toLowerCase().includes(q)
    );
  }, [lesson.subtitles, transcriptQuery]);

  const linkedSources = useMemo(
    () => RESEARCH_SOURCES.filter((s) => lesson.sourceIds.includes(s.id)),
    [lesson.sourceIds]
  );

  const relatedLessons = useMemo(
    () => ACADEMY_LESSONS.filter((l) => lesson.relatedLessonIds.includes(l.id)),
    [lesson.relatedLessonIds]
  );

  const handleToggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(lesson.narration[lang]);
    utter.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleDownloadSubtitles = (format: 'srt' | 'vtt') => {
    const targetLang = subtitleLang === 'off' ? lang : subtitleLang;
    const content =
      format === 'srt'
        ? buildSrtContent(lesson.subtitles, targetLang)
        : buildVttContent(lesson.subtitles, targetLang);
    triggerTextDownload(`${lesson.slug}-${targetLang}.${format}`, content);
  };

  const handleQuizCheck = () => {
    let score = 0;
    lesson.quiz.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctIndex) score += 1;
    });
    setQuizSubmitted(true);
    onRecordQuizScore(lesson.id, score, lesson.quiz.length);
  };

  const activeCue = lesson.subtitles[activeCueIndex] || lesson.subtitles[0];

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B1526]/12 pb-4">
        <div>
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
            {lang === 'vi' ? 'Học viện Video · 3 Thí điểm + 20 Đề cương' : 'Video Academy · 3 Pilot Scripts + 20 Production Briefs'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
            {lesson.title[lang]}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#0B1526]/20 bg-white p-1">
            <button
              type="button"
              onClick={() => setAspectMode('16:9')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-sans font-semibold whitespace-nowrap cursor-pointer ${
                aspectMode === '16:9' ? 'bg-[#0B1526] text-[#F7F2E7]' : 'text-[#334155]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>16:9</span>
            </button>
            <button
              type="button"
              onClick={() => setAspectMode('9:16')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-sans font-semibold whitespace-nowrap cursor-pointer ${
                aspectMode === '9:16' ? 'bg-[#0B1526] text-[#F7F2E7]' : 'text-[#334155]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>9:16</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleComplete(lesson.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-sans font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              isCompleted
                ? 'bg-[#C9A24B] text-[#0B1526]'
                : 'bg-[#0B1526] hover:bg-[#14233C] text-[#F7F2E7]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isCompleted
                ? lang === 'vi'
                  ? 'Đã hoàn thành'
                  : 'Completed'
                : lang === 'vi'
                ? 'Đánh dấu hoàn thành'
                : 'Mark Complete'}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Player + Transcript + Quiz */}
        <div className="lg:col-span-8 space-y-6">
          {/* Player Container — Honest unpublished plate when no verified video exists */}
          <div className="rounded-2xl bg-[#0B1526] p-4 sm:p-5 space-y-4">
            <div
              className={`relative mx-auto overflow-hidden rounded-xl bg-[#10203A] border border-[#F7F2E7]/10 ${
                aspectMode === '9:16' ? 'max-w-[320px] aspect-[9/16]' : 'w-full aspect-video'
              }`}
            >
              {validYtId ? (
                <iframe
                  title={lesson.title[lang]}
                  src={buildYouTubeEmbedUrl(validYtId, false)}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : safeDirectVideoUrl ? (
                <video
                  src={safeDirectVideoUrl}
                  controls
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <>
                  {lesson.aspectImage ? (
                    <img
                      src={lesson.aspectImage}
                      alt={lesson.title[lang]}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-55"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#0B1526] text-[#C9A24B]/30 font-serif text-6xl">
                      {section?.code || '01'}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1526] via-[#0B1526]/45 to-transparent flex flex-col justify-between p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans text-[#F7F2E7]">
                      <span className="font-mono text-[#C9A24B] uppercase tracking-wider">
                        {lesson.productionStatus} · {aspectMode}
                      </span>
                      <span className="text-[#CBD5E1]">
                        {VIDEO_FORMAT_LABELS[lesson.format]?.[lang] || lesson.format}
                      </span>
                    </div>

                    <div className="space-y-2 max-w-xl">
                      <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#C9A24B] font-semibold">
                        {lang === 'vi'
                          ? 'Chưa xuất bản tệp video công khai'
                          : 'Video file not yet published'}
                      </p>
                      <p className="font-sans text-xs sm:text-sm text-[#E2E8F0] leading-relaxed">
                        {lang === 'vi'
                          ? 'Bài học này không gắn mã YouTube giả. Bạn có thể nghe lời dẫn bằng trình đọc giọng nói, duyệt chương mục, tìm kiếm bản chép lời, tải phụ đề SRT/VTT hoặc làm bài kiểm tra bên dưới.'
                          : 'No fabricated YouTube ID is attached. Listen to the narration via browser speech synthesis, step through chapters, search the transcript, export SRT/VTT subtitles, or take the lesson quiz below.'}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* Live Subtitle Bar */}
              {subtitleLang !== 'off' && activeCue && (
                <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-[#0B1526]/90 border border-[#C9A24B]/35 px-3 py-2 text-center text-xs sm:text-sm font-sans text-[#F7F2E7]">
                  {subtitleLang === 'vi' ? activeCue.vi : activeCue.en}
                </div>
              )}
            </div>

            {/* Player toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-sans text-[#E2E8F0]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A24B] hover:bg-[#B8903D] px-3 py-1.5 font-semibold text-[#0B1526] cursor-pointer whitespace-nowrap"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>
                    {isSpeaking
                      ? lang === 'vi'
                        ? 'Dừng đọc'
                        : 'Stop Narration'
                      : lang === 'vi'
                      ? 'Nghe lời dẫn'
                      : 'Listen Narration'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSubtitles('srt')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F7F2E7]/25 hover:bg-[#F7F2E7]/10 px-3 py-1.5 text-[#F7F2E7] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#C9A24B]" />
                  <span>SRT</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSubtitles('vtt')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F7F2E7]/25 hover:bg-[#F7F2E7]/10 px-3 py-1.5 text-[#F7F2E7] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#C9A24B]" />
                  <span>VTT</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[#CBD5E1]">{lang === 'vi' ? 'Phụ đề:' : 'Subtitles:'}</span>
                {(['en', 'vi', 'off'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSubtitleLang(opt)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase cursor-pointer ${
                      subtitleLang === opt ? 'bg-[#C9A24B] text-[#0B1526]' : 'text-[#CBD5E1] hover:bg-[#F7F2E7]/10'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chapters */}
          {lesson.chapters.length > 0 && (
            <section className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-3">
              <h3 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
                {lang === 'vi' ? 'Mốc chương bài học' : 'Chapter Timestamps'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {lesson.chapters.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveCueIndex(Math.min(idx, Math.max(0, lesson.subtitles.length - 1)))}
                    className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      activeCueIndex === idx
                        ? 'border-[#C9A24B] bg-[#F7F2E7]'
                        : 'border-[#0B1526]/10 hover:bg-[#FBF9F4]'
                    }`}
                  >
                    <div className="font-mono text-xs text-[#8B6A21] tabular-nums">
                      {formatClock(ch.timeSeconds)}
                    </div>
                    <div className="font-sans text-sm font-semibold text-[#0B1526]">{ch.title[lang]}</div>
                    <div className="font-sans text-xs text-[#475569]">{ch.summary[lang]}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Narration & Searchable Transcript */}
          <section className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
                {lang === 'vi' ? 'Lời dẫn & Bản chép lời có thể tìm kiếm' : 'Narration & Searchable Transcript'}
              </h3>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={transcriptQuery}
                  onChange={(e) => setTranscriptQuery(e.target.value)}
                  placeholder={lang === 'vi' ? 'Tìm trong bản chép lời...' : 'Search transcript...'}
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-[#0B1526]/15 text-xs font-sans text-[#0B1526]"
                />
              </div>
            </div>

            <p className="font-sans text-sm text-[#334155] leading-relaxed rounded-xl bg-[#FBF9F4] p-4 border border-[#0B1526]/8">
              {lesson.narration[lang]}
            </p>

            <div className="divide-y divide-[#0B1526]/8">
              {filteredCues.map((cue, idx) => (
                <button
                  key={`${cue.startSeconds}-${idx}`}
                  type="button"
                  onClick={() => {
                    const realIdx = lesson.subtitles.indexOf(cue);
                    if (realIdx >= 0) setActiveCueIndex(realIdx);
                  }}
                  className="w-full text-left py-2.5 flex items-start gap-3 hover:bg-[#F7F2E7]/60 px-2 rounded-lg cursor-pointer"
                >
                  <span className="font-mono text-xs text-[#8B6A21] tabular-nums shrink-0 mt-0.5">
                    {formatClock(cue.startSeconds)}
                  </span>
                  <span className="font-sans text-sm text-[#1E293B]">{cue[lang]}</span>
                </button>
              ))}
              {filteredCues.length === 0 && (
                <p className="py-4 text-xs font-sans text-[#64748B] text-center">
                  {lang === 'vi' ? 'Không khớp câu phụ đề nào.' : 'No matching transcript cues.'}
                </p>
              )}
            </div>
          </section>

          {/* Production Brief & Safety Note */}
          <section className="rounded-2xl bg-[#F7F2E7] border border-[#C9A24B]/35 p-5 space-y-2.5">
            <div className="flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-[0.12em] text-[#8B6A21]">
              <Info className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Hồ sơ sản xuất & kiểm chứng' : 'Production Brief & Accuracy Notes'}</span>
            </div>
            <p className="font-sans text-sm text-[#0B1526]">
              <strong>{lang === 'vi' ? 'Mục tiêu:' : 'Objective:'}</strong> {lesson.productionBrief.objective[lang]}
            </p>
            <p className="font-sans text-sm text-[#334155]">
              <strong>{lang === 'vi' ? 'Kế hoạch hình ảnh:' : 'Visual plan:'}</strong>{' '}
              {lesson.productionBrief.visualPlan[lang]}
            </p>
            <p className="font-sans text-xs text-[#475569]">
              <strong>{lang === 'vi' ? 'Lưu ý độ chính xác:' : 'Accuracy & safety:'}</strong>{' '}
              {lesson.productionBrief.safetyOrAccuracyNotes[lang]} ·{' '}
              {lesson.productionBrief.estimatedScenes} {lang === 'vi' ? 'cảnh dự kiến' : 'planned scenes'}
            </p>
          </section>

          {/* Embedded Lesson Quiz */}
          {lesson.quiz.length > 0 && (
            <section className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-4">
              <h3 className="font-sans text-xs uppercase tracking-[0.12em] font-bold text-[#0B1526]">
                {lang === 'vi' ? 'Câu hỏi kiểm tra nhanh' : 'Lesson Comprehension Check'}
              </h3>
              {lesson.quiz.map((q) => (
                <div key={q.id} className="space-y-2">
                  <p className="font-sans text-sm font-semibold text-[#0B1526]">{q.prompt[lang]}</p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, idx) => {
                      const picked = selectedAnswers[q.id] === idx;
                      const isCorrect = idx === q.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: idx }));
                            setQuizSubmitted(false);
                          }}
                          className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-sm font-sans transition-colors cursor-pointer ${
                            quizSubmitted && isCorrect
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                              : quizSubmitted && picked && !isCorrect
                              ? 'border-rose-500 bg-rose-50 text-rose-950'
                              : picked
                              ? 'border-[#0B1526] bg-[#0B1526] text-[#F7F2E7]'
                              : 'border-[#0B1526]/12 hover:bg-[#F7F2E7]/60 text-[#1E293B]'
                          }`}
                        >
                          {opt[lang]}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="text-xs font-sans text-[#334155] pt-1">
                      <strong>{lang === 'vi' ? 'Giải thích:' : 'Explanation:'}</strong> {q.explanation[lang]}
                    </p>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={handleQuizCheck}
                className="rounded-xl bg-[#0B1526] hover:bg-[#14233C] px-4 py-2 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer"
              >
                {lang === 'vi' ? 'Chấm điểm & lưu kết quả' : 'Check Answers & Save Score'}
              </button>
            </section>
          )}
        </div>

        {/* Right: Episode Index + Sources + Related */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white border border-[#0B1526]/12 overflow-hidden">
            <div className="px-4 py-3 border-b border-[#0B1526]/10 bg-[#FBF9F4] font-sans text-xs font-bold uppercase tracking-[0.12em] text-[#0B1526]">
              {lang === 'vi' ? 'Danh sách 23 bài học' : 'All 23 Lessons'}
            </div>
            <div className="max-h-[420px] overflow-y-auto divide-y divide-[#0B1526]/8">
              {ACADEMY_LESSONS.map((item) => {
                const sec = BOOK_SECTIONS.find((s) => s.id === item.sectionId);
                const selected = item.id === lesson.id;
                const done = progress.completedLessonIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectLesson(item.id)}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      selected ? 'bg-[#0B1526] text-[#F7F2E7]' : 'hover:bg-[#F7F2E7]/70 text-[#0B1526]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[10px] font-mono tabular-nums ${
                          selected ? 'text-[#C9A24B]' : 'text-[#8B6A21]'
                        }`}
                      >
                        {sec?.code} · {item.isPilot ? (lang === 'vi' ? 'THÍ ĐIỂM' : 'PILOT') : item.productionStatus.toUpperCase()}
                      </div>
                      <div className="font-sans text-xs font-semibold truncate">{item.title[lang]}</div>
                    </div>
                    {done && (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${selected ? 'text-[#C9A24B]' : 'text-emerald-700'}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sources */}
          <div className="rounded-2xl bg-white border border-[#0B1526]/12 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-xs font-bold uppercase tracking-[0.12em] text-[#0B1526]">
                {lang === 'vi' ? 'Nguồn tham khảo' : 'Linked Sources'}
              </h3>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="text-[11px] font-sans font-semibold text-[#8B6A21] cursor-pointer"
              >
                {lang === 'vi' ? 'Thư viện →' : 'Full library →'}
              </button>
            </div>
            <div className="space-y-2.5">
              {linkedSources.map((src) => (
                <a
                  key={src.id}
                  href={isSafeExternalUrl(src.url) ? src.url : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-[#0B1526]/10 hover:border-[#C9A24B] p-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-sans text-xs font-semibold text-[#0B1526]">{src.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#8B6A21] shrink-0 mt-0.5" />
                  </div>
                  <div className="font-sans text-[11px] text-[#64748B] mt-0.5">
                    {src.publisher} · {src.verificationStatus.replace('_', ' ')}
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Related Lessons */}
          {relatedLessons.length > 0 && (
            <div className="rounded-2xl bg-white border border-[#0B1526]/12 p-4 space-y-2.5">
              <h3 className="font-sans text-xs font-bold uppercase tracking-[0.12em] text-[#0B1526]">
                {lang === 'vi' ? 'Bài học liên quan' : 'Related Lessons'}
              </h3>
              {relatedLessons.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectLesson(rel.id)}
                  className="w-full text-left rounded-xl border border-[#0B1526]/10 hover:border-[#C9A24B] px-3 py-2 font-sans text-xs font-semibold text-[#0B1526] cursor-pointer"
                >
                  {rel.title[lang]}
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
