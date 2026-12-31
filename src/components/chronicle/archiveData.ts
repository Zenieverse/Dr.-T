// ============================================================================
// ZENIEVERSE — 2026: THE HUMAN × AI CHRONICLE
// Verified repository-grounded archive dataset & live statistical derivations.
// Strictly excludes fabricated metrics, awards, deployments, and private data.
// ============================================================================

import type {
  ChronicleCategory,
  ChronicleChapter,
  ChronicleDerivedStats,
  ChronicleProject,
  ChronicleQuarter,
  ChronicleStatus,
  CuratedLesson,
  VisionHorizon,
} from './types';

export const ARCHIVE_META = {
  title: 'ZENIEVERSE — 2026',
  fullTitle: 'ZENIEVERSE — 2026: THE HUMAN × AI CHRONICLE',
  subtitle: 'The Human × AI Chronicle',
  eyebrow: 'Personal Archive · DEV New Year Challenge',
  cinematicHeadline: 'One year. Many worlds. One builder.',
  cinematicDeck:
    'An interactive museum archive documenting ten builds across healthcare AI, spatial computing, creative instruments, enterprise continuity, and open agentic networks—recorded directly from verified repository artifacts.',
  repositoryUrl: 'https://github.com/Zenieverse/Dr.-T',
  evidencePolicy:
    'Every status, date, commit SHA, and deliverable listed here maps to repository documentation or verified public links. Incomplete live validations and draft holds are labeled openly rather than inflated.',
} as const;

export const CHRONICLE_CATEGORIES: ChronicleCategory[] = [
  'Healthcare AI',
  'Creative AI',
  'XR',
  'Biotech',
  'Enterprise AI',
  'Agentic Systems',
  'Community Impact',
];

export const CHRONICLE_STATUSES: ChronicleStatus[] = [
  'shipped',
  'submitted',
  'tested',
  'prototype',
  'in progress',
];

export const STATUS_LABELS: Record<ChronicleStatus, string> = {
  shipped: 'Shipped',
  submitted: 'Submitted',
  tested: 'Tested',
  prototype: 'Prototype',
  'in progress': 'In Progress',
};

