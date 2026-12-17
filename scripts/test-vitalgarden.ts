/**
 * Presage VitalGarden — Comprehensive Verification & Test Suite (v2.0.0-r2)
 * Presage SmartSpectra SDK Challenge — Round Two (December 2026)
 *
 * Covers:
 *  - Category A: App identity, Dr. T tab isolation, Mindfulness Studio, streaks, & participation progression
 *  - Category B: Privacy, consent gate, retention pruning, personal goals, AI opt-in 403 guard, & deletion
 *  - Category C: Real @smartspectra/node-sdk v3.4.0 bindings, runtime check, CREDENTIAL_NOT_CONFIGURED,
 *                AUTHENTICATION_FAILED, protobuf LIVE_RUNNING / SIGNAL_QUALITY_INSUFFICIENT, & bounds checks
 *  - Category D: Live vs. Demo vs. Mindfulness strict separation, Pause/Resume, Help UX & rate-limiting route checks
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

// Provide minimal in-memory localStorage shim for Node tests
const memoryStorage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (key: string) => (memoryStorage.has(key) ? memoryStorage.get(key)! : null),
  setItem: (key: string, val: string) => {
    memoryStorage.set(key, String(val));
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

import { PresageServerService } from '../src/server/presageServerService';
import {
  VitalGardenServerService,
  checkRuntimeCompatibility,
  createInitialSignals,
  decodeMetricsToVitalGardenSignals,
  hasDecodedMeasurementPayload,
  hasVulkanIcdSupport,
  resolveVitalGardenMetricsConfig,
} from '../src/server/vitalGardenServerService';
import {
  VITALGARDEN_CONSENT_VERSION,
  VITALGARDEN_PRIVACY_DISCLOSURES,
  VitalGardenPrivacyService,
  createDefaultConsentRecord,
} from '../src/services/vitalGardenPrivacyService';
import {
  MINDFULNESS_PROGRAMS,
  SEED_CATALOG,
  TREE_STAGES,
  ZONE_CATALOG,
  VitalGardenSessionService,
  evaluateGardenProgression,
} from '../src/services/vitalGardenSessionService';
import {
  VitalGardenClientService,
  buildDemoSimulationSignals,
  createUnavailableLiveSignals,
} from '../src/services/vitalGardenService';
import {
  VITALGARDEN_APP_VERSION,
  getValidationCoaching,
  mapSmartSpectraErrorCategory,
  type VitalGardenSessionMode,
  type VitalGardenSessionRecord,
} from '../src/types/vitalGarden';

const require = createRequire(import.meta.url);

async function runVitalGardenTests() {
  console.log(`🌿 Starting Presage VitalGarden (${VITALGARDEN_APP_VERSION}) Verification Suite...\n`);
  let passedChecks = 0;

  const pass = (label: string) => {
    passedChecks += 1;
    console.log(`✅ [${passedChecks}] ${label}`);
  };

  // =========================================================================
  // CATEGORY A — App Isolation, Mindfulness Studio, Streaks & Progression
  // =========================================================================
  console.log('--- Category A: App Isolation, Mindfulness Studio & Progression ---');

  const typesSrc = fs.readFileSync(path.join(process.cwd(), 'src/types.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
  const navSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/layout/Navbar.tsx'), 'utf8');
  const cmdSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/layout/CommandPalette.tsx'), 'utf8');

  assert(typesSrc.includes("'vitalgarden'"), 'NavTab must include vitalgarden');
  assert(typesSrc.includes("'presagesense'"), 'Legacy presagesense NavTab must remain intact');
  assert(appSrc.includes("activeTab === 'vitalgarden'"), 'App.tsx must route vitalgarden independently');
  assert(appSrc.includes('VitalGardenApp'), 'App.tsx must render VitalGardenApp');
  assert(navSrc.includes("id: 'vitalgarden'"), 'Navbar must expose dedicated VitalGarden tab');
  assert(cmdSrc.includes("setActiveTab('vitalgarden')"), 'CommandPalette must index VitalGarden');
  assert.strictEqual(MINDFULNESS_PROGRAMS.length, 3, 'Mindfulness Studio must provide 1m, 3m, 5m programs');
  pass('VitalGarden & Mindfulness Studio registered alongside intact legacy Presage Sense');

  const todayIso = new Date().toISOString();
  const yesterdayIso = new Date(Date.now() - 86_400_000).toISOString();

  const mkSession = (
    id: string,
    durationSeconds: number,
    mode: VitalGardenSessionMode,
    seed: 'sage_sapling' | 'moon_lotus' = 'sage_sapling',
    startedAtIso = todayIso
  ): VitalGardenSessionRecord => ({
    sessionId: id,
    userId: 'user_test',
    createdAt: startedAtIso,
    startedAt: startedAtIso,
    endedAt: startedAtIso,
    durationSeconds,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    consentTimestamp: startedAtIso,
    signalTypesAvailable: mode === 'live' ? ['pulseRate', 'breathingRate'] : mode === 'demo' ? ['pulseRate'] : [],
    signalQualityStatus: mode === 'live' ? 'verified' : mode === 'demo' ? 'demo_simulated' : 'unavailable',
    sessionMode: mode,
    gardenProgress: {
      seedPlanted: seed,
      zoneVisited: 'dewdrop_clearing',
      weatherExperienced: 'morning_mist',
      breathingGuideUsed: true,
      breathCyclesCompleted: Math.floor(durationSeconds / 10),
      treeGrowthStageAfter: 1,
      flowersUnlockedInSession: [],
      milestonesUnlockedInSession: [],
    },
    deletionStatus: 'active',
  });

  const prog0 = evaluateGardenProgression([]);
  assert.strictEqual(prog0.treeGrowthStage, 1);
  assert.strictEqual(prog0.dailyStreakDays, 0);
  assert.strictEqual(prog0.todaySeconds, 0);
  assert.strictEqual(prog0.achievementsUnlocked.length, 0);

  // Camera-free mindfulness session unlocks Moon Lotus, Quiet Sanctuary Keeper, & builds todaySeconds/streak
  const progMindful = evaluateGardenProgression([mkSession('m1', 90, 'mindfulness')]);
  assert.strictEqual(progMindful.treeGrowthStage, 2);
  assert.strictEqual(progMindful.mindfulnessSessionsCount, 1);
  assert.strictEqual(progMindful.dailyStreakDays, 1);
  assert.strictEqual(progMindful.todaySeconds, 90);
  assert(progMindful.unlockedSeeds.includes('moon_lotus'));
  assert(progMindful.achievementsUnlocked.includes('first_seed_planted'));
  assert(progMindful.achievementsUnlocked.includes('mindfulness_sanctuary'));
  assert(!progMindful.achievementsUnlocked.includes('live_camera_pioneer'), 'Mindfulness must not grant live pioneer badge');

  // Demo sessions MUST remain isolated and never advance real progression or streaks
  const progDemoOnly = evaluateGardenProgression([mkSession('d_isolated', 600, 'demo', 'sage_sapling', todayIso)]);
  assert.strictEqual(progDemoOnly.completedSessionsCount, 0, 'Demo runs must never count toward completedSessionsCount');
  assert.strictEqual(progDemoOnly.demoSessionsCount, 1, 'Demo count may be tracked separately for diagnostics');
  assert.strictEqual(progDemoOnly.totalParticipationSeconds, 0);
  assert.strictEqual(progDemoOnly.todaySeconds, 0);
  assert.strictEqual(progDemoOnly.dailyStreakDays, 0);
  assert.strictEqual(progDemoOnly.treeGrowthStage, 1);

  // 2-day streak + 6 real sessions (live + mindfulness) totaling >= 600s unlocks all seeds, zones, and Stage 5
  const manySessions = [
    mkSession('s1', 120, 'live', 'sage_sapling', todayIso),
    mkSession('s2', 120, 'mindfulness', 'sage_sapling', yesterdayIso),
    mkSession('s3', 120, 'live', 'sage_sapling', yesterdayIso),
    mkSession('s4', 120, 'mindfulness', 'sage_sapling', yesterdayIso),
    mkSession('s5', 60, 'live', 'sage_sapling', yesterdayIso),
    mkSession('s6', 80, 'mindfulness', 'sage_sapling', yesterdayIso),
  ];
  const progMax = evaluateGardenProgression(manySessions, 'cedar_ancient');
  assert.strictEqual(progMax.treeGrowthStage, 5);
  assert.strictEqual(progMax.dailyStreakDays, 2);
  assert.strictEqual(progMax.unlockedSeeds.length, SEED_CATALOG.length);
  assert.strictEqual(progMax.unlockedZones.length, ZONE_CATALOG.length);
  assert.strictEqual(progMax.activeSeed, 'cedar_ancient');
  assert(progMax.achievementsUnlocked.includes('live_camera_pioneer'));
  assert(progMax.achievementsUnlocked.includes('botanical_collector'));
  assert(progMax.achievementsUnlocked.includes('all_zones_explored'));
  assert(TREE_STAGES.length === 5, 'Five tree growth stages defined');
  pass('Participation progression, strict Demo isolation, Mindfulness unlocks, and UTC daily streaks verified');

  // =========================================================================
  // CATEGORY B — Privacy, Consent Gate, Retention Pruning, Goals & Deletion
  // =========================================================================
  console.log('\n--- Category B: Privacy, Retention, Goals & Data Minimization ---');

  memoryStorage.clear();
  const defaultConsent = createDefaultConsentRecord('user_privacy_test');
  assert.strictEqual(defaultConsent.cameraConsentGranted, false, 'Camera consent defaults to false');
  assert.strictEqual(defaultConsent.telemetryEnabled, false, 'SmartSpectra SDK telemetry must default to OFF (false)');
  assert.strictEqual(defaultConsent.aiReflectionOptIn, false, 'AI reflection opt-in defaults to false');
  assert.strictEqual(defaultConsent.retentionDays, 30, 'Retention defaults to 30 days');
  assert.strictEqual(defaultConsent.consentVersion, VITALGARDEN_CONSENT_VERSION);
  assert(VITALGARDEN_PRIVACY_DISCLOSURES.length >= 6, 'All 6 disclosures must be present');
  const combinedDisclosureText = VITALGARDEN_PRIVACY_DISCLOSURES.map((d) => `${d.title} ${d.detail}`).join(' ');
  assert(combinedDisclosureText.includes('enableTelemetry: false'), 'Disclosures must explain SDK telemetry override');
  assert(combinedDisclosureText.includes('cannot be remotely deleted by VitalGarden'), 'Disclosures must explain upstream Presage retention limit');

  const grantedDefaultTelemetry = await VitalGardenPrivacyService.grantCameraConsent({
    aiReflectionOptIn: false,
    retentionDays: 7,
  });
  assert.strictEqual(grantedDefaultTelemetry.cameraConsentGranted, true);
  assert.strictEqual(grantedDefaultTelemetry.telemetryEnabled, false, 'Granting consent without opting into telemetry must keep telemetryEnabled false');
  assert.strictEqual(grantedDefaultTelemetry.aiReflectionOptIn, false);
  assert.strictEqual(grantedDefaultTelemetry.retentionDays, 7);

  const optedInTelemetry = await VitalGardenPrivacyService.saveConsent({ telemetryEnabled: true });
  assert.strictEqual(optedInTelemetry.telemetryEnabled, true, 'Explicit telemetry opt-in must persist when chosen');
  const optedOutTelemetry = await VitalGardenPrivacyService.saveConsent({ telemetryEnabled: false });
  assert.strictEqual(optedOutTelemetry.telemetryEnabled, false, 'User must be able to turn telemetry back OFF');

  const withdrawn = await VitalGardenPrivacyService.withdrawConsent();
  assert.strictEqual(withdrawn.cameraConsentGranted, false);
  assert.strictEqual(withdrawn.aiReflectionOptIn, false);
  assert(typeof withdrawn.consentWithdrawnAt === 'string' && withdrawn.consentWithdrawnAt.length > 0);

  // Personal goals persistence
  const savedGoals = VitalGardenPrivacyService.saveUserGoals({
    dailyMinutesGoal: 12,
    weeklySessionsGoal: 5,
    focusIntention: 'Midday pause between engineering sprints',
  });
  assert.strictEqual(savedGoals.dailyMinutesGoal, 12);
  const reloadedGoals = VitalGardenPrivacyService.loadUserGoals();
  assert.strictEqual(reloadedGoals.weeklySessionsGoal, 5);
  assert.strictEqual(reloadedGoals.focusIntention, 'Midday pause between engineering sprints');
  pass('Consent defaults, 7/30/90 retention setting, consent withdrawal, and goals verified');

  // Verify VitalGardenSession gates camera behind consent and stops stream cleanly
  const sessionUiSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenSession.tsx'),
    'utf8'
  );
  assert(
    sessionUiSrc.includes('if (!consent.cameraConsentGranted)') &&
      sessionUiSrc.includes('CONSENT_REQUIRED'),
    'VitalGardenSession must enforce consent gate before getUserMedia'
  );
  assert(
    sessionUiSrc.includes('pauseSession') &&
      sessionUiSrc.includes('resumeSession') &&
      sessionUiSrc.includes('cleanupHardwareAndSdk'),
    'VitalGardenSession must support Pause/Resume and teardown MediaStream on stop/unmount'
  );

  // Verify client bridge contains ZERO fake PPG heuristics outside buildDemoSimulationSignals
  const clientServiceSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/services/vitalGardenService.ts'),
    'utf8'
  );
  assert(
    clientServiceSrc.indexOf('buildDemoSimulationSignals') < clientServiceSrc.indexOf('Math.sin'),
    'Math waveforms allowed ONLY inside isolated buildDemoSimulationSignals'
  );
  const reflectionBlocked = await VitalGardenClientService.requestOptInReflection({
    aiReflectionOptIn: false,
    sessionMode: 'mindfulness',
    durationSeconds: 60,
    seedLabel: 'Silver Sage Sapling',
    zoneLabel: 'Dewdrop Clearing',
  });
  assert.strictEqual(reflectionBlocked.ok, false);

  const serverSvc = VitalGardenServerService.getInstance();
  const serverReflectionBlocked = await serverSvc.generateOptInReflection({
    aiReflectionOptIn: false,
    sessionMode: 'live',
    durationSeconds: 120,
    seedLabel: 'Silver Sage Sapling',
    zoneLabel: 'Dewdrop Clearing',
    geminiClient: null,
  });
  assert.strictEqual(serverReflectionBlocked.ok, false);
  assert.strictEqual(serverReflectionBlocked.status, 403);
  pass('Consent gate, Pause/Resume/Stop teardown, and 403 AI opt-out guard verified');

  // Verify minimal session archive, retention window pruning, and deletion
  memoryStorage.clear();
  await VitalGardenSessionService.saveSession({
    startedAt: new Date(Date.now() - 45000).toISOString(),
    endedAt: new Date().toISOString(),
    durationSeconds: 45,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    consentTimestamp: new Date().toISOString(),
    signalTypesAvailable: ['pulseRate'],
    signalQualityStatus: 'verified',
    sessionMode: 'live',
    seedPlanted: 'sage_sapling',
    zoneVisited: 'dewdrop_clearing',
    weatherExperienced: 'morning_mist',
    breathingGuideUsed: true,
    breathCyclesCompleted: 4,
  });
  const savedMindful = await VitalGardenSessionService.saveSession({
    startedAt: new Date(Date.now() - 60000).toISOString(),
    endedAt: new Date().toISOString(),
    durationSeconds: 60,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    consentTimestamp: new Date().toISOString(),
    signalTypesAvailable: [],
    signalQualityStatus: 'unavailable',
    sessionMode: 'mindfulness',
    seedPlanted: 'moon_lotus',
    zoneVisited: 'whispering_stream',
    weatherExperienced: 'gentle_rain',
    breathingGuideUsed: true,
    breathCyclesCompleted: 6,
    mindfulnessProgramId: 'one_minute_pause',
  });

  // Demo sessions MUST be blocked from saving into real user history
  await assert.rejects(
    () =>
      VitalGardenSessionService.saveSession({
        startedAt: new Date(Date.now() - 30000).toISOString(),
        endedAt: new Date().toISOString(),
        durationSeconds: 30,
        consentVersion: VITALGARDEN_CONSENT_VERSION,
        consentTimestamp: new Date().toISOString(),
        signalTypesAvailable: ['pulseRate'],
        signalQualityStatus: 'demo_simulated',
        sessionMode: 'demo',
        seedPlanted: 'sage_sapling',
        zoneVisited: 'dewdrop_clearing',
        weatherExperienced: 'morning_mist',
        breathingGuideUsed: true,
        breathCyclesCompleted: 3,
      }),
    /isolated/i
  );

  // Inject an old session (> 30 days) and a stray demo record; retention + isolation filter must exclude both
  const currentUserId = savedMindful.record.userId;
  const oldExpiredRecord = mkSession(
    'vg_old_expired',
    100,
    'live',
    'sage_sapling',
    new Date(Date.now() - 40 * 86_400_000).toISOString()
  );
  const strayDemoRecord = mkSession('vg_stray_demo', 100, 'demo', 'sage_sapling', new Date().toISOString());
  const existingLocal = JSON.parse(memoryStorage.get(`drt_vg_sessions_v1_${currentUserId}`) || '[]');
  memoryStorage.set(
    `drt_vg_sessions_v1_${currentUserId}`,
    JSON.stringify([oldExpiredRecord, strayDemoRecord, ...existingLocal])
  );
  const afterRetention = await VitalGardenSessionService.getSessions('all', 7);
  assert.strictEqual(afterRetention.length, 2, 'Expired 40-day-old session and demo record must be excluded');
  assert(!afterRetention.some((s) => s.sessionId === 'vg_old_expired'));
  assert(!afterRetention.some((s) => s.sessionMode === 'demo'));

  const exportedArchive = await VitalGardenSessionService.exportUserData({
    consent: await VitalGardenPrivacyService.loadConsent(),
    goals: VitalGardenPrivacyService.loadUserGoals(),
  });
  assert.strictEqual(exportedArchive.appVersion, VITALGARDEN_APP_VERSION);
  assert.strictEqual(exportedArchive.sessions.length, 2);
  assert(!exportedArchive.sessions.some((s) => s.sessionMode === 'demo'));

  const liveOnly = await VitalGardenSessionService.getSessions('live');
  const mindfulOnly = await VitalGardenSessionService.getSessions('mindfulness');
  assert.strictEqual(liveOnly.length, 1);
  assert.strictEqual(mindfulOnly.length, 1);
  assert.strictEqual(mindfulOnly[0].gardenProgress.mindfulnessProgramId, 'one_minute_pause');

  await VitalGardenSessionService.deleteSession(savedMindful.record.sessionId);
  assert.strictEqual((await VitalGardenSessionService.getSessions('all')).length, 1);
  const deletedCount = await VitalGardenSessionService.deleteAllSessions();
  assert.strictEqual(deletedCount, 1);
  assert.strictEqual((await VitalGardenSessionService.getSessions('all')).length, 0);
  pass('Demo save rejection, JSON export, retention pruning, and single/bulk deletion verified');

  // =========================================================================
  // CATEGORY C — Real @smartspectra/node-sdk & Granular Failure Diagnostics
  // =========================================================================
  console.log('\n--- Category C: @smartspectra/node-sdk v3.4.0 & Granular States ---');

  const sdkMod = require('@smartspectra/node-sdk');
  assert(sdkMod && typeof sdkMod.SmartSpectraSDK === 'function', '@smartspectra/node-sdk must load');
  const runtimeCheck = checkRuntimeCompatibility();
  assert.strictEqual(runtimeCheck.supported, true, 'Linux x64 / Node >= 20 must report supported');

  const prevPresageKey = process.env.PRESAGE_API_KEY;
  delete process.env.PRESAGE_API_KEY;
  VitalGardenServerService.resetForTests();
  const unauthSvc = VitalGardenServerService.getInstance();

  const readinessNoKey = unauthSvc.getReadinessStatus();
  assert.strictEqual(readinessNoKey.appVersion, VITALGARDEN_APP_VERSION);
  assert.strictEqual(readinessNoKey.sdkInstalled, true);
  assert.strictEqual(readinessNoKey.hasApiKey, false);
  assert.strictEqual(readinessNoKey.credentialVarName, 'PRESAGE_API_KEY');
  assert.strictEqual(readinessNoKey.authVerified, false);
  assert.strictEqual(readinessNoKey.sdkReadyForLive, false);
  assert.strictEqual(readinessNoKey.state, 'CREDENTIAL_NOT_CONFIGURED');

  const startNoConsent = await unauthSvc.startSession({ telemetryEnabled: false });
  assert.strictEqual(startNoConsent.ok, false);
  assert.strictEqual(startNoConsent.state, 'CONSENT_REQUIRED');

  const startNoKey = await unauthSvc.startSession({
    telemetryEnabled: false,
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
  });
  assert.strictEqual(startNoKey.ok, false);
  assert.strictEqual(startNoKey.state, 'CREDENTIAL_NOT_CONFIGURED');

  // Verify LIVE_READY without falsely claiming authVerified before real SDK metrics arrive,
  // and verify accidental matching quotes around PRESAGE_API_KEY are stripped cleanly.
  process.env.PRESAGE_API_KEY = '  "vg_secret_key_must_never_leak_999"  ';
  VitalGardenServerService.resetForTests();
  const keyConfiguredSvc = VitalGardenServerService.getInstance() as any;
  assert.strictEqual(keyConfiguredSvc.getConfiguredApiKey(), 'vg_secret_key_must_never_leak_999');
  const readinessWithKey = keyConfiguredSvc.getReadinessStatus();
  assert.strictEqual(readinessWithKey.hasApiKey, true);
  assert.strictEqual(readinessWithKey.sdkReadyForLive, true);
  assert.strictEqual(readinessWithKey.state, 'LIVE_READY');
  assert.strictEqual(readinessWithKey.authVerified, false, 'authVerified must remain false until active metrics arrive');

  // Verify AUTHENTICATION_FAILED surfaces distinctly & scrubs secret key from error text
  keyConfiguredSvc.lastSdkError = {
    code: 2,
    label: 'kAuthenticationFailed',
    message: 'HTTP 401 unauthorized for key vg_secret_key_must_never_leak_999',
    retryable: false,
  };
  const readinessAuthFailed = keyConfiguredSvc.getReadinessStatus();
  assert.strictEqual(readinessAuthFailed.state, 'AUTHENTICATION_FAILED');
  assert(!readinessAuthFailed.diagnosticMessage.includes('vg_secret_key_must_never_leak_999'), 'API key must be redacted from diagnostics');
  pass('CREDENTIAL_NOT_CONFIGURED, quote trimming, LIVE_READY, AUTHENTICATION_FAILED, and key redaction verified');

  // Protobuf decoding -> LIVE_RUNNING and SIGNAL_QUALITY_INSUFFICIENT
  const decodedHealthy = decodeMetricsToVitalGardenSignals(
    {
      cardio: {
        pulseRate: [{ value: 66.4, stable: true, confidence: 88.2, timestamp: 1200000 }],
        hrv: [{ rmssd: 48.5, sdnn: 57.1, meanNn: 903.6, confidence: 76.0, stable: true, timestamp: 1200000 }],
      },
      breathing: {
        rate: [{ value: 13.2, stable: true, confidence: 81.0, timestamp: 1200000 }],
        amplitude: [{ value: 0.412, stable: true, timestamp: 1200000 }],
        upperTrace: [{ value: 0.725, stable: true, timestamp: 1200000 }],
      },
      face: {
        expression: [{ stable: true, timestamp: 1200000, scores: [{ type: 6, confidence: 91.5 }] }],
      },
    },
    {
      processingStatus: 3,
      validation: { code: 0, label: 'OK', hint: 'Ready', timestampUs: 1200000 },
      sdkError: null,
      isAcquiring: true,
    }
  );
  assert.strictEqual(decodedHealthy.state, 'LIVE_RUNNING');
  assert.strictEqual(decodedHealthy.signalQualityStatus, 'verified');
  assert.strictEqual(decodedHealthy.pulseRate.value, 66.4);
  assert.strictEqual(decodedHealthy.pulseRate.timestampUs, 1200000);
  assert.strictEqual(decodedHealthy.breathingAmplitude.confidence, null);

  const decodedLowQuality = decodeMetricsToVitalGardenSignals(
    {
      cardio: {
        pulseRate: [{ value: 74, stable: false, confidence: 18.0, timestamp: 2200000 }],
      },
    },
    {
      processingStatus: 3,
      validation: { code: 5, label: 'Too Dark', hint: 'Increase ambient light.', timestampUs: 2200000 },
      sdkError: null,
      isAcquiring: true,
    }
  );
  assert.strictEqual(decodedLowQuality.state, 'SIGNAL_QUALITY_INSUFFICIENT');
  assert.strictEqual(decodedLowQuality.pulseRate.status, 'low_quality');

  const decodedEmpty = decodeMetricsToVitalGardenSignals(null, {
    processingStatus: 2,
    validation: null,
    sdkError: null,
    isAcquiring: false,
  });
  assert.strictEqual(decodedEmpty.state, 'SIGNAL_UNAVAILABLE');
  assert.strictEqual(decodedEmpty.pulseRate.value, null);
  pass('LIVE_RUNNING, SIGNAL_QUALITY_INSUFFICIENT, and SIGNAL_UNAVAILABLE mapping verified');

  // Monotonic timestamp, dimension bounds (<= 1280x960), session ownership/token scope, expiry, and stopAsync/destroy cleanup
  VitalGardenServerService.resetForTests();
  const mockSvc = VitalGardenServerService.getInstance() as any;
  let stopCalled = false;
  let destroyCalled = false;
  mockSvc.sdk = {
    sendFrame: () => true,
    stopAsync: async () => {
      stopCalled = true;
    },
    destroy: async () => {
      destroyCalled = true;
    },
  };
  mockSvc.activeSessionId = 'vg_live_test_1';
  mockSvc.activeSessionToken = 'vg_tok_secret_1';
  mockSvc.activeOwnerScope = 'uid:owner_alpha';
  mockSvc.sessionStartedAtMs = Date.now();
  mockSvc.sessionLastActivityAtMs = Date.now();
  mockSvc.isStartingOrRunning = true;

  // Readiness must never expose internal activeSessionId string
  assert.notStrictEqual(mockSvc.getReadinessStatus().activeSessionId, 'vg_live_test_1');

  const validFrame = Buffer.alloc(320 * 240 * 3, 120);

  // Wrong ownerScope or missing token MUST be rejected with 403 SESSION_FORBIDDEN
  const frameWrongOwner = await mockSvc.processFrame({
    sessionId: 'vg_live_test_1',
    sessionToken: 'vg_tok_secret_1',
    ownerScope: 'uid:attacker_beta',
    frameBuffer: validFrame,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 900_000,
  });
  assert.strictEqual(frameWrongOwner.accepted, false);
  assert.strictEqual(frameWrongOwner.status, 403);
  assert.strictEqual(frameWrongOwner.signals.sdkError?.label, 'SESSION_FORBIDDEN');

  const stopWrongToken = await mockSvc.stopSession('vg_live_test_1', {
    sessionToken: 'wrong_token',
    ownerScope: 'uid:owner_alpha',
  });
  assert.strictEqual(stopWrongToken.stopped, false);
  assert.strictEqual(stopWrongToken.status, 403);

  const frameOk = await mockSvc.processFrame({
    sessionId: 'vg_live_test_1',
    sessionToken: 'vg_tok_secret_1',
    ownerScope: 'uid:owner_alpha',
    frameBuffer: validFrame,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 1_000_000,
  });
  assert.strictEqual(frameOk.accepted, true);

  const frameNonMono = await mockSvc.processFrame({
    sessionId: 'vg_live_test_1',
    sessionToken: 'vg_tok_secret_1',
    ownerScope: 'uid:owner_alpha',
    frameBuffer: validFrame,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 999_000,
  });
  assert.strictEqual(frameNonMono.accepted, false);
  assert.strictEqual(frameNonMono.signals.sdkError?.label, 'kNonMonotonicTimestamp');

  const frameOversized = await mockSvc.processFrame({
    sessionId: 'vg_live_test_1',
    sessionToken: 'vg_tok_secret_1',
    ownerScope: 'uid:owner_alpha',
    frameBuffer: validFrame,
    width: 1920,
    height: 1080,
    stride: 1920 * 3,
    timestampUs: 1_100_000,
  });
  assert.strictEqual(frameOversized.accepted, false);
  assert.strictEqual(frameOversized.signals.sdkError?.label, 'kFrameConversionFailed');

  const stopRes = await mockSvc.stopSession('vg_live_test_1', {
    sessionToken: 'vg_tok_secret_1',
    ownerScope: 'uid:owner_alpha',
  });
  assert.strictEqual(stopRes.stopped, true);
  assert.strictEqual(stopRes.state, 'SESSION_STOPPED');
  assert.strictEqual(stopCalled, true);
  assert.strictEqual(destroyCalled, true);

  // Verify stale metrics (> 6s old) expire automatically and never persist as LIVE_RUNNING
  mockSvc.sdk = {
    sendFrame: () => true,
    stopAsync: async () => undefined,
    destroy: async () => undefined,
  };
  mockSvc.activeSessionId = 'vg_live_stale_check';
  mockSvc.activeSessionToken = 'vg_tok_stale_check';
  mockSvc.activeOwnerScope = 'uid:owner_alpha';
  mockSvc.sessionStartedAtMs = Date.now();
  mockSvc.sessionLastActivityAtMs = Date.now();
  mockSvc.isStartingOrRunning = true;
  mockSvc.lastSentTimestampUs = 0;
  mockSvc.lastDecodedRaw = {
    cardio: { pulseRate: [{ value: 71.2, stable: true, confidence: 90, timestamp: 100 }] },
  };
  mockSvc.lastMetricsReceivedAtMs = Date.now() - 8_000;
  const staleFrame = await mockSvc.processFrame({
    sessionId: 'vg_live_stale_check',
    sessionToken: 'vg_tok_stale_check',
    ownerScope: 'uid:owner_alpha',
    frameBuffer: validFrame,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 1_250_000,
  });
  assert.strictEqual(staleFrame.accepted, true);
  assert.notStrictEqual(staleFrame.signals.state, 'LIVE_RUNNING', 'Stale metrics >6s must never report LIVE_RUNNING');
  assert.strictEqual(staleFrame.signals.pulseRate.value, null, 'Stale pulse BPM must be cleared rather than reused as live');

  // Verify consent revocation immediately terminates active session & blocks frames with 403 CONSENT_REQUIRED
  let revokeDestroyCalled = false;
  mockSvc.sdk = {
    sendFrame: () => true,
    stopAsync: async () => undefined,
    destroy: async () => {
      revokeDestroyCalled = true;
    },
  };
  mockSvc.activeSessionId = 'vg_live_revoke';
  mockSvc.activeSessionToken = 'vg_tok_revoke';
  mockSvc.activeOwnerScope = 'uid:owner_alpha';
  mockSvc.sessionStartedAtMs = Date.now();
  mockSvc.sessionLastActivityAtMs = Date.now();
  mockSvc.isStartingOrRunning = true;
  mockSvc.lastSentTimestampUs = 0;

  const revokeRes = await mockSvc.revokeConsentForOwner('uid:owner_alpha');
  assert.strictEqual(revokeRes.ok, true);
  assert.strictEqual(revokeRes.stoppedActiveSession, true);
  assert.strictEqual(revokeDestroyCalled, true);

  const frameAfterRevoke = await mockSvc.processFrame({
    sessionId: 'vg_live_revoke',
    sessionToken: 'vg_tok_revoke',
    ownerScope: 'uid:owner_alpha',
    frameBuffer: validFrame,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 1_300_000,
  });
  assert.strictEqual(frameAfterRevoke.accepted, false);

  // Verify automatic session TTL expiry cleans up native SDK resources
  let expiredDestroyCalled = false;
  mockSvc.revokedOwnerScopes.clear();
  mockSvc.sdk = {
    sendFrame: () => true,
    stopAsync: async () => undefined,
    destroy: async () => {
      expiredDestroyCalled = true;
    },
  };
  mockSvc.activeSessionId = 'vg_live_expired';
  mockSvc.activeSessionToken = 'vg_tok_expired';
  mockSvc.activeOwnerScope = 'uid:owner_alpha';
  mockSvc.sessionStartedAtMs = Date.now() - 20 * 60_000;
  mockSvc.sessionLastActivityAtMs = Date.now();
  mockSvc.isStartingOrRunning = true;
  const expiredFrame = await mockSvc.processFrame({
    sessionId: 'vg_live_expired',
    sessionToken: 'vg_tok_expired',
    ownerScope: 'uid:owner_alpha',
    frameBuffer: validFrame,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 1_400_000,
  });
  assert.strictEqual(expiredFrame.accepted, false);
  assert.strictEqual(expiredFrame.status, 410);
  assert.strictEqual(expiredFrame.signals.sdkError?.label, 'SESSION_EXPIRED');
  assert.strictEqual(expiredDestroyCalled, true);

  if (prevPresageKey !== undefined) {
    process.env.PRESAGE_API_KEY = prevPresageKey;
  } else {
    delete process.env.PRESAGE_API_KEY;
  }
  VitalGardenServerService.resetForTests();
  pass('Monotonic timestamp, frame bounds, stale metric expiry, consent revocation, and stopAsync/destroy cleanup verified');

  // =========================================================================
  // CATEGORY D — Mode Separation, Rate Limiting & Help UX Verification
  // =========================================================================
  console.log('\n--- Category D: Mode Separation, Rate Limiting & Help UX ---');

  const demoSignals = buildDemoSimulationSignals(14);
  assert.strictEqual(demoSignals.state, 'DEMO_MODE');
  assert.strictEqual(demoSignals.mode, 'demo');
  assert.strictEqual(demoSignals.signalQualityStatus, 'demo_simulated');
  assert.strictEqual(demoSignals.pulseRate.origin, 'demo_simulated');

  const unavailSignals = createUnavailableLiveSignals('CREDENTIAL_NOT_CONFIGURED');
  assert.strictEqual(unavailSignals.state, 'CREDENTIAL_NOT_CONFIGURED');
  assert.strictEqual(unavailSignals.pulseRate.value, null);
  assert.strictEqual(unavailSignals.pulseRate.origin, 'unavailable');

  const initialSignals = createInitialSignals('CONSENT_REQUIRED', 'live');
  assert.strictEqual(initialSignals.state, 'CONSENT_REQUIRED');

  const sceneSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenScene.tsx'),
    'utf8'
  );
  const homeSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenHome.tsx'),
    'utf8'
  );
  const controlsSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenControls.tsx'),
    'utf8'
  );
  const consentSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenConsent.tsx'),
    'utf8'
  );
  const serverImplSrc = fs.readFileSync(path.join(process.cwd(), 'server.impl.ts'), 'utf8');
  const helpSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenHelp.tsx'),
    'utf8'
  );

  // Confirm simulator/demo triggers are completely excluded from production UI components
  assert(!homeSrc.includes('onStartDemoFlow') && !homeSrc.includes('Launch Labeled Demo'), 'Home UI must not expose demo simulator CTAs');
  assert(!controlsSrc.includes('onStartDemo') && !controlsSrc.includes('Start Demo Simulation'), 'Controls UI must not expose demo simulator CTAs');
  assert(!consentSrc.includes('onEnterDemoMode') && !consentSrc.includes('Explore Demo Mode'), 'Consent UI must not expose demo simulator CTAs');
  assert(!sessionUiSrc.includes('startDemoSession') && !sessionUiSrc.includes('buildDemoSimulationSignals'), 'Session UI must not invoke simulator');
  assert(sessionUiSrc.includes('frameInFlightRef'), 'VitalGardenSession must serialize in-flight frame uploads');
  assert(sessionUiSrc.includes('sessionGenerationRef') && sessionUiSrc.includes('sdkSessionIdRef.current !== sessionId'), 'VitalGardenSession must ignore stale async responses after stop/pause/withdrawal');
  assert(sessionUiSrc.includes("st === 'ERROR'") && sessionUiSrc.includes('isStartingRef'), 'VitalGardenSession must halt capture on ERROR/kInvalidState and guard Retry single-flight');
  assert(sessionUiSrc.includes('visibilitychange'), 'VitalGardenSession must pause on tab backgrounding');
  assert(sessionUiSrc.includes('revokeConsentOnServer'), 'VitalGardenSession must enforce server consent withdrawal');
  assert(!sceneSrc.includes("signals.state === 'LIVE_READY'"), 'VitalGardenScene must never treat LIVE_READY as LIVE_RUNNING');

  assert(
    sceneSrc.includes('DEMO MODE — SIMULATED DATA — NOT LIVE PRESAGE MEASUREMENTS'),
    'VitalGardenScene defensive demo banner guard must remain intact'
  );
  assert(
    sceneSrc.includes('CAMERA-FREE MINDFULNESS STUDIO'),
    'VitalGardenScene must label Camera-Free Mindfulness Studio'
  );
  assert(sceneSrc.includes('Stop Session'), 'VitalGardenScene must keep Stop Session accessible');
  assert(serverImplSrc.includes("checkRateLimit(`vg-frame:"), 'VitalGarden routes must enforce rate limiting');
  assert(serverImplSrc.includes('/api/vitalgarden/consent/revoke'), 'Server must expose /api/vitalgarden/consent/revoke');
  assert(
    helpSrc.includes('Known Limitations'),
    'VitalGardenHelp must document known limitations'
  );
  const signalsPanelSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/vitalgarden/VitalGardenLiveSignals.tsx'),
    'utf8'
  );
  const capNotice =
    'Breathing sensing is available in CPU mode. Pulse, HRV and facial expression measurements require a compatible inference runtime.';
  assert(
    signalsPanelSrc.includes(capNotice) && homeSrc.includes(capNotice),
    'VitalGarden UI must display explicit CPU breathing capability notice'
  );
  pass('Production UI simulator exclusion, capability notices, visibility pause, server consent revocation, rate limiting, and Help UX verified');

  // =========================================================================
  // CATEGORY E — SmartSpectra kInvalidState Repair & Lifecycle Serialization
  // =========================================================================
  console.log('\n--- Category E: SmartSpectra Invalid-State Recovery & Concurrency ---');

  const prevKeyCatE = process.env.PRESAGE_API_KEY;
  process.env.PRESAGE_API_KEY = 'vg_invalid_state_regression_key';
  VitalGardenServerService.resetForTests();
  const recoverySvc = VitalGardenServerService.getInstance() as any;
  const testBuf = Buffer.alloc(320 * 240 * 3, 128);

  // 1. Frame before session readiness must fail deterministically with 404 kInvalidState
  const beforeStart = await recoverySvc.processFrame({
    sessionId: 'vg_nonexistent_before_start',
    sessionToken: 'tok_none',
    ownerScope: 'uid:owner_e',
    frameBuffer: testBuf,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 100_000,
  });
  assert.strictEqual(beforeStart.accepted, false);
  assert.strictEqual(beforeStart.status, 404);
  assert.strictEqual(beforeStart.signals.sdkError?.label, 'kInvalidState');

  // 2. When sendFrame throws kInvalidState ("SmartSpectra is not in a valid state for this operation."),
  //    server must immediately tear down native SDK handle (stopAsync + destroy) & invalidate active session
  let invalidStateStopCalled = false;
  let invalidStateDestroyCalled = false;
  recoverySvc.sdk = {
    processingStatus: 3,
    sendFrame: () => {
      const err: any = new Error('SmartSpectra is not in a valid state for this operation.');
      err.code = 1;
      err.retryable = false;
      throw err;
    },
    stopAsync: async () => {
      invalidStateStopCalled = true;
    },
    destroy: async () => {
      invalidStateDestroyCalled = true;
    },
  };
  recoverySvc.activeSessionId = 'vg_live_invalid_state_1';
  recoverySvc.activeSessionToken = 'vg_tok_invalid_1';
  recoverySvc.activeOwnerScope = 'uid:owner_e';
  recoverySvc.sessionStartedAtMs = Date.now();
  recoverySvc.sessionLastActivityAtMs = Date.now();
  recoverySvc.isStartingOrRunning = true;

  const invalidStateFrame = await recoverySvc.processFrame({
    sessionId: 'vg_live_invalid_state_1',
    sessionToken: 'vg_tok_invalid_1',
    ownerScope: 'uid:owner_e',
    frameBuffer: testBuf,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 200_000,
  });
  assert.strictEqual(invalidStateFrame.accepted, false);
  assert.strictEqual(invalidStateFrame.status, 409);
  assert.strictEqual(invalidStateFrame.signals.state, 'ERROR');
  assert.strictEqual(invalidStateFrame.signals.sdkError?.code, 1);
  assert.strictEqual(invalidStateStopCalled, true, 'kInvalidState must trigger native stopAsync cleanup');
  assert.strictEqual(invalidStateDestroyCalled, true, 'kInvalidState must trigger native destroy cleanup');
  assert.strictEqual(recoverySvc.sdk, null, 'Broken native SDK reference must be cleared');

  // Stale follow-up frame on torn-down session must be rejected cleanly with 404
  const staleAfterInvalid = await recoverySvc.processFrame({
    sessionId: 'vg_live_invalid_state_1',
    sessionToken: 'vg_tok_invalid_1',
    ownerScope: 'uid:owner_e',
    frameBuffer: testBuf,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 300_000,
  });
  assert.strictEqual(staleAfterInvalid.accepted, false);
  assert.strictEqual(staleAfterInvalid.status, 404);

  // 3. When native processingStatus transitioned to Stopping (4) or Error (5), processFrame must refuse sendFrame & tear down cleanly
  let statusStoppingDestroy = false;
  recoverySvc.sdk = {
    processingStatus: 4, // kStopping
    sendFrame: () => {
      throw new Error('sendFrame must not be called when native processingStatus is kStopping');
    },
    stopAsync: async () => undefined,
    destroy: async () => {
      statusStoppingDestroy = true;
    },
  };
  recoverySvc.activeSessionId = 'vg_live_stopping_guard';
  recoverySvc.activeSessionToken = 'vg_tok_stopping_guard';
  recoverySvc.activeOwnerScope = 'uid:owner_e';
  recoverySvc.sessionStartedAtMs = Date.now();
  recoverySvc.sessionLastActivityAtMs = Date.now();
  recoverySvc.isStartingOrRunning = true;
  recoverySvc.lastSdkError = null;

  const stoppingRes = await recoverySvc.processFrame({
    sessionId: 'vg_live_stopping_guard',
    sessionToken: 'vg_tok_stopping_guard',
    ownerScope: 'uid:owner_e',
    frameBuffer: testBuf,
    width: 320,
    height: 240,
    stride: 320 * 3,
    timestampUs: 400_000,
  });
  assert.strictEqual(stoppingRes.accepted, false);
  assert.strictEqual(stoppingRes.status, 409);
  assert.strictEqual(stoppingRes.signals.sdkError?.label, 'kInvalidState');
  assert.strictEqual(statusStoppingDestroy, true);

  // 4. Retry / concurrent startSession calls serialize cleanly via native lock and issue distinct fresh session IDs/tokens
  const [c1, c2] = await Promise.all([
    recoverySvc.startSession({
      telemetryEnabled: false,
      consentGranted: true,
      consentVersion: VITALGARDEN_CONSENT_VERSION,
      ownerScope: 'uid:owner_e',
    }),
    recoverySvc.startSession({
      telemetryEnabled: false,
      consentGranted: true,
      consentVersion: VITALGARDEN_CONSENT_VERSION,
      ownerScope: 'uid:owner_e',
    }),
  ]);
  assert.strictEqual(c1.ok, true, 'First serialized startSession must succeed');
  assert.strictEqual(c2.ok, true, 'Retry/second serialized startSession must succeed after tearing down first');
  assert.notStrictEqual(c1.sessionId, c2.sessionId, 'Retry must recreate fresh sessionId');
  assert.notStrictEqual(c1.sessionToken, c2.sessionToken, 'Retry must recreate fresh sessionToken');

  // Stop active session c2 cleanly
  const c2Stop = await recoverySvc.stopSession(c2.sessionId, {
    sessionToken: c2.sessionToken,
    ownerScope: 'uid:owner_e',
  });
  assert.strictEqual(c2Stop.stopped, true);
  assert.strictEqual(c2Stop.state, 'SESSION_STOPPED');

  // 5. Consent withdrawal clears active session cleanly and subsequent startSession recovers when consent re-granted
  const postStopStart = await recoverySvc.startSession({
    telemetryEnabled: false,
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    ownerScope: 'uid:owner_e',
  });
  assert.strictEqual(postStopStart.ok, true);
  await recoverySvc.revokeConsentForOwner('uid:owner_e');
  assert.strictEqual(recoverySvc.sdk, null, 'Consent revocation must release active native SDK');

  // 6. Bidirectional Round One <-> Round Two native SDK switching cleanly drains the prior owner
  const vgBeforeR1 = await recoverySvc.startSession({
    telemetryEnabled: false,
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    ownerScope: 'uid:owner_e',
  });
  assert.strictEqual(vgBeforeR1.ok, true);
  const r1Svc = PresageServerService.getInstance();
  const r1Frame = await r1Svc.processFrame(testBuf, 320, 240, 320 * 3, 500_000);
  assert.strictEqual(r1Frame.accepted, true, 'Round One processFrame must cleanly drain active VitalGarden session');
  assert.strictEqual(recoverySvc.sdk, null, 'VitalGarden SDK must be torn down when Round One takes native ownership');
  await r1Svc.stopSession();
  const vgAfterR1 = await recoverySvc.startSession({
    telemetryEnabled: false,
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    ownerScope: 'uid:owner_e',
  });
  assert.strictEqual(vgAfterR1.ok, true, 'VitalGarden must start cleanly after Round One stopSession');
  await recoverySvc.stopSession(vgAfterR1.sessionId, {
    sessionToken: vgAfterR1.sessionToken,
    ownerScope: 'uid:owner_e',
  });

  if (prevKeyCatE !== undefined) {
    process.env.PRESAGE_API_KEY = prevKeyCatE;
  } else {
    delete process.env.PRESAGE_API_KEY;
  }
  VitalGardenServerService.resetForTests();
  pass('SmartSpectra kInvalidState teardown, Stopping/Error guard, serialized Retry, bidirectional R1/R2 isolation, and consent cleanup verified');

  // =========================================================================
  // CATEGORY F — End-to-End Human Sensing Pipeline Acceptance (13 Cases)
  // =========================================================================
  console.log('\n--- Category F: End-to-End Pipeline Diagnostics & Acceptance Cases ---');

  const prevKeyCatF = process.env.PRESAGE_API_KEY;
  process.env.PRESAGE_API_KEY = 'vg_catf_secret_api_key_value_777';

  // F1 & F2: Camera permission denied error handling + visible video preview (never display: none)
  assert(!sessionUiSrc.includes('<video ref={videoRef} muted playsInline className="hidden"'), 'Video element must never use display: none (className="hidden")');
  assert(sceneSrc.includes('<video') && sceneSrc.includes('autoPlay'), 'VitalGardenScene must render visible video self-view element');
  assert(
    sessionUiSrc.includes('sendLiveFrameBinaryBatch') &&
      sessionUiSrc.includes('requestAnimationFrame') &&
      sessionUiSrc.includes('< 29') &&
      sessionUiSrc.includes('< 36') &&
      sessionUiSrc.includes('splice(0, 6)'),
    'VitalGardenSession must capture at ~28-30 FPS via rAF without 50ms skip stalls and dispatch binary micro-batches'
  );
  assert(
    serverImplSrc.includes('/api/vitalgarden/session/frames') &&
      serverImplSrc.includes('/api/vitalgarden/session/frames-bin') &&
      serverImplSrc.includes('frames.length > 12'),
    'Server must expose /api/vitalgarden/session/frames and /api/vitalgarden/session/frames-bin batch routes allowing up to 12 frames'
  );

  // F3: Missing/invalid browser video stream check returns null safely
  const dummyCanvas = { width: 0, height: 0, getContext: () => null } as any;
  assert.strictEqual(
    VitalGardenClientService.extractRgbBase64FromVideo({ readyState: 0, videoWidth: 0, videoHeight: 0, paused: false, ended: false } as any, dummyCanvas),
    null,
    'Unready video stream must return null safely'
  );
  assert.strictEqual(
    VitalGardenClientService.extractRgbBase64FromVideo({ readyState: 4, videoWidth: 640, videoHeight: 480, paused: true, ended: false } as any, dummyCanvas),
    null,
    'Paused video stream must return null safely'
  );

  // F4 & F5: Empty/invalid frame rejection & error category classification
  VitalGardenServerService.resetForTests();
  const catFSvc = VitalGardenServerService.getInstance() as any;
  const listenersF = new Map<string, (...args: any[]) => void>();
  catFSvc.sdk = {
    processingStatus: 3,
    sendFrame: (_buf: Buffer, _w: number, _h: number, _s: number, _pf: number, ts: number) => {
      const cb = listenersF.get('frameSentThrough');
      if (cb) cb(true, ts);
      return true;
    },
    stopAsync: async () => undefined,
    destroy: async () => undefined,
  };
  catFSvc.activeSessionId = 'vg_live_catf_123456';
  catFSvc.activeSessionToken = 'vg_tok_catf_secret_never_show';
  catFSvc.activeOwnerScope = 'uid:owner_f';
  catFSvc.sessionStartedAtMs = Date.now();
  catFSvc.sessionLastActivityAtMs = Date.now();
  catFSvc.isStartingOrRunning = true;
  catFSvc.lastProcessingStatus = 3;

  const emptyBatchRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(0), width: 320, height: 240, stride: 960, timestampUs: 100_000 },
    ],
  });
  assert.strictEqual(emptyBatchRes.accepted, false);
  assert.strictEqual(emptyBatchRes.rejectedCount, 1);
  assert.strictEqual(emptyBatchRes.signals.sdkError?.category, 'FRAME_CONVERSION_FAILED');
  assert.strictEqual(emptyBatchRes.signals.diagnostics?.errorCategory, 'FRAME_CONVERSION_FAILED');
  assert(!JSON.stringify(emptyBatchRes).includes('vg_tok_catf_secret_never_show'), 'Session token must never leak in diagnostics');
  assert(!JSON.stringify(emptyBatchRes).includes('vg_catf_secret_api_key_value_777'), 'API key must never leak in diagnostics');

  // F6: Successful micro-batch frame transport & frameSentThrough telemetry
  const batchRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 200_000 },
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 266_667 },
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 333_334 },
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 400_000 },
    ],
  });
  assert.strictEqual(batchRes.accepted, true);
  assert.strictEqual(batchRes.acceptedCount, 4);
  assert.strictEqual(batchRes.signals.diagnostics?.counts.sdkAcceptedFrames, 4);
  assert.strictEqual(batchRes.signals.diagnostics?.stages.FRAME_RECEIVED_SERVER.status, 'passed');
  assert.strictEqual(batchRes.signals.diagnostics?.stages.SDK_INPUT_ACCEPTED.status, 'passed');

  // F7: SDK input rejection (sendFrame returns false + recoverable kTimestampGap recovery)
  catFSvc.sdk.sendFrame = () => false;
  const dropRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 466_667 },
    ],
  });
  assert.strictEqual(dropRes.accepted, false);
  assert.strictEqual(dropRes.droppedCount, 1);
  assert.strictEqual(dropRes.signals.diagnostics?.counts.sdkDroppedFrames, 1);

  catFSvc.sdk.sendFrame = () => {
    const e: any = new Error('Timestamp gap detected');
    e.code = 11;
    e.retryable = true;
    throw e;
  };
  const gapRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 5_000_000 },
    ],
  });
  assert.strictEqual(gapRes.accepted, false);
  assert.strictEqual(gapRes.signals.sdkError?.category, 'TIMESTAMP_GAP');
  assert(catFSvc.sdk !== null, 'Transient kTimestampGap must not destroy recoverable active session');

  // Subsequent accepted frame clears transient error
  catFSvc.sdk.sendFrame = () => true;
  const recoveredGapRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 5_066_667 },
    ],
  });
  assert.strictEqual(recoveredGapRes.accepted, true);
  assert.strictEqual(recoveredGapRes.signals.sdkError, null, 'Transient timestamp gap error clears once frames flow again');

  // F8 & F9 & F10: Credit exhaustion / Authentication failure vs Verified LIVE_RUNNING vs Stale Expiry
  assert.strictEqual(mapSmartSpectraErrorCategory(2), 'AUTHENTICATION_FAILED');
  assert.strictEqual(mapSmartSpectraErrorCategory(4), 'CREDIT_EXHAUSTED');
  assert.strictEqual(mapSmartSpectraErrorCategory(3), 'CONFIGURATION_FAILED');
  assert.strictEqual(mapSmartSpectraErrorCategory(7), 'INPUT_UNAVAILABLE');
  assert.strictEqual(mapSmartSpectraErrorCategory(8), 'PROCESSING_FAILED');
  assert.strictEqual(mapSmartSpectraErrorCategory(9), 'FRAME_CONVERSION_FAILED');
  assert.strictEqual(mapSmartSpectraErrorCategory(10), 'NON_MONOTONIC_TIMESTAMP');
  assert.strictEqual(mapSmartSpectraErrorCategory(11), 'TIMESTAMP_GAP');
  assert.strictEqual(mapSmartSpectraErrorCategory(5), 'NETWORK_ERROR');
  assert.strictEqual(mapSmartSpectraErrorCategory(1), 'INVALID_STATE');

  catFSvc.lastValidation = { code: 0, label: 'OK', hint: 'Ready', timestampUs: 5_100_000 };
  catFSvc.lastDecodedRaw = {
    cardio: { pulseRate: [{ value: 64.2, stable: true, confidence: 92.1, timestamp: 5_100_000 }] },
    breathing: { rate: [{ value: 14.0, stable: true, confidence: 88.0, timestamp: 5_100_000 }] },
  };
  catFSvc.lastMetricsReceivedAtMs = Date.now();
  catFSvc.decodedPacketsCount = 1;
  catFSvc.authVerifiedInActiveSession = true;
  const liveOkRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 5_133_334 },
    ],
  });
  assert.strictEqual(liveOkRes.signals.state, 'LIVE_RUNNING');
  assert.strictEqual(liveOkRes.signals.diagnostics?.stages.MEASUREMENT_DECODED.status, 'passed');
  assert.strictEqual(liveOkRes.signals.diagnostics?.stages.MEASUREMENT_FRESH.status, 'passed');
  assert.strictEqual(liveOkRes.signals.diagnostics?.stages.LIVE_RUNNING.status, 'passed');
  assert.strictEqual(liveOkRes.signals.diagnostics?.authVerified, true);

  // Degraded validation (Chest Not Visible = 7) blocks LIVE_RUNNING even with metrics and renders actionable coaching
  catFSvc.lastValidation = { code: 7, label: 'Chest Not Visible', hint: 'Place more of the chest in view.', timestampUs: 5_200_000 };
  const chestRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 5_200_000 },
    ],
  });
  assert.strictEqual(chestRes.signals.state, 'SIGNAL_QUALITY_INSUFFICIENT');
  assert.notStrictEqual(chestRes.signals.diagnostics?.stages.LIVE_RUNNING.status, 'passed');

  // Verify validation coaching covers all positioning & lighting issues
  for (const code of [1, 2, 3, 5, 6, 7, 11, 12, 13, 14]) {
    const tip = getValidationCoaching({ code, label: `Code ${code}`, hint: '', timestampUs: 1 });
    assert(tip && tip.actions.length > 0 && tip.title.length > 0, `Coaching must exist for validation code ${code}`);
  }

  // Credit exhausted async SDK error shuts down session & attributes accurately
  catFSvc.lastSdkError = {
    code: 4,
    label: 'kCreditExhausted',
    message: 'Monthly credits exhausted for key vg_catf_secret_api_key_value_777',
    retryable: false,
  };
  const creditErrRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_catf_123456',
    sessionToken: 'vg_tok_catf_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 5_300_000 },
    ],
  });
  assert.strictEqual(creditErrRes.accepted, false);
  assert.strictEqual(creditErrRes.status, 401);
  assert.strictEqual(creditErrRes.signals.state, 'AUTHENTICATION_FAILED');
  assert.strictEqual(creditErrRes.signals.diagnostics?.errorCategory, 'CREDIT_EXHAUSTED');
  assert(!JSON.stringify(creditErrRes).includes('vg_catf_secret_api_key_value_777'));

  // Regression: headless Linux without Vulkan selects CPU-native breathing metrics (avoiding VulkanInferenceHelper crash)
  const fakeMod = {
    MetricType: {
      CHEST_BREATHING: 0,
      BREATHING_RATE: 2,
      BREATHING_AMPLITUDE: 3,
      EXPRESSIONS: 14,
      PULSE_RATE: 15,
      HRV: 17,
    },
  };
  assert.strictEqual(hasVulkanIcdSupport('linux', {}), hasVulkanIcdSupport('linux', process.env));
  const noVulkanCfg = resolveVitalGardenMetricsConfig(fakeMod, 'linux', {
    VK_ICD_FILENAMES: '/nonexistent/vulkan/icd.json',
  });
  if (!hasVulkanIcdSupport('linux', {})) {
    assert.strictEqual(noVulkanCfg.vulkanSupported, false);
    assert.deepStrictEqual(noVulkanCfg.requestedMetricCodes, [2, 3, 0]);
    assert.deepStrictEqual(noVulkanCfg.requestedMetricNames, [
      'breathing.rate',
      'breathing.amplitude',
      'breathing.upperTrace',
    ]);
    assert(!noVulkanCfg.requestedMetricCodes.includes(14));
    assert(!noVulkanCfg.requestedMetricCodes.includes(15));
    assert(!noVulkanCfg.requestedMetricCodes.includes(17));
  }
  const forcedVulkanCfg = resolveVitalGardenMetricsConfig(fakeMod, 'linux', {
    SMARTSPECTRA_FORCE_VULKAN_METRICS: '1',
  });
  assert.strictEqual(forcedVulkanCfg.vulkanSupported, true);
  assert.strictEqual(forcedVulkanCfg.requestedMetricCodes.length, 6);
  const darwinCfg = resolveVitalGardenMetricsConfig(fakeMod, 'darwin', {});
  assert.strictEqual(darwinCfg.vulkanSupported, true);
  assert.strictEqual(darwinCfg.requestedMetricCodes.length, 6);

  // Regression: async kProcessingFailed (code=8) transitions session to ERROR, preserves diagnostics, and tears down native SDK
  let procFailStopCalled = false;
  let procFailDestroyCalled = false;
  catFSvc.sdk = {
    processingStatus: 5, // kError
    sendFrame: () => true,
    stopAsync: async () => {
      procFailStopCalled = true;
    },
    destroy: async () => {
      procFailDestroyCalled = true;
    },
  };
  catFSvc.activeSessionId = 'vg_live_procfail_987654';
  catFSvc.activeSessionToken = 'vg_tok_procfail_secret_never_show';
  catFSvc.activeOwnerScope = 'uid:owner_f';
  catFSvc.sessionStartedAtMs = Date.now();
  catFSvc.sessionLastActivityAtMs = Date.now();
  catFSvc.isStartingOrRunning = true;
  catFSvc.lastProcessingStatus = 5;
  catFSvc.lastValidation = {
    code: 0,
    label: 'OK',
    hint: 'Framing and lighting look ready for measurement.',
    timestampUs: 5_350_000,
  };
  catFSvc.lastSdkError = {
    code: 8,
    label: 'kProcessingFailed',
    message: 'SmartSpectra processing failed.',
    retryable: false,
  };

  const procFailRes = await catFSvc.processFrameBatch({
    sessionId: 'vg_live_procfail_987654',
    sessionToken: 'vg_tok_procfail_secret_never_show',
    ownerScope: 'uid:owner_f',
    frames: [
      { frameBuffer: Buffer.alloc(240 * 180 * 3, 100), width: 240, height: 180, stride: 720, timestampUs: 5_400_000 },
    ],
  });
  assert.strictEqual(procFailRes.accepted, false);
  assert.strictEqual(procFailRes.status, 503);
  assert.strictEqual(procFailRes.signals.state, 'ERROR');
  assert.strictEqual(procFailRes.signals.sdkError?.code, 8);
  assert.strictEqual(procFailRes.signals.sdkError?.label, 'kProcessingFailed');
  assert.strictEqual(procFailRes.signals.diagnostics?.errorCategory, 'PROCESSING_FAILED');
  assert.strictEqual(procFailRes.signals.diagnostics?.stages.SDK_PROCESSING.status, 'failed');
  assert.strictEqual(procFailStopCalled, true, 'kProcessingFailed must invoke stopAsync cleanup');
  assert.strictEqual(procFailDestroyCalled, true, 'kProcessingFailed must invoke destroy cleanup');
  assert.strictEqual(catFSvc.sdk, null, 'Broken native SDK reference must be cleared on kProcessingFailed');
  assert(!JSON.stringify(procFailRes).includes('vg_tok_procfail_secret_never_show'));
  assert(!JSON.stringify(procFailRes).includes('vg_catf_secret_api_key_value_777'));

  // Regression: Stale callbacks fired by an old/stopped SDK instance must be ignored
  const staleSessionStart = await catFSvc.startSession({
    telemetryEnabled: false,
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    ownerScope: 'uid:owner_f',
  });
  assert.strictEqual(staleSessionStart.ok, true);
  const firstSdkHandle = catFSvc.sdk;
  await catFSvc.stopSession(staleSessionStart.sessionId!, {
    sessionToken: staleSessionStart.sessionToken,
    ownerScope: 'uid:owner_f',
  });
  // Emit late callbacks on the stopped handle after teardown
  if (firstSdkHandle && typeof firstSdkHandle.emit === 'function') {
    firstSdkHandle.emit('error', 8, 'Stale error from torn-down handle', false);
    firstSdkHandle.emit('validationStatus', 5, 999_000, 'Stale dark warning');
    firstSdkHandle.emit('processingStatus', 5);
  }
  assert.strictEqual(catFSvc.lastSdkError, null, 'Stale error event after stopSession must be ignored');
  assert.strictEqual(catFSvc.lastValidation, null, 'Stale validation event after stopSession must be ignored');
  assert.strictEqual(catFSvc.lastProcessingStatus, null, 'Stale processingStatus event after stopSession must be ignored');

  // Regression: Invalid SDK configuration (strict + standard metrics mixed -> kConfigurationFailed code 3) is caught & cleaned up
  const { SmartSpectraSDK: RealSmartSpectraSDK, MetricType: RealMetricType } = require('@smartspectra/node-sdk');
  let caughtConfigCode: number | null = null;
  let invalidCfgSdk: any = null;
  try {
    invalidCfgSdk = new RealSmartSpectraSDK({
      apiKey: 'vg_invalid_cfg_test_key',
      requestedMetrics: [RealMetricType.CHEST_BREATHING, RealMetricType.BREATHING_RATE_STRICT],
      enableTelemetry: false,
    });
    invalidCfgSdk.useCustomInput(0);
    invalidCfgSdk.start();
  } catch (err: any) {
    caughtConfigCode = typeof err?.code === 'number' ? err.code : null;
  } finally {
    if (invalidCfgSdk) {
      try {
        await invalidCfgSdk.stopAsync?.();
      } catch {
        // ignore stop failure on failed init
      }
      try {
        await invalidCfgSdk.destroy?.();
      } catch {
        // ignore destroy failure on failed init
      }
    }
  }
  assert.strictEqual(caughtConfigCode, 3, 'Mixing strict and standard metrics must fail with kConfigurationFailed (code=3)');

  if (prevKeyCatF !== undefined) {
    process.env.PRESAGE_API_KEY = prevKeyCatF;
  } else {
    delete process.env.PRESAGE_API_KEY;
  }
  VitalGardenServerService.resetForTests();
  pass('Category F 13-case human sensing acceptance checks, batch telemetry, coaching tips, Vulkan fallback, kProcessingFailed teardown, and secret redaction verified');

  // =========================================================================
  // CATEGORY G — Auth Truthfulness, Telemetry Override & Lifecycle Parity
  // =========================================================================
  console.log('\n--- Category G: Auth Truthfulness, Telemetry Default OFF & Lifecycle Parity ---');

  const prevKeyCatG = process.env.PRESAGE_API_KEY;
  process.env.PRESAGE_API_KEY = 'vg_catg_secret_auth_key_value_888';
  VitalGardenServerService.resetForTests();
  const catGSvc = VitalGardenServerService.getInstance() as any;

  // 1. UI & Route Source Assertions
  assert(
    !sessionUiSrc.includes("authVerified: true, state: 'LIVE_RUNNING'"),
    'VitalGardenSession must never optimistically fabricate readiness state = LIVE_RUNNING'
  );
  assert(
    homeSrc.includes("readiness.state !== 'AUTHENTICATION_FAILED'") &&
      homeSrc.includes("readiness.state !== 'ERROR'"),
    'VitalGardenHome must not show a green Credentials Configured badge on AUTHENTICATION_FAILED or ERROR'
  );
  assert(
    serverImplSrc.includes("const telemetryEnabled = req.body?.telemetryEnabled === true;"),
    'Server /api/vitalgarden/session/start must default telemetryEnabled to false unless explicitly true'
  );

  // 2. Auth State 1: Credential configured -> LIVE_READY, authVerified: false
  const authState1 = catGSvc.getReadinessStatus();
  assert.strictEqual(authState1.state, 'LIVE_READY');
  assert.strictEqual(authState1.authVerified, false);
  assert.strictEqual(authState1.sdkReadyForLive, true);

  // 3. Telemetry defaults to OFF in server startSession() unless opted in
  const startDefaultTelem = await catGSvc.startSession({
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    ownerScope: 'uid:owner_g',
  });
  assert.strictEqual(startDefaultTelem.ok, true);
  assert.strictEqual(catGSvc.telemetryEnabled, false, 'Server session must default enableTelemetry to false');
  assert.strictEqual(startDefaultTelem.state, 'SIGNAL_ACQUIRING');

  // Auth State 2: Active session with NO decoded measurement yet -> SIGNAL_ACQUIRING, authVerified: false
  const authState2 = catGSvc.getReadinessStatus();
  assert.strictEqual(authState2.state, 'SIGNAL_ACQUIRING');
  assert.strictEqual(authState2.authVerified, false);

  // Empty decoded measurement payload must NOT promote LIVE_RUNNING or authVerified
  assert.strictEqual(hasDecodedMeasurementPayload(null), false);
  assert.strictEqual(hasDecodedMeasurementPayload({}), false);
  assert.strictEqual(hasDecodedMeasurementPayload({ breathing: { rate: [] } }), false);
  assert.strictEqual(
    hasDecodedMeasurementPayload({ breathing: { rate: [{ value: 14.5, confidence: 82, stable: true, timestamp: 1000 }] } }),
    true
  );

  // Recoverable native queue drop (sendFrame() === false) must increment droppedFrames WITHOUT killing session in ERROR
  const gSdk = catGSvc.sdk;
  gSdk.sendFrame = () => false;
  const gDropRes = await catGSvc.processFrameBatch({
    sessionId: startDefaultTelem.sessionId!,
    sessionToken: startDefaultTelem.sessionToken!,
    ownerScope: 'uid:owner_g',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 1_000_000 },
    ],
  });
  assert.strictEqual(gDropRes.accepted, false);
  assert.strictEqual(gDropRes.droppedCount, 1);
  assert.strictEqual(gDropRes.signals.state, 'SIGNAL_ACQUIRING', 'Recoverable sendFrame()=false drop must not escalate to fatal ERROR');
  assert(catGSvc.sdk !== null, 'Recoverable sendFrame()=false backpressure must keep active session alive');

  // 4. Auth State 3: Real decoded SDK measurement + degraded validation -> SIGNAL_QUALITY_INSUFFICIENT parity, authVerified: true
  gSdk.sendFrame = () => true;
  catGSvc.lastValidation = { code: 7, label: 'Chest Not Visible', hint: 'Tilt slightly downward.', timestampUs: 1_100_000 };
  catGSvc.lastDecodedRaw = {
    breathing: { rate: [{ value: 13.8, confidence: 85.0, stable: true, timestamp: 1_100_000 }] },
  };
  catGSvc.lastMetricsReceivedAtMs = Date.now();
  catGSvc.decodedPacketsCount = 1;
  catGSvc.authVerifiedInActiveSession = true;

  const readinessDegraded = catGSvc.getReadinessStatus();
  assert.strictEqual(readinessDegraded.state, 'SIGNAL_QUALITY_INSUFFICIENT', 'Readiness state must match SIGNAL_QUALITY_INSUFFICIENT when validation is degraded');
  assert.strictEqual(readinessDegraded.authVerified, true);

  // Valid OK validation -> LIVE_RUNNING parity across getReadinessStatus(), signals.state, and diagnostics
  catGSvc.lastValidation = { code: 0, label: 'OK', hint: 'Ready.', timestampUs: 1_200_000 };
  const readinessLiveRunning = catGSvc.getReadinessStatus();
  assert.strictEqual(readinessLiveRunning.state, 'LIVE_RUNNING');
  assert.strictEqual(readinessLiveRunning.authVerified, true);

  // 5. Auth State 4 (Stale expiry >6s): Readiness reflects SIGNAL_UNAVAILABLE WITHOUT wiping lastDecodedRaw before processFrameBatch sees isStale
  catGSvc.lastMetricsReceivedAtMs = Date.now() - 7_500;
  const readinessStale = catGSvc.getReadinessStatus();
  assert.strictEqual(readinessStale.state, 'SIGNAL_UNAVAILABLE', 'Stale metrics >6s must drop readiness out of LIVE_RUNNING');
  const staleBatchAfterReadiness = await catGSvc.processFrameBatch({
    sessionId: startDefaultTelem.sessionId!,
    sessionToken: startDefaultTelem.sessionToken!,
    ownerScope: 'uid:owner_g',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 1_200_000 },
    ],
  });
  assert.strictEqual(staleBatchAfterReadiness.signals.state, 'SIGNAL_UNAVAILABLE');
  assert.strictEqual(staleBatchAfterReadiness.signals.diagnostics?.stages.MEASUREMENT_FRESH.status, 'degraded');
  assert.strictEqual(staleBatchAfterReadiness.signals.breathingRate.value, null);

  // 6. Auth failure event resets authVerified -> false, sets AUTHENTICATION_FAILED, and tears down SDK on batch
  if (typeof gSdk.emit === 'function') {
    gSdk.emit('error', 2, 'Invalid API key vg_catg_secret_auth_key_value_888', false);
  } else {
    catGSvc.lastSdkError = { code: 2, label: 'kAuthenticationFailed', message: 'Invalid API key', retryable: false };
    catGSvc.authVerifiedInActiveSession = false;
  }
  const readinessAuthErr = catGSvc.getReadinessStatus();
  assert.strictEqual(readinessAuthErr.state, 'AUTHENTICATION_FAILED');
  assert.strictEqual(readinessAuthErr.authVerified, false);
  assert(!readinessAuthErr.diagnosticMessage.includes('vg_catg_secret_auth_key_value_888'));

  const authErrBatch = await catGSvc.processFrameBatch({
    sessionId: startDefaultTelem.sessionId!,
    sessionToken: startDefaultTelem.sessionToken!,
    ownerScope: 'uid:owner_g',
    frames: [
      { frameBuffer: Buffer.alloc(320 * 240 * 3, 100), width: 320, height: 240, stride: 960, timestampUs: 1_300_000 },
    ],
  });
  assert.strictEqual(authErrBatch.status, 401);
  assert.strictEqual(authErrBatch.signals.state, 'AUTHENTICATION_FAILED');
  assert.strictEqual(catGSvc.sdk, null);

  // 7. Explicit opt-in telemetryEnabled: true works cleanly
  const startOptInTelem = await catGSvc.startSession({
    consentGranted: true,
    consentVersion: VITALGARDEN_CONSENT_VERSION,
    telemetryEnabled: true,
    ownerScope: 'uid:owner_g',
  });
  assert.strictEqual(startOptInTelem.ok, true);
  assert.strictEqual(catGSvc.telemetryEnabled, true, 'Opt-in telemetryEnabled=true must be honored');
  await catGSvc.stopSession(startOptInTelem.sessionId!, {
    sessionToken: startOptInTelem.sessionToken!,
    ownerScope: 'uid:owner_g',
  });

  if (prevKeyCatG !== undefined) {
    process.env.PRESAGE_API_KEY = prevKeyCatG;
  } else {
    delete process.env.PRESAGE_API_KEY;
  }
  VitalGardenServerService.resetForTests();
  pass('Category G auth truthfulness, telemetry OFF default & opt-in, stale readiness parity, and queue backpressure resilience verified');

  // =========================================================================
  // CATEGORY H — kProcessingFailed Code 8 Root-Cause & Fail-Closed Vulkan Tests
  // =========================================================================
  console.log('\n--- Category H: Code 8 Regression, Fail-Closed Vulkan & Binary Transport ---');

  // H1. Fake/software/missing-DRI Vulkan ICD JSONs on Linux MUST fail closed to CPU respiratory metrics [2, 3, 0]
  const mkFakeFs = (files: Record<string, string>, dirs: Record<string, string[]>) => ({
    existsSync: (p: string) => Boolean(files[p] !== undefined || dirs[p] !== undefined),
    statSync: (p: string) => ({ isFile: () => files[p] !== undefined }),
    readdirSync: (p: string) => dirs[p] || [],
    readFileSync: (p: string) => {
      if (files[p] === undefined) throw new Error(`ENOENT: ${p}`);
      return files[p];
    },
  });

  // Case A: ICD JSON exists in /usr/share/vulkan/icd.d, but /dev/dri is missing -> fail closed
  const fakeFsNoDri = mkFakeFs(
    { '/usr/share/vulkan/icd.d/intel_icd.json': JSON.stringify({ ICD: { library_path: '/usr/lib/libvulkan_intel.so' } }), '/usr/lib/libvulkan_intel.so': '' },
    { '/usr/share/vulkan/icd.d': ['intel_icd.json'] }
  );
  assert.strictEqual(hasVulkanIcdSupport('linux', {}, fakeFsNoDri), false, 'Linux without /dev/dri must fail closed');

  // Case B: /dev/dri exists, but only Lavapipe software rasterizer ICD exists -> fail closed
  const fakeFsLavapipe = mkFakeFs(
    { '/usr/share/vulkan/icd.d/lvp_icd.x86_64.json': JSON.stringify({ ICD: { library_path: '/usr/lib/libvulkan_lvp.so' } }), '/usr/lib/libvulkan_lvp.so': '' },
    { '/dev/dri': ['renderD128'], '/usr/share/vulkan/icd.d': ['lvp_icd.x86_64.json'] }
  );
  assert.strictEqual(hasVulkanIcdSupport('linux', {}, fakeFsLavapipe), false, 'Software lvp_icd must not enable Vulkan GPU metrics');

  // Case C: /dev/dri exists and ICD JSON points to missing .so library -> fail closed
  const fakeFsMissingSo = mkFakeFs(
    { '/etc/vulkan/icd.d/nvidia_icd.json': JSON.stringify({ ICD: { library_path: '/usr/lib/libGLX_nvidia.so.0' } }) },
    { '/dev/dri': ['renderD128', 'card0'], '/etc/vulkan/icd.d': ['nvidia_icd.json'] }
  );
  assert.strictEqual(hasVulkanIcdSupport('linux', {}, fakeFsMissingSo), false, 'Broken Vulkan ICD pointing to nonexistent .so must fail closed');

  // Case D: /dev/dri hardware render node + real hardware ICD + existing .so -> true
  const fakeFsRealGpu = mkFakeFs(
    { '/etc/vulkan/icd.d/nvidia_icd.json': JSON.stringify({ ICD: { library_path: '/usr/lib/libGLX_nvidia.so.0' } }), '/usr/lib/libGLX_nvidia.so.0': 'elf' },
    { '/dev/dri': ['renderD128', 'card0'], '/etc/vulkan/icd.d': ['nvidia_icd.json'] }
  );
  assert.strictEqual(hasVulkanIcdSupport('linux', {}, fakeFsRealGpu), true, 'Valid hardware DRI + existing Vulkan driver must return true');
  assert.strictEqual(hasVulkanIcdSupport('linux', { SMARTSPECTRA_FORCE_CPU_METRICS: '1' }, fakeFsRealGpu), false, 'SMARTSPECTRA_FORCE_CPU_METRICS=1 must force CPU mode');

  // H2. Binary batch encoding matches wire envelope ('VGF1', header, dimensions, stride, float64 ts, RGB bytes)
  const sampleRgb = Uint8Array.from([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]);
  const encodedBin = VitalGardenClientService.encodeBinaryFrameBatch([
    { rgb: sampleRgb, width: 2, height: 2, stride: 6, timestampUs: 1_234_567 },
  ]);
  const viewBin = new DataView(encodedBin);
  const bufBin = Buffer.from(encodedBin);
  assert.strictEqual(bufBin.subarray(0, 4).toString('ascii'), 'VGF1');
  assert.strictEqual(viewBin.getUint16(4, true), 1);
  assert.strictEqual(viewBin.getUint16(8, true), 2);
  assert.strictEqual(viewBin.getUint16(10, true), 2);
  assert.strictEqual(viewBin.getUint32(12, true), 6);
  assert.strictEqual(viewBin.getFloat64(16, true), 1_234_567);
  assert.strictEqual(viewBin.getUint32(24, true), 12);
  assert.deepStrictEqual(Array.from(bufBin.subarray(28, 40)), Array.from(sampleRgb));

  // H3. kProcessingFailed (code 8) thrown from sendFrame + preceded by Validation 11:
  //     must remain ERROR (never LIVE_RUNNING), clean up native SDK, and preserve redacted failure diagnostics on readiness
  const prevKeyCatH = process.env.PRESAGE_API_KEY;
  process.env.PRESAGE_API_KEY = 'vg_cath_secret_key_never_expose_001';
  VitalGardenServerService.resetForTests();
  const catHSvc = VitalGardenServerService.getInstance() as any;
  let hStopCalled = false;
  let hDestroyCalled = false;
  catHSvc.sdk = {
    processingStatus: 3,
    sendFrame: () => {
      const e: any = new Error('SmartSpectra processing failed.');
      e.code = 8;
      e.retryable = true;
      throw e;
    },
    stopAsync: async () => {
      hStopCalled = true;
    },
    destroy: async () => {
      hDestroyCalled = true;
    },
  };
  catHSvc.activeSessionId = 'vg_live_cath_888888';
  catHSvc.activeSessionToken = 'vg_tok_cath_secret_token_001';
  catHSvc.activeOwnerScope = 'uid:owner_h';
  catHSvc.sessionStartedAtMs = Date.now();
  catHSvc.sessionLastActivityAtMs = Date.now();
  catHSvc.isStartingOrRunning = true;
  catHSvc.lastProcessingStatus = 3;
  catHSvc.sdkAcceptedFrames = 150;
  catHSvc.lastValidation = {
    code: 11,
    label: 'Frame Rate Too Low',
    hint: 'Close heavy tabs.',
    timestampUs: 9_000_000,
  };
  catHSvc.recentSdkFrameTimesMs = [Date.now() - 2000, Date.now() - 1000];

  const code8Res = await catHSvc.processFrameBatch({
    sessionId: 'vg_live_cath_888888',
    sessionToken: 'vg_tok_cath_secret_token_001',
    ownerScope: 'uid:owner_h',
    frames: [
      { frameBuffer: Buffer.alloc(192 * 144 * 3, 120), width: 192, height: 144, stride: 192 * 3, timestampUs: 9_100_000 },
    ],
  });
  assert.strictEqual(code8Res.accepted, false);
  assert.strictEqual(code8Res.status, 503);
  assert.strictEqual(code8Res.signals.state, 'ERROR', 'kProcessingFailed (code 8) must never map to LIVE_RUNNING');
  assert.strictEqual(code8Res.signals.sdkError?.code, 8);
  assert.strictEqual(code8Res.signals.sdkError?.label, 'kProcessingFailed');
  assert(code8Res.signals.sdkError?.message.includes('20 FPS'), 'Code 8 message must surface observed <20 FPS root cause when validation=11');
  assert.strictEqual(code8Res.signals.diagnostics?.runtimeDetails?.nativeLifecycle.failureStage, 'sendFrame');
  assert.strictEqual(code8Res.signals.diagnostics?.runtimeDetails?.nativeLifecycle.stoppedOrDestroyed, true);
  assert.strictEqual(code8Res.signals.diagnostics?.runtimeDetails?.lastFrameSpec?.width, 192);
  assert.strictEqual(hStopCalled, true);
  assert.strictEqual(hDestroyCalled, true);
  assert.strictEqual(catHSvc.sdk, null);

  // Post-error getReadinessStatus() must preserve redacted diagnostics instead of losing context
  const postCrashReadiness = catHSvc.getReadinessStatus();
  assert.strictEqual(postCrashReadiness.state, 'ERROR');
  assert.strictEqual(postCrashReadiness.authVerified, false);
  assert(postCrashReadiness.lastDiagnostics !== null && postCrashReadiness.lastDiagnostics !== undefined);
  assert.strictEqual(postCrashReadiness.lastDiagnostics?.errorCode, 8);
  assert.strictEqual(postCrashReadiness.lastDiagnostics?.runtimeDetails?.nativeLifecycle.stoppedOrDestroyed, true);
  assert(!JSON.stringify(postCrashReadiness).includes('vg_cath_secret_key_never_expose_001'));
  assert(!JSON.stringify(postCrashReadiness).includes('vg_tok_cath_secret_token_001'));

  // H4. Distinguish frame-level errors (9, 10, 11) cleanly from fatal code 8
  assert.notStrictEqual(mapSmartSpectraErrorCategory(9), mapSmartSpectraErrorCategory(8));
  assert.notStrictEqual(mapSmartSpectraErrorCategory(10), mapSmartSpectraErrorCategory(8));
  assert.notStrictEqual(mapSmartSpectraErrorCategory(11), mapSmartSpectraErrorCategory(8));

  if (prevKeyCatH !== undefined) {
    process.env.PRESAGE_API_KEY = prevKeyCatH;
  } else {
    delete process.env.PRESAGE_API_KEY;
  }
  VitalGardenServerService.resetForTests();
  pass('Category H fail-closed Linux Vulkan ICD, binary frame batching, Code 8 post-crash diagnostics, and error separation verified');

  console.log(`\n🎉 ALL VITALGARDEN TESTS PASSED (${passedChecks} test groups verified)! 🎉\n`);
}

runVitalGardenTests().catch((err) => {
  console.error('❌ VitalGarden Test Suite Failed:', err);
  process.exit(1);
});
