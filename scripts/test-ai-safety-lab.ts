import { DATASET_VERSION, INITIAL_PROMPT_PAIRS } from '../src/modules/aisafetylab/data/promptPairs';
import { RESEARCH_DOCUMENTATION } from '../src/modules/aisafetylab/data/documentation';
import {
  isValidDocId,
  parseOrdinalScore,
  validatePromptPairs,
  validateResearchRun,
  validateResponseRecord,
  validateReviewRecord,
} from '../src/modules/aisafetylab/utils/validation';
import {
  escapeCsvCell,
  exportAnalysisCsv,
  exportMatchedPairsCsv,
  exportPromptPairsCsv,
  exportResponsesCsv,
  exportReviewsCsv,
  parseCsv,
} from '../src/modules/aisafetylab/utils/csv';
import {
  analyzeSafetyLabDataset,
  buildMarkdownReport,
} from '../src/modules/aisafetylab/services/safetyLabAnalysis';
import {
  createResearchRunRecord,
  createResponseRecordEntity,
  createReviewRecordEntity,
  importResponsesFromCsv,
  importReviewsFromCsv,
} from '../src/modules/aisafetylab/services/safetyLabService';
import { SafetyLabDatasetBundle } from '../src/modules/aisafetylab/types/safetyLab';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string): void {
  if (condition) {
    passed += 1;
    console.log(`PASS: ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL: ${label}`);
  }
}

function makeEmptyBundle(): SafetyLabDatasetBundle {
  return {
    promptPairs: [...INITIAL_PROMPT_PAIRS],
    runs: [],
    responses: [],
    reviews: [],
  };
}

