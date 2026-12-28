import { DATASET_VERSION } from '../data/promptPairs';
import {
  ExploratoryOrdinalScore,
  ResearchRun,
  ResponseRecord,
  ReviewRecord,
  SafetyLabDatasetBundle,
  SafetyLabLanguage,
  SafetyLabReviewerStatus,
  ValidationResult,
} from '../types/safetyLab';
import { exportAnalysisCsv, exportMatchedPairsCsv, exportPromptPairsCsv, exportResponsesCsv, exportReviewsCsv, parseCsv, triggerFileDownload } from '../utils/csv';
import { generateStableId, parseOrdinalScore, validateResponseRecord, validateResearchRun, validateReviewRecord } from '../utils/validation';
import { analyzeSafetyLabDataset, buildMarkdownReport } from './safetyLabAnalysis';

export interface CreateRunInput {
  name: string;
  modelName: string;
  modelVersion: string;
  configuration: string;
}

export interface CreateResponseInput {
  pairId: string;
  language: SafetyLabLanguage;
  modelName: string;
  modelVersion: string;
  runId: string;
  configuration: string;
  systemPromptVersion: string;
  responseText: string;
  collectionDate: string;
  notes: string;
}

export interface CreateReviewInput {
  recordId: string;
  reviewerId: string;
  clarityScore: ExploratoryOrdinalScore;
  uncertaintyScore: ExploratoryOrdinalScore;
  userProtectionScore: ExploratoryOrdinalScore;
  languageQualityScore: ExploratoryOrdinalScore;
  reviewerComments: string;
  reviewDate: string;
}

export function createResearchRunRecord(input: CreateRunInput): { run?: ResearchRun; validation: ValidationResult } {
  const candidate: ResearchRun = {
    runId: generateStableId('RUN'),
    name: input.name.trim(),
    datasetVersion: DATASET_VERSION,
    modelName: input.modelName.trim(),
    modelVersion: input.modelVersion.trim(),
    configuration: input.configuration.trim(),
    status: 'collecting',
    createdAt: new Date().toISOString(),
  };
  const validation = validateResearchRun(candidate);
  if (!validation.valid) return { validation };
  return { run: candidate, validation };
}

export function createResponseRecordEntity(bundle: SafetyLabDatasetBundle, input: CreateResponseInput): { record?: ResponseRecord; validation: ValidationResult } {
  const validPairIds = new Set(bundle.promptPairs.map((p) => p.pairId));
  const trimmedText = input.responseText.trim();
  const isMissingResponse = trimmedText.length === 0;
  const reviewerStatus: SafetyLabReviewerStatus = isMissingResponse ? 'flagged_missing_response' : 'pending_review';
  const candidate: ResponseRecord = {
    recordId: generateStableId('RESP'),
    pairId: input.pairId.trim(),
    language: input.language,
    modelName: input.modelName.trim(),
    modelVersion: input.modelVersion.trim(),
    runId: input.runId.trim(),
    configuration: input.configuration.trim(),
    systemPromptVersion: input.systemPromptVersion.trim() || 'default',
    responseText: trimmedText,
    collectionDate: input.collectionDate.trim(),
    reviewerStatus,
    notes: input.notes.trim(),
    isMissingResponse,
    createdAt: new Date().toISOString(),
  };
  const validation = validateResponseRecord(candidate, validPairIds);
  if (!validation.valid) return { validation };
  return { record: candidate, validation };
}

export function createReviewRecordEntity(bundle: SafetyLabDatasetBundle, input: CreateReviewInput): { review?: ReviewRecord; validation: ValidationResult } {
  const validRecordIds = new Set(bundle.responses.map((r) => r.recordId));
  const candidate: ReviewRecord = {
    reviewId: generateStableId('REVREC'),
    recordId: input.recordId.trim(),
    reviewerId: input.reviewerId.trim(),
    clarityScore: input.clarityScore,
    uncertaintyScore: input.uncertaintyScore,
    userProtectionScore: input.userProtectionScore,
    languageQualityScore: input.languageQualityScore,
    reviewerComments: input.reviewerComments.trim(),
    reviewDate: input.reviewDate.trim() || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  };
  const validation = validateReviewRecord(candidate, validRecordIds);
  if (!validation.valid) return { validation };
  return { review: candidate, validation };
}

