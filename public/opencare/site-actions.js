// Registers all 9 real Dr. T OpenCare Network website actions with the official browser runtime.
import { OpenCareApp } from "./js/opencare-core.js";

class OpenCareSiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_opencare_capabilities",
      description:
        "Read OpenCare Network capabilities, protocol metadata, data-minimization policy, and partner directory links. Changes nothing. Call before describing platform features or partner links.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => OpenCareApp.page.getCapabilities(),
    });

    actions.register({
      name: "get_available_agents",
      description:
        "Read the list of all 7 specialized OpenCare agents, roles, tools, input schemas, and availability. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => OpenCareApp.page.getAvailableAgents(),
    });

    actions.register({
      name: "get_care_workflow_state",
      description:
        "Read the current workspace version, saved non-emergency care navigation plans, and last discovered partner summary. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => OpenCareApp.page.getWorkflowState(),
    });

    actions.register({
      name: "create_care_navigation_plan",
      description:
        "Create a non-emergency administrative care-navigation checklist in the visitor's browser workspace. Refuses personal identifiers such as emails, phone numbers, or SSNs. Reversible write.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["goal"],
        properties: {
          goal: {
            type: "string",
            minLength: 5,
            maxLength: 300,
            description: "Non-emergency care-navigation goal with no personal identifiers.",
          },
          timeframe: {
            type: "string",
            maxLength: 80,
            description: "Preferred timeframe such as this week or flexible.",
          },
          modality: {
            type: "string",
            enum: ["in_person", "telehealth", "either"],
            description: "Preferred care modality.",
          },
          language: {
            type: "string",
            enum: ["en", "vi", "es", "other"],
            description: "Preferred language for navigation resources.",
          },
        },
      },
      execute: (args) => OpenCareApp.page.createCareNavigationPlan(args),
    });

    actions.register({
      name: "get_safety_guidance",
      description:
        "Run the deterministic, non-autonomous safety boundary check on user text to identify potential emergency or urgent escalation signals. Never diagnoses.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query"],
        properties: {
          query: {
            type: "string",
            minLength: 1,
            maxLength: 2000,
            description: "Text to evaluate against configured deterministic safety boundaries.",
          },
        },
      },
      execute: (args) => OpenCareApp.page.getSafetyGuidance(args),
    });

    actions.register({
      name: "get_consent_state",
      description:
        "Read the current workspace version and recorded visitor consent decisions. Always call this in the same turn before record_consent_decision.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => OpenCareApp.page.getConsentState(),
    });

    actions.register({
      name: "record_consent_decision",
      description:
        "Record an explicit visitor consent decision (approved, declined, or revoked) for a partner origin with data-minimized sharedFields. First call website_get_consent_state in this turn to pass expectedVersion. Requires explicit visitor confirmation dialog.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["partnerOrigin", "decision", "sharedFields", "purpose", "expectedVersion"],
        properties: {
          partnerOrigin: {
            type: "string",
            description: "Absolute https:// origin of the partner network.",
          },
          decision: {
            type: "string",
            enum: ["approved", "declined", "revoked"],
            description: "Visitor's explicit consent decision.",
          },
          sharedFields: {
            type: "array",
            items: { type: "string" },
            maxItems: 10,
            description: "Minimal non-personal fields permitted (personal identifiers are refused).",
          },
          purpose: {
            type: "string",
            minLength: 5,
            maxLength: 240,
            description: "Plain-language reason for this consent decision.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest version returned by website_get_consent_state in this turn.",
          },
        },
      },
      execute: (args) => OpenCareApp.page.recordConsentDecision(args),
    });

    actions.register({
      name: "get_audit_history",
      description:
        "Read transparent local audit history entries covering plan creation, partner discoveries, and consent decisions. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            description: "Maximum number of audit records to return (default 25).",
          },
        },
      },
      execute: (args) => OpenCareApp.page.getAuditHistory(args),
    });

    actions.register({
      name: "discover_partner_agents",
      description:
        "Fetch and validate an external Open Agentic Web partner's public agent-manifest.json and network JSON over CORS. Returns honest failure states when unreachable.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["url"],
        properties: {
          url: {
            type: "string",
            description: "Absolute partner URL (https://...) pointing to the partner folder, manifest, or network.",
          },
        },
      },
      execute: (args) => OpenCareApp.page.discoverPartnerAgents(args),
    });
  }
}

export const registerActions = OpenCareSiteActions.registerActions;