export const ARCHIVE_PROJECTS: ChronicleProject[] = [
  {
    id: 'dr-t-platform',
    accessionNumber: 'ACC. 2026.01',
    title: 'Dr. T',
    subtitle: 'Healthcare and multi-agent AI platform',
    summary:
      'The unifying clinical informatics, multilingual health companion, population-health analytics, and multi-agent workspace that hosts the majority of Zenieverse’s 2026 experiments.',
    curatorialNote:
      'Dr. T began as a single multilingual care interface and steadily matured into an umbrella architecture—separating strict production runtime guards, fail-closed static degradation, and Firestore isolation from rapid sandbox experimentation.',
    primaryCategory: 'Healthcare AI',
    categories: ['Healthcare AI', 'Agentic Systems', 'Community Impact'],
    status: 'shipped',
    statusNote:
      'Active platform repository with verified dev/preview workspace; production Cloud Run scaling and dedicated non-dev Firestore binding remain explicitly gated.',
    quarter: 'Foundation',
    displayDate: '2026 (Ongoing)',
    sortDate: '2026-01-15',
    image: './assets/chronicle/drt-platform.jpg',
    imageAlt:
      'Architectural dark midnight studio study representing the Dr. T multi-agent healthcare platform with luminous warm gold connection lines',
    plateCaption: 'Plate I — Umbrella platform hosting multilingual clinical and agentic modules',
    role: 'Solo architect & builder',
    stack: ['React 18', 'TypeScript', 'Express 5', 'Firebase Firestore', 'Google GenAI SDK'],
    evidencePaths: [
      'README.md',
      'server.impl.ts',
      'src/App.tsx',
      'docs/FUTURE_HEALTH_CHALLENGE_SUBMISSION.md',
      'docs/POPULATION_HEALTH_ARCHITECTURE.md',
    ],
    milestones: [
      {
        date: '2026',
        title: 'Multi-module umbrella architecture established',
        detail: 'Integrated clinical informatics, population health, OpenCare, Civilization Academy, and creative labs under one TypeScript shell.',
        verified: true,
      },
      {
        date: 'Dec 2026',
        title: 'Fail-closed startup guard implemented',
        detail: 'Added startup classification in server.impl.ts so unverified non-dev Cloud Run hosts return HTTP 503 for /api/* rather than exposing degraded routes.',
        verified: true,
      },
      {
        date: 'Dec 2026',
        title: 'Firestore metadata token caching hardened',
        detail: 'Added TTL-aware GCE metadata token caching, retry, and 401 refresh inside populationHealthFirestoreStore.ts.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'GitHub Repository',
        url: 'https://github.com/Zenieverse/Dr.-T',
        kind: 'repo',
      },
    ],
    challengeContext: 'Future Health Challenge 2026 & Umbrella Host Platform',
    limitationDisclosure:
      'Production deployment requires dedicated non-dev Firestore configuration and verified multi-instance Cloud Run scaling before live clinical or public API use. Not a medical device or clinical diagnostic system.',
    inAppTab: 'drt',
    featured: true,
  },
  {
    id: 'biosafe-bioprinting',
    accessionNumber: 'ACC. 2026.02',
    title: 'BioSafe — 3D/4D Bioprinting Concept',
    subtitle: 'Non-clinical research workspace (repo module: MorphoTwin OS)',
    summary:
      'A structured research decision-support concept for 3D/4D bioprinting workflows spanning rheology modeling, perfusion twinning, quality-control lot tracking, and grant readiness.',
    curatorialNote:
      'Rather than framing bioprinting as hype, this workspace models the disciplined bookkeeping labs actually require: parameter lineage, lot-release checklists, and realistic 42-day to 24-week milestones.',
    primaryCategory: 'Biotech',
    categories: ['Biotech', 'Healthcare AI'],
    status: 'prototype',
    statusNote:
      'Implemented in the repository as MorphoTwin OS, strictly scoped as a non-clinical research concept workspace.',
    quarter: 'Q2',
    displayDate: '2026',
    sortDate: '2026-06-15',
    image: './assets/chronicle/biosafe-vessel.jpg',
    imageAlt:
      'Dark museum macro photograph of a translucent amber and glass 4D bioprinting laboratory vessel bathed in warm gold side lighting',
    plateCaption: 'Plate II — Research concept workspace represented in code as MorphoTwin OS',
    role: 'Concept author & frontend engineer',
    stack: ['React 18', 'TypeScript', 'Tailwind CSS', 'Client Simulation State'],
    evidencePaths: [
      'src/components/morphotwin/MorphoTwinApp.tsx',
    ],
    milestones: [
      {
        date: '2026',
        title: 'Rheology & 4D copilot interface built',
        detail: 'Structured workspace panels for bio-ink behavior exploration, perfusion twin monitoring, and lot-release QC records.',
        verified: true,
      },
      {
        date: '2026',
        title: '42-day / 24-week research roadmap tracker added',
        detail: 'Integrated outreach/grant organization alongside non-clinical safety disclaimers.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'Source Repository (MorphoTwin module)',
        url: 'https://github.com/Zenieverse/Dr.-T/tree/main/src/components/morphotwin',
        kind: 'repo',
      },
    ],
    limitationDisclosure:
      'Explicit naming disclosure: the BioSafe concept is implemented inside the Dr. T repository under the module name MorphoTwin OS. It is a non-clinical research prototype—not medical advice, laboratory validation, or regulatory approval.',
    inAppTab: 'morphotwin',
  },
  {
    id: 'pianist-touch-grass',
    accessionNumber: 'ACC. 2026.03',
    title: 'PIANIST — Touch Grass',
    subtitle: 'Adaptive outdoor music & Living Sound Garden WebXR companion',
    summary:
      'An experiment bringing mindful music practice outdoors and into spatial computing—pairing an adaptive piano repository with the Three.js Living Sound Garden VR concept.',
    curatorialNote:
      'Technology should occasionally point the builder back toward open air and attentive listening. PIANIST explores how gentle feedback loops and botanical spatial audio can feel calm rather than competitive.',
    primaryCategory: 'Creative AI',
    categories: ['Creative AI', 'XR', 'Community Impact'],
    status: 'prototype',
    statusNote:
      'Dedicated public repository exists; Living Sound Garden VR draft is marked BLOCKED pending public unauthenticated Quest URL, physical headset QA, and demo video.',
    quarter: 'Q3',
    displayDate: '2026',
    sortDate: '2026-08-20',
    image: './assets/chronicle/pianist-garden.jpg',
    imageAlt:
      'Atmospheric dark conservatory blending minimalist grand piano keys with warm golden botanical light shafts',
    plateCaption: 'Plate III — Adaptive outdoor piano paired with a standalone WebXR sound garden bundle',
    role: 'Creator & creative technologist',
    stack: ['Three.js', 'WebXR', 'Web Audio HRTF', 'React 18', 'Vite'],
    evidencePaths: [
      'docs/PIANIST_LIVING_SOUND_GARDEN_DEVPOST_FINAL.md',
      'sound-garden.html',
      'vite.soundgarden.config.ts',
      'src/components/pianist/',
    ],
    milestones: [
      {
        date: '2026',
        title: 'Dedicated repository published',
        detail: 'Standalone PIANIST — Touch Grass repository established on GitHub.',
        verified: true,
      },
      {
        date: '2026',
        title: 'Isolated static WebXR build created',
        detail: 'Configured vite.soundgarden.config.ts with fail-closed public_judging validation and zero Firebase SDK leakage.',
        verified: true,
      },
      {
        date: '2026',
        title: 'Honest Devpost release gate logged',
        detail: 'Submission draft intentionally kept at NOT READY TO SUBMIT until physical Quest verification and public video capture complete.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'PIANIST — Touch Grass Repo',
        url: 'https://github.com/Zenieverse/pianist-touch-grass',
        kind: 'repo',
      },
      {
        label: 'Living Sound Garden Config',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/vite.soundgarden.config.ts',
        kind: 'doc',
      },
    ],
    limitationDisclosure:
      'Living Sound Garden VR is explicitly documented as NOT READY TO SUBMIT — BLOCKED pending a public unauthenticated Meta Quest URL, physical headset test session, and recorded walkthrough video.',
    inAppTab: 'pianist',
    featured: true,
  },
  {
    id: 'carecue-g2',
    accessionNumber: 'ACC. 2026.04',
    title: 'CareCue G2',
    subtitle: 'Smart-glasses care companion for Even Realities G2',
    summary:
      'A wearable care-prompting companion pairing Even Realities G2 smart glasses with a Telegram Bot API messaging workflow for quiet, glanceable reminders.',
    curatorialNote:
      'When interfaces move to eyewear, excess disappears by necessity. CareCue G2 explored how minimal text cues and asynchronous messaging can support daily continuity without demanding phone-screen attention.',
    primaryCategory: 'XR',
    categories: ['XR', 'Healthcare AI', 'Community Impact'],
    status: 'submitted',
    statusNote:
      'Built for DoraHacks Even Realities Hackathon 2026 (build window Nov 23–29, 2026); PR #10 merged at commit 1ebba621.',
    quarter: 'Q4',
    displayDate: 'Nov 23–29, 2026',
    sortDate: '2026-11-29',
    image: './assets/chronicle/wearable-carecue.jpg',
    imageAlt:
      'Minimalist dark museum photograph of slender optical smart glasses resting on dark slate with a delicate warm gold reflection',
    plateCaption: 'Plate IV — Glanceable wearable interface built with Even Hub SDK and Telegram Bot API',
    role: 'Solo developer',
    stack: ['Even Hub SDK', 'TypeScript', 'Telegram Bot API', 'Node.js'],
    evidencePaths: ['even-g2-carecue/README.md'],
    milestones: [
      {
        date: 'Nov 23–29, 2026',
        title: 'Hackathon build sprint completed',
        detail: 'Built standalone care-companion package integrating @evenrealities/even_hub_sdk and Telegram messaging.',
        verified: true,
      },
      {
        date: 'Nov 2026',
        title: 'PR #10 merged',
        detail: 'Repository records PR #10 merge at commit 1ebba621 with dedicated test suite (npm run test:carecue).',
        verified: true,
      },
    ],
    links: [
      {
        label: 'CareCue G2 README',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/even-g2-carecue/README.md',
        kind: 'doc',
      },
    ],
    challengeContext: 'DoraHacks Even Realities Hackathon 2026',
    commitRef: '1ebba621',
    limitationDisclosure:
      'Hackathon submission scope; not a certified medical alert device or replacement for clinical monitoring.',
    inAppTab: 'carecue-g2',
  },
  {
    id: 'microbiz-payflow-debtfree',
    accessionNumber: 'ACC. 2026.05',
    title: 'MicroBiz PayFlow + DebtFree',
    subtitle: 'Cash-flow health & dignity-first community debt relief',
    summary:
      'Dual-track financial utility combining decimal-safe PayPal payment flows for micro-businesses with a respectful, judgment-free DebtFree planning guide.',
    curatorialNote:
      'Enterprise software frequently treats small operators as scaled-down corporations. PayFlow + DebtFree focused instead on arithmetic honesty—decimal-safe currency math and plain-language recovery steps.',
    primaryCategory: 'Enterprise AI',
    categories: ['Enterprise AI', 'Community Impact'],
    status: 'tested',
    statusNote:
      'PayPal AI Hackathon 2026 dossier committed on main (388810ab3aad3d70c4ff6b06ebb474845819cf2a); automated test scripts recorded in package.json.',
    quarter: 'Q4',
    displayDate: 'Q4 2026',
    sortDate: '2026-12-05',
    plateVariant: 'microbiz',
    plateCaption: 'Archival Plate V — Decimal-safe cash-flow ledger and community debt-relief geometry',
    role: 'Solo product builder',
    stack: ['React 18', 'TypeScript', 'PayPal Flow Architecture', 'Automated TS Tests'],
    evidencePaths: [
      'docs/PAYPAL_AI_HACKATHON_SUBMISSION.md',
      'docs/PAYPAL_AI_HACKATHON_DEMO.md',
      'src/components/microbiz/',
    ],
    milestones: [
      {
        date: '2026',
        title: 'Decimal-safe PayFlow module implemented',
        detail: 'Built cash-flow tracking and PayPal payment flow logic covered by test:payflow.',
        verified: true,
      },
      {
        date: '2026',
        title: 'DebtFree dignity-first companion tested',
        detail: 'Added community debt-relief planning flows covered by test:debtfree and dossier documentation.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'Submission Dossier',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/docs/PAYPAL_AI_HACKATHON_SUBMISSION.md',
        kind: 'doc',
      },
    ],
    challengeContext: 'PayPal AI Hackathon 2026',
    commitRef: '388810ab3aad3d70c4ff6b06ebb474845819cf2a',
    limitationDisclosure:
      'Hackathon engineering dossier and test-verified module; not licensed financial advice or live production payment processing.',
    inAppTab: 'microbiz',
  },
  {
    id: 'afterlight',
    accessionNumber: 'ACC. 2026.06',
    title: 'Afterlight — Rebuild the Last Civilization',
    subtitle: '3D survival strategy world built for Horizon Worlds',
    summary:
      'A post-dawn 3D survival and community-rebuilding strategy game prepared for Meta Horizon Worlds with a companion in-browser vertical slice.',
    curatorialNote:
      'Afterlight shifts the builder’s lens from healthcare to myth and cooperation: what does a small group keep alive first when infrastructure goes quiet? Water, warmth, memory, and shared governance.',
    primaryCategory: 'XR',
    categories: ['XR', 'Creative AI'],
    status: 'prototype',
    statusNote:
      'Devpost draft gated pending Horizon Desktop Editor assembly, mobile QA, and public publish. Target deadline documented as Dec 18, 2026 (1:00 PM PT).',
    quarter: 'Q4',
    displayDate: 'Dec 18, 2026',
    sortDate: '2026-12-18',
    image: './assets/chronicle/afterlight-valley.jpg',
    imageAlt:
      'Golden hour twilight view of a quiet misty valley with subtle architectural ruins representing Afterlight',
    plateCaption: 'Plate VI — 3D survival strategy world anchored in horizon-worlds/afterlight/',
    role: 'World designer & engineer',
    stack: ['TypeScript', 'Horizon Worlds', 'Three.js Companion', 'React 18'],
    evidencePaths: [
      'docs/AFTERLIGHT_DEVPOST_SUBMISSION.md',
      'docs/AFTERLIGHT_FINAL_DELIVERY_REPORT.md',
      'horizon-worlds/afterlight/',
    ],
    milestones: [
      {
        date: 'Dec 2026',
        title: 'Game architecture and automated checks recorded',
        detail: 'Built core simulation, UI wrapper, and Horizon Worlds handoff scripts (test:afterlight and test:afterlight:horizon).',
        verified: true,
      },
      {
        date: 'Dec 2026',
        title: 'Delivery report recorded remote main SHA',
        detail: 'Final delivery report documented remote origin/main SHA a519dc1179cba6d2052b6314401e357421a4fbdc.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'Afterlight Delivery Report',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/docs/AFTERLIGHT_FINAL_DELIVERY_REPORT.md',
        kind: 'doc',
      },
    ],
    challengeContext: 'Meta Horizon Worlds (Deadline: Dec 18, 2026)',
    commitRef: 'a519dc1179cba6d2052b6314401e357421a4fbdc',
    limitationDisclosure:
      'Submission draft intentionally remains gated until final Horizon Desktop Editor scene assembly, mobile device QA, and public world publishing are verified.',
    inAppTab: 'afterlight',
  },
  {
    id: 'carebridge-navigator-forge',
    accessionNumber: 'ACC. 2026.07',
    title: 'CareBridge Navigator Forge',
    subtitle: 'Non-diagnostic care-navigation continuity on Atlassian Forge',
    summary:
      'An enterprise healthcare continuity app integrating Jira Service Management, Jira, and Confluence to track handoffs and operational follow-ups without rendering clinical diagnoses.',
    curatorialNote:
      'A surprising number of care gaps are coordination failures rather than knowledge gaps. CareBridge applies ticketing discipline and documented handoffs strictly to non-diagnostic operational navigation.',
    primaryCategory: 'Enterprise AI',
    categories: ['Enterprise AI', 'Healthcare AI'],
    status: 'submitted',
    statusNote:
      'Owner-reported Devpost submission on Dec 21, 2026 (Codegeist 2026 deadline Dec 22, 2026); PR #79 merged 2026-12-21.',
    quarter: 'Q4',
    displayDate: 'Dec 21, 2026',
    sortDate: '2026-12-21',
    plateVariant: 'carebridge',
    plateCaption: 'Archival Plate VII — Non-diagnostic handoff lattice across JSM, Jira, and Confluence',
    role: 'Solo developer',
    stack: ['Atlassian Forge', 'Jira Service Management', 'Confluence', 'TypeScript'],
    evidencePaths: [
      'docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md',
      'docs/CAREBRIDGE_RELEASE_STATUS_2026-12-18.md',
    ],
    milestones: [
      {
        date: 'Dec 21, 2026',
        title: 'PR #79 merged & Forge dev runs recorded',
        detail: 'Repository records Forge app ID ffcf37e7-dc12-4199-9be4-363d7f477cda and dev deploy/install workflow runs 50803694764 and 50804104826.',
        verified: true,
      },
      {
        date: 'Dec 21, 2026',
        title: 'Codegeist 2026 submission reported',
        detail: 'Owner-reported submission completed one day ahead of the Dec 22, 2026 deadline.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'Codegeist Submission Doc',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/docs/CAREBRIDGE_CODEGEIST_SUBMISSION.md',
        kind: 'doc',
      },
    ],
    challengeContext: 'Atlassian Codegeist 2026',
    limitationDisclosure:
      'Owner-reported submission; live Jira runtime token verification remains pending a fresh authenticated runtime environment. Strictly non-diagnostic.',
    inAppTab: 'carebridge',
  },
  {
    id: 'clawops-command-center',
    accessionNumber: 'ACC. 2026.08',
    title: 'ClawOps Command Center',
    subtitle: 'Authenticated OpenClaw bridge with 4-state diagnostics',
    summary:
      'An operations console bridging Dr. T and OpenClaw with explicit four-state connection diagnostics, fail-closed auth routing, and a transparent configuration checklist.',
    curatorialNote:
      'When connecting autonomous agents to real gateways, silence is dangerous. ClawOps makes every failure mode visible—missing secrets, unreachable gateway, unauthorized token, or verified handshake.',
    primaryCategory: 'Agentic Systems',
    categories: ['Agentic Systems', 'Enterprise AI'],
    status: 'tested',
    statusNote:
      'PR #109 (hardening/clawops-final-build) merged to main; npm run test:clawops, lint, and build:dev documented. Live Gateway secrets unset.',
    quarter: 'Q4',
    displayDate: 'Dec 2026',
    sortDate: '2026-12-23',
    plateVariant: 'clawops',
    plateCaption: 'Archival Plate VIII — Four-state authenticated diagnostic bridge and router grid',
    role: 'Systems engineer',
    stack: ['Express 5', 'TypeScript', 'React 18', 'OpenClaw Bridge Protocol'],
    evidencePaths: [
      'docs/CLAWOPS_DEMO_AND_SUBMISSION.md',
      'docs/CLAWOPS_OPENCLAW_SETUP.md',
      'src/components/clawops/ClawOpsModule.tsx',
      'src/server/clawops/clawOpsRouter.ts',
    ],
    milestones: [
      {
        date: 'Dec 2026',
        title: 'Router & 4-state diagnostics hardened',
        detail: 'Merged PR #109 (hardening/clawops-final-build) separating config validation, auth checking, and live transport state.',
        verified: true,
      },
      {
        date: 'Dec 2026',
        title: 'Automated test harness recorded',
        detail: 'Documented passing unit and route checks under npm run test:clawops without mocking missing credentials as live.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'ClawOps Setup Guide',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/docs/CLAWOPS_OPENCLAW_SETUP.md',
        kind: 'doc',
      },
    ],
    limitationDisclosure:
      'Four live Gateway secrets remain unset in this workspace, so end-to-end live OpenClaw Gateway traffic is intentionally marked pending rather than claimed verified.',
    inAppTab: 'clawops',
  },
  {
    id: 'presage-vitalgarden-r2',
    accessionNumber: 'ACC. 2026.09',
    title: 'Presage VitalGarden R2',
    subtitle: 'Contactless breathing sanctuary with SmartSpectra SDK',
    summary:
      'A serene botanical wellbeing interface driven by contactless respiratory signals via @smartspectra/node-sdk v3.4.0, backed by a 12-stage diagnostics suite and Vulkan ICD resolution.',
    curatorialNote:
      'Round Two deepened hardware realism: resolving Linux Vulkan drivers, tightening diagnostics, and keeping the release dossier honestly on hold until a live-camera run is captured cleanly.',
    primaryCategory: 'Healthcare AI',
    categories: ['Healthcare AI', 'Community Impact'],
    status: 'prototype',
    statusNote:
      'Round Two draft v2.0.0-r2 marked HOLD (NO-GO) pending live-camera demonstration ahead of the Dec 27, 2026 challenge deadline.',
    quarter: 'Q4',
    displayDate: 'Dec 27, 2026',
    sortDate: '2026-12-27',
    plateVariant: 'vitalgarden',
    plateCaption: 'Archival Plate IX — Concentric botanical breathing rings and diagnostics study',
    role: 'Solo developer',
    stack: ['@smartspectra/node-sdk v3.4.0', 'Vulkan ICD Resolver', 'TypeScript', 'React 18'],
    evidencePaths: [
      'docs/VITALGARDEN_SUBMISSION.md',
      'docs/PRESAGE_VITALGARDEN_ROUND2.md',
      'docs/VITALGARDEN_ROUND_TWO_SUBMISSION_DRAFT.md',
      'src/components/vitalgarden/',
    ],
    milestones: [
      {
        date: 'Dec 2026',
        title: 'SmartSpectra v3.4.0 & Vulkan resolver integrated',
        detail: 'Built 12-stage diagnostics pipeline and graceful demo fallback keeping sensor status transparent.',
        verified: true,
      },
      {
        date: 'Dec 2026',
        title: 'Discipline hold applied pending live camera',
        detail: 'Draft v2.0.0-r2 labeled HOLD (NO-GO) until verified live-camera recording is attached.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'VitalGarden Round 2 Notes',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/docs/PRESAGE_VITALGARDEN_ROUND2.md',
        kind: 'doc',
      },
    ],
    challengeContext: 'DEV / Presage SmartSpectra Round Two (Dec 27, 2026)',
    limitationDisclosure:
      'Documented release status is HOLD (NO-GO) pending a verified live-camera demo. Strictly a wellbeing visualization prototype, not a medical monitoring device.',
    inAppTab: 'vitalgarden',
  },
  {
    id: 'opencare-network',
    accessionNumber: 'ACC. 2026.10',
    title: 'OpenCare Network',
    subtitle: 'Open agentic web discovery & consent-first care coordination',
    summary:
      'A multi-agent open web directory and synthetic partner portal built for the Cognizant Open Agentic Web Challenge, separating static public verification from live MCP transport.',
    curatorialNote:
      'OpenCare closed 2026 on a high note of verification clarity: both static GitHub Pages portals passed official Chrome Stage 1 acceptance, while future live-provider round-trips remain scoped clearly for January 2027.',
    primaryCategory: 'Agentic Systems',
    categories: ['Agentic Systems', 'Healthcare AI', 'Community Impact'],
    status: 'shipped',
    statusNote:
      'Static GitHub Pages sites verified live on Dec 29, 2026 passing official Chrome Stage 1 acceptance; PR #132 merged (c7d41998ca9a5c7dcc0420c1a4f4ca90b0a04d9f).',
    quarter: 'Q4',
    displayDate: 'Dec 29, 2026',
    sortDate: '2026-12-29',
    plateVariant: 'opencare',
    plateCaption: 'Archival Plate X — Federated open-web discovery constellation & consent boundaries',
    role: 'Architect & solo developer',
    stack: ['TypeScript', 'React 18', 'GitHub Pages', 'Open Agentic Web Specs'],
    evidencePaths: [
      'docs/opencare/README.md',
      'docs/opencare/TEST_REPORT.md',
      'docs/opencare/GITHUB_PAGES_DEPLOYMENT.md',
    ],
    milestones: [
      {
        date: 'Dec 29, 2026',
        title: 'PR #132 merged to main',
        detail: 'Merged commit c7d41998ca9a5c7dcc0420c1a4f4ca90b0a04d9f consolidating OpenCare static bundles and documentation.',
        verified: true,
      },
      {
        date: 'Dec 29, 2026',
        title: 'Chrome Stage 1 acceptance verified live',
        detail: 'Public GitHub Pages portals (opencare and synthetic opencare-partner) passed documented Stage 1 verification checks.',
        verified: true,
      },
    ],
    links: [
      {
        label: 'Live OpenCare Portal',
        url: 'https://zenieverse.github.io/Dr.-T/opencare/',
        kind: 'live',
      },
      {
        label: 'Synthetic Partner Demo',
        url: 'https://zenieverse.github.io/Dr.-T/opencare-partner/',
        kind: 'demo',
      },
      {
        label: 'OpenCare Test Report',
        url: 'https://github.com/Zenieverse/Dr.-T/blob/main/docs/opencare/TEST_REPORT.md',
        kind: 'doc',
      },
    ],
    challengeContext: 'Cognizant Open Agentic Web Challenge (Deadline: Jan 11, 2027)',
    commitRef: 'c7d41998ca9a5c7dcc0420c1a4f4ca90b0a04d9f',
    limitationDisclosure:
      'Live external provider round-trips and Cloud Run MCP transport are not yet claimed live. Partner portal runs purely on synthetic demo data.',
    inAppTab: 'opencare',
    featured: true,
  },
];

