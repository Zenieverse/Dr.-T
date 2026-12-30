import {
  CivLang,
  CivilizationProgressState,
  CreatorStudioDraft,
  SubtitleCue,
  TutorMessage,
} from '../types';
import { BOOK_SECTIONS } from '../data/curriculum';
import { RESEARCH_SOURCES } from '../data/researchLibrary';
import { ACADEMY_LESSONS } from '../data/lessons';

export const GUEST_PROGRESS_STORAGE_KEY = 'drt_civilization_guest_progress_v1';
export const GUEST_DRAFTS_STORAGE_KEY = 'drt_civilization_guest_drafts_v1';
export const AUTH_PROGRESS_CACHE_PREFIX = 'drt_civilization_auth_progress_v1_';
export const AUTH_DRAFTS_CACHE_PREFIX = 'drt_civilization_auth_drafts_v1_';

/**
 * Allows only safe http/https URLs (blocks javascript:, data:, vbscript:, file:, etc.).
 */
export function isSafeExternalUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Extracts a safe 11-char YouTube ID if the user pasted either an ID or a standard youtube/youtu.be URL.
 * Returns null for anything else so unvalidated external embeds are never created.
 */
export function extractAuthorizedYouTubeId(input: string | null | undefined): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const candidate = parsed.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }
    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com' || host === 'www.youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const embedIdx = parts.indexOf('embed');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
      const shortsIdx = parts.indexOf('shorts');
      if (shortsIdx >= 0 && parts[shortsIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[shortsIdx + 1])) {
        return parts[shortsIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

function formatTimestampSrt(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${h}:${m}:${s},000`;
}

function formatTimestampVtt(seconds: number): string {
  return formatTimestampSrt(seconds).replace(',', '.');
}

export function buildSrtContent(cues: SubtitleCue[], lang: CivLang): string {
  return cues
    .map((cue, idx) => {
      const text = lang === 'vi' ? cue.vi : cue.en;
      return `${idx + 1}\n${formatTimestampSrt(cue.startSeconds)} --> ${formatTimestampSrt(cue.endSeconds)}\n${text}`;
    })
    .join('\n\n')
    .concat('\n');
}

export function buildVttContent(cues: SubtitleCue[], lang: CivLang): string {
  const body = cues
    .map((cue) => {
      const text = lang === 'vi' ? cue.vi : cue.en;
      return `${formatTimestampVtt(cue.startSeconds)} --> ${formatTimestampVtt(cue.endSeconds)}\n${text}`;
    })
    .join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function createEmptyProgress(userId: string | null, preferredLanguage: CivLang = 'en'): CivilizationProgressState {
  const isAuth = Boolean(userId);
  return {
    userId: userId || 'guest',
    mode: isAuth ? 'authenticated' : 'guest',
    completedLessonIds: [],
    bookmarkedSectionIds: [],
    completedExperimentIds: [],
    quizScores: {},
    preferredLanguage,
    updatedAt: new Date().toISOString(),
  };
}

function safeReadLocalJson<T>(key: string): T | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteLocalJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in sandboxed/private browsers
  }
}

export function getProgressStorageKey(userId: string | null): string {
  return userId ? `${AUTH_PROGRESS_CACHE_PREFIX}${userId}` : GUEST_PROGRESS_STORAGE_KEY;
}

export function getDraftsStorageKey(userId: string | null): string {
  return userId ? `${AUTH_DRAFTS_CACHE_PREFIX}${userId}` : GUEST_DRAFTS_STORAGE_KEY;
}

/**
 * Loads learning progress.
 * Strictly separates Guest Sandbox (localStorage only) from Authenticated Firestore (`civilization_progress/{uid}`).
 */
export async function loadCivilizationProgress(userId: string | null): Promise<{
  progress: CivilizationProgressState;
  source: 'guest_local' | 'firestore' | 'auth_local_fallback';
}> {
  if (!userId) {
    const cached = safeReadLocalJson<CivilizationProgressState>(GUEST_PROGRESS_STORAGE_KEY);
    return {
      progress: cached ? { ...createEmptyProgress(null), ...cached, userId: 'guest', mode: 'guest' } : createEmptyProgress(null),
      source: 'guest_local',
    };
  }

  const cacheKey = getProgressStorageKey(userId);
  const cached = safeReadLocalJson<CivilizationProgressState>(cacheKey);

  try {
    const [{ doc, getDoc }, { db }] = await Promise.all([
      import('firebase/firestore'),
      import('../../../services/firebase'),
    ]);
    const ref = doc(db, 'civilization_progress', userId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Partial<CivilizationProgressState>;
      const merged: CivilizationProgressState = {
        ...createEmptyProgress(userId),
        ...data,
        userId,
        mode: 'authenticated',
      };
      safeWriteLocalJson(cacheKey, merged);
      return { progress: merged, source: 'firestore' };
    }
    const fresh = cached
      ? { ...createEmptyProgress(userId), ...cached, userId, mode: 'authenticated' as const }
      : createEmptyProgress(userId);
    return { progress: fresh, source: 'firestore' };
  } catch {
    const fallback = cached
      ? { ...createEmptyProgress(userId), ...cached, userId, mode: 'authenticated' as const }
      : createEmptyProgress(userId);
    return { progress: fallback, source: 'auth_local_fallback' };
  }
}

export async function saveCivilizationProgress(
  userId: string | null,
  progress: CivilizationProgressState
): Promise<'guest_local' | 'firestore' | 'auth_local_fallback'> {
  const stamped: CivilizationProgressState = {
    ...progress,
    userId: userId || 'guest',
    mode: userId ? 'authenticated' : 'guest',
    updatedAt: new Date().toISOString(),
  };

  safeWriteLocalJson(getProgressStorageKey(userId), stamped);

  if (!userId) {
    return 'guest_local';
  }

  try {
    const [{ doc, setDoc }, { db }] = await Promise.all([
      import('firebase/firestore'),
      import('../../../services/firebase'),
    ]);
    const ref = doc(db, 'civilization_progress', userId);
    await setDoc(ref, {
      userId,
      mode: 'authenticated',
      completedLessonIds: stamped.completedLessonIds.slice(0, 100),
      bookmarkedSectionIds: stamped.bookmarkedSectionIds.slice(0, 50),
      completedExperimentIds: stamped.completedExperimentIds.slice(0, 50),
      quizScores: stamped.quizScores,
      preferredLanguage: stamped.preferredLanguage,
      updatedAt: stamped.updatedAt,
    });
    return 'firestore';
  } catch {
    return 'auth_local_fallback';
  }
}

export async function loadCreatorDrafts(userId: string | null): Promise<{
  drafts: CreatorStudioDraft[];
  source: 'guest_local' | 'firestore' | 'auth_local_fallback';
}> {
  if (!userId) {
    const cached = safeReadLocalJson<CreatorStudioDraft[]>(GUEST_DRAFTS_STORAGE_KEY);
    return { drafts: Array.isArray(cached) ? cached : [], source: 'guest_local' };
  }

  const cacheKey = getDraftsStorageKey(userId);
  try {
    const [{ collection, query, where, getDocs }, { db }] = await Promise.all([
      import('firebase/firestore'),
      import('../../../services/firebase'),
    ]);
    const q = query(collection(db, 'civilization_lessons'), where('userId', '==', userId));
    const snap = await getDocs(q);
    const items: CreatorStudioDraft[] = [];
    snap.forEach((docSnap) => {
      items.push(docSnap.data() as CreatorStudioDraft);
    });
    items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    safeWriteLocalJson(cacheKey, items);
    return { drafts: items, source: 'firestore' };
  } catch {
    const cached = safeReadLocalJson<CreatorStudioDraft[]>(cacheKey);
    return { drafts: Array.isArray(cached) ? cached : [], source: 'auth_local_fallback' };
  }
}

export async function saveCreatorDraft(
  userId: string | null,
  draft: CreatorStudioDraft
): Promise<{ drafts: CreatorStudioDraft[]; source: 'guest_local' | 'firestore' | 'auth_local_fallback' }> {
  const stamped: CreatorStudioDraft = {
    ...draft,
    userId: userId || 'guest',
    updatedAt: new Date().toISOString(),
  };

  const cacheKey = getDraftsStorageKey(userId);
  const existing = safeReadLocalJson<CreatorStudioDraft[]>(cacheKey) || [];
  const next = [stamped, ...existing.filter((item) => item.id !== stamped.id)];
  safeWriteLocalJson(cacheKey, next);

  if (!userId) {
    return { drafts: next, source: 'guest_local' };
  }

  try {
    const [{ doc, setDoc }, { db }] = await Promise.all([
      import('firebase/firestore'),
      import('../../../services/firebase'),
    ]);
    const ref = doc(db, 'civilization_lessons', stamped.id);
    await setDoc(ref, stamped);
    return { drafts: next, source: 'firestore' };
  } catch {
    return { drafts: next, source: 'auth_local_fallback' };
  }
}

export async function deleteCreatorDraft(
  userId: string | null,
  draftId: string
): Promise<CreatorStudioDraft[]> {
  const cacheKey = getDraftsStorageKey(userId);
  const existing = safeReadLocalJson<CreatorStudioDraft[]>(cacheKey) || [];
  const next = existing.filter((item) => item.id !== draftId);
  safeWriteLocalJson(cacheKey, next);
  if (userId) {
    try {
      const [{ doc, deleteDoc }, { db }] = await Promise.all([
        import('firebase/firestore'),
        import('../../../services/firebase'),
      ]);
      await deleteDoc(doc(db, 'civilization_lessons', draftId));
    } catch {
      // Keep local list updated if offline
    }
  }
  return next;
}

export function buildLocalGroundedTutorReply(params: {
  question: string;
  lang: CivLang;
  mode: 'explain' | 'step_by_step' | 'analogy' | 'quiz';
  sectionId: number | null;
}): Omit<TutorMessage, 'id' | 'role' | 'timestamp'> {
  const { question, lang, mode, sectionId } = params;
  const qLower = question.toLowerCase();

  let section = sectionId ? BOOK_SECTIONS.find((s) => s.id === sectionId) : undefined;
  if (!section) {
    section = BOOK_SECTIONS.find(
      (s) =>
        qLower.includes(s.title.en.toLowerCase()) ||
        qLower.includes(s.title.vi.toLowerCase()) ||
        s.keyTerms.some(
          (t) => qLower.includes(t.en.toLowerCase()) || qLower.includes(t.vi.toLowerCase())
        )
    );
  }
  if (!section) {
    if (qLower.includes('water') || qLower.includes('nước') || qLower.includes('fire') || qLower.includes('lửa')) {
      section = BOOK_SECTIONS[0];
    } else if (qLower.includes('body') || qLower.includes('heart') || qLower.includes('cơ thể') || qLower.includes('tim')) {
      section = BOOK_SECTIONS[1];
    } else if (qLower.includes('plant') || qLower.includes('cây') || qLower.includes('soil') || qLower.includes('đất')) {
      section = BOOK_SECTIONS[2];
    } else if (qLower.includes('lever') || qLower.includes('gear') || qLower.includes('đòn bẩy') || qLower.includes('bánh răng')) {
      section = BOOK_SECTIONS[8];
    } else {
      section = BOOK_SECTIONS[0];
    }
  }

  const matchedSources = RESEARCH_SOURCES.filter((src) => src.sectionIds.includes(section!.id)).slice(0, 3);
  const groundedSourceIds = matchedSources.map((s) => s.id);
  const relatedLessonIds = ACADEMY_LESSONS.filter((l) => l.sectionId === section!.id).map((l) => l.id);

  const termSummary = section.keyTerms
    .map((t) => `• ${lang === 'vi' ? t.vi : t.en}: ${t.definition[lang]}`)
    .join('\n');
  const principles = section.corePrinciples
    .map((p, i) => `${i + 1}. ${p[lang]}`)
    .join('\n');

  let content = '';
  if (mode === 'step_by_step') {
    content =
      lang === 'vi'
        ? `Hướng dẫn từng bước — Mục ${section.code}: ${section.title.vi}\n\n` +
          `Tổng quan: ${section.overview.vi}\n\n` +
          `Các nguyên tắc cốt lõi:\n${principles}\n\n` +
          `Thuật ngữ cần nhớ:\n${termSummary}\n\n` +
          `Gợi ý thực hành an toàn: Đối chiếu câu hỏi "${question}" với bài học và tài liệu học thuật đính kèm bên dưới.`
        : `Step-by-step guide — Section ${section.code}: ${section.title.en}\n\n` +
          `Overview: ${section.overview.en}\n\n` +
          `Core principles:\n${principles}\n\n` +
          `Key terms:\n${termSummary}\n\n` +
          `Suggested next step: Connect your question ("${question}") directly to the linked lesson and verified reference sources below.`;
  } else if (mode === 'analogy') {
    content =
      lang === 'vi'
        ? `Phép so sánh dễ hiểu — ${section.title.vi}\n\n` +
          `Hãy hình dung ${section.title.vi.toLowerCase()} như một cây cầu nối hai bờ: bờ thứ nhất là các điều kiện tự nhiên cơ bản, bờ thứ hai là đời sống cộng đồng bền vững. ${section.whyItMatters.vi}\n\n` +
          `Thuật ngữ gắn liền:\n${termSummary}`
        : `Everyday analogy — ${section.title.en}\n\n` +
          `Think of ${section.title.en.toLowerCase()} as a load-bearing bridge: one bank rests on repeatable natural principles, and the other supports durable community life. ${section.whyItMatters.en}\n\n` +
          `Key ideas inside this bridge:\n${termSummary}`;
  } else if (mode === 'quiz') {
    const lesson = ACADEMY_LESSONS.find((l) => l.sectionId === section!.id);
    const qItem = lesson?.quiz[0];
    if (qItem) {
      const opts = qItem.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o[lang]}`).join('\n');
      content =
        lang === 'vi'
          ? `Câu hỏi ôn tập nhanh (Mục ${section.code}: ${section.title.vi}):\n\n${qItem.prompt.vi}\n\n${opts}\n\nĐáp án đúng: ${String.fromCharCode(65 + qItem.correctIndex)}\nGiải thích: ${qItem.explanation.vi}`
          : `Quick practice quiz (Section ${section.code}: ${section.title.en}):\n\n${qItem.prompt.en}\n\n${opts}\n\nAnswer: ${String.fromCharCode(65 + qItem.correctIndex)}\nWhy: ${qItem.explanation.en}`;
    } else {
      content =
        lang === 'vi'
          ? `Câu hỏi gợi mở: Vì sao ${section.title.vi} đóng vai trò thiết yếu?\nGợi ý: ${section.whyItMatters.vi}`
          : `Reflection question: Why does ${section.title.en} matter for rebuilding civilization?\nHint: ${section.whyItMatters.en}`;
    }
  } else {
    content =
      lang === 'vi'
        ? `Mục ${section.code}: ${section.title.vi} — ${section.subtitle.vi}\n\n` +
          `${section.overview.vi}\n\nVì sao quan trọng: ${section.whyItMatters.vi}\n\n${termSummary}`
        : `Section ${section.code}: ${section.title.en} — ${section.subtitle.en}\n\n` +
          `${section.overview.en}\n\nWhy it matters: ${section.whyItMatters.en}\n\n${termSummary}`;
  }

  return {
    content,
    mode,
    lang,
    groundedSourceIds,
    relatedLessonIds,
    uncertaintyNote:
      lang === 'vi'
        ? 'Trả lời từ cơ sở tri thức cục bộ đã kiểm chứng (không kết nối mô hình trực tiếp). Hãy kiểm tra các nguồn gốc đính kèm đối với quyết định thực tế hoặc y tế.'
        : 'Answered from the verified local curriculum index (live AI endpoint unavailable or unconfigured). Verify attached primary/institutional sources before real-world or health decisions.',
    provider: 'grounded_local',
  };
}

