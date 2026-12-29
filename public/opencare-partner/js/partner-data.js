// Shared non-PII demonstration directory data and deterministic query logic.
// Strictly synthetic demonstration fixtures — NOT real healthcare providers.

export class PartnerDirectoryData {
  static DIRECTORY_VERSION = "demo-1.0.0";
  static DISCLAIMER =
    "Demonstration partner directory with synthetic listings only. Not a real healthcare provider, not for clinical care or emergencies.";

  static LISTINGS = [
    {
      id: "DEMO-CLINIC-01",
      name: "Harborview Sample Primary Care Hub (Demo)",
      serviceType: "primary_care_navigation",
      languages: ["en", "vi"],
      stepFreeAccess: true,
      telehealthAvailable: true,
      eveningHours: true,
      hours: {
        mon_fri: "08:00-19:30",
        sat: "09:00-13:00",
        sun: "Closed",
      },
      bookingPolicy: "Sample referral & intake checklist only (no live booking).",
      referenceUrl: "https://example.org/demo-primary-care-hub",
      isDemoFixture: true,
    },
    {
      id: "DEMO-CLINIC-02",
      name: "Mekong Community Navigation Desk (Demo)",
      serviceType: "care_coordination",
      languages: ["vi", "en"],
      stepFreeAccess: true,
      telehealthAvailable: true,
      eveningHours: false,
      hours: {
        mon_fri: "08:30-17:00",
        sat: "Closed",
        sun: "Closed",
      },
      bookingPolicy: "Administrative navigation support sample fixture.",
      referenceUrl: "https://example.org/demo-community-navigation",
      isDemoFixture: true,
    },
    {
      id: "DEMO-CLINIC-03",
      name: "Civic Rehab & Mobility Guidance Center (Demo)",
      serviceType: "follow_up_support",
      languages: ["en"],
      stepFreeAccess: true,
      telehealthAvailable: false,
      eveningHours: true,
      hours: {
        mon_fri: "09:00-19:00",
        sat: "10:00-14:00",
        sun: "Closed",
      },
      bookingPolicy: "Post-visit administrative follow-up sample fixture.",
      referenceUrl: "https://example.org/demo-rehab-guidance",
      isDemoFixture: true,
    },
    {
      id: "DEMO-CLINIC-04",
      name: "Telehealth Intake Demonstration Station (Demo)",
      serviceType: "telehealth_guidance",
      languages: ["en", "vi", "es"],
      stepFreeAccess: true,
      telehealthAvailable: true,
      eveningHours: true,
      hours: {
        mon_fri: "07:00-21:00",
        sat: "08:00-16:00",
        sun: "09:00-15:00",
      },
      bookingPolicy: "Remote non-emergency orientation fixture only.",
      referenceUrl: "https://example.org/demo-telehealth-station",
      isDemoFixture: true,
    },
  ];

  static getCapabilities() {
    return {
      ok: true,
      partnerName: "OpenCare Partner Directory (Demonstration)",
      version: PartnerDirectoryData.DIRECTORY_VERSION,
      isDemonstrationPartner: true,
      isRealHealthcareProvider: false,
      disclaimer: PartnerDirectoryData.DISCLAIMER,
      supportedActions: [
        "get_directory_capabilities",
        "search_demo_services",
        "get_service_hours",
      ],
      serviceTypes: [
        "primary_care_navigation",
        "care_coordination",
        "follow_up_support",
        "telehealth_guidance",
      ],
      supportedLanguages: ["en", "vi", "es"],
      dataMinimizationPolicy:
        "Accepts non-personal service criteria only. Rejects patient identifiers and stores zero visitor clinical data.",
      totalListings: PartnerDirectoryData.LISTINGS.length,
    };
  }