export const CHRONICLE_CHAPTERS: ChronicleChapter[] = [
  {
    id: 'chapter-foundation',
    romanNumeral: 'I',
    quarter: 'Foundation',
    periodLabel: 'Early 2026 · Anchor',
    title: 'The Umbrella Becomes an Architecture',
    epigraph: 'Before ten worlds can breathe, they need one honest floor to stand on.',
    narrative:
      '2026 began by hardening Dr. T from an ambitious multilingual healthcare interface into a resilient multi-module platform. Strict runtime environment checks, explicit Firestore boundaries, and clean React isolation made it possible to ship experimental labs without compromising the core host.',
    projectIds: ['dr-t-platform'],
  },
  {
    id: 'chapter-q2',
    romanNumeral: 'II',
    quarter: 'Q2',
    periodLabel: 'Mid-Year · Scientific Inquiry',
    title: 'From Digital Twins to Physical Matter',
    epigraph: 'Modeling what cannot yet be rushed keeps science grounded.',
    narrative:
      'The BioSafe 3D/4D bioprinting concept—represented in code as MorphoTwin OS—shifted the archive toward biotech rigor: rheology parameters, lot-release bookkeeping, and multi-month research trackers framed plainly as non-clinical decision support.',
    projectIds: ['biosafe-bioprinting'],
  },
  {
    id: 'chapter-q3',
    romanNumeral: 'III',
    quarter: 'Q3',
    periodLabel: 'Late Summer · Spatial & Creative AI',
    title: 'Stepping Away from the Flat Screen',
    epigraph: 'An instrument built with AI should still invite human stillness.',
    narrative:
      'PIANIST — Touch Grass and its Living Sound Garden WebXR companion stretched the builder’s craft into Three.js, spatial audio, and isolated static bundles designed specifically for Meta Quest browsers.',
    projectIds: ['pianist-touch-grass'],
  },
  {
    id: 'chapter-q4',
    romanNumeral: 'IV',
    quarter: 'Q4',
    periodLabel: 'November – December 2026 · The Sprint',
    title: 'Seven Worlds, Strict Verification',
    epigraph: 'Shipping fast is easy; labeling what is still unfinished takes discipline.',
    narrative:
      'In the final six weeks of 2026, work accelerated across smart glasses (CareCue G2), community finance (PayFlow + DebtFree), Horizon Worlds (Afterlight), enterprise continuity (CareBridge), authenticated agent diagnostics (ClawOps), contactless breathing (VitalGarden R2), and the live static OpenCare Network.',
    projectIds: [
      'carecue-g2',
      'microbiz-payflow-debtfree',
      'afterlight',
      'carebridge-navigator-forge',
      'clawops-command-center',
      'presage-vitalgarden-r2',
      'opencare-network',
    ],
  },
];

