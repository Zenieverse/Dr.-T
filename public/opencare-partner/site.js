// Mounts the official browser runtime for the OpenCare Partner Directory (Demo).
// When no visitor key or publisher-funded model is configured, the public partner
// site switches to a deterministic, local-only assistant. Directory fixtures and
// search remain usable without an external model, account, or API credential.
import { PartnerApp } from "./js/partner-data.js";

export class PartnerAssistantMount {
  static GREETING =
    "I can search this synthetic demonstration directory for service types, hours, languages, step-free access, telehealth, and evening hours. This is not a real healthcare provider.";

  static DIALOGS = {};

  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  static showLocalDemo(root) {
    root.replaceChildren();
    root.hidden = false;
    const panel = this.element("section", undefined, "partner-local-demo");
    const heading = this.element("h3", "No-key demonstration assistant");
    const intro = this.element(
      "p",
      "This assistant searches the published synthetic directory locally in your browser. No API key, sign-in, or external AI request is needed."
    );
    const label = this.element("label", "Ask about services, language, accessibility, telehealth, or hours.");
    label.htmlFor = "partner-demo-query";
    const input = this.element("input");
    input.id = "partner-demo-query";
    input.type = "search";
    input.placeholder = "e.g. Vietnamese-speaking services with telehealth";
    input.autocomplete = "off";
    const actions = this.element("div", undefined, "partner-demo-actions");
    const search = this.element("button", "Search demo directory");
    search.type = "button";
    const all = this.element("button", "Show all listings");
    all.type = "button";
    all.className = "secondary";
    actions.append(search, all);
    const results = this.element("div", undefined, "partner-demo-results");
    results.setAttribute("aria-live", "polite");
    const run = (query = "") => {
      const q = query.toLowerCase();
      const criteria = {
        serviceType: q.includes("primary") ? "primary_care_navigation"
          : q.includes("coordination") ? "care_coordination"
          : q.includes("follow-up") || q.includes("follow up") ? "follow_up_support"
          : q.includes("telehealth") ? "telehealth_guidance" : "all",
        language: q.includes("vietnamese") || q.includes("vietnamese-speaking") ? "vi"
          : q.includes("spanish") ? "es"
          : q.includes("english") ? "en" : undefined,
        requireStepFree: /step.?free|wheelchair|accessible/.test(q),
        requireTelehealth: q.includes("telehealth"),
        requireEveningHours: /evening|after.?hours/.test(q),
      };
      const response = PartnerApp.page.searchServices(criteria);
      results.replaceChildren();
      const summary = this.element("p",
        response.ok ? `${response.matchCount} synthetic listing(s) matched. No live provider was contacted.`
          : response.reason
      );
      results.append(summary);
      for (const item of response.listings || []) {
        const card = this.element("article", undefined, "partner-demo-result");
        card.append(
          this.element("h4", item.name),
          this.element("p", `Service: ${item.serviceType.replace(/_/g, " ")} · Languages: ${item.languages.join(", ").toUpperCase()}`),
          this.element("p", `Step-free: ${item.stepFreeAccess ? "Yes" : "No"} · Telehealth: ${item.telehealthAvailable ? "Yes" : "No"} · Evening hours: ${item.eveningHours ? "Yes" : "No"}`),
          this.element("p", `Hours — Mon–Fri: ${item.hours.mon_fri}; Sat: ${item.hours.sat}; Sun: ${item.hours.sun}`),
          this.element("p", item.bookingPolicy)
        );
        card.append(this.element("small", `Demo fixture ID: ${item.id}`));
        results.append(card);
      }
      if (!response.listings?.length) {
        results.append(this.element("p", "No listings match those filters. Try a broader search or show all listings."));
      }
    };
    search.addEventListener("click", () => run(input.value));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") run(input.value);
    });
    all.addEventListener("click", () => { input.value = ""; run(""); });
    panel.append(heading, intro, label, input, actions, results);
    root.append(panel);
    run("");
  }

  static needsKey(engine) {
    return (
      !engine.mockLLM &&
      !engine.publisherFundedLLM &&
      (!engine.byokKey || engine.byokKey === "demo")
    );
  }

  static async start() {
    const listEl = document.querySelector("#demo-listings");
    if (listEl) PartnerApp.page.renderListings(listEl);

    const status = document.querySelector("#assistant-status");
    const appRoot = document.querySelector("#agent-app");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      PartnerAssistantMount.engine = booted.engine;
      if (this.needsKey(booted.engine)) {
        if (status) status.textContent =
          "No AI provider key configured — local demonstration mode is ready. The directory remains fully usable without a key.";
        this.showLocalDemo(appRoot);
      } else {
        if (status) status.textContent =
          "AI assistant connected. The directory contains synthetic demonstration listings only.";
        this.greet();
      }
      return booted.engine;
    } catch (error) {
      console.error("Partner Directory assistant startup failed", error);
      if (status) status.textContent =
        "AI assistant unavailable — local demonstration mode is ready. No API key is required to browse or search the synthetic directory.";
      if (appRoot) this.showLocalDemo(appRoot);
      return null;
    }
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = PartnerAssistantMount.GREETING;
  }
}

if (typeof window !== "undefined") {
  await PartnerAssistantMount.start();
}
