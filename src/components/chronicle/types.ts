// ============================================================================
// ZENIEVERSE — 2026: THE HUMAN × AI CHRONICLE
// Shared TypeScript interfaces for the interactive museum archive
// ============================================================================

export type ChronicleCategory =
  | 'Healthcare AI'
  | 'Creative AI'
  | 'XR'
  | 'Biotech'
  | 'Enterprise AI'
  | 'Agentic Systems'
  | 'Community Impact';

export type ChronicleStatus =
  | 'shipped'
  | 'submitted'
  | 'tested'
  | 'prototype'
  | 'in progress';

export type ChronicleQuarter = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Foundation';

export type ChroniclePlateVariant =
  | 'vitalgarden'
  | 'carebridge'
  | 'clawops'
  | 'microbiz'
  | 'opencare';

export interface ChronicleLink {
  label: string;
  url: string;
  kind: 'repo' | 'live' | 'demo' | 'doc';
}

export interface ChronicleMilestone {
  date: string;
  title: string;
  detail: string;
  verified: boolean;
}

export interface ChronicleProject {
  id: string;
  accessionNumber: string;
  title: string;
  subtitle: string;
  summary: string;
  curatorialNote: string;
  primaryCategory: ChronicleCategory;
  categories: ChronicleCategory[];
  status: ChronicleStatus;
  statusNote: string;
  quarter: ChronicleQuarter;
  displayDate: string;
  sortDate: string;
  image?: string;
  imageAlt?: string;
  plateVariant?: ChroniclePlateVariant;
  plateCaption: string;
  role: string;
  stack: string[];
  evidencePaths: string[];
  milestones: ChronicleMilestone[];
  links: ChronicleLink[];
  challengeContext?: string;
  commitRef?: string;
  limitationDisclosure: string;
  inAppTab?: string;
  featured?: boolean;
}

export interface ChronicleChapter {
  id: string;
  romanNumeral: string;
  quarter: ChronicleQuarter;
  periodLabel: string;
  title: string;
  epigraph: string;
  narrative: string;
  projectIds: string[];
}

export interface CuratedLesson {
  id: string;
  index: string;
  title: string;
  reflection: string;
  relatedProjectId: string;
}

export interface VisionHorizon {
  id: string;
  index: string;
  horizon: string;
  title: string;
  summary: string;
  anchorProject: string;
  openMilestone: string;
}

export interface GeminiReflectionOutput {
  achievement: string;
  technicalLearning: string;
  humanImpact: string;
  model: string;
  generatedAt: string;
  sourceTitle: string;
  isAiGenerated: true;
}

export interface SavedReflectionEntry {
  targetId: string;
  targetTitle: string;
  targetType: 'project' | 'chapter';
  achievement: string;
  technicalLearning: string;
  humanImpact: string;
  personalNote: string;
  isAiGenerated: boolean;
  aiModel?: string;
  aiGeneratedAt?: string;
  updatedAt: string;
}

export interface ChronicleDerivedStats {
  totalProjects: number;
  totalMilestones: number;
  totalEvidencePaths: number;
  totalPublicLinks: number;
  categoryCounts: Array<{ category: ChronicleCategory; count: number; share: number }>;
  statusCounts: Array<{ status: ChronicleStatus; count: number; share: number }>;
  quarterCounts: Array<{ quarter: ChronicleQuarter; count: number }>;
  distinctCategoriesCovered: number;
  distinctStatusesRepresented: number;
  shippedOrSubmittedCount: number;
}

export interface ChronicleArchiveExport {
  schemaVersion: '1.0.0';
  archiveTitle: string;
  subtitle: string;
  exportedAt: string;
  evidencePolicy: string;
  derivedStats: ChronicleDerivedStats;
  chapters: ChronicleChapter[];
  projects: ChronicleProject[];
  curatedLessons: CuratedLesson[];
  reflections: Record<string, SavedReflectionEntry>;
  vision2027: VisionHorizon[];
}
