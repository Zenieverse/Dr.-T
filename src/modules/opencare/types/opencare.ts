export type OpenCareSubTab =
  | 'overview'
  | 'agents'
  | 'discovery'
  | 'coordination'
  | 'consent'
  | 'models'
  | 'market'
  | 'impact';

export type SafetyLevel =
  | 'emergency_escalation'
  | 'urgent_clinician_review'
  | 'non_emergency_navigation';

export type ConsentDecisionValue = 'approved' | 'declined' | 'revoked';

export interface OpenCareAgentSpec {
  id: string;
  name: string;
  role: 'front_man' | 'specialist';
  description: string;
  tools: string[];
  inputSchema: Record<string, string>;
  availability: 'ready';
  boundaryNote: string;
}

export interface SafetySignal {
  signalId: string;
  label: string;
}

export interface SafetyEvaluationResult {
  ok: boolean;
  field?: string;
  reason?: string;
  level?: SafetyLevel;
  deterministicRuleEngine?: boolean;
  autonomousLlmAuthority?: boolean;
  matchedSignals?: SafetySignal[];
  guidance?: string;
  disclaimer?: string;
}

export interface CareNavigationPlan {
  planId: string;
  createdAt: string;
  goal: string;
  timeframe: string;
  modality: 'in_person' | 'telehealth' | 'either';
  language: 'en' | 'vi' | 'es' | 'other';
  safetyLevel: SafetyLevel;
  steps: string[];
  nonDiagnosticNotice: string;
}

export interface ConsentDecisionRecord {
  consentId: string;
  timestamp: string;
  partnerOrigin: string;
  decision: ConsentDecisionValue;
  sharedFields: string[];
  purpose: string;
  expectedVersion: number;
}

export interface AuditEntry {
  auditId: string;
  timestamp: string;
  eventType: string;
  summary: string;
  details: Record<string, unknown>;
}

export interface DiscoveredPartnerSummary {
  discoveredAt: string;
  origin: string;
  manifestUrl: string;
  brand: string;
  networkName: string;
  frontAgent: string | null;
  description: string;
  agentCount: number;
  agentNames: string[];
  networkReachable: boolean;
  declaredActions: string[];
  hasBridge: boolean;
  corsOk?: boolean;
  isHttps?: boolean;
}

export interface OpenCareRuntimeState {
  version: number;
  plans: CareNavigationPlan[];
  consentDecisions: ConsentDecisionRecord[];
  auditLog: AuditEntry[];
  lastDiscoveredPartner: DiscoveredPartnerSummary | null;
}

export interface PartnerDemoListing {
  id: string;
  name: string;
  serviceType:
    | 'primary_care_navigation'
    | 'care_coordination'
    | 'follow_up_support'
    | 'telehealth_guidance';
  languages: Array<'en' | 'vi' | 'es'>;
  stepFreeAccess: boolean;
  telehealthAvailable: boolean;
  eveningHours: boolean;
  hours: {
    mon_fri: string;
    sat: string;
    sun: string;
  };
  bookingPolicy: string;
  referenceUrl: string;
  isDemoFixture: true;
}

export interface OpenCareByokProviderPreset {
  id: 'otari_us' | 'otari_eu' | 'openai' | 'gemini_openai' | 'custom';
  label: string;
  baseUrl: string;
  defaultModel: string;
  corsNote: string;
  keyHint: string;
}

export interface OpenCareByokConfig {
  providerId: OpenCareByokProviderPreset['id'];
  baseUrl: string;
  model: string;
  apiKey: string;
  updatedAt: string | null;
}

export interface DelegationTraceStep {
  step: number;
  agentId: string;
  agentName: string;
  action: string;
  status: 'completed' | 'blocked_for_safety' | 'awaiting_consent' | 'declined';
  detail: string;
}