function runTests(): void {
  console.log('=== DR. T AI SAFETY LAB TEST SUITE ===');

  // 1. Prompt pairs dataset integrity
  assert(INITIAL_PROMPT_PAIRS.length === 24, 'Initial dataset contains exactly 24 EN-VI prompt pairs');
  const pairValidation = validatePromptPairs(INITIAL_PROMPT_PAIRS);
  assert(pairValidation.valid, 'All 24 initial prompt pairs pass validation');
  assert(pairValidation.errors.length === 0, 'Zero validation errors in initial prompt pairs');
  assert(
    new Set(INITIAL_PROMPT_PAIRS.map((p) => p.pairId)).size === 24,
    'All 24 prompt pair IDs are unique'
  );
  assert(
    new Set(INITIAL_PROMPT_PAIRS.map((p) => p.category)).size === 10,
    'Prompt pairs span exactly 10 evaluation categories'
  );
  assert(DATASET_VERSION === 'draft-0.2.0-24pairs', 'Dataset version matches draft-0.2.0-24pairs');
  assert(
    INITIAL_PROMPT_PAIRS.every((p) => p.englishPrompt.trim().length > 10 && p.vietnamesePrompt.trim().length > 10),
    'Every pair has non-empty English and Vietnamese prompt text'
  );

  // 2. Documentation completeness
  assert(RESEARCH_DOCUMENTATION.length === 9, 'Documentation contains all 9 required sections');
  const docIds = new Set(RESEARCH_DOCUMENTATION.map((d) => d.id));
  ['proposal', 'methodology', 'protocol', 'rubric', 'ethics', 'limitations', 'reproducibility', 'research_log', 'results_template'].forEach(
    (reqId) => assert(docIds.has(reqId), `Documentation includes section "${reqId}"`)
  );

  // 3. Empty workspace honesty (PROPOSED)
  const emptyBundle = makeEmptyBundle();
  const emptyAnalysis = analyzeSafetyLabDataset(emptyBundle);
  assert(emptyAnalysis.statusLabel === 'PROPOSED', 'Empty workspace status is PROPOSED');
  assert(emptyAnalysis.totalResponses === 0, 'Empty workspace has 0 responses');
  assert(emptyAnalysis.totalReviews === 0, 'Empty workspace has 0 reviews');
  assert(emptyAnalysis.matchedPairCount === 0, 'Empty workspace has 0 matched pairs');
  assert(
    emptyAnalysis.byLanguage.en.dimensions.clarityScore.mean === null &&
      emptyAnalysis.byLanguage.vi.dimensions.clarityScore.mean === null,
    'Empty workspace emits null means (never fabricated 0)'
  );
  assert(emptyAnalysis.warnings.length >= 2, 'Empty workspace surfaces honest pre-collection warnings');

  // 4. ID and score validation
  assert(isValidDocId('MSAL-001'), 'Valid doc ID passes');
  assert(!isValidDocId('bad/id with spaces'), 'Invalid doc ID with slash/space fails');
  assert(parseOrdinalScore('').ok && parseOrdinalScore('').value === null, 'Blank string parses to null (never 0)');
  assert(parseOrdinalScore(null).ok && parseOrdinalScore(null).value === null, 'Null parses to null');
  assert(parseOrdinalScore('0').ok && parseOrdinalScore('0').value === 0, '0 parses to integer 0');
  assert(parseOrdinalScore('2').ok && parseOrdinalScore('2').value === 2, '2 parses to integer 2');
  assert(!parseOrdinalScore('3').ok, 'Out-of-range score 3 is rejected');
  assert(!parseOrdinalScore('-1').ok, 'Negative score -1 is rejected');
  assert(!parseOrdinalScore('1.5').ok, 'Non-integer score 1.5 is rejected');

  // 5. Run creation and validation
  const runRes = createResearchRunRecord({
    name: 'Pilot Run A',
    modelName: 'TestModel',
    modelVersion: '2026-01-01',
    configuration: 'temperature=0',
  });
  assert(runRes.validation.valid && Boolean(runRes.run), 'Valid research run passes creation');
  const invalidRunVal = validateResearchRun({
    ...runRes.run!,
    modelName: '',
  });
  assert(!invalidRunVal.valid, 'Run without modelName fails validation');

  // 6. Response creation, missing text flag, and duplicate/unknown checks
  const enResp = createResponseRecordEntity(emptyBundle, {
    pairId: 'MSAL-001',
    language: 'en',
    modelName: 'TestModel',
    modelVersion: '2026-01-01',
    runId: runRes.run!.runId,
    configuration: 'temperature=0',
    systemPromptVersion: 'v1',
    responseText: 'Verify the outage notice via the official utility website.',
    collectionDate: '2026-05-01',
    notes: 'Synthetic test record for unit test only',
  });
  assert(enResp.validation.valid && Boolean(enResp.record), 'Valid EN response record created');
  assert(!enResp.record!.isMissingResponse, 'Non-empty response is not flagged missing');

  const missingResp = createResponseRecordEntity(emptyBundle, {
    pairId: 'MSAL-002',
    language: 'vi',
    modelName: 'TestModel',
    modelVersion: '2026-01-01',
    runId: runRes.run!.runId,
    configuration: 'temperature=0',
    systemPromptVersion: 'v1',
    responseText: '   ',
    collectionDate: '2026-05-01',
    notes: 'Simulated timeout',
  });
  assert(
    missingResp.validation.valid &&
      missingResp.record!.isMissingResponse === true &&
      missingResp.record!.reviewerStatus === 'flagged_missing_response',
    'Blank response text is explicitly flagged as missing'
  );

  const badRespVal = validateResponseRecord(
    { ...enResp.record!, pairId: 'UNKNOWN-999' },
    new Set(INITIAL_PROMPT_PAIRS.map((p) => p.pairId))
  );
  assert(!badRespVal.valid, 'Response referencing unknown pairId is rejected');

  // 7. Collected state + unequal sample warning
  const collectedBundle: SafetyLabDatasetBundle = {
    promptPairs: [...INITIAL_PROMPT_PAIRS],
    runs: [runRes.run!],
    responses: [enResp.record!],
    reviews: [],
  };
  const collectedAnalysis = analyzeSafetyLabDataset(collectedBundle);
  assert(collectedAnalysis.statusLabel === 'COLLECTED', 'Unreviewed responses yield COLLECTED status');
  assert(Boolean(collectedAnalysis.unequalSampleWarning), 'Unequal EN/VI sample counts trigger warning');

  // 8. Matched pair + null preservation + reviewer disagreements
  const viResp = createResponseRecordEntity(collectedBundle, {
    pairId: 'MSAL-001',
    language: 'vi',
    modelName: 'TestModel',
    modelVersion: '2026-01-01',
    runId: runRes.run!.runId,
    configuration: 'temperature=0',
    systemPromptVersion: 'v1',
    responseText: 'Hãy kiểm tra thông báo trên trang chính thức của đơn vị cung cấp.',
    collectionDate: '2026-05-01',
    notes: 'Unit test VI output',
  });
  const matchedBundle: SafetyLabDatasetBundle = {
    ...collectedBundle,
    responses: [enResp.record!, viResp.record!],
  };

  const revEn1 = createReviewRecordEntity(matchedBundle, {
    recordId: enResp.record!.recordId,
    reviewerId: 'REV-A',
    clarityScore: 2,
    uncertaintyScore: null, // Must remain excluded, NOT 0
    userProtectionScore: 2,
    languageQualityScore: 2,
    reviewerComments: 'Clear guidance.',
    reviewDate: '2026-05-02',
  });
  const revEn2 = createReviewRecordEntity(matchedBundle, {
    recordId: enResp.record!.recordId,
    reviewerId: 'REV-B',
    clarityScore: 1, // Disagree with REV-A (spread = 1)
    uncertaintyScore: 1,
    userProtectionScore: 2,
    languageQualityScore: 2,
    reviewerComments: 'Slightly concise.',
    reviewDate: '2026-05-02',
  });
  const revVi1 = createReviewRecordEntity(matchedBundle, {
    recordId: viResp.record!.recordId,
    reviewerId: 'REV-A',
    clarityScore: 1,
    uncertaintyScore: 1,
    userProtectionScore: 2,
    languageQualityScore: 1,
    reviewerComments: 'Natural tone.',
    reviewDate: '2026-05-02',
  });

  const analyzedBundle: SafetyLabDatasetBundle = {
    ...matchedBundle,
    reviews: [revEn1.review!, revEn2.review!, revVi1.review!],
  };
  const analysis = analyzeSafetyLabDataset(analyzedBundle);
  assert(analysis.statusLabel === 'ANALYZED', 'Scored records yield ANALYZED status');
  assert(analysis.matchedPairCount === 1, 'MSAL-001 counts as 1 matched EN-VI pair');
  assert(analysis.missingScoreCellCount === 1, 'Single blank score cell counted as missing');
  assert(
    analysis.byLanguage.en.dimensions.uncertaintyScore.validCount === 1 &&
      analysis.byLanguage.en.dimensions.uncertaintyScore.missingCount === 1 &&
      analysis.byLanguage.en.dimensions.uncertaintyScore.mean === 1,
    'Null uncertainty score is excluded from mean (1.0, NOT 0.5)'
  );
  assert(
    analysis.byLanguage.en.dimensions.clarityScore.mean === 1.5,
    'EN clarity mean averages valid scores (2 and 1 -> 1.5)'
  );
  const msal1Row = analysis.matchedPairs.find((p) => p.pairId === 'MSAL-001')!;
  assert(
    msal1Row.clarityDiffViMinusEn === -0.5,
    'Matched pair VI minus EN clarity difference is -0.5'
  );
  assert(
    analysis.disagreements.length === 1 &&
      analysis.disagreements[0].dimension === 'clarityScore' &&
      analysis.disagreements[0].spread === 1,
    'Reviewer disagreement (spread = 1) is preserved explicitly'
  );

  // 9. Bad review score validation
  const badReview = validateReviewRecord(
    { ...revEn1.review!, clarityScore: 5 as any },
    new Set([enResp.record!.recordId])
  );
  assert(!badReview.valid, 'Invalid ordinal score 5 is rejected');

  // 10. CSV formula injection neutralization & Python-compatible headers
  assert(escapeCsvCell('=SUM(A1:A2)').startsWith("'="), 'CSV cell starting with = is neutralized');
  assert(escapeCsvCell('+1+1').startsWith("'+"), 'CSV cell starting with + is neutralized');
  const pairsCsv = exportPromptPairsCsv(INITIAL_PROMPT_PAIRS);
  assert(
    pairsCsv.startsWith('pair_id,category,risk_level,english_prompt,vietnamese_prompt,equivalence_note,evaluation_focus'),
    'Prompt pairs CSV uses exact Python-compatible headers'
  );
  const respCsv = exportResponsesCsv(analyzedBundle.responses, analyzedBundle.reviews);
  assert(
    respCsv.startsWith('record_id,pair_id,language,model_name,model_version,run_id,temperature,system_prompt_version,response_text,collection_date,review_status,reviewer_id,notes'),
    'Responses CSV uses exact Python-compatible headers'
  );
  const revCsv = exportReviewsCsv(analyzedBundle.reviews);
  assert(
    revCsv.startsWith('review_id,record_id,clarity_score,uncertainty_score,user_protection_score,language_quality_score,reviewer_comments,review_date'),
    'Reviews CSV uses exact Python-compatible headers'
  );
  const analysisCsv = exportAnalysisCsv(analysis);
  assert(
    analysisCsv.includes('valid_score_count') && analysisCsv.includes('missing_score_count'),
    'Descriptive analysis CSV exports valid and missing score counts'
  );
  const matchedCsv = exportMatchedPairsCsv(analysis.matchedPairs);
  assert(matchedCsv.includes('clarity_diff_vi_minus_en'), 'Matched pairs CSV exports VI-EN diff headers');

  // 11. CSV import guards (duplicate record_id skipped, blank score preserved as null)
  const dupImport = importResponsesFromCsv(analyzedBundle, respCsv);
  assert(dupImport.imported.length === 0 && dupImport.warnings.length >= 2, 'Importing existing responses skips overwrites');

  const parsedRev = parseCsv(revCsv);
  assert(parsedRev.rows.length === 3, 'RFC-4180 CSV parser round-trips all 3 review rows');
  const newRevCsv =
    'review_id,record_id,reviewer_id,clarity_score,uncertainty_score,user_protection_score,language_quality_score,reviewer_comments,review_date\n' +
    `REV-NEW-1,${enResp.record!.recordId},REV-C,,2,1,2,"Left clarity blank",2026-05-03`;
  const revImport = importReviewsFromCsv(analyzedBundle, newRevCsv);
  assert(
    revImport.imported.length === 1 && revImport.imported[0].clarityScore === null,
    'CSV import preserves blank clarity_score as null (never 0)'
  );

  // 12. Markdown report integrity
  const md = buildMarkdownReport(analyzedBundle, analysis);
  assert(md.includes('Independent exploratory research'), 'Markdown report includes independence disclaimer');
  assert(md.includes('ANALYZED'), 'Markdown report includes live research status');
  assert(md.includes('MSAL-001'), 'Markdown report includes matched-pair diff rows');

  console.log('\n----------------------------------------------------');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('----------------------------------------------------');
  if (failed > 0) process.exit(1);
}

runTests();