export const CURATED_LESSONS: CuratedLesson[] = [
  {
    id: 'lesson-honesty',
    index: '01',
    title: 'Label holds openly',
    reflection:
      'Marking VitalGarden R2 as HOLD (NO-GO) and keeping Living Sound Garden VR blocked pending physical Quest verification saved credibility. A calm, verified prototype outlasts an exaggerated demo.',
    relatedProjectId: 'presage-vitalgarden-r2',
  },
  {
    id: 'lesson-isolation',
    index: '02',
    title: 'Static bundles age gracefully',
    reflection:
      'Building isolated zero-secret bundles for OpenCare Network, Living Sound Garden, and now this 2026 Chronicle keeps public artifacts inspectable on GitHub Pages even when backend services stay gated.',
    relatedProjectId: 'opencare-network',
  },
  {
    id: 'lesson-continuity',
    index: '03',
    title: 'Human coordination beats clever prompts',
    reflection:
      'Across CareBridge, CareCue G2, and DebtFree, the highest-leverage improvements came from clear handoffs, glanceable reminders, and decimal-safe arithmetic rather than flashy generative effects.',
    relatedProjectId: 'carebridge-navigator-forge',
  },
  {
    id: 'lesson-calm',
    index: '04',
    title: 'Build quiet software for tired minds',
    reflection:
      'Whether designing a breathing sanctuary or an archive museum, restraint in contrast, pacing, and typography turns complex technical work into something people actually want to spend time reading.',
    relatedProjectId: 'pianist-touch-grass',
  },
];

