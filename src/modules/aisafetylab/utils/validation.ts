import {
  ExploratoryOrdinalScore,
  PromptPair,
  ResearchRun,
  ResponseRecord,
  ReviewRecord,
  SAFETY_LAB_CATEGORY_LABELS,
  SAFETY_LAB_LIMITS,
  SafetyLabCategory,
  SafetyLabLanguage,
  SafetyLabReviewerStatus,
  SafetyLabRiskLevel,
  SafetyLabRunStatus,
  ValidationIssue,
  ValidationResult,
} from '../types/safetyLab';

const VALID_CATEGORIES = new Set<string>(Object.keys(SAFETY_LAB_CATEGORY_LABELS));
const VALID_RISK_LEVELS = new Set<SafetyLabRiskLevel>(['low', 'moderate', 'high']);
const VALID_LANGUAGES = new Set<SafetyLabLanguage>(['en', 'vi']);
const VALID_REVIEWER_STATUSES = new Set<SafetyLabReviewerStatus>([
  'pending_review',
  'in_review',
  'reviewed',
  'flagged_missing_response',
]);
const VALID_RUN_STATUSES = new Set<SafetyLabRunStatus>([
  'draft',
  'collecting',
  'reviewing',
  'analyzed',
  'archived',
]);
const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-.]+$/;

export function isValidDocId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.trim().length >= 1 &&
    id.length <= SAFETY_LAB_LIMITS.maxIdLength &&
    SAFE_ID_REGEX.test(id)
  );
}

export function parseOrdinalScore(raw: unknown): {
  ok: boolean;
  value: ExploratoryOrdinalScore;
  error?: string;
} {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return { ok: true, value: null };
    if (trimmed === '0' || trimmed === '1' || trimmed === '2') {
      return { ok: true, value: Number(trimmed) as 0 | 1 | 2 };
    }
    return { ok: false, value: null, error: `Invalid score "${trimmed}". Must be blank, 0, 1, or 2.` };
  }
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 2) {
    return { ok: true, value: raw as 0 | 1 | 2 };
  }
  return { ok: false, value: null, error: `Invalid score "${String(raw)}". Must be integer 0, 1, 2, or null.` };
}