  static searchServices(criteria = {}) {
    const allowedServiceTypes = new Set([
      "primary_care_navigation",
      "care_coordination",
      "follow_up_support",
      "telehealth_guidance",
      "all",
    ]);
    const serviceType =
      typeof criteria.serviceType === "string" && criteria.serviceType.trim()
        ? criteria.serviceType.trim().toLowerCase()
        : "all";
    if (!allowedServiceTypes.has(serviceType)) {
      return {
        ok: false,
        field: "serviceType",
        reason: `Unsupported serviceType "${serviceType}". Use one of: primary_care_navigation, care_coordination, follow_up_support, telehealth_guidance, all.`,
      };
    }

    const language =
      typeof criteria.language === "string" && criteria.language.trim()
        ? criteria.language.trim().toLowerCase()
        : null;
    if (language && !["en", "vi", "es"].includes(language)) {
      return {
        ok: false,
        field: "language",
        reason: `Unsupported language "${language}". Use en, vi, or es.`,
      };
    }

    const requireStepFree = criteria.requireStepFree === true;
    const requireTelehealth = criteria.requireTelehealth === true;
    const requireEveningHours = criteria.requireEveningHours === true;

    const matches = PartnerDirectoryData.LISTINGS.filter((item) => {
      if (serviceType !== "all" && item.serviceType !== serviceType) return false;
      if (language && !item.languages.includes(language)) return false;
      if (requireStepFree && !item.stepFreeAccess) return false;
      if (requireTelehealth && !item.telehealthAvailable) return false;
      if (requireEveningHours && !item.eveningHours) return false;
      return true;
    }).map((item) => ({ ...item, languages: [...item.languages], hours: { ...item.hours } }));

    return {
      ok: true,
      isDemonstrationPartner: true,
      disclaimer: PartnerDirectoryData.DISCLAIMER,
      query: {
        serviceType,
        language,
        requireStepFree,
        requireTelehealth,
        requireEveningHours,
      },
      matchCount: matches.length,
      listings: matches,
    };
  }

  static getServiceHours(listingId) {
    if (typeof listingId === "string" && listingId.trim()) {
      const normalized = listingId.trim().toUpperCase();
      const found = PartnerDirectoryData.LISTINGS.find((x) => x.id === normalized);
      if (!found) {
        return {
          ok: false,
          field: "listingId",
          reason: `Unknown demonstration listingId "${listingId}". Use one of: ${PartnerDirectoryData.LISTINGS.map((x) => x.id).join(", ")}.`,
        };
      }
      return {
        ok: true,
        isDemonstrationPartner: true,
        disclaimer: PartnerDirectoryData.DISCLAIMER,
        entries: [
          {
            id: found.id,
            name: found.name,
            hours: { ...found.hours },
            eveningHours: found.eveningHours,
            telehealthAvailable: found.telehealthAvailable,
            isDemoFixture: true,
          },
        ],
      };
    }
    return {
      ok: true,
      isDemonstrationPartner: true,
      disclaimer: PartnerDirectoryData.DISCLAIMER,
      entries: PartnerDirectoryData.LISTINGS.map((item) => ({
        id: item.id,
        name: item.name,
        hours: { ...item.hours },
        eveningHours: item.eveningHours,
        telehealthAvailable: item.telehealthAvailable,
        isDemoFixture: true,
      })),
    };
  }

  static listingIds() {
    return PartnerDirectoryData.LISTINGS.map((x) => x.id);
  }
}

export const PartnerApp = {
  page: {
    getCapabilities: () => PartnerDirectoryData.getCapabilities(),
    searchServices: (args) => PartnerDirectoryData.searchServices(args),
    getServiceHours: (args) => PartnerDirectoryData.getServiceHours(args?.listingId),
    listingIds: () => PartnerDirectoryData.listingIds(),
    renderListings(container) {
      if (!container) return;
      container.replaceChildren();
      for (const item of PartnerDirectoryData.LISTINGS) {
        const card = container.ownerDocument.createElement("article");
        card.className = "listing-card";
        const h3 = container.ownerDocument.createElement("h3");
        h3.textContent = `${item.name} (${item.id})`;
        const meta = container.ownerDocument.createElement("p");
        meta.textContent = `Type: ${item.serviceType} | Languages: ${item.languages.join(", ").toUpperCase()} | Step-free: ${item.stepFreeAccess ? "Yes" : "No"} | Telehealth: ${item.telehealthAvailable ? "Yes" : "No"} | Evening: ${item.eveningHours ? "Yes" : "No"}`;
        const hrs = container.ownerDocument.createElement("p");
        hrs.textContent = `Mon–Fri: ${item.hours.mon_fri} · Sat: ${item.hours.sat} · Sun: ${item.hours.sun}`;
        card.append(h3, meta, hrs);
        container.append(card);
      }
    },
  },
};