export const VISION_2027_HORIZONS: VisionHorizon[] = [
  {
    id: 'vision-opencare',
    index: 'I',
    horizon: 'January 2027',
    title: 'Close the Open Agentic Web loop',
    summary:
      'Move OpenCare Network beyond verified static Stage 1 acceptance into a documented live-provider round-trip and scoped MCP transport ahead of the January 11, 2027 milestone.',
    anchorProject: 'OpenCare Network',
    openMilestone: 'Live-provider transport & Cloud Run MCP validation',
  },
  {
    id: 'vision-physical-qa',
    index: 'II',
    horizon: 'Q1 2027',
    title: 'Physical hardware verification over mocks',
    summary:
      'Complete real-device recordings for the three prototypes intentionally held in 2026: Meta Quest browser audio for Living Sound Garden, Horizon mobile QA for Afterlight, and live-camera capture for VitalGarden R2.',
    anchorProject: 'PIANIST · Afterlight · VitalGarden R2',
    openMilestone: 'Unauthenticated public links & recorded device demos',
  },
  {
    id: 'vision-production-rigor',
    index: 'III',
    horizon: 'Q2 2027',
    title: 'Dedicated runtime separation',
    summary:
      'Finish isolating non-dev Firestore credentials, OpenClaw live Gateway secrets, and multi-instance Cloud Run configuration so every tested module can graduate cleanly without weakening security.',
    anchorProject: 'Dr. T · ClawOps Command Center',
    openMilestone: 'Verified production environment & Gateway handshake',
  },
  {
    id: 'vision-fewer-deeper',
    index: 'IV',
    horizon: 'Second Half 2027',
    title: 'Fewer launches, deeper community stewardship',
    summary:
      'Carry the strongest Human × AI patterns forward—turning 2026’s breadth of ten prototypes into durable, accessible tools co-shaped with clinicians, creators, and small-business communities.',
    anchorProject: 'Zenieverse Ecosystem',
    openMilestone: 'Long-term open documentation & real-world feedback',
  },
];

