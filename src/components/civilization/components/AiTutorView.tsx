import React, { useState } from 'react';
import { ExternalLink, MessageSquare, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { BOOK_SECTIONS } from '../data/curriculum';
import { RESEARCH_SOURCES } from '../data/researchLibrary';
import { askCivilizationTutor, isSafeExternalUrl } from '../services/civilizationService';
import { CivLang, TutorMessage } from '../types';

interface AiTutorViewProps {
  lang: CivLang;
  selectedSectionId: number;
  onOpenLesson: (lessonId: string) => void;
}

const TUTOR_MODES: Array<{
  id: 'explain' | 'step_by_step' | 'analogy' | 'quiz';
  label: { en: string; vi: string };
}> = [
  { id: 'explain', label: { en: 'Explain Simply', vi: 'Giải thích Dễ hiểu' } },
  { id: 'step_by_step', label: { en: 'Step by Step', vi: 'Từng Bước' } },
  { id: 'analogy', label: { en: 'Analogy', vi: 'Phép So sánh' } },
  { id: 'quiz', label: { en: 'Quick Quiz', vi: 'Tạo Câu hỏi' } },
];

export const AiTutorView: React.FC<AiTutorViewProps> = ({
  lang,
  selectedSectionId,
  onOpenLesson,
}) => {
  const [sectionId, setSectionId] = useState<number>(selectedSectionId || 1);
  const [mode, setMode] = useState<'explain' | 'step_by_step' | 'analogy' | 'quiz'>('explain');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      lang,
      provider: 'grounded_local',
      content:
        lang === 'vi'
          ? 'Xin chào! Tôi là gia sư song ngữ EN/VI của Học viện Văn minh. Hãy chọn một chương học và hỏi về nguyên lý khoa học, lịch sử kỹ thuật, hoặc yêu cầu câu hỏi ôn tập.'
          : 'Welcome! I am the bilingual EN/VI tutor for Civilization Academy. Pick a section and ask about science principles, historical craft, analogies, or practice quiz questions.',
      uncertaintyNote:
        lang === 'vi'
          ? 'Không tạo trích dẫn giả; khóa API Gemini luôn được bảo mật phía máy chủ.'
          : 'Zero fabricated citations; Gemini API keys remain strictly server-side.',
      timestamp: new Date().toISOString(),
    },
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      lang,
      mode,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const reply = await askCivilizationTutor({
      question: q,
      lang,
      mode,
      sectionId,
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        ...reply,
        timestamp: new Date().toISOString(),
      },
    ]);
    setLoading(false);
  };

  const quickPrompts =
    lang === 'vi'
      ? [
          'Tại sao lọc cát sỏi thôi chưa đủ để uống nước?',
          'Giải thích cân bằng nội môi như một ngôi nhà.',
          'Mạch gỗ và mạch rây khác nhau thế nào?',
        ]
      : [
          'Why is sand filtration alone not enough for drinking water?',
          'Explain homeostasis with a simple everyday analogy.',
          'How do xylem and phloem differ inside plants?',
        ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#0B1526]/12 pb-4 space-y-1">
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-[#8B6A21] font-semibold">
          {lang === 'vi' ? 'Gia sư AI Song ngữ EN / VI' : 'Bilingual AI Tutor (EN / VI)'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1526]">
          {lang === 'vi'
            ? 'Học theo từng bước với nguồn kiểm chứng và thông báo độ bất định'
            : 'Source-grounded tutoring with explicit uncertainty disclosures'}
        </h2>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TUTOR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-sans font-semibold whitespace-nowrap cursor-pointer ${
                mode === m.id
                  ? 'bg-[#0B1526] text-[#F7F2E7]'
                  : 'bg-white border border-[#0B1526]/15 text-[#334155] hover:border-[#C9A24B]'
              }`}
            >
              {m.label[lang]}
            </button>
          ))}
        </div>

        <select
          value={sectionId}
          onChange={(e) => setSectionId(Number(e.target.value))}
          aria-label={lang === 'vi' ? 'Chọn chương ngữ cảnh' : 'Context section'}
          className="rounded-xl border border-[#0B1526]/20 bg-white px-3 py-1.5 text-xs font-sans font-semibold text-[#0B1526]"
        >
          {BOOK_SECTIONS.map((s) => (
            <option key={s.id} value={s.id}>
              CH {s.code}: {s.title[lang]}
            </option>
          ))}
        </select>
      </div>

      {/* Thread */}
      <div className="rounded-2xl bg-white border border-[#0B1526]/12 overflow-hidden flex flex-col">
        <div className="p-5 space-y-4 max-h-[520px] overflow-y-auto">
          {messages.map((msg) => {
            const sources = (msg.groundedSourceIds || [])
              .map((id) => RESEARCH_SOURCES.find((s) => s.id === id))
              .filter((s): s is NonNullable<typeof s> => Boolean(s));
            return (
              <div
                key={msg.id}
                className={`rounded-2xl p-4 space-y-2.5 ${
                  msg.role === 'user'
                    ? 'bg-[#0B1526] text-[#F7F2E7] ml-auto max-w-2xl'
                    : 'bg-[#F7F2E7] text-[#0B1526] mr-auto max-w-3xl border border-[#C9A24B]/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans opacity-80">
                  <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider">
                    {msg.role === 'user' ? (
                      <>
                        <MessageSquare className="w-3 h-3" />
                        <span>{lang === 'vi' ? 'Bạn' : 'Learner'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-[#8B6A21]" />
                        <span>
                          {msg.provider === 'live_gemini'
                            ? 'Live Server Gemini'
                            : lang === 'vi'
                            ? 'Chỉ mục Học thuật Cục bộ'
                            : 'Grounded Local Index'}
                        </span>
                      </>
                    )}
                  </span>
                </div>

                <p className="font-sans text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                {sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#0B1526]/10">
                    {sources.map((src) => (
                      <a
                        key={src.id}
                        href={isSafeExternalUrl(src.url) ? src.url : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#0B1526]/15 px-2.5 py-1 text-[11px] font-sans font-semibold text-[#0B1526] hover:border-[#C9A24B]"
                      >
                        <span>{src.publisher}</span>
                        <ExternalLink className="w-3 h-3 text-[#8B6A21]" />
                      </a>
                    ))}
                  </div>
                )}

                {msg.relatedLessonIds && msg.relatedLessonIds.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {msg.relatedLessonIds.map((lid) => (
                      <button
                        key={lid}
                        type="button"
                        onClick={() => onOpenLesson(lid)}
                        className="text-[11px] font-sans font-semibold text-[#8B6A21] hover:underline cursor-pointer"
                      >
                        {lang === 'vi' ? '→ Mở bài học liên quan' : '→ Open linked lesson'}
                      </button>
                    ))}
                  </div>
                )}

                {msg.uncertaintyNote && (
                  <div className="flex items-start gap-1.5 text-[11px] font-sans text-[#475569] pt-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#8B6A21] shrink-0 mt-0.5" />
                    <span>{msg.uncertaintyNote}</span>
                  </div>
                )}
              </div>
            );
          })}
          {loading && (
            <div className="text-xs font-sans text-[#64748B] italic">
              {lang === 'vi' ? 'Đang tra cứu nguồn và soạn câu trả lời...' : 'Grounding response against curriculum sources...'}
            </div>
          )}
        </div>

        <div className="border-t border-[#0B1526]/10 bg-[#FBF9F4] p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setInput(p)}
                className="rounded-lg border border-[#0B1526]/15 bg-white hover:border-[#C9A24B] px-2.5 py-1 text-[11px] font-sans text-[#334155] cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'vi'
                  ? 'Đặt câu hỏi bằng tiếng Việt hoặc tiếng Anh...'
                  : 'Ask a question in English or Vietnamese...'
              }
              className="flex-1 rounded-xl border border-[#0B1526]/20 bg-white px-4 py-2.5 text-sm font-sans text-[#0B1526] focus:outline-hidden focus:ring-2 focus:ring-[#C9A24B]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1526] hover:bg-[#14233C] disabled:opacity-50 px-4 py-2.5 text-xs font-sans font-semibold text-[#F7F2E7] cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 text-[#C9A24B]" />
              <span>{lang === 'vi' ? 'Gửi' : 'Ask'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
