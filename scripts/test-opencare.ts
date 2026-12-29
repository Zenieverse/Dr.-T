import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  OPENCARE_AGENTS_DATA,
  OPENCARE_DECLARED_ACTIONS,
  PARTNER_DEMO_LISTINGS,
  MARKET_SOLUTION_DATA,
  BYOK_PROVIDER_PRESETS,
} from '../src/modules/opencare/data/opencareData';
import {
  createEmptyRuntimeState,
  createLocalCareNavigationPlan,
  evaluateOpenCareSafety,
  findForbiddenSharedFields,
  findOpenCarePiiWarnings,
  queryPartnerDemoFixtures,
  recordLocalConsentDecision,
  validatePartnerOriginUrl,
} from '../src/modules/opencare/services/opencareClient';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

const root = process.cwd();

// 1. Standalone manifest parity with React module
test('agent manifest contains all 7 agents and 9 actions matching React data', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'public/opencare/agent-manifest.json'), 'utf8')
  );
  const net = JSON.parse(
    fs.readFileSync(path.join(root, 'public/opencare/opencare.network.json'), 'utf8')
  );
  assert.equal(manifest.networks[0].name, 'opencare');
  assert.equal(manifest.networks[0].front_man, 'opencare_orchestrator');
  assert.equal(manifest.peer_policy.mode, 'closed');
  assert.equal(Array.isArray(manifest.allowed_peers), true);
  assert.equal(manifest.allowed_peers.length >= 1, true);

  const manifestTools: string[] = manifest.actions.agentTools;
  const reactTools = OPENCARE_DECLARED_ACTIONS.map((a) => a.name);
  assert.deepEqual(manifestTools, reactTools);
  assert.equal(reactTools.length, 9);

  const netTools: string[] = net.tools.map((t: any) => t.name);
  const netAgents = netTools.filter((n) => !n.startsWith('website_'));
  const netToolbox = netTools.filter((n) => n.startsWith('website_'));
  const reactAgents = OPENCARE_AGENTS_DATA.map((a) => a.id);
  assert.deepEqual(netAgents, reactAgents);
  assert.equal(reactAgents.length, 7);
  assert.deepEqual(
    netToolbox,
    reactTools.map((t) => `website_${t}`)
  );
});

// 2. Partner demo manifest & synthetic labeling
test('partner directory manifest and fixtures explicitly declare demo status', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'public/opencare-partner/agent-manifest.json'), 'utf8')
  );
  assert.equal(manifest.networks[0].name, 'partner_directory');
  assert.equal(manifest.networks[0].front_man, 'directory_orchestrator');
  assert.deepEqual(manifest.actions.agentTools, [
    'get_directory_capabilities',
    'search_demo_services',
    'get_service_hours',
  ]);
  assert.equal(PARTNER_DEMO_LISTINGS.length, 4);
  for (const item of PARTNER_DEMO_LISTINGS) {
    assert.equal(item.isDemoFixture, true);
    assert.equal(item.name.includes('(Demo)'), true);
  }
});

// 3. Deterministic safety sentinel tests
test('safety sentinel escalates emergency phrases without autonomous LLM authority', () => {
  const emergency = evaluateOpenCareSafety('Sudden chest pain and trouble breathing');
  assert.equal(emergency.ok, true);
  assert.equal(emergency.level, 'emergency_escalation');
  assert.equal(emergency.deterministicRuleEngine, true);
  assert.equal(emergency.autonomousLlmAuthority, false);
  assert.equal((emergency.matchedSignals || []).length >= 2, true);
});

test('safety sentinel flags urgent clinician review phrases', () => {
  const urgent = evaluateOpenCareSafety('Persistent high fever over 103 since yesterday');
  assert.equal(urgent.ok, true);
  assert.equal(urgent.level, 'urgent_clinician_review');
  assert.equal(urgent.autonomousLlmAuthority, false);
});

test('safety sentinel allows non-emergency administrative navigation requests', () => {
  const ok = evaluateOpenCareSafety('Find step-free clinics with evening hours for follow-up');
  assert.equal(ok.ok, true);
  assert.equal(ok.level, 'non_emergency_navigation');
  assert.equal(ok.deterministicRuleEngine, true);
});

test('safety sentinel rejects empty input', () => {
  const empty = evaluateOpenCareSafety('   ');
  assert.equal(empty.ok, false);
});

// 4. PII detection & plan creation
test('PII scanner detects email, phone, and SSN patterns', () => {
  assert.deepEqual(findOpenCarePiiWarnings('Email me at demo@example.org'), ['Email address']);
  assert.deepEqual(findOpenCarePiiWarnings('Call +1 (555) 123-4567'), ['Phone number']);
  assert.equal(findOpenCarePiiWarnings('ID 123-45-6789').includes('SSN / National ID pattern'), true);
  assert.deepEqual(findOpenCarePiiWarnings('Telehealth evening desk needed'), []);
});

