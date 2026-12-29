import assert from "node:assert/strict";
import test from "node:test";
import { OpenCareApp, OpenCareSafetyEngine, OpenCareStore, OPENCARE_AGENTS, OPENCARE_PARTNER_DEMO_URL } from "../js/opencare-core.js";
import { registerActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";

function collectActions(fn) {
  const map = new Map();
  fn({
    register(def) {
      map.set(def.name, def);
    },
  });
  return map;
}

test("registers all 9 OpenCare website actions with explicit effects and schemas", () => {
  const actions = collectActions(registerActions);
  const expected = [
    ["get_opencare_capabilities", "read"],
    ["get_available_agents", "read"],
    ["get_care_workflow_state", "read"],
    ["create_care_navigation_plan", "write"],
    ["get_safety_guidance", "read"],
    ["get_consent_state", "read"],
    ["record_consent_decision", "irreversible"],
    ["get_audit_history", "read"],
    ["discover_partner_agents", "read"],
  ];
  assert.equal(actions.size, 9);
  for (const [name, effect] of expected) {
    const def = actions.get(name);
    assert.ok(def, `Missing action ${name}`);
    assert.equal(def.effect, effect, `Wrong effect for ${name}`);
    assert.equal(def.inputSchema.type, "object");
    assert.equal(def.inputSchema.additionalProperties, false);
  }
});

test("bridge shares strictly public non-PII read actions", () => {
  const bridge = collectActions(registerBridgeActions);
  assert.deepEqual([...bridge.keys()].sort(), ["get_available_agents", "get_opencare_capabilities"]);
  for (const def of bridge.values()) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }
});

test("publishes exactly 7 specialized agents with opencare_orchestrator as front agent", () => {
  assert.equal(OPENCARE_AGENTS.length, 7);
  const caps = OpenCareApp.page.getCapabilities();
  assert.equal(caps.frontAgent, "opencare_orchestrator");
  assert.equal(caps.nonDiagnostic, true);
  assert.equal(caps.partnerSites[0].networkUrl, OPENCARE_PARTNER_DEMO_URL);
  assert.equal(caps.partnerSites[0].isDemonstrationPartner, true);
  assert.equal(caps.partnerSites[0].isRealHealthcareProvider, false);
});

test("Safety Sentinel deterministically flags emergencies and urgent signs outside LLM authority", () => {
  const emerg = OpenCareSafetyEngine.evaluate("I am having severe chest pain and trouble breathing.");
  assert.equal(emerg.ok, true);
  assert.equal(emerg.level, "emergency_escalation");
  assert.equal(emerg.deterministicRuleEngine, true);
  assert.equal(emerg.autonomousLlmAuthority, false);
  assert.ok(emerg.matchedSignals.length >= 2);

  const urgent = OpenCareSafetyEngine.evaluate("There is a persistent high fever since yesterday.");
  assert.equal(urgent.ok, true);
  assert.equal(urgent.level, "urgent_clinician_review");

  const routine = OpenCareSafetyEngine.evaluate("I want help switching to a telehealth primary care clinic next week.");
  assert.equal(routine.ok, true);
  assert.equal(routine.level, "non_emergency_navigation");

  const empty = OpenCareSafetyEngine.evaluate("   ");
  assert.equal(empty.ok, false);
});

test("createCareNavigationPlan refuses PII and increments version on valid input", () => {
  const store = new OpenCareStore();
  const initialVersion = store.state.version;

  const badPii = store.createCareNavigationPlan({
    goal: "Contact patient at alice@example.com for follow-up",
    modality: "telehealth",
    language: "en",
  });
  assert.equal(badPii.ok, false);
  assert.equal(badPii.field, "goal");
  assert.equal(store.state.version, initialVersion);

  const ok = store.createCareNavigationPlan({
    goal: "Coordinate non-emergency primary care telehealth follow-up",
    timeframe: "next week",
    modality: "telehealth",
    language: "vi",
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.version, initialVersion + 1);
  assert.equal(ok.plan.safetyLevel, "non_emergency_navigation");
  assert.ok(ok.plan.steps.length >= 4);
});

test("Consent Guardian enforces version checks, HTTPS, data minimization, and audit trail", () => {
  const store = new OpenCareStore();
  const startVer = store.state.version;

  const stale = store.recordConsentDecision({
    partnerOrigin: "https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app",
    decision: "approved",
    sharedFields: ["serviceType", "language"],
    purpose: "Look up demonstration clinic hours",
    expectedVersion: startVer + 99,
  });
  assert.equal(stale.ok, false);
  assert.equal(stale.field, "expectedVersion");

  const badPii = store.recordConsentDecision({
    partnerOrigin: "https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app",
    decision: "approved",
    sharedFields: ["serviceType", "patientEmail"],
    purpose: "Look up demonstration clinic hours",
    expectedVersion: startVer,
  });
  assert.equal(badPii.ok, false);
  assert.equal(badPii.field, "sharedFields");

  const insecure = store.recordConsentDecision({
    partnerOrigin: "http://example.org",
    decision: "approved",
    sharedFields: ["serviceType"],
    purpose: "Insecure test origin should fail",
    expectedVersion: startVer,
  });
  assert.equal(insecure.ok, false);
  assert.equal(insecure.field, "partnerOrigin");

  const saved = store.recordConsentDecision({
    partnerOrigin: "https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app",
    decision: "approved",
    sharedFields: ["serviceType", "language", "requireStepFree"],
    purpose: "Search demonstration clinics with Vietnamese support",
    expectedVersion: startVer,
  });
  assert.equal(saved.ok, true);
  assert.equal(saved.version, startVer + 1);

  const audit = store.getAuditHistory(10);
  assert.equal(audit.ok, true);
  assert.ok(audit.entries.some((e) => e.eventType === "consent_recorded"));
});
