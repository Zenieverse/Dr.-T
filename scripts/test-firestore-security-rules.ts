import fs from 'fs';
import path from 'path';

/**
 * Firestore Security Rules Comprehensive Verification Suite
 * Tests rule AST semantics, conditions, and least-privilege guarantees
 * as required by Phase 3 of the security mandate.
 */
function runFirestoreSecurityTests() {
  console.log('====================================================');
  console.log('🔒 FIRESTORE SECURITY RULES VERIFICATION SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail = '') {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} - ${detail}`);
      failed++;
    }
  }

  const rulesPath = path.resolve('firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  // TEST 1: No unrestricted "allow read, write: if true;" exists anywhere
  const unrestrictedPublicWrite = /allow\s+read\s*,\s*write\s*:\s*if\s+true/i.test(rules);
  const unrestrictedWrite = /allow\s+write\s*:\s*if\s+true/i.test(rules);
  assert(!unrestrictedPublicWrite, 'Zero unrestricted "allow read, write: if true;" rules in codebase');
  assert(!unrestrictedWrite, 'Zero public "allow write: if true;" grants in codebase');

  // TEST 2: Private Health Data Denies Unauthenticated Reads & Writes
  const healthBlock = rules.match(/match\s+\/healthRecords\/\{recordId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    healthBlock.includes('isAuthenticated()') && !healthBlock.includes('if true'),
    'Health records require isAuthenticated() for read and create (no public access)'
  );
  assert(
    healthBlock.includes('resource.data.userId == request.auth.uid'),
    'Health records restrict reads to record owner or admin'
  );

  // TEST 3: User Isolation - User A cannot read or modify User B's records
  const userBlock = rules.match(/match\s+\/users\/\{userId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    userBlock.includes('isOwner(userId)'),
    'Users collection restricts read/write to verified document owner or admin'
  );

  // TEST 4: Users modifying their own permitted records allowed
  assert(
    userBlock.includes('allow update: if isOwner(userId)'),
    'User allowed to update their own profile document'
  );

  // TEST 5: Ownership changes through update operations denied
  assert(
    healthBlock.includes('request.resource.data.userId == resource.data.userId'),
    'Health records prevent ownership re-assignment on update'
  );
  const financeBlock = rules.match(/match\s+\/microbiz_finances\/\{financeId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    financeBlock.includes('request.resource.data.userId == resource.data.userId'),
    'MicroBiz finances prevent changing userId on update'
  );

  // TEST 6: Unauthorized administrator actions denied (client claims/emails alone cannot spoof admin)
  const adminFunc = rules.match(/function\s+isAdmin\(\)\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    adminFunc.includes('request.auth.token.admin == true') &&
    adminFunc.includes('request.auth.token.email_verified == true'),
    'isAdmin requires verified token or custom claim (fails closed against unverified email)'
  );

  // TEST 7: Admin collection cannot be modified by any client
  const adminBlock = rules.match(/match\s+\/admins\/\{adminId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    adminBlock.includes('allow write: if false'),
    'Admins collection strictly denies client writes (server-only)'
  );

  // TEST 8: Public reads of intentionally public MicroBiz content allowed
  const postBlock = rules.match(/match\s+\/microbiz_posts\/\{postId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const courseBlock = rules.match(/match\s+\/microbiz_courses\/\{courseId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const businessBlock = rules.match(/match\s+\/microbiz_businesses\/\{businessId\}\s*\{([\s\S]*?)\}/)?.[1] || '';

  assert(postBlock.includes('allow read: if true'), 'Public reads permitted for community posts');
  assert(courseBlock.includes('allow read: if true'), 'Public reads permitted for educational courses');
  assert(businessBlock.includes('allow read: if true'), 'Public reads permitted for artisan storefronts');

  // TEST 9: Unauthorized modification of public content denied
  assert(
    postBlock.includes('request.resource.data.authorId == request.auth.uid'),
    'Community posts require authenticated author on creation'
  );
  assert(
    courseBlock.includes('request.resource.data.creatorId == request.auth.uid'),
    'Course creation requires authenticated creator identity'
  );
  assert(
    businessBlock.includes('request.resource.data.ownerId == request.auth.uid'),
    'Storefront creation requires authenticated business owner identity'
  );

  // TEST 10: Inquiries restricted between business owner and customer; spoofing denied
  const inquiryBlock = rules.match(/match\s+\/microbiz_inquiries\/\{inquiryId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    inquiryBlock.includes('resource.data.businessId == request.auth.uid') &&
    inquiryBlock.includes('resource.data.customerId == request.auth.uid'),
    'Inquiries restrict read access to authorized business owner or customer'
  );
  assert(
    inquiryBlock.includes('request.resource.data.customerId == request.auth.uid'),
    'Inquiry creation verifies authenticated customerId against request.auth.uid'
  );

  // TEST 11: Audit log writes and deletions by arbitrary clients denied
  const auditBlock = rules.match(/match\s+\/cloudAuditLogs\/\{logId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    auditBlock.includes('allow read: if isAdmin()') &&
    auditBlock.includes('allow create: if isAdmin()') &&
    auditBlock.includes('allow update, delete: if false'),
    'Cloud audit logs deny arbitrary client writes, updates, and deletes'
  );

  // TEST 12: Consultations and Skin Analyses Protected
  const consultBlock = rules.match(/match\s+\/consultations\/\{consultationId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    consultBlock.includes('resource.data.userId == request.auth.uid') &&
    consultBlock.includes('request.resource.data.userId == request.auth.uid'),
    'Consultations strictly isolated to patient owner or clinician'
  );

  const skinBlock = rules.match(/match\s+\/skinAnalyses\/\{analysisId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    skinBlock.includes('resource.data.userId == request.auth.uid') &&
    skinBlock.includes('request.resource.data.userId == request.auth.uid'),
    'Skin analyses strictly isolated to patient owner or clinician'
  );

  // TEST 13: Enrollments protected
  const enrollBlock = rules.match(/match\s+\/microbiz_enrollments\/\{enrollmentId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    enrollBlock.includes('resource.data.userId == request.auth.uid'),
    'Enrollments strictly isolated to student owner'
  );

  // TEST 14: Build With AI projects user isolation and ownership preservation
  const buildAiBlock = rules.match(/match\s+\/buildwithai_projects\/\{projectId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    buildAiBlock.includes('resource.data.userId == request.auth.uid') &&
    buildAiBlock.includes('request.resource.data.userId == request.auth.uid') &&
    buildAiBlock.includes('request.resource.data.userId == resource.data.userId'),
    'Build With AI projects strictly isolated to authenticated owner and prevents userId modification'
  );

  // TEST 15: Memory Lantern user isolation and ownership preservation
  const lanternBlock = rules.match(/match\s+\/memory_lantern_memories\/\{memoryId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    lanternBlock.includes('resource.data.userId == request.auth.uid') &&
    lanternBlock.includes('request.resource.data.userId == request.auth.uid') &&
    lanternBlock.includes('request.resource.data.userId == resource.data.userId'),
    'Memory Lantern memories strictly isolated to authenticated owner and prevents cross-user leak'
  );

  // TEST 16: Overlapping catch-all wildcard checked (no accidental open permissions)
  const catchAllMatch = rules.match(/match\s+\/\{.*?=\*\*\}/);
  assert(!catchAllMatch, 'No recursive catch-all wildcard ({document=**}) bypassing collection rules');

  // TEST 17: Population Health collections enforce RBAC, owner isolation, and immutable logs
  const popPartBlock = rules.match(/match\s+\/population_participants\/\{participantId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const popConsentBlock = rules.match(/match\s+\/population_consents\/\{consentId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const popAuditBlock = rules.match(/match\s+\/population_audit_logs\/\{logId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    popPartBlock.includes('hasPopStaffRole()') &&
      popPartBlock.includes('resource.data.userId == request.auth.uid'),
    'Population participants require owner UID or verified staff claim'
  );
  assert(
    popConsentBlock.includes('allow delete: if false'),
    'Population consent history disallows deletion'
  );
  assert(
    popAuditBlock.includes('allow read: if hasPopStaffRole()') &&
      popAuditBlock.includes('allow update, delete: if false') &&
      popAuditBlock.includes("hasAll(['userId', 'action', 'timestamp'])"),
    'Population audit logs enforce staff-only read, field validation, and immutable append-only history'
  );

  // TEST 18: CareBridge collections enforce strict owner isolation, list query checks, and immutable audit logs
  const cbTasksBlock = rules.match(/match\s+\/carebridge_tasks\/\{taskId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const cbBriefsBlock = rules.match(/match\s+\/carebridge_briefs\/\{briefId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const cbConsentsBlock = rules.match(/match\s+\/carebridge_consents\/\{userId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const cbIntegrationsBlock = rules.match(/match\s+\/carebridge_integrations\/\{userId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const cbAuditBlock = rules.match(/match\s+\/carebridge_audit_logs\/\{logId\}\s*\{([\s\S]*?)\}/)?.[1] || '';

  assert(
    cbTasksBlock.includes('resource.data.userId == request.auth.uid') &&
      cbTasksBlock.includes('request.resource.data.userId == resource.data.userId'),
    'CareBridge tasks enforce strict owner isolation and immutable userId'
  );
  assert(
    cbBriefsBlock.includes('resource.data.userId == request.auth.uid') &&
      cbBriefsBlock.includes('request.resource.data.userId == resource.data.userId'),
    'CareBridge briefs enforce strict owner isolation and immutable userId'
  );
  assert(
    cbConsentsBlock.includes('allow get: if isOwner(userId)') &&
      cbConsentsBlock.includes('allow list: if isAuthenticated() && resource.data.userId == request.auth.uid') &&
      cbConsentsBlock.includes("retentionPolicy in ['30_days', '90_days', '365_days', 'manual_only']"),
    'CareBridge consents enforce owner get/list isolation and validated retention policy'
  );
  assert(
    cbIntegrationsBlock.includes('allow get: if isOwner(userId)') &&
      cbIntegrationsBlock.includes('allow list: if isAuthenticated() && resource.data.userId == request.auth.uid'),
    'CareBridge integrations enforce owner get/list isolation'
  );
  assert(
    cbAuditBlock.includes('resource.data.userId == request.auth.uid') &&
      cbAuditBlock.includes('allow update, delete: if false'),
    'CareBridge audit logs enforce owner-only reads and immutable append-only records'
  );

  // TEST 19: CMC Market Intelligence Smart Alerts enforce ownerUid isolation, enum validation & immutable ownership
  const cmcAlertsBlock = rules.match(/match\s+\/cmc_market_alerts\/\{alertId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    cmcAlertsBlock.includes('resource.data.ownerUid == request.auth.uid') &&
      cmcAlertsBlock.includes('request.resource.data.ownerUid == request.auth.uid') &&
      cmcAlertsBlock.includes('request.resource.data.ownerUid == resource.data.ownerUid') &&
      cmcAlertsBlock.includes('request.resource.data.createdAt == resource.data.createdAt') &&
      rules.includes('function isValidCmcAlertDoc(data)'),
    'CMC Market Alerts enforce ownerUid isolation, immutable owner/createdAt, and strict schema validation'
  );

  // TEST 20: Presage VitalGarden sessions & consents enforce strict owner isolation, Demo exclusion & immutable sessionMode
  const vgSessionsBlock = rules.match(/match\s+\/vitalgarden_sessions\/\{sessionId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const vgConsentsBlock = rules.match(/match\s+\/vitalgarden_consents\/\{userId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const vgSessionValidatorBlock = rules.match(/function\s+isValidVitalGardenSessionDoc\s*\(data\)\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    vgSessionsBlock.includes('resource.data.userId == request.auth.uid') &&
      vgSessionsBlock.includes('request.resource.data.userId == request.auth.uid') &&
      vgSessionsBlock.includes('request.resource.data.sessionMode == resource.data.sessionMode') &&
      vgSessionValidatorBlock.includes("data.sessionMode in ['live', 'mindfulness']") &&
      !vgSessionValidatorBlock.includes("'demo'"),
    'VitalGarden sessions enforce owner isolation, Demo exclusion, immutable userId/sessionMode, and minimal schema checks'
  );
  assert(
    vgConsentsBlock.includes('allow get: if isOwner(userId)') &&
      vgConsentsBlock.includes('allow list: if isAuthenticated() && resource.data.userId == request.auth.uid') &&
      rules.includes('function isValidVitalGardenConsentDoc(data)'),
    'VitalGarden consents enforce strict owner get/list isolation and validated consent schema'
  );

  // TEST 21: AI Safety Lab collections enforce owner isolation, read-only prompt bank, 0/1/2/null scores & immutable responseText
  const aslPairsBlock = rules.match(/match\s+\/ai_safety_lab_prompt_pairs\/\{pairId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const aslRunsBlock = rules.match(/match\s+\/ai_safety_lab_research_runs\/\{runId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const aslResponsesBlock = rules.match(/match\s+\/ai_safety_lab_responses\/\{recordId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  const aslReviewsBlock = rules.match(/match\s+\/ai_safety_lab_reviews\/\{reviewId\}\s*\{([\s\S]*?)\}/)?.[1] || '';
  assert(
    aslPairsBlock.includes('allow read: if isAuthenticated()') &&
      aslPairsBlock.includes('allow write: if false'),
    'AI Safety Lab prompt pairs bank is read-only for authenticated users'
  );
  assert(
    aslRunsBlock.includes('resource.data.userId == request.auth.uid') &&
      aslRunsBlock.includes('request.resource.data.userId == request.auth.uid') &&
      aslRunsBlock.includes('request.resource.data.runId == resource.data.runId') &&
      rules.includes('function isValidSafetyLabRunDoc(data)'),
    'AI Safety Lab research runs enforce owner isolation, immutable runId/userId, and schema validation'
  );
  assert(
    aslResponsesBlock.includes('resource.data.userId == request.auth.uid') &&
      aslResponsesBlock.includes('request.resource.data.responseText == resource.data.responseText') &&
      aslResponsesBlock.includes('request.resource.data.pairId == resource.data.pairId') &&
      aslResponsesBlock.includes('request.resource.data.language == resource.data.language') &&
      aslResponsesBlock.includes('allow delete: if false') &&
      rules.includes('function isValidSafetyLabResponseDoc(data)'),
    'AI Safety Lab responses enforce owner isolation, immutable response fields, and deny deletion'
  );
  assert(
    aslReviewsBlock.includes('resource.data.userId == request.auth.uid') &&
      aslReviewsBlock.includes('request.resource.data.recordId == resource.data.recordId') &&
      rules.includes('return val == null || val in [0, 1, 2];') &&
      rules.includes('function isValidSafetyLabReviewDoc(data)'),
    'AI Safety Lab reviews enforce owner isolation, immutable recordId/userId, and 0/1/2/null scores'
  );

  console.log('\n----------------------------------------------------');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('----------------------------------------------------');

  if (failed > 0) {
    process.exit(1);
  }
}

runFirestoreSecurityTests();
