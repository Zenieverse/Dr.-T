// Public read-only actions shared by the OpenCare Partner Directory (Demo) action bridge.
// Strictly synthetic non-PII demonstration directory data — zero visitor state or personal records.
import { PartnerDirectoryData } from "../js/partner-data.js";

class PartnerBridgeActions {
  // Strictly public non-PII demonstration directory reads: allows any caller site to test interoperability.
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_directory_capabilities",
      description:
        "Read capabilities, disclaimer, supported service types, and languages of the OpenCare Partner Directory demonstration site. Public non-PII data only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: PartnerBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => PartnerDirectoryData.getCapabilities(),
    });

    actions.register({
      name: "search_demo_services",
      description:
        "Search synthetic demonstration clinic navigation listings by serviceType, language, step-free access, telehealth, or evening hours. Accepts no personal data.",
      effect: "read",
      availability: "bridge",
      callerOrigins: PartnerBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          serviceType: {
            type: "string",
            enum: [
              "all",
              "primary_care_navigation",
              "care_coordination",
              "follow_up_support",
              "telehealth_guidance",
            ],
            description: "Service category to filter by.",
          },
          language: {
            type: "string",
            enum: ["en", "vi", "es"],
            description: "Optional language filter (en, vi, or es).",
          },
          requireStepFree: {
            type: "boolean",
            description: "Set true to require step-free physical access.",
          },
          requireTelehealth: {
            type: "boolean",
            description: "Set true to require telehealth guidance availability.",
          },
          requireEveningHours: {
            type: "boolean",
            description: "Set true to require evening operating hours.",
          },
        },
      },
      execute: (args) => PartnerDirectoryData.searchServices(args),
    });

    actions.register({
      name: "get_service_hours",
      description:
        "Read operating hours for one demonstration listing by listingId, or all demonstration listings if omitted.",
      effect: "read",
      availability: "bridge",
      callerOrigins: PartnerBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          listingId: {
            type: "string",
            enum: PartnerDirectoryData.listingIds(),
            description: "Optional demonstration listing ID.",
          },
        },
      },
      execute: (args) => PartnerDirectoryData.getServiceHours(args?.listingId),
    });
  }
}

export const registerActions = PartnerBridgeActions.registerActions;
