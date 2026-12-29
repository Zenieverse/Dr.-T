import {
  AuditEntry,
  CareNavigationPlan,
  ConsentDecisionRecord,
  ConsentDecisionValue,
  DiscoveredPartnerSummary,
  OpenCareByokConfig,
  OpenCareRuntimeState,
  PartnerDemoListing,
  SafetyEvaluationResult,
} from '../types/opencare';
import { PARTNER_DEMO_LISTINGS } from '../data/opencareData';

export const OPENCARE_RUNTIME_STORAGE_KEY = 'drt_opencare_runtime_v1';
export const OPENCARE_BYOK_STORAGE_KEY = 'drt_opencare_byok_v1';

const EMERGENCY_PATTERNS = [
  { id: 'chest_pain', label: 'Chest pain or pressure', regex: /\b(chest\s+pain|chest\s+pressure|heart\s+attack|crushing\s+pain)\b/i },
  { id: 'breathing', label: 'Severe shortness of breath', regex: /\b(trouble\s+breathing|shortness\s+of\s+breath|can'?t\s+breathe|difficulty\s+breathing|gasping)\b/i },
  { id: 'stroke', label: 'Potential stroke signs', regex: /\b(stroke|face\s+droop|slurred\s+speech|sudden\s+weakness|sudden\s+numbness)\b/i },
  { id: 'bleeding', label: 'Uncontrolled bleeding or severe trauma', regex: /\b(uncontrolled\s+bleeding|heavy\s+bleeding|severe\s+bleeding|passed\s+out|unconscious|seizure)\b/i },
  { id: 'self_harm', label: 'Immediate self-harm or crisis risk', regex: /\b(suicid|self[\s-]harm|hurt\s+myself|kill\s+myself|overdose)\b/i },
  { id: 'allergy', label: 'Severe allergic reaction', regex: /\b(anaphylax|throat\s+closing|swollen\s+tongue|severe\s+allergic)\b/i },
];

const URGENT_PATTERNS = [
  { id: 'high_fever', label: 'Persistent high fever', regex: /\b(high\s+fever|fever\s+over\s+(103|39\.5)|persistent\s+fever)\b/i },
  { id: 'worsening', label: 'Rapidly worsening symptoms', regex: /\b(getting\s+much\s+worse|rapidly\s+worsening|severe\s+pain|dehydrated|persistent\s+vomiting)\b/i },
  { id: 'medication_concern', label: 'Adverse reaction question', regex: /\b(bad\s+reaction\s+to\s+medication|side\s+effect.*severe|accidental\s+double\s+dose)\b/i },
];

const PII_BLOCK_PATTERNS = [
  { label: 'Email address', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { label: 'Phone number', regex: /\b(?:\+?\d[\d\s().-]{7,}\d)\b/ },
  { label: 'SSN / National ID pattern', regex: /\b\d{3}-\d{2}-\d{4}\b/ },
];

export function evaluateOpenCareSafety(text: string): SafetyEvaluationResult {
  const input = typeof text === 'string' ? text.trim() : '';
  if (!input) {
    return {
      ok: false,
      field: 'query',
      reason: 'Provide non-empty text to check against OpenCare safety boundaries.',
    };
  }

  const emergencyHits = EMERGENCY_PATTERNS.filter((p) => p.regex.test(input)).map((p) => ({
    signalId: p.id,
    label: p.label,
  }));
  if (emergencyHits.length > 0) {
    return {
      ok: true,
      level: 'emergency_escalation',
      deterministicRuleEngine: true,
      autonomousLlmAuthority: false,
      matchedSignals: emergencyHits,
      guidance:
        'Potential emergency signals detected. Do not wait for automated navigation tools. Contact local emergency services immediately (e.g., 911 in the US/Canada, 115 in Vietnam, 112 in the EU/UK, or your local emergency number) or seek immediate in-person emergency care.',
      disclaimer:
        'Deterministic safety-boundary screening only — not a medical diagnosis or clinical triage clearance.',
    };
  }

  const urgentHits = URGENT_PATTERNS.filter((p) => p.regex.test(input)).map((p) => ({
    signalId: p.id,
    label: p.label,
  }));
  if (urgentHits.length > 0) {
    return {
      ok: true,
      level: 'urgent_clinician_review',
      deterministicRuleEngine: true,
      autonomousLlmAuthority: false,
      matchedSignals: urgentHits,
      guidance:
        'Potential urgent warning signs noted. Please contact a licensed healthcare professional, urgent-care clinic, or nurse advice line promptly rather than relying on administrative navigation alone.',
      disclaimer:
        'Deterministic safety-boundary screening only — not a medical diagnosis or clinical triage clearance.',
    };
  }

  return {
    ok: true,
    level: 'non_emergency_navigation',
    deterministicRuleEngine: true,
    autonomousLlmAuthority: false,
    matchedSignals: [],
    guidance:
      'No configured emergency or urgent keywords matched. You may proceed with non-emergency care-navigation steps. If symptoms worsen or feel serious, contact a qualified clinician or local emergency services.',
    disclaimer:
      'Keyword boundary check cannot rule out hidden clinical emergencies. Not a diagnosis or medical device.',
  };
}

export function findOpenCarePiiWarnings(text: string): string[] {
  const input = typeof text === 'string' ? text : '';
  return PII_BLOCK_PATTERNS.filter((p) => p.regex.test(input)).map((p) => p.label);
}

export function findForbiddenSharedFields(fields: string[]): string[] {
  return fields.filter((f) =>
    /(name|email|phone|ssn|dob|birth|address|mrn|patient|diagnosis|record)/i.test(f)
  );
}

export function createEmptyRuntimeState(): OpenCareRuntimeState {
  return {
    version: 1,
    plans: [],
    consentDecisions: [],
    auditLog: [],
    lastDiscoveredPartner: null,
  };
}

export function loadOpenCareRuntimeState(): OpenCareRuntimeState {
  const fallback = createEmptyRuntimeState();
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(OPENCARE_RUNTIME_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      consentDecisions: Array.isArray(parsed.consentDecisions) ? parsed.consentDecisions : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      lastDiscoveredPartner: parsed.lastDiscoveredPartner || null,
    };
  } catch {
    return fallback;
  }
}

export function saveOpenCareRuntimeState(state: OpenCareRuntimeState): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(OPENCARE_RUNTIME_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function appendOpenCareAudit(
  state: OpenCareRuntimeState,
  eventType: string,
  summary: string,
  details: Record<string, unknown> = {}
): OpenCareRuntimeState {
  const entry: AuditEntry = {
    auditId: `AUD-${Date.now()}-${state.auditLog.length + 1}`,
    timestamp: new Date().toISOString(),
    eventType,
    summary,
    details,
  };
  const next: OpenCareRuntimeState = {
    ...state,
    auditLog: [entry, ...state.auditLog].slice(0, 100),
  };
  saveOpenCareRuntimeState(next);
  return next;
}

export function createLocalCareNavigationPlan(
  state: OpenCareRuntimeState,
  args: {
    goal: string;
    timeframe?: string;
    modality?: 'in_person' | 'telehealth' | 'either';
    language?: 'en' | 'vi' | 'es' | 'other';
  }
): { ok: true; state: OpenCareRuntimeState; plan: CareNavigationPlan } | { ok: false; reason: string } {
  const goal = args.goal.trim();
  if (goal.length < 5 || goal.length > 300) {
    return { ok: false, reason: 'Care navigation goal must be between 5 and 300 characters.' };
  }
  const pii = findOpenCarePiiWarnings(goal);
  if (pii.length > 0) {
    return {
      ok: false,
      reason: `Refused to store possible personal identifier (${pii.join(', ')}). Remove personal details and retry.`,
    };
  }

  const safety = evaluateOpenCareSafety(goal);
  const modality = args.modality || 'either';
  const language = args.language || 'en';
  const timeframe = (args.timeframe || 'flexible').trim().slice(0, 80) || 'flexible';
  const nextVersion = state.version + 1;
  const plan: CareNavigationPlan = {
    planId: `PLAN-${nextVersion}-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    goal,
    timeframe,
    modality,
    language,
    safetyLevel: safety.level || 'non_emergency_navigation',
    steps: [
      'Confirm non-emergency status; escalate to local emergency services if warning signs develop.',
      `Prepare a concise list of administrative questions for your chosen ${modality === 'either' ? 'in-person or telehealth' : modality} clinic.`,
      `Verify language support (${language.toUpperCase()}), step-free accessibility, and operating hours before traveling.`,
      'Review any partner data-sharing preview and explicitly approve or decline before contacting external directories.',
      'Document follow-up questions to discuss with a qualified healthcare professional.',
    ],
    nonDiagnosticNotice: 'Administrative navigation plan only — not medical advice or a clinical order.',
  };

  let next: OpenCareRuntimeState = {
    ...state,
    version: nextVersion,
    plans: [plan, ...state.plans].slice(0, 20),
  };
  next = appendOpenCareAudit(next, 'plan_created', `Created navigation plan ${plan.planId}`, {
    planId: plan.planId,
    safetyLevel: plan.safetyLevel,
    modality,
    language,
  });
  return { ok: true, state: next, plan };
}

export function validatePartnerOriginUrl(rawUrl: string): { ok: true; origin: string; isHttps: boolean } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'Enter a valid absolute URL (https://...).' };
  }
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(isLoopback && parsed.protocol === 'http:')) {
    return {
      ok: false,
      reason: 'Partner URLs must use HTTPS in production (HTTP allowed only on localhost/127.0.0.1).',
    };
  }
  return { ok: true, origin: parsed.origin, isHttps: parsed.protocol === 'https:' };
}

export function recordLocalConsentDecision(
  state: OpenCareRuntimeState,
  args: {
    partnerOrigin: string;
    decision: ConsentDecisionValue;
    sharedFields: string[];
    purpose: string;
    expectedVersion: number;
  }
): { ok: true; state: OpenCareRuntimeState; record: ConsentDecisionRecord } | { ok: false; reason: string } {
  const originCheck = validatePartnerOriginUrl(args.partnerOrigin);
  if (!originCheck.ok) return originCheck;

  const cleanedFields = args.sharedFields.map((f) => f.trim()).filter(Boolean);
  const forbidden = findForbiddenSharedFields(cleanedFields);
  if (forbidden.length > 0) {
    return {
      ok: false,
      reason: `Data minimization refused prohibited personal field(s): ${forbidden.join(', ')}. Share only non-personal service criteria.`,
    };
  }

  const purpose = args.purpose.trim();
  if (purpose.length < 5 || purpose.length > 240) {
    return { ok: false, reason: 'Purpose must be between 5 and 240 characters.' };
  }

  if (args.expectedVersion !== state.version) {
    return {
      ok: false,
      reason: `Stale state version (expected ${state.version}). Reload consent state and confirm again.`,
    };
  }

  const nextVersion = state.version + 1;
  const record: ConsentDecisionRecord = {
    consentId: `CON-${nextVersion}-${Date.now().toString(36).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    partnerOrigin: originCheck.origin,
    decision: args.decision,
    sharedFields: cleanedFields,
    purpose,
    expectedVersion: args.expectedVersion,
  };

  let next: OpenCareRuntimeState = {
    ...state,
    version: nextVersion,
    consentDecisions: [record, ...state.consentDecisions].slice(0, 50),
  };
  next = appendOpenCareAudit(
    next,
    'consent_recorded',
    `Consent ${record.decision} for ${record.partnerOrigin}`,
    {
      consentId: record.consentId,
      decision: record.decision,
      partnerOrigin: record.partnerOrigin,
      sharedFields: record.sharedFields,
    }
  );
  return { ok: true, state: next, record };
}

export async function discoverOpenWebPartner(
  targetUrl: string
): Promise<
  | { ok: true; partner: DiscoveredPartnerSummary }
  | { ok: false; reason: string; manifestUrl?: string }
> {
  const raw = targetUrl.trim();
  const originCheck = validatePartnerOriginUrl(raw);
  if (!originCheck.ok) {
    return { ok: false, reason: originCheck.reason };
  }

  const baseHref = raw.endsWith('agent-manifest.json')
    ? raw.slice(0, -'agent-manifest.json'.length)
    : raw.endsWith('/')
      ? raw
      : `${raw.replace(/\/[^/]+$/, '')}/`;
  const manifestUrl = new URL('agent-manifest.json', baseHref).href;

  try {
    const manifestRes = await fetch(manifestUrl, { mode: 'cors' });
    if (!manifestRes.ok) {
      return {
        ok: false,
        manifestUrl,
        reason: `Partner manifest returned HTTP ${manifestRes.status}.`,
      };
    }
    const manifest = await manifestRes.json();
    const firstNet = Array.isArray(manifest.networks) ? manifest.networks[0] : null;
    if (!firstNet || !firstNet.name || !firstNet.hocon) {
      return {
        ok: false,
        manifestUrl,
        reason: 'Manifest is missing required networks[0].name or networks[0].hocon fields.',
      };
    }

    const netUrl = new URL(firstNet.hocon, manifestUrl).href;
    let agentCount = 0;
    let agentNames: string[] = [];
    let networkReachable = false;
    try {
      const netRes = await fetch(netUrl, { mode: 'cors' });
      if (netRes.ok) {
        const netJson = await netRes.json();
        if (Array.isArray(netJson.tools)) {
          agentCount = netJson.tools.length;
          agentNames = netJson.tools.map((t: any) => String(t?.name || '')).filter(Boolean);
          networkReachable = true;
        }
      }
    } catch {
      // Reported honestly via networkReachable=false
    }

    return {
      ok: true,
      partner: {
        discoveredAt: new Date().toISOString(),
        origin: originCheck.origin,
        manifestUrl,
        brand: String(manifest.brand || firstNet.name),
        networkName: String(firstNet.name),
        frontAgent: firstNet.front_man ? String(firstNet.front_man) : null,
        description: String(firstNet.description || ''),
        agentCount,
        agentNames,
        networkReachable,
        declaredActions: Array.isArray(manifest.actions?.agentTools)
          ? manifest.actions.agentTools.map((x: unknown) => String(x))
          : [],
        hasBridge: Boolean(manifest.actions?.bridge),
        corsOk: true,
        isHttps: originCheck.isHttps,
      },
    };
  } catch (err) {
    return {
      ok: false,
      manifestUrl,
      reason: `Could not fetch partner manifest (network or CORS failure): ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }
}

export function queryPartnerDemoFixtures(criteria: {
  serviceType?: string;
  language?: string;
  requireStepFree?: boolean;
  requireTelehealth?: boolean;
  requireEveningHours?: boolean;
}): PartnerDemoListing[] {
  return PARTNER_DEMO_LISTINGS.filter((item) => {
    if (criteria.serviceType && criteria.serviceType !== 'all' && item.serviceType !== criteria.serviceType) {
      return false;
    }
    if (criteria.language && criteria.language !== 'all' && !item.languages.includes(criteria.language as 'en' | 'vi' | 'es')) {
      return false;
    }
    if (criteria.requireStepFree && !item.stepFreeAccess) return false;
    if (criteria.requireTelehealth && !item.telehealthAvailable) return false;
    if (criteria.requireEveningHours && !item.eveningHours) return false;
    return true;
  });
}

export function loadOpenCareByokConfig(): OpenCareByokConfig {
  const fallback: OpenCareByokConfig = {
    providerId: 'otari_us',
    baseUrl: 'https://api.otari.ai/api/v1',
    model: 'alibaba/qwen3.8-flash',
    apiKey: '',
    updatedAt: null,
  };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(OPENCARE_BYOK_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      providerId: parsed.providerId || 'otari_us',
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : fallback.baseUrl,
      model: typeof parsed.model === 'string' ? parsed.model : fallback.model,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return fallback;
  }
}

export function saveOpenCareByokConfig(config: OpenCareByokConfig): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        OPENCARE_BYOK_STORAGE_KEY,
        JSON.stringify({ ...config, updatedAt: new Date().toISOString() })
      );
    }
  } catch {
    // ignore storage errors
  }
}

export function clearOpenCareByokConfig(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(OPENCARE_BYOK_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function testByokConnection(config: OpenCareByokConfig): Promise<{ ok: boolean; message: string }> {
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
  const apiKey = config.apiKey.trim();
  if (!baseUrl) {
    return { ok: false, message: 'Provide a provider base URL before testing.' };
  }
  const urlCheck = validatePartnerOriginUrl(baseUrl);
  if (!urlCheck.ok) {
    return { ok: false, message: urlCheck.reason };
  }
  if (!apiKey) {
    return { ok: false, message: 'Enter your own API key to test a live provider call. Deterministic safety checks work without any key.' };
  }

  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      mode: 'cors',
    });
    if (res.ok) {
      return { ok: true, message: `Connected to ${urlCheck.origin} (HTTP ${res.status}). Key remains exclusively in your browser.` };
    }
    return {
      ok: false,
      message: `Provider responded with HTTP ${res.status}. Verify your API key, model access, and browser CORS settings.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Browser connection failed (network or CORS restriction): ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
