import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { BOOK_SECTIONS, LEARNING_PATH_LEVELS } from '../src/components/civilization/data/curriculum';
import { ACADEMY_LESSONS, getLessonById } from '../src/components/civilization/data/lessons';
import { KNOWLEDGE_MAPS } from '../src/components/civilization/data/knowledgeMaps';
import { REQUIRED_PUBLISHERS, RESEARCH_SOURCES } from '../src/components/civilization/data/researchLibrary';
import { EXPERIMENTS, FLASHCARDS } from '../src/components/civilization/data/quizzesAndExperiments';
import {
  GUEST_DRAFTS_STORAGE_KEY,
  GUEST_PROGRESS_STORAGE_KEY,
  buildLocalGroundedTutorReply,
  buildSrtContent,
  buildVttContent,
  extractAuthorizedYouTubeId,
  getDraftsStorageKey,
  getProgressStorageKey,
  isSafeExternalUrl,
} from '../src/components/civilization/services/civilizationService';
import { CivilizationAcademyModule } from '../src/components/civilization/CivilizationAcademyModule';
import { CivilizationErrorBoundary } from '../src/components/civilization/CivilizationErrorBoundary';
import { AcademyHome } from '../src/components/civilization/components/AcademyHome';
import { BookExplorer } from '../src/components/civilization/components/BookExplorer';
import { VideoAcademy } from '../src/components/civilization/components/VideoAcademy';
import { KnowledgeMapsView } from '../src/components/civilization/components/KnowledgeMapsView';
import { ResearchLibraryView } from '../src/components/civilization/components/ResearchLibraryView';
import { AiTutorView } from '../src/components/civilization/components/AiTutorView';
import { ExperimentsView } from '../src/components/civilization/components/ExperimentsView';
import { QuizzesView } from '../src/components/civilization/components/QuizzesView';
import { ProgressView } from '../src/components/civilization/components/ProgressView';
import { CreatorStudioView } from '../src/components/civilization/components/CreatorStudioView';
import { createEmptyProgress } from '../src/components/civilization/services/civilizationService';
import { checkRateLimit, RateLimitError } from '../src/server/populationHealthAuth';

const root = process.cwd();
let passed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

test('Google Cloud deployment configuration is scoped to Dr. T development and manual OIDC', () => {
  const firebaseConfig = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
  assert.deepEqual(firebaseConfig.firestore, [{
    database: 'ai-studio-drt-2e1619d9-9932-4538-9b6c-26b489ebfec2',
    rules: 'firestore.rules',
  }]);

  const deployWorkflow = fs.readFileSync(
    path.join(root, '.github/workflows/drt-google-cloud-oidc-deploy.yml'),
    'utf8'
  );
  assert.ok(deployWorkflow.includes('workflow_dispatch:'), 'Cloud deploy must be manual only');
  assert.ok(deployWorkflow.includes('confirm_deployment == true'), 'Cloud deploy must require explicit confirmation');
  assert.ok(deployWorkflow.includes('vars.GCP_WIF_PROVIDER'), 'Cloud deploy must use GitHub OIDC provider');
  assert.ok(deployWorkflow.includes('vars.GCP_WIF_SERVICE_ACCOUNT'), 'Cloud deploy must use dedicated service account');
  assert.ok(deployWorkflow.includes('ais-dev-4s4jvpipr3mh3mz6x2hpfp'), 'Only the known dev Cloud Run service is allowed');
  assert.ok(!deployWorkflow.includes('ais-pre-4s4jvpipr3mh3mz6x2hpfp'), 'Preview service must not be a deployment target');
});