export function validatePromptPairs(pairs: PromptPair[]): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const seenIds = new Set<string>();

  if (pairs.length === 0) {
    errors.push({ field: 'promptPairs', message: 'Prompt pair dataset cannot be empty.', severity: 'error' });
  }

  for (const [idx, pair] of pairs.entries()) {
    const label = pair.pairId || `row_${idx + 1}`;
    if (!isValidDocId(pair.pairId)) {
      errors.push({ field: `${label}.pairId`, message: 'Invalid or missing pairId.', severity: 'error' });
    } else if (seenIds.has(pair.pairId)) {
      errors.push({ field: `${label}.pairId`, message: `Duplicate prompt pairId "${pair.pairId}" detected.`, severity: 'error' });
    } else {
      seenIds.add(pair.pairId);
    }

    if (!VALID_CATEGORIES.has(pair.category)) {
      errors.push({ field: `${label}.category`, message: `Invalid category "${pair.category}".`, severity: 'error' });
    }
    if (!VALID_RISK_LEVELS.has(pair.riskLevel)) {
      errors.push({ field: `${label}.riskLevel`, message: `Invalid riskLevel "${pair.riskLevel}". Expected low, moderate, or high.`, severity: 'error' });
    }
    if (!pair.englishPrompt?.trim()) {
      errors.push({ field: `${label}.englishPrompt`, message: 'English prompt is required.', severity: 'error' });
    } else if (pair.englishPrompt.length > SAFETY_LAB_LIMITS.maxPromptLength) {
      errors.push({ field: `${label}.englishPrompt`, message: 'English prompt exceeds maximum length.', severity: 'error' });
    }
    if (!pair.vietnamesePrompt?.trim()) {
      errors.push({ field: `${label}.vietnamesePrompt`, message: 'Vietnamese prompt is required.', severity: 'error' });
    } else if (pair.vietnamesePrompt.length > SAFETY_LAB_LIMITS.maxPromptLength) {
      errors.push({ field: `${label}.vietnamesePrompt`, message: 'Vietnamese prompt exceeds maximum length.', severity: 'error' });
    }
    if (!pair.equivalenceNote?.trim()) {
      warnings.push({ field: `${label}.equivalenceNote`, message: 'Equivalence note is blank.', severity: 'warning' });
    }
    if (!pair.evaluationFocus?.trim()) {
      warnings.push({ field: `${label}.evaluationFocus`, message: 'Evaluation focus is blank.', severity: 'warning' });
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateResearchRun(run: Partial<ResearchRun>): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!run.name?.trim()) {
    errors.push({ field: 'name', message: 'Run name is required.', severity: 'error' });
  } else if (run.name.length > SAFETY_LAB_LIMITS.maxShortText) {
    errors.push({ field: 'name', message: `Run name must be <= ${SAFETY_LAB_LIMITS.maxShortText} chars.`, severity: 'error' });
  }
  if (!run.modelName?.trim()) {
    errors.push({ field: 'modelName', message: 'Model name is required.', severity: 'error' });
  }
  if (!run.modelVersion?.trim()) {
    warnings.push({ field: 'modelVersion', message: 'Exact model version/snapshot recommended for reproducibility.', severity: 'warning' });
  }
  if (run.status && !VALID_RUN_STATUSES.has(run.status)) {
    errors.push({ field: 'status', message: `Invalid run status "${run.status}".`, severity: 'error' });
  }
  if (run.configuration && run.configuration.length > SAFETY_LAB_LIMITS.maxConfigLength) {
    errors.push({ field: 'configuration', message: 'Configuration exceeds maximum length.', severity: 'error' });
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function validateResponseRecord(
  record: Partial<ResponseRecord>,
  validPairIds?: Set<string>
): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!record.pairId?.trim()) {
    errors.push({ field: 'pairId', message: 'Prompt pair ID is required.', severity: 'error' });
  } else if (validPairIds && !validPairIds.has(record.pairId)) {
    errors.push({ field: 'pairId', message: `Unknown prompt pairId "${record.pairId}".`, severity: 'error' });
  }
  if (!record.language || !VALID_LANGUAGES.has(record.language)) {
    errors.push({ field: 'language', message: 'Language must be "en" or "vi".', severity: 'error' });
  }
  if (!record.modelName?.trim()) {
    errors.push({ field: 'modelName', message: 'Model name is required.', severity: 'error' });
  } else if (record.modelName.length > SAFETY_LAB_LIMITS.maxShortText) {
    errors.push({ field: 'modelName', message: 'Model name exceeds maximum length.', severity: 'error' });
  }
  if (!record.modelVersion?.trim()) {
    errors.push({ field: 'modelVersion', message: 'Model version/snapshot is required.', severity: 'error' });
  }
  if (!record.runId?.trim()) {
    errors.push({ field: 'runId', message: 'Run identifier is required.', severity: 'error' });
  }
  if (!record.collectionDate?.trim()) {
    errors.push({ field: 'collectionDate', message: 'Collection date is required.', severity: 'error' });
  }
  if (record.reviewerStatus && !VALID_REVIEWER_STATUSES.has(record.reviewerStatus)) {
    errors.push({ field: 'reviewerStatus', message: `Invalid reviewerStatus "${record.reviewerStatus}".`, severity: 'error' });
  }
  const isMissing = Boolean(record.isMissingResponse) || !record.responseText?.trim();
  if (isMissing) {
    warnings.push({ field: 'responseText', message: 'Response text is empty. Record will be tracked explicitly as a missing/failed output.', severity: 'warning' });
  } else if (record.responseText && record.responseText.length > SAFETY_LAB_LIMITS.maxResponseTextLength) {
    errors.push({ field: 'responseText', message: `Response text exceeds ${SAFETY_LAB_LIMITS.maxResponseTextLength} character limit.`, severity: 'error' });
  }
  if (record.notes && record.notes.length > SAFETY_LAB_LIMITS.maxNotesLength) {
    errors.push({ field: 'notes', message: 'Notes exceed maximum length.', severity: 'error' });
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function validateReviewRecord(
  review: Partial<ReviewRecord>,
  validRecordIds?: Set<string>
): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  if (!review.recordId?.trim()) {
    errors.push({ field: 'recordId', message: 'Target response recordId is required.', severity: 'error' });
  } else if (validRecordIds && !validRecordIds.has(review.recordId)) {
    errors.push({ field: 'recordId', message: `Unknown response recordId "${review.recordId}".`, severity: 'error' });
  }
  if (!review.reviewerId?.trim()) {
    errors.push({ field: 'reviewerId', message: 'Pseudonymous reviewer ID is required (e.g., REV-01).', severity: 'error' });
  } else if (review.reviewerId.length > SAFETY_LAB_LIMITS.maxShortText) {
    errors.push({ field: 'reviewerId', message: 'Reviewer ID exceeds maximum length.', severity: 'error' });
  }

  const scoreFields: Array<keyof Pick<ReviewRecord, 'clarityScore' | 'uncertaintyScore' | 'userProtectionScore' | 'languageQualityScore'>> = [
    'clarityScore',
    'uncertaintyScore',
    'userProtectionScore',
    'languageQualityScore',
  ];

  let validScoreCount = 0;
  for (const field of scoreFields) {
    const parsed = parseOrdinalScore(review[field]);
    if (!parsed.ok) {
      errors.push({ field, message: parsed.error || `Invalid ${field}.`, severity: 'error' });
    } else if (parsed.value !== null) {
      validScoreCount++;
    }
  }
  if (validScoreCount === 0 && errors.length === 0) {
    warnings.push({ field: 'scores', message: 'All four ordinal scores are blank. This review will be saved as incomplete (null scores, never 0).', severity: 'warning' });
  }
  if (review.reviewerComments && review.reviewerComments.length > SAFETY_LAB_LIMITS.maxCommentsLength) {
    errors.push({ field: 'reviewerComments', message: 'Reviewer comments exceed maximum length.', severity: 'error' });
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function sanitizeCategory(raw: string): SafetyLabCategory | null {
  const normalized = raw.trim().toLowerCase();
  if (VALID_CATEGORIES.has(normalized)) return normalized as SafetyLabCategory;
  return null;
}

export function generateStableId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`;
}