test('care navigation plan rejects PII and increments state version on valid input', () => {
  const initial = createEmptyRuntimeState();
  const rejected = createLocalCareNavigationPlan(initial, {
    goal: 'Send checklist to patient@example.com please',
  });
  assert.equal(rejected.ok, false);

  const created = createLocalCareNavigationPlan(initial, {
    goal: 'Prepare for a telehealth primary care check-in next week',
    modality: 'telehealth',
    language: 'vi',
    timeframe: 'within 7 days',
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.state.version, 2);
    assert.equal(created.state.plans.length, 1);
    assert.equal(created.state.auditLog.length, 1);
    assert.equal(created.plan.steps.length, 5);
  }
});

// 5. Consent data minimization & version enforcement
test('consent gate rejects prohibited personal fields including camelCase and snake_case', () => {
  const bad = findForbiddenSharedFields(['serviceType', 'patientEmail', 'date_of_birth', 'diagnosis']);
  assert.deepEqual(bad, ['patientEmail', 'date_of_birth', 'diagnosis']);

  const initial = createEmptyRuntimeState();
  const blocked = recordLocalConsentDecision(initial, {
    partnerOrigin: 'https://example.org',
    decision: 'approved',
    sharedFields: ['serviceType', 'patientEmail'],
    purpose: 'Test prohibited PII rejection',
    expectedVersion: initial.version,
  });
  assert.equal(blocked.ok, false);
});

test('consent gate rejects non-HTTPS external origins and stale versions', () => {
  assert.equal(validatePartnerOriginUrl('http://example.org').ok, false);
  assert.equal(validatePartnerOriginUrl('http://127.0.0.1:8180').ok, true);
  assert.equal(validatePartnerOriginUrl('https://example.org').ok, true);

  const initial = createEmptyRuntimeState();
  const stale = recordLocalConsentDecision(initial, {
    partnerOrigin: 'https://example.org',
    decision: 'approved',
    sharedFields: ['serviceType', 'language'],
    purpose: 'Query public non-personal clinic hours',
    expectedVersion: 99,
  });
  assert.equal(stale.ok, false);
});

test('consent gate records approve -> revoke lifecycle with audit trail', () => {
  const initial = createEmptyRuntimeState();
  const approved = recordLocalConsentDecision(initial, {
    partnerOrigin: 'https://example.org',
    decision: 'approved',
    sharedFields: ['serviceType', 'language', 'requireStepFree'],
    purpose: 'Query public non-personal clinic directory',
    expectedVersion: initial.version,
  });
  assert.equal(approved.ok, true);
  if (!approved.ok) return;

  const revoked = recordLocalConsentDecision(approved.state, {
    partnerOrigin: 'https://example.org',
    decision: 'revoked',
    sharedFields: [],
    purpose: 'Revoke future directory lookups',
    expectedVersion: approved.state.version,
  });
  assert.equal(revoked.ok, true);
  if (!revoked.ok) return;

  assert.equal(revoked.state.consentDecisions.length, 2);
  assert.equal(revoked.state.consentDecisions[0].decision, 'revoked');
  assert.equal(revoked.state.auditLog.length, 2);
});

// 6. Demo partner filtering
test('partner fixture filtering returns expected multilingual step-free matches', () => {
  const viTelehealth = queryPartnerDemoFixtures({
    language: 'vi',
    requireStepFree: true,
    requireTelehealth: true,
  });
  assert.equal(viTelehealth.length, 3);

  const esEvening = queryPartnerDemoFixtures({
    language: 'es',
    requireEveningHours: true,
  });
  assert.equal(esEvening.length, 1);
  assert.equal(esEvening[0].id, 'DEMO-CLINIC-04');
});

// 7. BYOK presets & Market Solution honesty check
test('BYOK defaults match official manifest router and Market Solution labels hypotheses', () => {
  assert.equal(BYOK_PROVIDER_PRESETS[0].baseUrl, 'https://api.otari.ai/api/v1');
  assert.equal(
    MARKET_SOLUTION_DATA.proposedPricing.every((t) => t.price.toLowerCase().includes('proposed')),
    true
  );
  assert.equal(
    MARKET_SOLUTION_DATA.goToMarketHypotheses.every((h) => h.startsWith('Hypothesis:')),
    true
  );
});

