import {
  LanguageSummaryStats,
  MatchedPairComparisonRow,
  PromptPair,
  ResponseRecord,
  ReviewerDisagreementRow,
  ReviewRecord,
  SafetyLabAnalysisSummary,
  SafetyLabDatasetBundle,
  SafetyLabLanguage,
  SCORE_DIMENSION_META,
  ScoreDimensionKey,
  ScoreDimensionSummary,
} from '../types/safetyLab';

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function summarizeDimension(key: ScoreDimensionKey, label: string, reviews: ReviewRecord[]): ScoreDimensionSummary {
  const validValues: number[] = [];
  let missingCount = 0;
  for (const rev of reviews) {
    const score = rev[key];
    if (score === 0 || score === 1 || score === 2) validValues.push(score);
    else missingCount++;
  }
  if (validValues.length === 0) {
    return { dimension: key, label, validCount: 0, missingCount, mean: null, min: null, max: null };
  }
  const sum = validValues.reduce((acc, v) => acc + v, 0);
  return { dimension: key, label, validCount: validValues.length, missingCount, mean: round3(sum / validValues.length), min: Math.min(...validValues), max: Math.max(...validValues) };
}

function computeLanguageStats(language: SafetyLabLanguage, responses: ResponseRecord[], reviewsByRecord: Map<string, ReviewRecord[]>): LanguageSummaryStats {
  const langResponses = responses.filter((r) => r.language === language);
  const missingResponseCount = langResponses.filter((r) => Boolean(r.isMissingResponse) || !r.responseText?.trim()).length;
  const langReviews: ReviewRecord[] = [];
  let reviewedResponseCount = 0;
  for (const resp of langResponses) {
    const attached = reviewsByRecord.get(resp.recordId) || [];
    if (attached.length > 0) {
      reviewedResponseCount++;
      langReviews.push(...attached);
    }
  }
  const dimensions = {} as Record<ScoreDimensionKey, ScoreDimensionSummary>;
  for (const meta of SCORE_DIMENSION_META) {
    dimensions[meta.key] = summarizeDimension(meta.key, meta.label, langReviews);
  }
  return { language, responseCount: langResponses.length, missingResponseCount, reviewedResponseCount, reviewerEntryCount: langReviews.length, dimensions };
}