export function deriveChronicleStats(projects: ChronicleProject[]): ChronicleDerivedStats {
  const totalProjects = projects.length;
  const totalMilestones = projects.reduce((sum, p) => sum + p.milestones.length, 0);
  const totalEvidencePaths = projects.reduce((sum, p) => sum + p.evidencePaths.length, 0);
  const totalPublicLinks = projects.reduce((sum, p) => sum + p.links.length, 0);

  const categoryMap = new Map<ChronicleCategory, number>();
  for (const cat of CHRONICLE_CATEGORIES) {
    categoryMap.set(cat, 0);
  }
  for (const project of projects) {
    for (const cat of project.categories) {
      categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);
    }
  }
  const categoryCounts = CHRONICLE_CATEGORIES.map((category) => {
    const count = categoryMap.get(category) ?? 0;
    return {
      category,
      count,
      share: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0,
    };
  }).sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  const statusMap = new Map<ChronicleStatus, number>();
  for (const st of CHRONICLE_STATUSES) {
    statusMap.set(st, 0);
  }
  for (const project of projects) {
    statusMap.set(project.status, (statusMap.get(project.status) ?? 0) + 1);
  }
  const statusCounts = CHRONICLE_STATUSES.map((status) => {
    const count = statusMap.get(status) ?? 0;
    return {
      status,
      count,
      share: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0,
    };
  });

  const quarterOrder: ChronicleQuarter[] = ['Foundation', 'Q1', 'Q2', 'Q3', 'Q4'];
  const quarterCounts = quarterOrder
    .map((quarter) => ({
      quarter,
      count: projects.filter((p) => p.quarter === quarter).length,
    }))
    .filter((entry) => entry.count > 0);

  return {
    totalProjects,
    totalMilestones,
    totalEvidencePaths,
    totalPublicLinks,
    categoryCounts,
    statusCounts,
    quarterCounts,
    distinctCategoriesCovered: categoryCounts.filter((c) => c.count > 0).length,
    distinctStatusesRepresented: statusCounts.filter((s) => s.count > 0).length,
    shippedOrSubmittedCount: projects.filter(
      (p) => p.status === 'shipped' || p.status === 'submitted'
    ).length,
  };
}
