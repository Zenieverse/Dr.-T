// Mounts the official browser runtime for the OpenCare Partner Directory (Demo) site.
import { PartnerApp } from "./js/partner-data.js";

export class PartnerAssistantMount {
  static GREETING =
    "I can search this synthetic demonstration clinic directory for hours, languages, step-free access, and telehealth options. This is a demonstration partner, not a real healthcare provider.";

  static DIALOGS = {};

  static async start() {
    const listEl = document.querySelector("#demo-listings");
    if (listEl) {
      PartnerApp.page.renderListings(listEl);
    }

    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      PartnerAssistantMount.engine = booted.engine;
      const needsKey = PartnerAssistantMount.needsKey(booted.engine);
      if (status) {
        status.textContent = needsKey
          ? "Assistant needs your AI provider key. Add it in AI model settings below."
          : "Assistant connected to this demonstration directory.";
      }
      if (!needsKey) {
        PartnerAssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent =
          "The assistant could not load. You can still browse the demonstration listings above.";
      }
      console.error("Partner Directory assistant startup failed", error);
      return null;
    }
  }

  static needsKey(engine) {
    return (
      !engine.mockLLM &&
      !engine.publisherFundedLLM &&
      (!engine.byokKey || engine.byokKey === "demo")
    );
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = PartnerAssistantMount.GREETING;
    }
  }
}

if (typeof window !== "undefined") {
  await PartnerAssistantMount.start();
}
