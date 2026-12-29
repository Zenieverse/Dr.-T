// Registers the OpenCare Partner Directory (Demo) page actions with the browser runtime.
import { PartnerApp } from "./js/partner-data.js";

class PartnerSiteActions {
  static registerActions(actions) {
    actions.register(PartnerSiteActions.capabilitiesAction());
    actions.register(PartnerSiteActions.searchServicesAction());
    actions.register(PartnerSiteActions.serviceHoursAction());
  }

  static capabilitiesAction() {
    return {
      name: "get_directory_capabilities",
      description:
        "Read the capabilities, disclaimer, supported service types, and languages of this demonstration partner directory. Changes nothing. Call before describing what this directory offers.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => PartnerApp.page.getCapabilities(),
    };
  }

  static searchServicesAction() {
    return {
      name: "search_demo_services",
      description:
        "Search synthetic demonstration community care-navigation listings by serviceType, language, step-free access, telehealth, or evening hours. Accepts no personal data. Returns demonstration fixtures only.",
      effect: "read",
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
      execute: (args) => PartnerApp.page.searchServices(args),
    };
  }

  static serviceHoursAction() {
    return {
      name: "get_service_hours",
      description:
        "Read operating hours for one demonstration listing by listingId, or all listings if listingId is omitted. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          listingId: {
            type: "string",
            enum: PartnerApp.page.listingIds(),
            description: "Optional demonstration listing ID from search_demo_services.",
          },
        },
      },
      execute: (args) => PartnerApp.page.getServiceHours(args),
    };
  }
}

export const registerActions = PartnerSiteActions.registerActions;