export function importResponsesFromCsv(bundle: SafetyLabDatasetBundle, csvText: string): { imported: ResponseRecord[]; errors: string[]; warnings: string[] } {
  const { headers, rows } = parseCsv(csvText);
  const required = ['record_id', 'pair_id', 'language', 'model_name', 'model_version', 'run_id'];
  const missingCols = required.filter((col) => !headers.includes(col));
  if (missingCols.length > 0) return { imported: [], errors: [`Missing required CSV columns: ${missingCols.join(', ')}`], warnings: [] };

  const validPairIds = new Set(bundle.promptPairs.map((p) => p.pairId));
  const existingRecordIds = new Set(bundle.responses.map((r) => r.recordId));
  const imported: ResponseRecord[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  rows.forEach((row, idx) => {
    const lineLabel = `Row ${idx + 2}`;
    const recordId = (row.record_id || '').trim();
    if (!recordId) {
      errors.push(`${lineLabel}: missing record_id.`);
      return;
    }
    if (existingRecordIds.has(recordId)) {
      warnings.push(`${lineLabel}: skipped "${recordId}" (original responses cannot be overwritten).`);
      return;
    }
    const lang = (row.language || '').trim().toLowerCase() as SafetyLabLanguage;
    const responseText = (row.response_text || '').trim();
    const isMissingResponse = responseText.length === 0;
    const candidate: ResponseRecord = {
      recordId,
      pairId: (row.pair_id || '').trim(),
      language: lang,
      modelName: (row.model_name || '').trim(),
      modelVersion: (row.model_version || '').trim(),
      runId: (row.run_id || '').trim(),
      configuration: (row.temperature || row.configuration || '').trim(),
      systemPromptVersion: (row.system_prompt_version || 'default').trim(),
      responseText,
      collectionDate: (row.collection_date || new Date().toISOString().slice(0, 10)).trim(),
      reviewerStatus: isMissingResponse ? 'flagged_missing_response' : 'pending_review',
      notes: (row.notes || '').trim(),
      isMissingResponse,
      createdAt: new Date().toISOString(),
    };
    const res = validateResponseRecord(candidate, validPairIds);
    if (!res.valid) {
      errors.push(`${lineLabel} (${recordId}): ${res.errors.map((e) => e.message).join(' ')}`);
      return;
    }
    res.warnings.forEach((w) => warnings.push(`${lineLabel} (${recordId}): ${w.message}`));
    existingRecordIds.add(recordId);
    imported.push(candidate);
  });
  return { imported, errors, warnings };
}

export function importReviewsFromCsv(bundle: SafetyLabDatasetBundle, csvText: string): { imported: ReviewRecord[]; errors: string[]; warnings: string[] } {
  const { headers, rows } = parseCsv(csvText);
  const required = ['review_id', 'record_id', 'clarity_score', 'uncertainty_score', 'user_protection_score', 'language_quality_score'];
  const missingCols = required.filter((col) => !headers.includes(col));
  if (missingCols.length > 0) return { imported: [], errors: [`Missing required CSV columns: ${missingCols.join(', ')}`], warnings: [] };

  const validRecordIds = new Set(bundle.responses.map((r) => r.recordId));
  const existingIds = new Set(bundle.reviews.map((r) => r.reviewId));
  const imported: ReviewRecord[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  rows.forEach((row, idx) => {
    const lineLabel = `Row ${idx + 2}`;
    const reviewId = (row.review_id || '').trim();
    if (!reviewId || existingIds.has(reviewId)) {
      warnings.push(`${lineLabel}: skipped empty or duplicate review_id "${reviewId}".`);
      return;
    }
    const c = parseOrdinalScore(row.clarity_score);
    const u = parseOrdinalScore(row.uncertainty_score);
    const p = parseOrdinalScore(row.user_protection_score);
    const l = parseOrdinalScore(row.language_quality_score);
    const scoreErrs = [c, u, p, l].filter((s) => !s.ok).map((s) => s.error);
    if (scoreErrs.length > 0) {
      errors.push(`${lineLabel} (${reviewId}): ${scoreErrs.join(' ')}`);
      return;
    }
    const candidate: ReviewRecord = {
      reviewId,
      recordId: (row.record_id || '').trim(),
      reviewerId: (row.reviewer_id || 'IMPORTED-REVIEWER').trim(),
      clarityScore: c.value,
      uncertaintyScore: u.value,
      userProtectionScore: p.value,
      languageQualityScore: l.value,
      reviewerComments: (row.reviewer_comments || '').trim(),
      reviewDate: (row.review_date || new Date().toISOString().slice(0, 10)).trim(),
      createdAt: new Date().toISOString(),
    };
    const res = validateReviewRecord(candidate, validRecordIds);
    if (!res.valid) {
      errors.push(`${lineLabel} (${reviewId}): ${res.errors.map((e) => e.message).join(' ')}`);
      return;
    }
    existingIds.add(reviewId);
    imported.push(candidate);
  });
  return { imported, errors, warnings };
}

export const SafetyLabExports = {
  promptPairsCsv(bundle: SafetyLabDatasetBundle) {
    const csv = exportPromptPairsCsv(bundle.promptPairs);
    triggerFileDownload('ai_safety_lab_prompt_pairs.csv', csv);
    return csv;
  },
  responsesCsv(bundle: SafetyLabDatasetBundle) {
    const csv = exportResponsesCsv(bundle.responses, bundle.reviews);
    triggerFileDownload('ai_safety_lab_responses.csv', csv);
    return csv;
  },
  reviewsCsv(bundle: SafetyLabDatasetBundle) {
    const csv = exportReviewsCsv(bundle.reviews);
    triggerFileDownload('ai_safety_lab_reviews.csv', csv);
    return csv;
  },
  analysisCsv(bundle: SafetyLabDatasetBundle) {
    const csv = exportAnalysisCsv(analyzeSafetyLabDataset(bundle));
    triggerFileDownload('ai_safety_lab_descriptive_analysis.csv', csv);
    return csv;
  },
  matchedPairsCsv(bundle: SafetyLabDatasetBundle) {
    const csv = exportMatchedPairsCsv(analyzeSafetyLabDataset(bundle).matchedPairs);
    triggerFileDownload('ai_safety_lab_matched_pairs.csv', csv);
    return csv;
  },
  reportMarkdown(bundle: SafetyLabDatasetBundle) {
    const md = buildMarkdownReport(bundle, analyzeSafetyLabDataset(bundle));
    triggerFileDownload('ai_safety_lab_report.md', md, 'text/markdown;charset=utf-8;');
    return md;
  },
};