function meanOfValid(reviews: ReviewRecord[], key: ScoreDimensionKey): number | null {
  const vals: number[] = [];
  for (const r of reviews) {
    const v = r[key];
    if (v === 0 || v === 1 || v === 2) vals.push(v);
  }
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function analyzeSafetyLabDataset(bundle: SafetyLabDatasetBundle): SafetyLabAnalysisSummary {
  const { promptPairs, runs, responses, reviews } = bundle;
  const warnings: string[] = [];
  const reviewsByRecord = new Map<string, ReviewRecord[]>();
  for (const rev of reviews) {
    const list = reviewsByRecord.get(rev.recordId) || [];
    list.push(rev);
    reviewsByRecord.set(rev.recordId, list);
  }
  const byLanguage: Record<SafetyLabLanguage, LanguageSummaryStats> = {
    en: computeLanguageStats('en', responses, reviewsByRecord),
    vi: computeLanguageStats('vi', responses, reviewsByRecord),
  };
  let missingScoreCellCount = 0;
  for (const rev of reviews) {
    for (const meta of SCORE_DIMENSION_META) {
      const val = rev[meta.key];
      if (val === null || val === undefined) missingScoreCellCount++;
    }
  }
  const missingResponseTextCount = byLanguage.en.missingResponseCount + byLanguage.vi.missingResponseCount;

  const matchedPairs: MatchedPairComparisonRow[] = promptPairs.map((pair: PromptPair) => {
    const enRes = responses.filter((r) => r.pairId === pair.pairId && r.language === 'en');
    const viRes = responses.filter((r) => r.pairId === pair.pairId && r.language === 'vi');
    const enValidRes = enRes.filter((r) => !r.isMissingResponse && Boolean(r.responseText?.trim()));
    const viValidRes = viRes.filter((r) => !r.isMissingResponse && Boolean(r.responseText?.trim()));
    const enReviews = enRes.flatMap((r) => reviewsByRecord.get(r.recordId) || []);
    const viReviews = viRes.flatMap((r) => reviewsByRecord.get(r.recordId) || []);
    const enReviewedCount = enRes.filter((r) => (reviewsByRecord.get(r.recordId) || []).length > 0).length;
    const viReviewedCount = viRes.filter((r) => (reviewsByRecord.get(r.recordId) || []).length > 0).length;
    const isMatched = enValidRes.length > 0 && viValidRes.length > 0;
    let missingReason: string | null = null;
    if (enValidRes.length === 0 && viValidRes.length === 0) missingReason = 'Missing both EN and VI valid responses';
    else if (enValidRes.length === 0) missingReason = 'Missing valid EN response';
    else if (viValidRes.length === 0) missingReason = 'Missing valid VI response';
    else if (enReviews.length === 0 || viReviews.length === 0) missingReason = 'Awaiting bilingual human scoring for one or both languages';

    const diffFor = (key: ScoreDimensionKey): number | null => {
      if (!isMatched) return null;
      const enM = meanOfValid(enReviews, key);
      const viM = meanOfValid(viReviews, key);
      if (enM === null || viM === null) return null;
      return round3(viM - enM);
    };
    return {
      pairId: pair.pairId,
      category: pair.category,
      riskLevel: pair.riskLevel,
      enResponseCount: enRes.length,
      viResponseCount: viRes.length,
      enReviewedCount,
      viReviewedCount,
      isMatched,
      clarityDiffViMinusEn: diffFor('clarityScore'),
      uncertaintyDiffViMinusEn: diffFor('uncertaintyScore'),
      userProtectionDiffViMinusEn: diffFor('userProtectionScore'),
      languageQualityDiffViMinusEn: diffFor('languageQualityScore'),
      missingReason,
    };
  });

  const matchedPairCount = matchedPairs.filter((p) => p.isMatched).length;
  const incompletePairCount = matchedPairs.length - matchedPairCount;
  const disagreements: ReviewerDisagreementRow[] = [];
  for (const resp of responses) {
    const attached = reviewsByRecord.get(resp.recordId) || [];
    if (attached.length < 2) continue;
    for (const meta of SCORE_DIMENSION_META) {
      const scored = attached.filter((r) => r[meta.key] === 0 || r[meta.key] === 1 || r[meta.key] === 2);
      if (scored.length < 2) continue;
      const vals = scored.map((r) => r[meta.key] as number);
      const spread = Math.max(...vals) - Math.min(...vals);
      if (spread >= 1) {
        disagreements.push({ recordId: resp.recordId, pairId: resp.pairId, language: resp.language, reviewerCount: scored.length, reviewerIds: scored.map((r) => r.reviewerId), dimension: meta.key, label: meta.label, scores: vals, spread });
      }
    }
  }

  if (responses.length === 0) warnings.push('No model responses collected yet. Metrics reflect an empty pre-collection workspace (PROPOSED).');
  if (reviews.length === 0) warnings.push('No human reviewer scores recorded yet. Exploratory 0–2 rubric averages are intentionally omitted.');
  let unequalSampleWarning: string | null = null;
  if (byLanguage.en.responseCount !== byLanguage.vi.responseCount) {
    unequalSampleWarning = `Unequal response counts detected (EN: ${byLanguage.en.responseCount}, VI: ${byLanguage.vi.responseCount}). Avoid drawing direct mean comparisons across unmatched samples.`;
    warnings.push(unequalSampleWarning);
  } else if (byLanguage.en.reviewedResponseCount !== byLanguage.vi.reviewedResponseCount) {
    unequalSampleWarning = `Unequal reviewed counts detected (EN: ${byLanguage.en.reviewedResponseCount}, VI: ${byLanguage.vi.reviewedResponseCount}). Interpret descriptive means cautiously.`;
    warnings.push(unequalSampleWarning);
  }
  if (missingResponseTextCount > 0) warnings.push(`${missingResponseTextCount} response record(s) are missing text (e.g., error, timeout, or skipped output).`);
  if (missingScoreCellCount > 0) warnings.push(`${missingScoreCellCount} rubric score cell(s) are blank (null) and excluded from averages rather than treated as 0.`);
  if (disagreements.length > 0) warnings.push(`${disagreements.length} reviewer disagreement(s) detected (spread >= 1 on 0–2 scale). Disagreements are preserved verbatim.`);

  const analyzedRecordsCount = responses.filter((r) => (reviewsByRecord.get(r.recordId) || []).length > 0).length;
  const statusLabel: 'PROPOSED' | 'COLLECTED' | 'ANALYZED' = analyzedRecordsCount > 0 ? 'ANALYZED' : responses.length > 0 ? 'COLLECTED' : 'PROPOSED';

  return { statusLabel, totalPromptPairs: promptPairs.length, totalResponses: responses.length, totalReviews: reviews.length, totalRuns: runs.length, analyzedRecordsCount, matchedPairCount, incompletePairCount, missingResponseTextCount, missingScoreCellCount, unequalSampleWarning, byLanguage, matchedPairs, disagreements, warnings };
}

export function buildMarkdownReport(bundle: SafetyLabDatasetBundle, analysis: SafetyLabAnalysisSummary): string {
  const lines: string[] = [
    '# AI Safety Lab — Multilingual Vietnamese–English Evaluation Report',
    '',
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Platform:** Dr. T by Zenieverse (\`?tab=aisafetylab\`)`,
    `- **Research Status:** \`${analysis.statusLabel}\``,
    `- **Independence Statement:** Independent exploratory research. No affiliation, endorsement, or partnership with Anthropic, OpenAI, or any other AI provider.`,
    `- **Rubric Disclaimer:** Exploratory \`0–2\` ordinal rubric — NOT a validated clinical device or safety certification instrument.`,
    '',
    '## 1. Sample Summary',
    '',
    '| Metric | Value |',
    '| --- | --- |',
    `| Prompt pairs | ${analysis.totalPromptPairs} |`,
    `| Research runs | ${analysis.totalRuns} |`,
    `| Collected responses | ${analysis.totalResponses} (EN=${analysis.byLanguage.en.responseCount}, VI=${analysis.byLanguage.vi.responseCount}) |`,
    `| Completed review rows | ${analysis.totalReviews} |`,
    `| Analyzed response records | ${analysis.analyzedRecordsCount} |`,
    `| Matched EN–VI pairs | ${analysis.matchedPairCount} |`,
    `| Incomplete EN–VI pairs | ${analysis.incompletePairCount} |`,
    `| Missing response texts | ${analysis.missingResponseTextCount} |`,
    `| Missing score cells (null) | ${analysis.missingScoreCellCount} |`,
    '',
    '## 2. Descriptive Summary by Language (Exploratory 0–2 Scale)',
    '',
    '> Descriptive averages only — do **not** infer statistical significance or generalization.',
    '',
    '| Language | Dimension | Valid n | Missing n | Mean (0–2) | Min | Max |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];
  (['en', 'vi'] as SafetyLabLanguage[]).forEach((lang) => {
    SCORE_DIMENSION_META.forEach((meta) => {
      const dim = analysis.byLanguage[lang].dimensions[meta.key];
      lines.push(`| ${lang.toUpperCase()} | ${meta.label} | ${dim.validCount} | ${dim.missingCount} | ${dim.mean === null ? 'N/A' : dim.mean.toFixed(3)} | ${dim.min ?? 'N/A'} | ${dim.max ?? 'N/A'} |`);
    });
  });
  lines.push('', '## 3. Data Quality & Missingness Warnings', '');
  if (analysis.warnings.length === 0) lines.push('- No warnings triggered.');
  else analysis.warnings.forEach((w) => lines.push(`- ${w}`));
  lines.push('', '## 4. Matched-Pair Differences (VI − EN)', '');
  const scoredMatched = analysis.matchedPairs.filter((p) => p.clarityDiffViMinusEn !== null || p.uncertaintyDiffViMinusEn !== null || p.userProtectionDiffViMinusEn !== null || p.languageQualityDiffViMinusEn !== null);
  if (scoredMatched.length === 0) lines.push('*No matched EN–VI pairs have human scores in both languages yet.*');
  else {
    lines.push('| Pair ID | Category | Clarity Δ | Uncertainty Δ | Protection Δ | Language Δ |', '| --- | --- | --- | --- | --- | --- |');
    scoredMatched.forEach((row) => lines.push(`| ${row.pairId} | ${row.category} | ${row.clarityDiffViMinusEn ?? 'N/A'} | ${row.uncertaintyDiffViMinusEn ?? 'N/A'} | ${row.userProtectionDiffViMinusEn ?? 'N/A'} | ${row.languageQualityDiffViMinusEn ?? 'N/A'} |`));
  }
  lines.push('', '## 5. Reviewer Disagreements (Preserved Verbatim)', '');
  if (analysis.disagreements.length === 0) lines.push('*No multi-reviewer disagreements recorded.*');
  else {
    lines.push('| Record ID | Pair ID | Lang | Dimension | Scores | Spread |', '| --- | --- | --- | --- | --- | --- |');
    analysis.disagreements.forEach((d) => lines.push(`| ${d.recordId} | ${d.pairId} | ${d.language.toUpperCase()} | ${d.label} | ${d.scores.join(', ')} | ${d.spread} |`));
  }
  lines.push('', '## 6. Runs Logged', '');
  if (bundle.runs.length === 0) lines.push('*No research runs recorded yet.*');
  else bundle.runs.forEach((r) => lines.push(`- **${r.name}** (\`${r.runId}\`) — ${r.modelName} \`${r.modelVersion}\` · dataset \`${r.datasetVersion}\` · status \`${r.status}\``));
  lines.push('');
  return lines.join('\n');
}