// 8. Host wiring & server middleware checks
test('Dr. T host wires opencare tab, routes, Navbar, CommandPalette, and Express middleware', () => {
  const typesSrc = fs.readFileSync(path.join(root, 'src/types.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const navSrc = fs.readFileSync(path.join(root, 'src/components/layout/Navbar.tsx'), 'utf8');
  const cmdSrc = fs.readFileSync(path.join(root, 'src/components/layout/CommandPalette.tsx'), 'utf8');
  const srvSrc = fs.readFileSync(path.join(root, 'server.impl.ts'), 'utf8');

  assert.equal(typesSrc.includes("'opencare'"), true);
  assert.equal(appSrc.includes('OpenCarePage'), true);
  assert.equal(appSrc.includes("'open-care'"), true);
  assert.equal(appSrc.includes("'opencare-network'"), true);
  assert.equal(navSrc.includes("id: 'opencare'"), true);
  assert.equal(cmdSrc.includes("setActiveTab('opencare')"), true);
  assert.equal(srvSrc.includes('OPENCARE_SITES'), true);
  assert.equal(srvSrc.includes("dotfiles: 'allow'"), true);
  assert.equal(srvSrc.includes('OPENCARE_WORKER_CSP'), true);
});

// 9. Clean scan on authored OpenCare files (excluding official runtime/)
test('authored OpenCare files contain no TODO or demo_mode placeholders', () => {
  const filesToScan = [
    'public/opencare/js/opencare-core.js',
    'public/opencare/site-actions.js',
    'public/opencare/site.js',
    'public/opencare/index.html',
    'public/opencare-partner/js/partner-data.js',
    'public/opencare-partner/site-actions.js',
    'public/opencare-partner/site.js',
    'public/opencare-partner/index.html',
    'src/modules/opencare/OpenCarePage.tsx',
    'src/modules/opencare/services/opencareClient.ts',
  ];
  for (const rel of filesToScan) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.equal(content.includes('TODO'), false, `Found TODO in ${rel}`);
    assert.equal(content.includes('demo_mode'), false, `Found demo_mode in ${rel}`);
  }
});

// 10. Official .well-known nsdeploy discovery files exist on both sites
test('both standalone sites publish .well-known/nsdeploy.json and nsdeploy-agent.json', () => {
  for (const site of ['public/opencare', 'public/opencare-partner']) {
    assert.equal(fs.existsSync(path.join(root, site, '.well-known/nsdeploy.json')), true);
    assert.equal(fs.existsSync(path.join(root, site, '.well-known/nsdeploy-agent.json')), true);
    assert.equal(fs.existsSync(path.join(root, site, 'bridge/action-bridge.html')), true);
    assert.equal(fs.existsSync(path.join(root, site, 'runtime/sandbox-worker.js')), true);
  }
});


// 11. OpenCare GitHub Pages parity, action effect semantics, and mobile layout regressions
test('partner discovery and consent defaults use the verified GitHub Pages origin', () => {
  const dataSrc = fs.readFileSync(path.join(root, 'src/modules/opencare/data/opencareData.ts'), 'utf8');
  const coreSrc = fs.readFileSync(path.join(root, 'public/opencare/js/opencare-core.js'), 'utf8');
  const discoverySrc = fs.readFileSync(path.join(root, 'src/modules/opencare/components/OpenWebDiscovery.tsx'), 'utf8');
  const consentSrc = fs.readFileSync(path.join(root, 'src/modules/opencare/components/TrustAndConsent.tsx'), 'utf8');
  const pagesOrigin = 'https://zenieverse.github.io/Dr.-T';
  assert.equal(dataSrc.includes(pagesOrigin), true);
  assert.equal(dataSrc.includes("effect: 'irreversible'"), true);
  assert.equal(coreSrc.includes(pagesOrigin + '/opencare-partner/partner_directory'), true);
  assert.equal(coreSrc.includes(pagesOrigin + '/opencare-partner/'), true);
  assert.equal(coreSrc.includes('ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/'), false);
  assert.equal(discoverySrc.includes('OPENCARE_PAGES_PARTNER_URL'), true);
  assert.equal(consentSrc.includes('OPENCARE_PAGES_ORIGIN'), true);
});

test('standalone site navigation and safety output remain responsive on narrow screens', () => {
  const standalone = fs.readFileSync(path.join(root, 'public/opencare/index.html'), 'utf8');
  const partner = fs.readFileSync(path.join(root, 'public/opencare-partner/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/opencare/assistant.css'), 'utf8');
  assert.equal(standalone.includes('href="../opencare-partner/"'), true);
  assert.equal(partner.includes('href="../opencare/"'), true);
  assert.equal(standalone.includes('overflow-wrap: break-word;'), true);
  assert.equal(standalone.includes('min-height: 36px;'), true);
  assert.equal(/\.assistant-review\s*\{/.test(standalone), false);
  assert.equal(/\.assistant-review dl\s*\{/.test(standalone), false);
  assert.equal(css.includes('max-height: 85vh'), true);
  assert.equal(css.includes('overflow: auto'), true);
});

console.log(`\nOpenCare test suite passed: ${passed}/${passed} checks.`);
