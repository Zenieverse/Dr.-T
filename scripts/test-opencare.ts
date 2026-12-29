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
const pending: Array<Promise<void>> = [];
function test(name: string, fn: () => void | Promise<void>) {
  const res = fn();
  if (res && typeof (res as Promise<void>).then === 'function') {
    const p = (res as Promise<void>).then(() => {
      passed += 1;
      console.log(`PASS ${name}`);
    });
    pending.push(p);
  } else {
    passed += 1;
    console.log(`PASS ${name}`);
  }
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

// 11. Action effect parity & GitHub Pages subpath/partner alignment
test('record_consent_decision effect matches site-actions.js and partner URLs point to verified GitHub Pages', () => {
  const consentAction = OPENCARE_DECLARED_ACTIONS.find((a) => a.name === 'record_consent_decision');
  assert.ok(consentAction);
  assert.equal(consentAction.effect, 'irreversible');

  const siteActionsSrc = fs.readFileSync(path.join(root, 'public/opencare/site-actions.js'), 'utf8');
  assert.equal(siteActionsSrc.includes('effect: "irreversible"'), true);

  const coreSrc = fs.readFileSync(path.join(root, 'public/opencare/js/opencare-core.js'), 'utf8');
  assert.equal(
    coreSrc.includes('https://zenieverse.github.io/Dr.-T/opencare-partner/partner_directory'),
    true
  );
  assert.equal(coreSrc.includes('ais-pre-4s4jvpipr3mh3mz6x2hpfp'), false);

  const ocHtml = fs.readFileSync(path.join(root, 'public/opencare/index.html'), 'utf8');
  assert.equal(ocHtml.includes('href="../opencare-partner/"'), true);
  assert.equal(ocHtml.includes('.assistant-review dl {'), false);

  const ptHtml = fs.readFileSync(path.join(root, 'public/opencare-partner/index.html'), 'utf8');
  assert.equal(ptHtml.includes('href="../opencare/"'), true);
});

// 12. OpenCare discoverability in desktop/iPad/mobile Navbar and Dr. T Home
test('OpenCare is visibly promoted near front of Navbar, in mobile/iPad quick actions, and on Dr. T Home', () => {
  const navSrc = fs.readFileSync(path.join(root, 'src/components/layout/Navbar.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.join(root, 'src/components/drt/DrTHome.tsx'), 'utf8');

  const navItemsStart = navSrc.indexOf('const navItems');
  const navItemsEnd = navSrc.indexOf('return (', navItemsStart);
  const navItemsBlock = navSrc.slice(navItemsStart, navItemsEnd);
  const drtIdx = navItemsBlock.indexOf("id: 'drt'");
  const opencareIdx = navItemsBlock.indexOf("id: 'opencare'");
  const pianistIdx = navItemsBlock.indexOf("id: 'pianist'");
  assert.ok(drtIdx >= 0 && opencareIdx > drtIdx && opencareIdx < pianistIdx, 'opencare must be immediately after drt in Navbar');

  const mobileMenuStart = navSrc.indexOf('id="drt-header-actions-menu"');
  const mobileMenuEnd = navSrc.indexOf('aria-label="Dr. T Primary Navigation"');
  const mobileMenuBlock = navSrc.slice(mobileMenuStart, mobileMenuEnd);
  assert.equal(mobileMenuBlock.includes("setActiveTab('opencare')"), true, 'opencare must be in mobile/iPad quick actions menu');
  assert.equal(navSrc.includes('scrollIntoView'), true, 'active tab should auto-scroll into view');

  assert.equal(homeSrc.includes("setActiveTab('opencare')"), true, 'Dr. T Home must link to OpenCare');
  assert.equal(homeSrc.includes('Synthetic Demo'), true, 'Dr. T Home OpenCare card must disclose synthetic demo');
  assert.equal(homeSrc.includes('No API key required'), true, 'Dr. T Home OpenCare card must state no API key required');
});

// 13. Deep-link, stale query cleanup, popstate back/forward, and Error Boundary wiring in App.tsx
test('App.tsx wraps OpenCarePage in OpenCareErrorBoundary and syncs ?tab=, #hash, and popstate', () => {
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

  assert.equal(appSrc.includes('OpenCareErrorBoundary'), true);
  assert.equal(appSrc.includes('<OpenCareErrorBoundary onReturnHome={() => navigateToTab(\'drt\')}>'), true);
  assert.equal(appSrc.includes('<OpenCarePage onReturnHome={() => navigateToTab(\'drt\')} />'), true);
  assert.equal(appSrc.includes("addEventListener('popstate', syncFromLocation)"), true);
  assert.equal(appSrc.includes("addEventListener('hashchange', handleHashChange)"), true);
  assert.equal(appSrc.includes("url.searchParams.set('tab', tab)"), true);
  assert.equal(appSrc.includes("window.history.pushState({ tab }, '', nextUrl)"), true);
  assert.equal(appSrc.includes('setActiveTab={navigateToTab}'), true);
  assert.equal(appSrc.includes("'open-agentic-web'"), true);
});

// 14. Existing Dr. T modules remain intact (regression guard)
test('existing Dr. T modules remain registered in types.ts, App.tsx, and Navbar.tsx', () => {
  const typesSrc = fs.readFileSync(path.join(root, 'src/types.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const navSrc = fs.readFileSync(path.join(root, 'src/components/layout/Navbar.tsx'), 'utf8');

  const coreModules = [
    'drt',
    'bridge',
    'healthalert',
    'carebridge',
    'morphotwin',
    'aisafetylab',
    'opencare',
    'gcp',
    'settings',
  ];
  for (const mod of coreModules) {
    assert.equal(typesSrc.includes(`'${mod}'`), true, `Missing '${mod}' in src/types.ts`);
    assert.equal(appSrc.includes(`activeTab === '${mod}'`), true, `Missing '${mod}' render branch in src/App.tsx`);
    assert.equal(navSrc.includes(`id: '${mod}'`), true, `Missing '${mod}' nav item in src/components/layout/Navbar.tsx`);
  }
});

// 15. SSR render smoke test of OpenCarePage and all 8 sections without any API key or localStorage
test('OpenCarePage and all 8 sections render cleanly without API key or localStorage', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { OpenCarePage, OpenCareErrorBoundary } = await import('../src/modules/opencare');
  const { NetworkOverview } = await import('../src/modules/opencare/components/NetworkOverview');
  const { AgentExplorer } = await import('../src/modules/opencare/components/AgentExplorer');
  const { OpenWebDiscovery } = await import('../src/modules/opencare/components/OpenWebDiscovery');
  const { CareCoordination } = await import('../src/modules/opencare/components/CareCoordination');
  const { TrustAndConsent } = await import('../src/modules/opencare/components/TrustAndConsent');
  const { ModelSettings } = await import('../src/modules/opencare/components/ModelSettings');
  const { MarketSolution } = await import('../src/modules/opencare/components/MarketSolution');
  const { ImpactDashboard } = await import('../src/modules/opencare/components/ImpactDashboard');

  const emptyState = createEmptyRuntimeState();
  const noop = () => {};

  const fullHtml = renderToStaticMarkup(
    React.createElement(
      OpenCareErrorBoundary,
      { onReturnHome: noop },
      React.createElement(OpenCarePage, { onReturnHome: noop })
    )
  );
  assert.equal(fullHtml.includes('OpenCare Network Command Center'), true);
  assert.equal(fullHtml.includes('Dr. T Home'), true);
  for (const label of [
    'Network Overview',
    'Agent Explorer',
    'Open Web Discovery',
    'Care Coordination',
    'Trust &amp; Consent',
    'Model Settings',
    'Market Solution',
    'Impact Dashboard',
  ]) {
    assert.equal(fullHtml.includes(label), true, `Missing sub-tab label: ${label}`);
  }

  const sectionHtmls: Array<[string, string]> = [
    ['NetworkOverview', renderToStaticMarkup(React.createElement(NetworkOverview, { runtimeState: emptyState, onNavigate: noop }))],
    ['AgentExplorer', renderToStaticMarkup(React.createElement(AgentExplorer))],
    ['OpenWebDiscovery', renderToStaticMarkup(React.createElement(OpenWebDiscovery, { lastPartner: null, onPartnerValidated: noop, onRequestConsentForPartner: noop }))],
    ['CareCoordination', renderToStaticMarkup(React.createElement(CareCoordination, { runtimeState: emptyState, onStateChange: noop }))],
    ['TrustAndConsent', renderToStaticMarkup(React.createElement(TrustAndConsent, { runtimeState: emptyState, pendingOrigin: null, pendingBrand: null, onStateChange: noop, onClearPending: noop }))],
    ['ModelSettings', renderToStaticMarkup(React.createElement(ModelSettings))],
    ['MarketSolution', renderToStaticMarkup(React.createElement(MarketSolution))],
    ['ImpactDashboard', renderToStaticMarkup(React.createElement(ImpactDashboard, { runtimeState: emptyState, onResetLocalState: noop }))],
  ];

  for (const [name, html] of sectionHtmls) {
    assert.equal(html.length > 200, true, `${name} rendered unexpectedly small output (${html.length} chars)`);
  }
});

// 16. OpenCareErrorBoundary fallback & recovery test
test('OpenCareErrorBoundary catches render errors and exposes retry and home recovery controls', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { OpenCareErrorBoundary } = await import('../src/modules/opencare');

  const derived = OpenCareErrorBoundary.getDerivedStateFromError(new Error('Simulated render crash'));
  assert.equal(derived.hasError, true);
  assert.equal(derived.errorMessage, 'Simulated render crash');

  const boundary = new OpenCareErrorBoundary({
    children: React.createElement('div', null, 'healthy'),
    onReturnHome: () => {},
  });
  (boundary as any).state = derived;
  const fallbackHtml = renderToStaticMarkup(boundary.render() as React.ReactElement);
  assert.equal(fallbackHtml.includes('OpenCare Network encountered a display error'), true);
  assert.equal(fallbackHtml.includes('Retry OpenCare'), true);
  assert.equal(fallbackHtml.includes('Return to Dr. T Home'), true);
  assert.equal(fallbackHtml.includes('Simulated render crash'), true);
});

Promise.all(pending)
  .then(() => {
    console.log(`\nOpenCare test suite passed: ${passed}/${passed} checks.`);
  })
  .catch((err) => {
    console.error('FAIL', err);
    process.exit(1);
  });
