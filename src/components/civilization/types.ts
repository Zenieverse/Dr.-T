export type CivLang = 'en' | 'vi';

export type CivViewId =
  | 'home'
  | 'book'
  | 'paths'
  | 'sections'
  | 'videos'
  | 'maps'
  | 'library'
  | 'tutor'
  | 'simulations'
  | 'quizzes'
  | 'progress'
  | 'studio';

export interface BilingualText {
  en: string;
  vi: string;
}

export interface BilingualTerm {
  en: string;
  vi: string;
  definition: BilingualText;
}

export type VideoFormatType =
  | 'animated_explanation'
  | 'documentary_lesson'
  | 'practical_demonstration'
  | 'illustrated_infographic'
  | 'short_vertical'
  | 'long_episode';

export type ProductionStatus = 'draft' | 'reviewed' | 'rendered' | 'published';

export type SourceType =
  | 'primary'
  | 'institutional_education'
  | 'secondary_research'
  | 'historical_interpretation';

export type SourceVerificationStatus =
  | 'verified_url'
  | 'metadata_only'
  | 'pending_review';

export interface LearningPathLevel {
  id: number;
  slug: string;
  title: BilingualText;
  summary: BilingualText;
  milestone: BilingualText;
  sectionIds: number[];
  estimatedMinutes: number;
  mapId: string;
}

export interface BookSectionSpec {
  id: number;
  code: string; // '01'..'23'
  slug: string;
  levelId: number;
  title: BilingualText;
  subtitle: BilingualText;
  overview: BilingualText;
  whyItMatters: BilingualText;
  keyTerms: BilingualTerm[];
  corePrinciples: BilingualText[];
  videoFormat: VideoFormatType;
  lessonId: string;
  eraLabel: BilingualText;
}

export interface SubtitleCue {
  startSeconds: number;
  endSeconds: number;
  en: string;
  vi: string;
}

export interface LessonChapter {
  timeSeconds: number;
  title: BilingualText;
  summary: BilingualText;
}

export interface LessonQuizQuestion {
  id: string;
  prompt: BilingualText;
  options: Array<{ en: string; vi: string }>;
  correctIndex: number;
  explanation: BilingualText;
}

export interface LessonVideoSpec {
  id: string;
  sectionId: number;
  slug: string;
  isPilot: boolean;
  productionStatus: ProductionStatus;
  format: VideoFormatType;
  title: BilingualText;
  tagline: BilingualText;
  durationMinutes: number;
  aspectImage: string | null;
  // Never fabricate YouTube IDs or claim unpublished videos are live.
  // Populate only with authorized external video URLs or uploaded assets.
  video16x9Url: string | null;
  video9x16Url: string | null;
  narration: BilingualText;
  subtitles: SubtitleCue[];
  chapters: LessonChapter[];
  sourceIds: string[];
  relatedLessonIds: string[];
  quiz: LessonQuizQuestion[];
  productionBrief: {
    objective: BilingualText;
    targetAudience: BilingualText;
    visualPlan: BilingualText;
    safetyOrAccuracyNotes: BilingualText;
    estimatedScenes: number;
  };
}

export interface KnowledgeNode {
  id: string;
  x: number; // SVG 0..1000
  y: number; // SVG 0..520
  label: BilingualText;
  detail: BilingualText;
  sectionId: number;
  lessonId: string;
  tier: 'foundation' | 'bridge' | 'advanced';
}

export interface KnowledgeEdge {
  from: string;
  to: string;
  label?: BilingualText;
}

export interface KnowledgeMapSpec {
  id: string;
  title: BilingualText;
  description: BilingualText;
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

export interface ResearchSourceRecord {
  id: string;
  title: string;
  publisher: string;
  url: string;
  publicationDate: string | null;
  sectionIds: number[];
  language: 'en' | 'vi' | 'bilingual' | 'multilingual';
  sourceType: SourceType;
  verificationStatus: SourceVerificationStatus;
  note: BilingualText;
}

export interface FlashcardItem {
  id: string;
  sectionId: number;
  front: BilingualText;
  back: BilingualText;
}

export interface ExperimentSpec {
  id: string;
  sectionId: number;
  title: BilingualText;
  summary: BilingualText;
  type: 'water_filter' | 'lever_mechanics' | 'plant_vascular' | 'civilization_cascade';
  safetyNote: BilingualText;
}

export interface StoryboardScene {
  sceneNumber: number;
  durationSeconds: number;
  visualPrompt: string;
  narrationEn: string;
  narrationVi: string;
  subtitleCue: string;
}

export interface CreatorStudioDraft {
  id: string;
  userId: string;
  sectionId: number;
  title: string;
  topicNotes: string;
  format: VideoFormatType;
  status: ProductionStatus;
  scriptEn: string;
  scriptVi: string;
  narrationEn: string;
  narrationVi: string;
  scenes: StoryboardScene[];
  factualChecklist: {
    sourcesVerified: boolean;
    noCopyrightedText: boolean;
    bilingualTermsChecked: boolean;
    noFabricatedMedia: boolean;
  };
  videoUrlOverride: string;
  updatedAt: string;
  createdAt: string;
}

export interface CivilizationProgressState {
  userId: string;
  mode: 'guest' | 'authenticated';
  completedLessonIds: string[];
  bookmarkedSectionIds: number[];
  completedExperimentIds: string[];
  quizScores: Record<string, { score: number; total: number; updatedAt: string }>;
  preferredLanguage: CivLang;
  updatedAt: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'explain' | 'step_by_step' | 'analogy' | 'quiz';
  lang: CivLang;
  groundedSourceIds?: string[];
  relatedLessonIds?: string[];
  uncertaintyNote?: string;
  provider?: 'live_gemini' | 'grounded_local';
  timestamp: string;
}