export async function askCivilizationTutor(params: {
  question: string;
  lang: CivLang;
  mode: 'explain' | 'step_by_step' | 'analogy' | 'quiz';
  sectionId: number | null;
}): Promise<Omit<TutorMessage, 'id' | 'role' | 'timestamp'>> {
  const validSourceIds = new Set(RESEARCH_SOURCES.map((s) => s.id));
  const validLessonIds = new Set(ACADEMY_LESSONS.map((l) => l.id));

  try {
    const res = await fetch('/api/civilization/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      return buildLocalGroundedTutorReply(params);
    }

    const data = await res.json();
    if (!data || typeof data.answer !== 'string' || !data.answer.trim()) {
      return buildLocalGroundedTutorReply(params);
    }

    const safeSources = Array.isArray(data.groundedSourceIds)
      ? data.groundedSourceIds.filter((id: unknown): id is string => typeof id === 'string' && validSourceIds.has(id))
      : [];
    const safeLessons = Array.isArray(data.relatedLessonIds)
      ? data.relatedLessonIds.filter((id: unknown): id is string => typeof id === 'string' && validLessonIds.has(id))
      : [];

    return {
      content: data.answer.trim(),
      mode: params.mode,
      lang: params.lang,
      groundedSourceIds: safeSources,
      relatedLessonIds: safeLessons,
      uncertaintyNote:
        typeof data.uncertaintyNote === 'string' && data.uncertaintyNote.trim()
          ? data.uncertaintyNote.trim()
          : params.lang === 'vi'
          ? 'Nội dung giáo dục tham khảo; kiểm chứng nguồn gốc đối với quyết định thực tế.'
          : 'Educational guidance only; confirm primary sources before practical or safety-critical decisions.',
      provider: data.provider === 'live_gemini' ? 'live_gemini' : 'grounded_local',
    };
  } catch {
    return buildLocalGroundedTutorReply(params);
  }
}