test('Existing Dr. T NavTabs remain intact and civilization is wired across host files', () => {
  const typesSrc = fs.readFileSync(path.join(root, 'src/types.ts'), 'utf8');
  for (const tab of ['drt', 'opencare', 'civilization', 'aisafetylab', 'morphotwin', 'carebridge', 'healthalert', 'gcp', 'settings']) {
    assert.equal(typesSrc.includes(`'${tab}'`), true, `Missing NavTab: ${tab}`);
  }

  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  assert.equal(appSrc.includes('CivilizationAcademyModule'), true);
  assert.equal(appSrc.includes('CivilizationErrorBoundary'), true);
  assert.equal(appSrc.includes("activeTab === 'civilization'"), true);
  for (const alias of ['civilization', 'civilization-academy', 'civ-academy', 'the-book']) {
    assert.equal(appSrc.includes(`'${alias}'`), true, `Missing deep-link alias: ${alias}`);
  }

  const navSrc = fs.readFileSync(path.join(root, 'src/components/layout/Navbar.tsx'), 'utf8');
  const drtIdx = navSrc.indexOf("id: 'drt'");
  const ocIdx = navSrc.indexOf("id: 'opencare'");
  const civIdx = navSrc.indexOf("id: 'civilization'");
  const pianistIdx = navSrc.indexOf("id: 'pianist'");
  assert.ok(drtIdx >= 0 && ocIdx > drtIdx && civIdx > ocIdx && civIdx < pianistIdx, 'Expected drt -> opencare -> civilization -> pianist order');

  const mobileStart = navSrc.indexOf('id="drt-header-actions-menu"');
  const mobileEnd = navSrc.indexOf('aria-label="Dr. T Primary Navigation"');
  assert.equal(navSrc.slice(mobileStart, mobileEnd).includes("setActiveTab('civilization')"), true);

  const cmdSrc = fs.readFileSync(path.join(root, 'src/components/layout/CommandPalette.tsx'), 'utf8');
  assert.equal(cmdSrc.includes("setActiveTab('civilization')"), true);
});

test('All 8 learning paths and 23 bilingual book sections (01..23) are complete and uniquely assigned', () => {
  assert.equal(LEARNING_PATH_LEVELS.length, 8);
  assert.equal(BOOK_SECTIONS.length, 23);
  const covered = LEARNING_PATH_LEVELS.flatMap((l) => l.sectionIds).sort((a, b) => a - b);
  assert.deepEqual(covered, Array.from({ length: 23 }, (_, i) => i + 1));

  for (const sec of BOOK_SECTIONS) {
    assert.ok(sec.title.en.trim() && sec.title.vi.trim());
    assert.ok(sec.overview.en.trim() && sec.overview.vi.trim());
    assert.ok(sec.keyTerms.length >= 2);
    assert.ok(getLessonById(sec.lessonId), `Missing lesson for section ${sec.code}`);
  }
});

test('3 complete pilot lessons + 20 production briefs with ZERO fabricated YouTube IDs', () => {
  assert.equal(ACADEMY_LESSONS.length, 23);
  const pilots = ACADEMY_LESSONS.filter((l) => l.isPilot);
  const briefs = ACADEMY_LESSONS.filter((l) => !l.isPilot);
  assert.equal(pilots.length, 3);
  assert.equal(briefs.length, 20);

  for (const lesson of ACADEMY_LESSONS) {
    assert.equal(lesson.video16x9Url, null, `Unpublished lesson ${lesson.id} must not fabricate video16x9Url`);
    assert.equal(lesson.video9x16Url, null, `Unpublished lesson ${lesson.id} must not fabricate video9x16Url`);
    assert.notEqual(lesson.productionStatus, 'published', `Unpublished lesson ${lesson.id} cannot claim published`);
    assert.ok(lesson.productionBrief.objective.en.trim());
    assert.ok(lesson.quiz.length >= 1);
  }
});

test('All 8 knowledge maps reference valid nodes, sections, lessons, and edges', () => {
  assert.equal(KNOWLEDGE_MAPS.length, 8);
  for (const map of KNOWLEDGE_MAPS) {
    const nodeIds = new Set(map.nodes.map((n) => n.id));
    for (const node of map.nodes) {
      assert.ok(node.sectionId >= 1 && node.sectionId <= 23);
      assert.ok(getLessonById(node.lessonId), `Invalid lessonId ${node.lessonId} in map ${map.id}`);
    }
    for (const edge of map.edges) {
      assert.ok(nodeIds.has(edge.from) && nodeIds.has(edge.to), `Dangling edge in map ${map.id}`);
    }
  }
});

test('All 14 required publishers appear in Research Library with safe HTTPS URLs', () => {
  assert.equal(REQUIRED_PUBLISHERS.length, 14);
  const foundPublishers = new Set(RESEARCH_SOURCES.map((s) => s.publisher));
  for (const pub of REQUIRED_PUBLISHERS) {
    assert.equal(foundPublishers.has(pub), true, `Missing required publisher: ${pub}`);
  }
  for (const src of RESEARCH_SOURCES) {
    assert.equal(isSafeExternalUrl(src.url), true, `Unsafe URL on ${src.id}: ${src.url}`);
    assert.ok(src.url.startsWith('https://'), `Source URL should use https: ${src.url}`);
  }
});

