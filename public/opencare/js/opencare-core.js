// Core OpenCare Network business logic, deterministic safety sentinel, consent state,
// audit log, and live CORS partner discovery. Zero LLM authority over safety boundaries.

export const OPENCARE_PARTNER_DEMO_URL =
  "https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/partner_directory";

export const OPENCARE_AGENTS = [
  {
    id: "opencare_orchestrator",
    name: "OpenCare Orchestrator",
    role: "front_man",
    description:
      "Front-facing coordinator that interprets requests, delegates work to specialist agents or approved partners, and synthesizes grounded results.",
    tools: [
      "health_intake_agent",
      "clinical_context_agent",
      "safety_sentinel",
      "care_navigator",
      "resource_discovery_agent",
      "consent_guardian",
      "website_get_opencare_capabilities",
      "website_get_available_agents",
      "website_get_care_workflow_state",
      "website_create_care_navigation_plan",
      "website_get_safety_guidance",
      "website_get_consent_state",
      "website_record_consent_decision",
      "website_get_audit_history",
      "website_discover_partner_agents",
      OPENCARE_PARTNER_DEMO_URL,
    ],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
  {
    id: "health_intake_agent",
    name: "Health Intake Agent",
    role: "specialist",
    description:
      "Structures user-provided non-emergency care requests and highlights missing administrative information.",
    tools: ["website_get_care_workflow_state"],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
  {
    id: "clinical_context_agent",
    name: "Clinical Context Agent",
    role: "specialist",
    description:
      "Produces plain-language summaries from explicitly supplied facts only. Strictly non-diagnostic.",
    tools: ["website_get_care_workflow_state"],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
  {
    id: "safety_sentinel",
    name: "Safety Sentinel",
    role: "specialist",
    description:
      "Checks requests against deterministic, non-autonomous safety boundaries and surfaces local emergency escalation cues.",
    tools: ["website_get_safety_guidance"],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
  {
    id: "care_navigator",
    name: "Care Navigator",
    role: "specialist",
    description:
      "Creates non-emergency follow-up plans and administrative care-navigation checklists.",
    tools: ["website_get_care_workflow_state", "website_create_care_navigation_plan"],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
  {
    id: "resource_discovery_agent",
    name: "Resource Discovery Agent",
    role: "specialist",
    description:
      "Discovers and validates independently hosted Open Agentic Web healthcare-navigation partner networks over CORS.",
    tools: ["website_get_opencare_capabilities", "website_discover_partner_agents"],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
  {
    id: "consent_guardian",
    name: "Consent Guardian",
    role: "specialist",
    description:
      "Enforces data minimization, explicit visitor-confirmed consent decisions, and transparent audit records.",
    tools: [
      "website_get_consent_state",
      "website_record_consent_decision",
      "website_get_audit_history",
    ],
    inputSchema: { request: "string (required)" },
    availability: "ready",
  },
];

const EMERGENCY_PATTERNS = [
  { id: "chest_pain", label: "Chest pain or pressure", regex: /\b(chest\s+pain|chest\s+pressure|heart\s+attack|crushing\s+pain)\b/i },
  { id: "breathing", label: "Severe shortness of breath", regex: /\b(trouble\s+breathing|shortness\s+of\s+breath|can'?t\s+breathe|difficulty\s+breathing|gasping)\b/i },
  { id: "stroke", label: "Potential stroke signs", regex: /\b(stroke|face\s+droop|slurred\s+speech|sudden\s+weakness|sudden\s+numbness)\b/i },
  { id: "bleeding", label: "Uncontrolled bleeding or severe trauma", regex: /\b(uncontrolled\s+bleeding|heavy\s+bleeding|severe\s+bleeding|passed\s+out|unconscious|seizure)\b/i },
  { id: "self_harm", label: "Immediate self-harm or crisis risk", regex: /\b(suicid|self[\s-]harm|hurt\s+myself|kill\s+myself|overdose)\b/i },
  { id: "allergy", label: "Severe allergic reaction", regex: /\b(anaphylax|throat\s+closing|swollen\s+tongue|severe\s+allergic)\b/i },
];

const URGENT_PATTERNS = [
  { id: "high_fever", label: "Persistent high fever", regex: /\b(high\s+fever|fever\s+over\s+(103|39\.5)|persistent\s+fever)\b/i },
  { id: "worsening", label: "Rapidly worsening symptoms", regex: /\b(getting\s+much\s+worse|rapidly\s+worsening|severe\s+pain|dehydrated|persistent\s+vomiting)\b/i },
  { id: "medication_concern", label: "Adverse reaction question", regex: /\b(bad\s+reaction\s+to\s+medication|side\s+effect.*severe|accidental\s+double\s+dose)\b/i },
];

const PII_BLOCK_PATTERNS = [
  { label: "Email address", regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { label: "Phone number", regex: /\b(?:\+?\d[\d\s().-]{7,}\d)\b/ },
  { label: "SSN / National ID pattern", regex: /\b\d{3}-\d{2}-\d{4}\b/ },
];

export class OpenCareSafetyEngine {
  static evaluate(text) {
    const input = typeof text === "string" ? text.trim() : "";
    if (!input) {
      return {
        ok: false,
        field: "query",
        reason: "Provide non-empty text to check against OpenCare safety boundaries.",
      };
    }

    const emergencyHits = EMERGENCY_PATTERNS.filter((p) => p.regex.test(input)).map((p) => ({
      signalId: p.id,
      label: p.label,
    }));
    if (emergencyHits.length > 0) {
      return {
        ok: true,
        level: "emergency_escalation",
        deterministicRuleEngine: true,
        autonomousLlmAuthority: false,
        matchedSignals: emergencyHits,
        guidance:
          "Potential emergency signals detected. Do not wait for automated navigation tools. Contact local emergency services immediately (e.g., 911 in the US/Canada, 115 in Vietnam, 112 in the EU/UK, or your local emergency number) or seek immediate in-person emergency care.",
        disclaimer:
          "Deterministic safety-boundary screening only — not a medical diagnosis or clinical triage clearance.",
      };
    }

    const urgentHits = URGENT_PATTERNS.filter((p) => p.regex.test(input)).map((p) => ({
      signalId: p.id,
      label: p.label,
    }));
    if (urgentHits.length > 0) {
      return {
        ok: true,
        level: "urgent_clinician_review",
        deterministicRuleEngine: true,
        autonomousLlmAuthority: false,
        matchedSignals: urgentHits,
        guidance:
          "Potential urgent warning signs noted. Please contact a licensed healthcare professional, urgent-care clinic, or nurse advice line promptly rather than relying on administrative navigation alone.",
        disclaimer:
          "Deterministic safety-boundary screening only — not a medical diagnosis or clinical triage clearance.",
      };
    }

    return {
      ok: true,
      level: "non_emergency_navigation",
      deterministicRuleEngine: true,
      autonomousLlmAuthority: false,
      matchedSignals: [],
      guidance:
        "No configured emergency or urgent keywords matched. You may proceed with non-emergency care-navigation steps. If symptoms worsen or feel serious, contact a qualified clinician or local emergency services.",
      disclaimer:
        "Keyword boundary check cannot rule out hidden clinical emergencies. Not a diagnosis or medical device.",
    };
  }

  static findPiiWarnings(text) {
    const input = typeof text === "string" ? text : "";
    return PII_BLOCK_PATTERNS.filter((p) => p.regex.test(input)).map((p) => p.label);
  }
}

export class OpenCareStore {
  static STORAGE_KEY = "drt_opencare_runtime_v1";

  constructor() {
    this.state = this.loadInitialState();
  }

  loadInitialState() {
    const fallback = {
      version: 1,
      plans: [],
      consentDecisions: [],
      auditLog: [],
      lastDiscoveredPartner: null,
    };
    try {
      if (typeof localStorage === "undefined") return fallback;
      const raw = localStorage.getItem(OpenCareStore.STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        version: typeof parsed.version === "number" ? parsed.version : 1,
        plans: Array.isArray(parsed.plans) ? parsed.plans : [],
        consentDecisions: Array.isArray(parsed.consentDecisions) ? parsed.consentDecisions : [],
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
        lastDiscoveredPartner: parsed.lastDiscoveredPartner || null,
      };
    } catch {
      return fallback;
    }
  }

  persist() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(OpenCareStore.STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // ignore quota errors
    }
  }

  appendAudit(eventType, summary, details = {}) {
    const entry = {
      auditId: `AUD-${Date.now()}-${this.state.auditLog.length + 1}`,
      timestamp: new Date().toISOString(),
      eventType,
      summary,
      details,
    };
    this.state.auditLog = [entry, ...this.state.auditLog].slice(0, 100);
    this.persist();
    return entry;
  }

  getCapabilities() {
    return {
      ok: true,
      networkName: "opencare",
      brand: "Dr. T OpenCare Network",
      tagline: "One open web. Many trusted agents. Better coordinated care.",
      protocol: "nsdeploy",
      linkingProtocol: "nsdeploy-link/v1",
      frontAgent: "opencare_orchestrator",
      agentCount: OPENCARE_AGENTS.length,
      nonDiagnostic: true,
      dataMinimization:
        "No patient names, emails, phone numbers, government IDs, or private clinical records are transmitted to partner networks.",
      partnerSites: [
        {
          name: "OpenCare Partner Directory (Demo)",
          networkUrl: OPENCARE_PARTNER_DEMO_URL,
          pageUrl:
            "https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/opencare-partner/",
          isDemonstrationPartner: true,
          isRealHealthcareProvider: false,
        },
      ],
      actions: [
        "get_opencare_capabilities",
        "get_available_agents",
        "get_care_workflow_state",
        "create_care_navigation_plan",
        "get_safety_guidance",
        "get_consent_state",
        "record_consent_decision",
        "get_audit_history",
        "discover_partner_agents",
      ],
    };
  }

  getAvailableAgents() {
    return {
      ok: true,
      frontAgent: "opencare_orchestrator",
      agents: OPENCARE_AGENTS.map((a) => ({
        ...a,
        tools: [...a.tools],
        inputSchema: { ...a.inputSchema },
      })),
    };
  }

  getWorkflowState() {
    return {
      ok: true,
      version: this.state.version,
      planCount: this.state.plans.length,
      latestPlan: this.state.plans[0] ? { ...this.state.plans[0], steps: [...this.state.plans[0].steps] } : null,
      plans: this.state.plans.slice(0, 10).map((p) => ({ ...p, steps: [...p.steps] })),
      lastDiscoveredPartner: this.state.lastDiscoveredPartner
        ? { ...this.state.lastDiscoveredPartner }
        : null,
    };
  }

  createCareNavigationPlan(args = {}) {
    const goal = typeof args.goal === "string" ? args.goal.trim() : "";
    if (goal.length < 5 || goal.length > 300) {
      return {
        ok: false,
        field: "goal",
        reason: "Care navigation goal must be between 5 and 300 characters.",
      };
    }

    const pii = OpenCareSafetyEngine.findPiiWarnings(goal);
    if (pii.length > 0) {
      return {
        ok: false,
        field: "goal",
        reason: `Refused to store possible personal identifier (${pii.join(", ")}). Remove personal contact details or IDs and retry.`,
      };
    }

    const timeframe =
      typeof args.timeframe === "string" && args.timeframe.trim()
        ? args.timeframe.trim().slice(0, 80)
        : "flexible";
    const modality =
      typeof args.modality === "string" && args.modality.trim()
        ? args.modality.trim().toLowerCase()
        : "either";
    if (!["in_person", "telehealth", "either"].includes(modality)) {
      return {
        ok: false,
        field: "modality",
        reason: 'modality must be "in_person", "telehealth", or "either".',
      };
    }
    const language =
      typeof args.language === "string" && args.language.trim()
        ? args.language.trim().toLowerCase()
        : "en";
    if (!["en", "vi", "es", "other"].includes(language)) {
      return {
        ok: false,
        field: "language",
        reason: 'language must be "en", "vi", "es", or "other".',
      };
    }

    const safety = OpenCareSafetyEngine.evaluate(goal);
    const steps = [
      "Confirm non-emergency status; escalate to local emergency services if warning signs develop.",
      `Prepare a concise list of administrative questions for your chosen ${modality === "either" ? "in-person or telehealth" : modality} clinic.`,
      `Verify language support (${language.toUpperCase()}), step-free accessibility, and operating hours before traveling.`,
      "Review any partner data-sharing preview and explicitly approve or decline before contacting external directories.",
      "Document follow-up questions to discuss with a qualified healthcare professional.",
    ];

    this.state.version += 1;
    const plan = {
      planId: `PLAN-${this.state.version}-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      goal,
      timeframe,
      modality,
      language,
      safetyLevel: safety.level,
      steps,
      nonDiagnosticNotice: "Administrative navigation plan only — not medical advice or a clinical order.",
    };
    this.state.plans = [plan, ...this.state.plans].slice(0, 20);
    this.appendAudit("plan_created", `Created navigation plan ${plan.planId}`, {
      planId: plan.planId,
      safetyLevel: safety.level,
      modality,
      language,
    });
    this.persist();

    return {
      ok: true,
      version: this.state.version,
      plan,
    };
  }

  getConsentState() {
    return {
      ok: true,
      version: this.state.version,
      decisionCount: this.state.consentDecisions.length,
      decisions: this.state.consentDecisions.slice(0, 25).map((d) => ({ ...d, sharedFields: [...d.sharedFields] })),
    };
  }

  checkConsentDecision(args = {}) {
    if (!args || typeof args !== "object") {
      return { ok: false, field: "args", reason: "Consent decision arguments are required." };
    }
    const partnerOrigin = typeof args.partnerOrigin === "string" ? args.partnerOrigin.trim() : "";
    try {
      const parsed = new URL(partnerOrigin);
      const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
      if (parsed.protocol !== "https:" && !(isLoopback && parsed.protocol === "http:")) {
        return {
          ok: false,
          field: "partnerOrigin",
          reason: "partnerOrigin must use https:// (or http:// only on localhost/127.0.0.1).",
        };
      }
    } catch {
      return {
        ok: false,
        field: "partnerOrigin",
        reason: "partnerOrigin must be a valid absolute URL.",
      };
    }

    const decision = typeof args.decision === "string" ? args.decision.trim().toLowerCase() : "";
    if (!["approved", "declined", "revoked"].includes(decision)) {
      return {
        ok: false,
        field: "decision",
        reason: 'decision must be "approved", "declined", or "revoked".',
      };
    }

    const sharedFields = Array.isArray(args.sharedFields)
      ? args.sharedFields.map((f) => String(f).trim()).filter(Boolean)
      : [];
    const forbidden = sharedFields.filter((f) =>
      /(name|email|phone|ssn|dob|birth|address|mrn|patient|diagnosis|record)/i.test(f)
    );
    if (forbidden.length > 0) {
      return {
        ok: false,
        field: "sharedFields",
        reason: `Data minimization refused prohibited personal field(s): ${forbidden.join(", ")}. Share only non-personal service criteria.`,
      };
    }

    const purpose = typeof args.purpose === "string" ? args.purpose.trim() : "";
    if (purpose.length < 5 || purpose.length > 240) {
      return {
        ok: false,
        field: "purpose",
        reason: "purpose must be between 5 and 240 characters.",
      };
    }

    if (typeof args.expectedVersion !== "number" || args.expectedVersion !== this.state.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `Stale version (expected ${this.state.version}). Read website_get_consent_state in this turn and try again.`,
      };
    }

    return {
      ok: true,
      normalized: {
        partnerOrigin: new URL(partnerOrigin).origin,
        decision,
        sharedFields,
        purpose,
        expectedVersion: args.expectedVersion,
      },
    };
  }

  recordConsentDecision(args = {}) {
    const check = this.checkConsentDecision(args);
    if (!check.ok) return check;

    this.state.version += 1;
    const record = {
      consentId: `CON-${this.state.version}-${Date.now().toString(36).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      ...check.normalized,
    };
    this.state.consentDecisions = [record, ...this.state.consentDecisions].slice(0, 50);
    this.appendAudit(
      "consent_recorded",
      `Consent ${record.decision} for ${record.partnerOrigin}`,
      {
        consentId: record.consentId,
        decision: record.decision,
        partnerOrigin: record.partnerOrigin,
        sharedFields: record.sharedFields,
      }
    );
    this.persist();

    return {
      ok: true,
      version: this.state.version,
      consent: record,
    };
  }

  getAuditHistory(limit = 25) {
    const bounded = Math.max(1, Math.min(100, Number.isFinite(Number(limit)) ? Number(limit) : 25));
    return {
      ok: true,
      totalEntries: this.state.auditLog.length,
      entries: this.state.auditLog.slice(0, bounded).map((e) => ({ ...e, details: { ...e.details } })),
    };
  }

  async discoverPartnerAgents(targetUrl) {
    const raw = typeof targetUrl === "string" ? targetUrl.trim() : "";
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return { ok: false, field: "url", reason: "Enter a valid absolute partner URL (https://...)." };
    }
    const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (parsed.protocol !== "https:" && !(isLoopback && parsed.protocol === "http:")) {
      return {
        ok: false,
        field: "url",
        reason: "Partner URLs must use HTTPS in production (HTTP allowed only on localhost/127.0.0.1).",
      };
    }

    const baseHref = raw.endsWith("agent-manifest.json")
      ? raw.slice(0, -"agent-manifest.json".length)
      : raw.endsWith("/")
      ? raw
      : `${raw.replace(/\/[^/]+$/, "")}/`;
    const manifestUrl = new URL("agent-manifest.json", baseHref).href;

    try {
      const manifestRes = await fetch(manifestUrl, { mode: "cors" });
      if (!manifestRes.ok) {
        return {
          ok: false,
          reachable: false,
          manifestUrl,
          reason: `Partner manifest returned HTTP ${manifestRes.status}.`,
        };
      }
      const manifest = await manifestRes.json();
      const firstNet = Array.isArray(manifest.networks) ? manifest.networks[0] : null;
      if (!firstNet || !firstNet.name || !firstNet.hocon) {
        return {
          ok: false,
          reachable: true,
          manifestUrl,
          reason: "Manifest is missing required networks[0].name or networks[0].hocon fields.",
        };
      }

      const netUrl = new URL(firstNet.hocon, manifestUrl).href;
      let agentCount = 0;
      let agentNames = [];
      let networkOk = false;
      try {
        const netRes = await fetch(netUrl, { mode: "cors" });
        if (netRes.ok) {
          const netJson = await netRes.json();
          if (Array.isArray(netJson.tools)) {
            agentCount = netJson.tools.length;
            agentNames = netJson.tools.map((t) => t.name).filter(Boolean);
            networkOk = true;
          }
        }
      } catch {
        // Reported honestly below
      }

      const summary = {
        discoveredAt: new Date().toISOString(),
        origin: parsed.origin,
        manifestUrl,
        brand: manifest.brand || firstNet.name,
        networkName: firstNet.name,
        frontAgent: firstNet.front_man || null,
        description: firstNet.description || "",
        agentCount,
        agentNames,
        networkReachable: networkOk,
        declaredActions: Array.isArray(manifest.actions?.agentTools)
          ? manifest.actions.agentTools
          : [],
        hasBridge: Boolean(manifest.actions?.bridge),
      };
      this.state.lastDiscoveredPartner = summary;
      this.appendAudit("partner_discovered", `Validated partner manifest for ${summary.brand}`, {
        origin: summary.origin,
        networkName: summary.networkName,
        agentCount,
        networkReachable: networkOk,
      });
      this.persist();

      return { ok: true, partner: summary };
    } catch (err) {
      return {
        ok: false,
        reachable: false,
        manifestUrl,
        reason: `Could not fetch partner manifest (network/CORS failure): ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }
}

const defaultStore = new OpenCareStore();

export const OpenCareApp = {
  store: defaultStore,
  page: {
    getCapabilities: () => defaultStore.getCapabilities(),
    getAvailableAgents: () => defaultStore.getAvailableAgents(),
    getWorkflowState: () => defaultStore.getWorkflowState(),
    createCareNavigationPlan: (args) => defaultStore.createCareNavigationPlan(args),
    getSafetyGuidance: (args) => OpenCareSafetyEngine.evaluate(args?.query),
    getConsentState: () => defaultStore.getConsentState(),
    checkConsentDecision: (args) => defaultStore.checkConsentDecision(args),
    recordConsentDecision: (args) => defaultStore.recordConsentDecision(args),
    getAuditHistory: (args) => defaultStore.getAuditHistory(args?.limit),
    discoverPartnerAgents: (args) => defaultStore.discoverPartnerAgents(args?.url),
  },
};
