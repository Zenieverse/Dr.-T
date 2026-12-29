// Mounts the official Cognizant AI Labs agentic-web browser runtime for Dr. T OpenCare Network.
import { OpenCareApp } from "./js/opencare-core.js";

export class OpenCareAssistantMount {
  static GREETING =
    "Welcome to Dr. T OpenCare Network. I coordinate 7 specialized non-diagnostic care-navigation agents, deterministic safety boundary checks, explicit consent records, and partner directory lookups. Add your own AI provider key in AI model settings below to run live turns in your browser.";

  static DIALOGS = {
    record_consent_decision: {
      title: "Record this consent decision?",
      sentence:
        "This writes an auditable consent entry in your browser workspace for the partner origin and minimal fields listed below.",
      confirm: "Record consent decision",
      decline: "Do not record",
    },
  };

  static async start() {
    OpenCareAssistantMount.renderAgentRoster();
    OpenCareAssistantMount.bindSafetyProbe();

    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      OpenCareAssistantMount.engine = booted.engine;
      OpenCareAssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = OpenCareAssistantMount.review;
      OpenCareAssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = OpenCareAssistantMount.consent;

      const needsKey = OpenCareAssistantMount.needsKey(booted.engine);
      if (status) {
        status.textContent = needsKey
          ? "Assistant ready — add your own AI provider key in AI model settings below to start live turns."
          : "Assistant connected to Dr. T OpenCare Network.";
      }
      if (!needsKey) {
        OpenCareAssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent =
          "The assistant could not load. You can still inspect the agents and run deterministic safety checks above.";
      }
      console.error("OpenCare assistant startup failed", error);
      return null;
    }
  }

  static renderAgentRoster() {
    const grid = document.querySelector("#agent-roster");
    if (!grid) return;
    const { agents } = OpenCareApp.page.getAvailableAgents();
    grid.replaceChildren();
    for (const agent of agents) {
      const card = document.createElement("article");
      card.className = "agent-card";
      const h3 = document.createElement("h3");
      h3.textContent = agent.name;
      const role = document.createElement("span");
      role.className = "agent-role";
      role.textContent = agent.role === "front_man" ? "Front Orchestrator" : "Specialist";
      const p = document.createElement("p");
      p.textContent = agent.description;
      const tools = document.createElement("p");
      tools.className = "agent-tools";
      tools.textContent = `Tools: ${agent.tools.length}`;
      card.append(h3, role, p, tools);
      grid.append(card);
    }
  }

  static bindSafetyProbe() {
    const form = document.querySelector("#safety-probe-form");
    const input = document.querySelector("#safety-probe-input");
    const out = document.querySelector("#safety-probe-output");
    if (!form || !input || !out) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const res = OpenCareApp.page.getSafetyGuidance({ query: input.value });
      out.textContent = res.ok
        ? `[${res.level}] ${res.guidance}`
        : `Refused: ${res.reason}`;
    });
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
      first.textContent = OpenCareAssistantMount.GREETING;
    }
  }

  static reviewDetails(item) {
    const check = OpenCareApp.page.checkConsentDecision(item.arguments || {});
    if (!check.ok) {
      return { refusal: check.reason };
    }
    const norm = check.normalized;
    return {
      "Partner origin": norm.partnerOrigin,
      Decision: norm.decision,
      "Shared fields": norm.sharedFields.length ? norm.sharedFields.join(", ") : "None",
      Purpose: norm.purpose,
      "State version": String(norm.expectedVersion),
    };
  }

  static async review(items) {
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(OpenCareAssistantMount.DIALOGS, item.action)) {
          throw new Error(
            `Nothing ran. "${OpenCareAssistantMount.DIALOGS[item.action].confirm}" requires its own confirmation dialog.`
          );
        }
      }
    }

    let confirmed = false;
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(OpenCareAssistantMount.DIALOGS, items[0].action)) {
      const details = OpenCareAssistantMount.reviewDetails(items[0]);
      if (details.refusal) {
        throw new Error(details.refusal);
      }
      const spec = OpenCareAssistantMount.DIALOGS[items[0].action];
      confirmed = await new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.className = "assistant-review";
        dialog.setAttribute("aria-labelledby", "assistant-review-title");
        const heading = document.createElement("h2");
        heading.id = "assistant-review-title";
        heading.textContent = spec.title;
        heading.tabIndex = -1;
        const sentence = document.createElement("p");
        sentence.textContent = spec.sentence;
        const list = document.createElement("dl");
        for (const [label, value] of Object.entries(details)) {
          const dt = document.createElement("dt");
          dt.textContent = label;
          const dd = document.createElement("dd");
          dd.textContent = String(value);
          list.append(dt, dd);
        }
        const confirmButton = document.createElement("button");
        confirmButton.textContent = spec.confirm;
        confirmButton.addEventListener("click", () => dialog.close("confirm"));
        const declineButton = document.createElement("button");
        declineButton.className = "assistant-decline";
        declineButton.textContent = spec.decline;
        declineButton.addEventListener("click", () => dialog.close("decline"));
        dialog.addEventListener("close", () => {
          const ok = dialog.returnValue === "confirm";
          dialog.remove();
          resolve(ok);
        });
        dialog.append(heading, sentence, list, confirmButton, declineButton);
        document.body.append(dialog);
        dialog.showModal();
      });
    } else {
      confirmed = await OpenCareAssistantMount.defaultReview(items);
    }

    OpenCareAssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = OpenCareAssistantMount.defaultConsent(info);
    const decision = await answer;
    OpenCareAssistantMount.keepFocusInChat();
    return decision;
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await OpenCareAssistantMount.start();
}