test('URL sanitizer, YouTube extractor, and SRT/VTT subtitle exporters work safely', () => {
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,hi'), false);
  assert.equal(isSafeExternalUrl('https://openstax.org/'), true);
  assert.equal(extractAuthorizedYouTubeId('javascript:alert(1)'), null);
  assert.equal(extractAuthorizedYouTubeId('https://youtu.be/jQOC2qYPIvY'), 'jQOC2qYPIvY');

  const pilot = ACADEMY_LESSONS[0];
  const srt = buildSrtContent(pilot.subtitles, 'en');
  const vtt = buildVttContent(pilot.subtitles, 'vi');
  assert.ok(srt.includes('00:00:00,000 -->'));
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.ok(vtt.includes('00:00:00.000 -->'));
});

test('Civilization AI tutor API is rate-limited per client IP', () => {
  const serverSrc = fs.readFileSync(path.join(root, 'server.impl.ts'), 'utf8');
  const routeStart = serverSrc.indexOf("app.post('/api/civilization/tutor'");
  const routeEnd = serverSrc.indexOf("// REAL PRODUCTION x402", routeStart);
  const route = serverSrc.slice(routeStart, routeEnd);
  assert.ok(route.includes('checkRateLimit(`civ-tutor:${getClientIpKey(req)}`, 20, 60_000)'), 'Tutor route must cap requests at 20 per minute per client IP');
  assert.ok(route.includes("checkRateLimit('civ-tutor:instance-budget', 120, 60_000)"), 'Tutor route must cap aggregate per-instance requests at 120 per minute');
});

test('Rate limiter enforces the configured sliding-window threshold', () => {
  const bucket = 'civilization-academy-regression-test';
  for (let i = 0; i < 20; i += 1) {
    checkRateLimit(bucket, 20, 60_000);
  }
  assert.throws(
    () => checkRateLimit(bucket, 20, 60_000),
    (err: unknown) => err instanceof RateLimitError && err.statusCode === 429
  );
});

test('Tutor aggregate budget rejects the 121st request per process window', () => {
  const bucket = 'civilization-academy-instance-budget-regression-test';
  for (let i = 0; i < 120; i += 1) {
    checkRateLimit(bucket, 120, 60_000);
  }
  assert.throws(
    () => checkRateLimit(bucket, 120, 60_000),
    (err: unknown) => err instanceof RateLimitError && err.statusCode === 429
  );
});
test('HTTP error boundary returns a retryable 429 response without caching', () => {
  const serverSrc = fs.readFileSync(path.join(root, 'server.impl.ts'), 'utf8');
  const boundaryStart = serverSrc.indexOf('// Safe error boundary');
  const boundary = serverSrc.slice(boundaryStart);
  assert.ok(boundary.includes("if (status === 429)"));
  assert.ok(boundary.includes("res.setHeader('Retry-After', '60')"));
  assert.ok(boundary.includes("res.setHeader('Cache-Control', 'no-store')"));
  assert.ok(boundary.includes("res.status(429).json({ error: 'Rate limit exceeded. Please retry after 60 seconds.' })"));
});

test('AI tutor local grounded fallback cites only verified IDs and discloses uncertainty', () => {
  const validSourceIds = new Set(RESEARCH_SOURCES.map((s) => s.id));
  const reply = buildLocalGroundedTutorReply({
    question: 'Why must muddy water be disinfected after sand filtration?',
    lang: 'en',
    mode: 'step_by_step',
    sectionId: 1,
  });
  assert.equal(reply.provider, 'grounded_local');
  assert.ok((reply.uncertaintyNote || '').length > 20);
  assert.ok((reply.groundedSourceIds || []).length >= 1);
  for (const id of reply.groundedSourceIds || []) {
    assert.equal(validSourceIds.has(id), true, `Fabricated source ID: ${id}`);
  }
});

test('Guest and authenticated storage keys are strictly isolated', () => {
  assert.equal(getProgressStorageKey(null), GUEST_PROGRESS_STORAGE_KEY);
  assert.notEqual(getProgressStorageKey('uid_123'), GUEST_PROGRESS_STORAGE_KEY);
  assert.equal(getDraftsStorageKey(null), GUEST_DRAFTS_STORAGE_KEY);
  assert.notEqual(getDraftsStorageKey('uid_123'), GUEST_DRAFTS_STORAGE_KEY);
});

