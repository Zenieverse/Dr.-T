import {
  OpenCareAgentSpec,
  OpenCareByokProviderPreset,
  PartnerDemoListing,
} from '../types/opencare';

export const OPENCARE_PUBLIC_ORIGIN =
  'https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app';
export const OPENCARE_PAGES_ORIGIN = 'https://zenieverse.github.io';
export const OPENCARE_PAGES_STANDALONE_URL = `${OPENCARE_PAGES_ORIGIN}/Dr.-T/opencare/`;
export const OPENCARE_PAGES_PARTNER_URL = `${OPENCARE_PAGES_ORIGIN}/Dr.-T/opencare-partner/`;

export const OPENCARE_STANDALONE_PATH = '/opencare/';
export const OPENCARE_PARTNER_STANDALONE_PATH = '/opencare-partner/';
export const OPENCARE_PARTNER_NETWORK_URL = `${OPENCARE_PAGES_PARTNER_URL}partner_directory`;

export const OPENCARE_AGENTS_DATA: OpenCareAgentSpec[] = [
  {
    id: 'opencare_orchestrator',
    name: 'OpenCare Orchestrator',
    role: 'front_man',
    description:
      'Front-facing coordinator that interprets requests, delegates work to specialist agents or approved partners, and synthesizes grounded results.',
    tools: [
      'health_intake_agent',
      'clinical_context_agent',
      'safety_sentinel',
      'care_navigator',
      'resource_discovery_agent',
      'consent_guardian',
      'website_get_opencare_capabilities',
      'website_get_available_agents',
      'website_get_care_workflow_state',
      'website_create_care_navigation_plan',
      'website_get_safety_guidance',
      'website_get_consent_state',
      'website_record_consent_decision',
      'website_get_audit_history',
      'website_discover_partner_agents',
      OPENCARE_PARTNER_NETWORK_URL,
    ],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Routes strictly through declared tools and requires explicit consent before calling external partners.',
  },
  {
    id: 'health_intake_agent',
    name: 'Health Intake Agent',
    role: 'specialist',
    description:
      'Structures user-provided non-emergency care requests and highlights missing administrative information.',
    tools: ['website_get_care_workflow_state'],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Captures administrative navigation criteria only; refuses unnecessary personal identifiers.',
  },
  {
    id: 'clinical_context_agent',
    name: 'Clinical Context Agent',
    role: 'specialist',
    description:
      'Produces plain-language summaries from explicitly supplied facts only. Strictly non-diagnostic.',
    tools: ['website_get_care_workflow_state'],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Never infers diagnoses, prescribes medications, or replaces licensed clinicians.',
  },
  {
    id: 'safety_sentinel',
    name: 'Safety Sentinel',
    role: 'specialist',
    description:
      'Checks requests against deterministic, non-autonomous safety boundaries and surfaces local emergency escalation cues.',
    tools: ['website_get_safety_guidance'],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Zero autonomous LLM authority over emergency or urgent escalation rules.',
  },
  {
    id: 'care_navigator',
    name: 'Care Navigator',
    role: 'specialist',
    description:
      'Creates non-emergency follow-up plans and administrative care-navigation checklists.',
    tools: ['website_get_care_workflow_state', 'website_create_care_navigation_plan'],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Generates administrative checklists stored locally in visitor browser storage.',
  },
  {
    id: 'resource_discovery_agent',
    name: 'Resource Discovery Agent',
    role: 'specialist',
    description:
      'Discovers and validates independently hosted Open Agentic Web healthcare-navigation partner networks over CORS.',
    tools: ['website_get_opencare_capabilities', 'website_discover_partner_agents'],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Reads public manifest files only; rejects HTTP origins outside loopback.',
  },
  {
    id: 'consent_guardian',
    name: 'Consent Guardian',
    role: 'specialist',
    description:
      'Enforces data minimization, explicit visitor-confirmed consent decisions, and transparent audit records.',
    tools: [
      'website_get_consent_state',
      'website_record_consent_decision',
      'website_get_audit_history',
    ],
    inputSchema: { request: 'string (required)' },
    availability: 'ready',
    boundaryNote: 'Blocks personal fields (name, email, phone, SSN, DOB, MRN, diagnosis) and enforces optimistic version checks.',
  },
];

