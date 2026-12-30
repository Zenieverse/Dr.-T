import React, { useState } from 'react';
import { CheckCircle2, RotateCw } from 'lucide-react';
import { FLASHCARDS } from '../data/quizzesAndExperiments';
import { ACADEMY_LESSONS } from '../data/lessons';
import { BOOK_SECTIONS } from '../data/curriculum';
import { CivLang, CivilizationProgressState } from '../types';

interface QuizzesViewProps {
  lang: CivLang;
  progress: CivilizationProgressState;
  onRecordQuizScore: (lessonId: string, score: number, total: number) => void;
}

export const QuizzesView: React.FC<QuizzesViewProps> = ({
  lang,
  progress,
  onRecordQuizScore,
}) => {
  const [subTab, setSubTab] = useState<'flashcards' | 'quiz'>('flashcards');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const pilotQuestions = ACADEMY_LESSONS.filter((l) => l.isPilot).flatMap((l) =>
    l.quiz.map((q) => ({ ...q, lessonId: l.id, sectionId: l.sectionId }))
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  const card = FLASHCARDS[cardIdx] || FLASHCARDS[0];
  const cardSection = BOOK_SECTIONS.find((s) => s.id === card.sectionId);

  const handleSubmitAll = () => {
    let totalCorrect = 0;
    pilotQuestions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) totalCorrect += 1;
    });
    setChecked(true);
    onRecordQuizScore('academy-mastery-check', totalCorrect, pilotQuestions.length);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B1526]/12 pb-4">
        <div>
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
            {lang === 'vi' ? 'Ôn tập & Thẻ ghi nhớ Song ngữ' : 'Quizzes & Bilingual Flashcards'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
            {lang === 'vi'
              ? 'Củng cố kiến thức bằng lặp lại ngắt quãng'
              : 'Reinforce core concepts across the 23 sections'}
          </h2>
        </div>

        <div className="inline-flex rounded-xl border border-[#0B1526]/20 bg-white p-1">
          <button
            type="button"
            onClick={() => setSubTab('flashcards')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-sans font-semibold cursor-pointer ${
              subTab === 'flashcards' ? 'bg-[#0B1526] text-[#F7F2E7]' : 'text-[#334155]'
            }`}
          >
            {lang === 'vi' ? `Thẻ ghi nhớ (${FLASHCARDS.length})` : `Flashcards (${FLASHCARDS.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-sans font-semibold cursor-pointer ${
              subTab === 'quiz' ? 'bg-[#0B1526] text-[#F7F2E7]' : 'text-[#334155]'
            }`}
          >
            {lang === 'vi' ? `Bài kiểm tra (${pilotQuestions.length})` : `Practice Quiz (${pilotQuestions.length})`}
          </button>
        </div>
      </div>

      {subTab === 'flashcards' ? (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="text-center font-mono text-xs text-[#8B6A21] tabular-nums">
            {cardIdx + 1} / {FLASHCARDS.length} · CH {cardSection?.code || '01'}
          </div>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={`w-full min-h-[240px] rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-4 border transition-colors cursor-pointer ${
              flipped
                ? 'bg-[#0B1526] text-[#F7F2E7] border-[#C9A24B]'
                : 'bg-white text-[#0B1526] border-[#0B1526]/15 hover:border-[#C9A24B]'
            }`}
          >
            <span className={`font-sans text-[11px] uppercase tracking-[0.16em] ${flipped ? 'text-[#C9A24B]' : 'text-[#8B6A21]'}`}>
              {flipped
                ? lang === 'vi'
                  ? 'Giải nghĩa'
                  : 'Definition'
                : lang === 'vi'
                ? 'Thuật ngữ (nhấn để lật)'
                : 'Concept (tap to flip)'}
            </span>
            <p className={flipped ? 'font-sans text-base leading-relaxed max-w-lg' : 'font-serif text-3xl font-semibold'}>
              {flipped ? card.back[lang] : card.front[lang]}
            </p>
            <RotateCw className={`w-4 h-4 ${flipped ? 'text-[#C9A24B]' : 'text-[#64748B]'}`} />
          </button>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length);
              }}
              className="rounded-xl border border-[#0B1526]/20 bg-white px-4 py-2 text-xs font-sans font-semibold text-[#0B1526] cursor-pointer"
            >
              {lang === 'vi' ? '← Thẻ trước' : '← Previous'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % FLASHCARDS.length);
              }}
              className="rounded-xl bg-[#0B1526] px-4 py-2 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer"
            >
              {lang === 'vi' ? 'Thẻ tiếp theo →' : 'Next Card →'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {pilotQuestions.map((q, idx) => (
            <section key={q.id} className="rounded-2xl bg-white border border-[#0B1526]/12 p-5 space-y-3">
              <div className="font-mono text-xs text-[#8B6A21] tabular-nums">
                Q{idx + 1} · CH {String(q.sectionId).padStart(2, '0')}
              </div>
              <p className="font-sans text-sm font-bold text-[#0B1526]">{q.prompt[lang]}</p>
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const picked = answers[q.id] === optIdx;
                  const correct = optIdx === q.correctIndex;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => {
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        setChecked(false);
                      }}
                      className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-sm font-sans cursor-pointer ${
                        checked && correct
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : checked && picked && !correct
                          ? 'border-rose-500 bg-rose-50 text-rose-950'
                          : picked
                          ? 'border-[#0B1526] bg-[#0B1526] text-[#F7F2E7]'
                          : 'border-[#0B1526]/15 hover:bg-[#F7F2E7]/60 text-[#1E293B]'
                      }`}
                    >
                      {opt[lang]}
                    </button>
                  );
                })}
              </div>
              {checked && (
                <p className="text-xs font-sans text-[#334155]">
                  <strong>{lang === 'vi' ? 'Giải thích:' : 'Explanation:'}</strong> {q.explanation[lang]}
                </p>
              )}
            </section>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSubmitAll}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1526] hover:bg-[#14233C] px-5 py-2.5 text-sm font-sans font-semibold text-[#F7F2E7] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#C9A24B]" />
              <span>{lang === 'vi' ? 'Chấm toàn bộ bài' : 'Submit Quiz'}</span>
            </button>
            {progress.quizScores['academy-mastery-check'] && (
              <span className="font-mono text-xs text-[#0B1526] tabular-nums">
                {lang === 'vi' ? 'Điểm lưu gần nhất:' : 'Saved score:'}{' '}
                {progress.quizScores['academy-mastery-check'].score}/
                {progress.quizScores['academy-mastery-check'].total}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
