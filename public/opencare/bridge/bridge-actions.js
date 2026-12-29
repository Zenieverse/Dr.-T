// Public read-only actions shared by Dr. T OpenCare Network's action bridge.
// Never exposes visitor consent history, navigation plans, or any personal data.
import { OpenCareStore } from "../js/opencare-core.js";

class OpenCareBridgeActions {
  // Public non-PII platform capabilities and agent roster only.
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    const publicStore = new OpenCareStore();

    actions.register({
      name: "get_opencare_capabilities",
      description:
        "Read public Dr. T OpenCare Network capabilities, protocol metadata, data-minimization policy, and demonstration partner link. Public non-PII data only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: OpenCareBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => publicStore.getCapabilities(),
    });

    actions.register({
      name: "get_available_agents",
      description:
        "Read the public list of 7 specialized Dr. T OpenCare Network agents, roles, and tools. Public non-PII data only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: OpenCareBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => publicStore.getAvailableAgents(),
    });
  }
}

export const registerActions = OpenCareBridgeActions.registerActions;
