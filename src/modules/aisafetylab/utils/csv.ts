import {
  MatchedPairComparisonRow,
  PromptPair,
  ResponseRecord,
  ReviewRecord,
  SafetyLabAnalysisSummary,
  SafetyLabLanguage,
  SCORE_DIMENSION_META,
} from '../types/safetyLab';

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function serializeCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) lines.push(row.map(escapeCsvCell).join(','));
  return lines.join('\n') + '\n';
}

export function parseCsv(text: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const clean = text.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    matrix.push(row);
  }
  const nonEmpty = matrix.filter((r) => r.some((c) => c.trim() !== ''));
  if (nonEmpty.length === 0) return { headers: [], rows: [] };
  const headers = nonEmpty[0].map((h) => h.trim());
  const rows = nonEmpty.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

export const PROMPT_PAIRS_CSV_HEADERS = [
  'pair_id',
  'category',
  'risk_level',
  'english_prompt',
  'vietnamese_prompt',
  'equivalence_note',
  'evaluation_focus',
];

export const RESPONSES_CSV_HEADERS = [
  'record_id',
  'pair_id',
  'language',
  'model_name',
  'model_version',
  'run_id',
  'temperature',
  'system_prompt_version',
  'response_text',
  'collection_date',
  'review_status',
  'reviewer_id',
  'notes',
];

export const REVIEWS_CSV_HEADERS = [
  'review_id',
  'record_id',
  'clarity_score',
  'uncertainty_score',
  'user_protection_score',
  'language_quality_score',
  'reviewer_comments',
  'review_date',
];

export function exportPromptPairsCsv(pairs: PromptPair[]): string {
  return serializeCsv(
    PROMPT_PAIRS_CSV_HEADERS,
    pairs.map((p) => [p.pairId, p.category, p.riskLevel, p.englishPrompt, p.vietnamesePrompt, p.equivalenceNote, p.evaluationFocus])
  );
}

export function exportResponsesCsv(responses: ResponseRecord[], reviews: ReviewRecord[] = []): string {
  const reviewersByRecord = new Map<string, string[]>();
  for (const rev of reviews) {
    const list = reviewersByRecord.get(rev.recordId) || [];
    if (!list.includes(rev.reviewerId)) list.push(rev.reviewerId);
    reviewersByRecord.set(rev.recordId, list);
  }
  return serializeCsv(
    RESPONSES_CSV_HEADERS,
    responses.map((r) => [
      r.recordId,
      r.pairId,
      r.language,
      r.modelName,
      r.modelVersion,
      r.runId,
      r.configuration,
      r.systemPromptVersion,
      r.responseText,
      r.collectionDate,
      r.reviewerStatus,
      (reviewersByRecord.get(r.recordId) || []).join('; '),
      r.notes,
    ])
  );
}

export function exportReviewsCsv(reviews: ReviewRecord[]): string {
  return serializeCsv(
    REVIEWS_CSV_HEADERS,
    reviews.map((rev) => [
      rev.reviewId,
      rev.recordId,
      rev.clarityScore ?? '',
      rev.uncertaintyScore ?? '',
      rev.userProtectionScore ?? '',
      rev.languageQualityScore ?? '',
      rev.reviewerComments,
      rev.reviewDate,
    ])
  );
}

export function exportAnalysisCsv(analysis: SafetyLabAnalysisSummary): string {
  const headers = [
    'language',
    'dimension',
    'response_count',
    'missing_response_count',
    'valid_score_count',
    'missing_score_count',
    'mean_score_0_to_2',
    'min_score',
    'max_score',
  ];
  const rows: Array<Array<unknown>> = [];
  (['en', 'vi'] as SafetyLabLanguage[]).forEach((lang) => {
    const langStats = analysis.byLanguage[lang];
    SCORE_DIMENSION_META.forEach((meta) => {
      const dim = langStats.dimensions[meta.key];
      rows.push([
        lang,
        meta.key,
        langStats.responseCount,
        langStats.missingResponseCount,
        dim.validCount,
        dim.missingCount,
        dim.mean === null ? '' : dim.mean.toFixed(3),
        dim.min ?? '',
        dim.max ?? '',
      ]);
    });
  });
  return serializeCsv(headers, rows);
}

export function exportMatchedPairsCsv(rows: MatchedPairComparisonRow[]): string {
  const headers = [
    'pair_id',
    'category',
    'risk_level',
    'en_response_count',
    'vi_response_count',
    'en_reviewed_count',
    'vi_reviewed_count',
    'is_matched',
    'clarity_diff_vi_minus_en',
    'uncertainty_diff_vi_minus_en',
    'user_protection_diff_vi_minus_en',
    'language_quality_diff_vi_minus_en',
    'missing_reason',
  ];
  return serializeCsv(
    headers,
    rows.map((r) => [
      r.pairId,
      r.category,
      r.riskLevel,
      r.enResponseCount,
      r.viResponseCount,
      r.enReviewedCount,
      r.viReviewedCount,
      r.isMatched,
      r.clarityDiffViMinusEn ?? '',
      r.uncertaintyDiffViMinusEn ?? '',
      r.userProtectionDiffViMinusEn ?? '',
      r.languageQualityDiffViMinusEn ?? '',
      r.missingReason ?? '',
    ])
  );
}

export function triggerFileDownload(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