export const OPENCARE_DECLARED_ACTIONS = [
  { name: 'get_opencare_capabilities', effect: 'read', bridgeShared: true, summary: 'Return network capabilities, protocol metadata, and data minimization policy.' },
  { name: 'get_available_agents', effect: 'read', bridgeShared: true, summary: 'List the 7 specialized OpenCare agents and their allowed tools.' },
  { name: 'get_care_workflow_state', effect: 'read', bridgeShared: false, summary: 'Read locally stored navigation plans and latest discovered partner metadata.' },
  { name: 'create_care_navigation_plan', effect: 'write', bridgeShared: false, summary: 'Create a non-emergency care-navigation checklist with PII rejection.' },
  { name: 'get_safety_guidance', effect: 'read', bridgeShared: false, summary: 'Run deterministic Safety Sentinel rules for emergency/urgent warning cues.' },
  { name: 'get_consent_state', effect: 'read', bridgeShared: false, summary: 'Inspect current version and recorded visitor consent decisions.' },
  { name: 'record_consent_decision', effect: 'irreversible', bridgeShared: false, summary: 'Persist approved/declined/revoked partner decision after explicit confirmation.' },
  { name: 'get_audit_history', effect: 'read', bridgeShared: false, summary: 'Return chronological audit log entries stored in visitor browser storage.' },
  { name: 'discover_partner_agents', effect: 'read', bridgeShared: false, summary: 'Fetch and validate an external partner agent-manifest.json and network file over CORS.' },
] as const;

export const PARTNER_DEMO_LISTINGS: PartnerDemoListing[] = [
  {
    id: 'DEMO-CLINIC-01',
    name: 'Harborview Sample Primary Care Hub (Demo)',
    serviceType: 'primary_care_navigation',
    languages: ['en', 'vi'],
    stepFreeAccess: true,
    telehealthAvailable: true,
    eveningHours: true,
    hours: { mon_fri: '08:00-19:30', sat: '09:00-13:00', sun: 'Closed' },
    bookingPolicy: 'Sample referral & intake checklist only (no live booking).',
    referenceUrl: 'https://example.org/demo-primary-care-hub',
    isDemoFixture: true,
  },
  {
    id: 'DEMO-CLINIC-02',
    name: 'Mekong Community Navigation Desk (Demo)',
    serviceType: 'care_coordination',
    languages: ['vi', 'en'],
    stepFreeAccess: true,
    telehealthAvailable: true,
    eveningHours: false,
    hours: { mon_fri: '08:30-17:00', sat: 'Closed', sun: 'Closed' },
    bookingPolicy: 'Administrative navigation support sample fixture.',
    referenceUrl: 'https://example.org/demo-community-navigation',
    isDemoFixture: true,
  },
  {
    id: 'DEMO-CLINIC-03',
    name: 'Civic Rehab & Mobility Guidance Center (Demo)',
    serviceType: 'follow_up_support',
    languages: ['en'],
    stepFreeAccess: true,
    telehealthAvailable: false,
    eveningHours: true,
    hours: { mon_fri: '09:00-19:00', sat: '10:00-14:00', sun: 'Closed' },
    bookingPolicy: 'Post-visit administrative follow-up sample fixture.',
    referenceUrl: 'https://example.org/demo-rehab-guidance',
    isDemoFixture: true,
  },
  {
    id: 'DEMO-CLINIC-04',
    name: 'Telehealth Intake Demonstration Station (Demo)',
    serviceType: 'telehealth_guidance',
    languages: ['en', 'vi', 'es'],
    stepFreeAccess: true,
    telehealthAvailable: true,
    eveningHours: true,
    hours: { mon_fri: '07:00-21:00', sat: '08:00-16:00', sun: '09:00-15:00' },
    bookingPolicy: 'Remote non-emergency orientation fixture only.',
    referenceUrl: 'https://example.org/demo-telehealth-station',
    isDemoFixture: true,
  },
];