test('firestore.rules and firebase-blueprint.json isolate all 9 civilization_* collections', () => {
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8'));
  const expected = [
    'civilization_sections',
    'civilization_lessons',
    'civilization_translations',
    'civilization_sources',
    'civilization_videos',
    'civilization_knowledge_links',
    'civilization_quizzes',
    'civilization_progress',
    'civilization_experiments',
  ];
  const bpCollections = new Set(Object.values(blueprint.entities).map((e: any) => e.collection));
  for (const col of expected) {
    assert.equal(rules.includes(`match /${col}/`), true, `Missing rule for ${col}`);
    assert.equal(bpCollections.has(col), true, `Missing blueprint entry for ${col}`);
  }
  assert.equal(rules.includes('request.resource.data.userId == request.auth.uid'), true);
});

test('All bespoke illustrations exist under public/assets/civilization/', () => {
  for (const f of ['hero-atlas.jpg', 'lesson-start-again.jpg', 'lesson-human-body.jpg', 'lesson-secret-plants.jpg']) {
    const full = path.join(root, 'public/assets/civilization', f);
    assert.equal(fs.existsSync(full), true, `Missing image asset: ${f}`);
  }
});

test('SSR smoke test renders CivilizationAcademyModule, ErrorBoundary, and all 12 views without API keys', () => {
  const progress = createEmptyProgress(null);
  const noop = () => {};
  const views = [
    React.createElement(CivilizationErrorBoundary, { children: React.createElement(CivilizationAcademyModule, { onReturnHome: noop }) }),
    React.createElement(AcademyHome, { lang: 'en', progress, onNavigate: noop, onOpenLesson: noop, onOpenSection: noop }),
    React.createElement(BookExplorer, { mode: 'book', lang: 'en', selectedSectionId: 1, bookmarkedSectionIds: [], onSelectSection: noop, onToggleBookmark: noop, onOpenLesson: noop, onNavigate: noop }),
    React.createElement(BookExplorer, { mode: 'paths', lang: 'vi', selectedSectionId: 1, bookmarkedSectionIds: [], onSelectSection: noop, onToggleBookmark: noop, onOpenLesson: noop, onNavigate: noop }),
    React.createElement(VideoAcademy, { lang: 'en', selectedLessonId: 'lesson-01-start-again', progress, onSelectLesson: noop, onToggleComplete: noop, onRecordQuizScore: noop, onOpenLibrary: noop }),
    React.createElement(KnowledgeMapsView, { lang: 'vi', onOpenSection: noop, onOpenLesson: noop }),
    React.createElement(ResearchLibraryView, { lang: 'en', onOpenSection: noop }),
    React.createElement(AiTutorView, { lang: 'en', selectedSectionId: 1, onOpenLesson: noop }),
    React.createElement(ExperimentsView, { lang: 'en', completedExperimentIds: [], onCompleteExperiment: noop }),
    React.createElement(QuizzesView, { lang: 'vi', progress, onRecordQuizScore: noop }),
    React.createElement(ProgressView, { lang: 'en', userEmail: null, isAuthenticated: false, storageSource: 'guest_local', progress, onSignIn: noop, onSignOut: noop, onResetProgress: noop, onOpenSection: noop }),
    React.createElement(CreatorStudioView, { lang: 'en', userId: null, drafts: [], storageSource: 'guest_local', onSaveDraft: async () => {}, onDeleteDraft: async () => {} }),
  ];

  for (const el of views) {
    const html = renderToStaticMarkup(el);
    assert.ok(html.length > 200, 'Rendered HTML unexpectedly short');
  }

  assert.equal(FLASHCARDS.length, 10);
  assert.equal(EXPERIMENTS.length, 4);
});

test('Cloud Run deployment remains opt-in behind an explicit billing acknowledgement', () => {
  const workflow = fs.readFileSync(
    path.join(root, '.github/workflows/drt-google-cloud-oidc-deploy.yml'),
    'utf8'
  );
  assert.match(workflow, /deploy_cloud_run_dev:[\s\S]*?default: false/);
  assert.match(workflow, /acknowledge_cloud_run_billing:[\s\S]*?default: false/);
  assert.match(
    workflow,
    /cloud-run-development:[\s\S]*?if: inputs\.confirm_deployment == true && inputs\.deploy_cloud_run_dev == true && inputs\.acknowledge_cloud_run_billing == true/
  );
  assert.match(workflow, /Cloud Run deployment may incur charges/);
});

console.log(`\nCivilization Academy tests completed: ${passed} passed.`);