export const BYOK_PROVIDER_PRESETS: OpenCareByokProviderPreset[] = [
  {
    id: 'otari_us',
    label: 'Otari Router (US — Official Reference Default)',
    baseUrl: 'https://api.otari.ai/api/v1',
    defaultModel: 'alibaba/qwen3.8-flash',
    corsNote: 'Matches agent-manifest.json default BYOK router; supports direct browser requests when a valid key is supplied.',
    keyHint: 'otari-...',
  },
  {
    id: 'otari_eu',
    label: 'Otari Router (EU)',
    baseUrl: 'https://eu.api.otari.ai/api/v1',
    defaultModel: 'alibaba/qwen3.8-flash',
    corsNote: 'EU-region OpenAI-compatible router endpoint.',
    keyHint: 'otari-...',
  },
  {
    id: 'openai',
    label: 'OpenAI (Direct Browser API)',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    corsNote: 'Direct browser calls require your own key; OpenAI CORS policy applies.',
    keyHint: 'sk-...',
  },
  {
    id: 'gemini_openai',
    label: 'Gemini (OpenAI-Compatible Endpoint)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.0-flash',
    corsNote: 'Browser calls depend on Google API key referrer restrictions and CORS headers.',
    keyHint: 'AIza...',
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-Compatible Endpoint',
    baseUrl: '',
    defaultModel: '',
    corsNote: 'Must use HTTPS (except localhost) and send CORS headers permitting this origin.',
    keyHint: 'Your provider API key',
  },
];

export const MARKET_SOLUTION_DATA = {
  valueProposition:
    'Turn fragmented clinics, community health desks, and telehealth portals into consent-gated, discoverable care-navigation nodes — without forcing rip-and-replace EHR migrations or pooling raw patient records.',
  customerSegments: [
    {
      segment: 'Community Health Networks & NGOs',
      pain: 'Multilingual patients bounce between unlinked websites to check language support, hours, and accessibility.',
      fit: 'Lightweight static agentic site bundles with zero EHR lock-in.',
    },
    {
      segment: 'Regional Clinic Groups & Telehealth Desks',
      pain: 'Call centers spend repetitive time answering basic hours, step-free access, and intake-prep questions.',
      fit: 'Deterministic site actions exposed through nsdeploy bridges with strict data minimization.',
    },
    {
      segment: 'Health-Tech & Care-Navigation Platforms',
      pain: 'Building brittle scrapers or bespoke integrations for every partner directory does not scale.',
      fit: 'Standardized agent-manifest.json discovery and explicit consent previews before cross-site calls.',
    },
  ],
  proposedPricing: [
    {
      tier: 'Community Open Node',
      price: '$0 / month (Proposed)',
      scope: 'Open-source static agentic bundle, public discovery manifest, deterministic safety rules, BYOK browser runtime.',
    },
    {
      tier: 'Clinic Network Standard',
      price: '$290 / site / month (Proposed hypothesis)',
      scope: 'Managed manifest hosting, bridge conformance monitoring, multilingual care-navigation templates, audit export.',
    },
    {
      tier: 'Enterprise Care Mesh',
      price: 'Custom pilot pricing (Proposed)',
      scope: 'Dedicated partner allow-lists, SSO/governance review, legal/BAA scoping, custom EHR-adjacent read adapters.',
    },
  ],
  competitivePositioning: [
    {
      approach: 'OpenCare Network (nsdeploy Open Agentic Web)',
      discovery: 'Public CORS manifest + .well-known',
      patientData: 'Zero PII sent to directories; visitor consent gate',
      deployment: 'Static bundle + progressive enhancement',
      safety: 'Deterministic non-LLM safety boundaries',
    },
    {
      approach: 'Closed Single-Vendor Chatbot Widget',
      discovery: 'Siloed per website',
      patientData: 'Centralized vendor logs',
      deployment: 'Proprietary script lock-in',
      safety: 'Prompt-only guardrails',
    },
    {
      approach: 'Manual Web Scraping Aggregator',
      discovery: 'Fragile HTML scraping',
      patientData: 'Unstructured third-party caching',
      deployment: 'Breaks on layout updates',
      safety: 'No shared safety protocol',
    },
  ],
  pilotRoadmap: [
    { phase: 'Phase 1 — Weeks 1–4', milestone: 'Deploy static partner manifests for 2–3 volunteer community navigation desks (non-clinical metadata only).' },
    { phase: 'Phase 2 — Weeks 5–8', milestone: 'Measure task completion, consent drop-off, and hours/accessibility lookup accuracy with real coordinators.' },
    { phase: 'Phase 3 — Weeks 9–12', milestone: 'Complete security/privacy legal review, refine localization (EN/VI/ES), and publish verified pilot metrics.' },
  ],
  goToMarketHypotheses: [
    'Hypothesis: Static agentic bundles shorten partner onboarding from multi-month API projects to single-day directory publishing.',
    'Hypothesis: Showing explicit field-by-field sharing previews increases visitor trust compared to opaque background referrals.',
    'Hypothesis: Separating deterministic safety checks from optional LLM phrasing simplifies clinical governance reviews.',
  ],
};
