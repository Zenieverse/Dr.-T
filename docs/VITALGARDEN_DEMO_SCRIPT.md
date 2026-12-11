# Presage VitalGarden — Demo Script & Screenshot Checklist (`v2.0.0-r2`)

**Target Duration:** ~2 minutes 45 seconds

---

## 1. Walkthrough Script

### [0:00 – 0:25] Sanctuary Home & Round Two Overview
- **Visual:** Open `/?tab=vitalgarden` on **Sanctuary Home**. Highlight the **Live Camera Garden**, **Mindfulness Studio (Camera-Free)**, **Demo Simulation**, and **Live SmartSpectra SDK Status** card.
- **Narration:** "Welcome to Presage VitalGarden inside Dr. T—our Round Two build for the SmartSpectra SDK Challenge. VitalGarden brings contactless pulse, breathing, HRV, and facial expression sensing together with a camera-free Mindfulness Studio in a calm, non-diagnostic sanctuary."

### [0:25 – 0:55] Consent Gate, Retention & Privacy Controls
- **Visual:** Open **Consent Gate** (`vg-consent-2026-r2-v2`). Show the six disclosures, `enableTelemetry` SDK switch, default-OFF AI reflections toggle, and retention dropdown (`7 / 30 / 90 days` or Manual).
- **Narration:** "Before the camera is ever touched, users review plain-language disclosures, choose their history retention window, and can turn off SmartSpectra aggregate telemetry. Raw video frames are processed strictly in memory and never stored."

### [0:55 – 1:40] Live Camera Garden (With Pause/Resume) OR Honest Fallback + Demo Mode
- **Visual (With `PRESAGE_API_KEY` + Webcam):** Grant consent -> watch `SIGNAL_INITIALIZING` -> `SIGNAL_ACQUIRING` -> `LIVE_RUNNING` -> demonstrate canopy breathing, pond ripples, validation coaching, **Pause / Resume**, and **Stop Session**.
- **Visual (Without Key / Webcam):** Show honest `CREDENTIAL_NOT_CONFIGURED` diagnostic banner and switch cleanly to **Demo Simulation** with its permanent amber banner (`DEMO MODE — SIMULATED DATA — NOT LIVE PRESAGE MEASUREMENTS`).

### [1:40 – 2:15] Camera-Free Mindfulness Studio & Personal Goals
- **Visual:** Switch to **Mindfulness Studio** -> preview the 1-minute, 3-minute, and 5-minute guided breathing programs -> show the 4–6 visual pacer -> open **Goals & Seeds** to show self-selected daily minute targets, streak badge, seeds, and 5 tree growth stages.
- **Narration:** "Anyone can also use the 100% camera-free Mindfulness Studio. Every seed and tree stage grows strictly from time spent and returning consistently—never by hitting heart-rate targets."

### [2:15 – 2:45] History Filtering, Retention & Scope Transparency
- **Visual:** Open **History** showing `Live Camera`, `Mindfulness`, and `Demo Simulation` filter tabs -> briefly open **Help & Scope** (`VitalGarden v2.0.0-r2`) showing known limitations and non-diagnostic terms.

---

## 2. Submission Screenshot Checklist

Capture and attach these 6 clean screenshots before publishing:
1. `01-sanctuary-home.png` — Sanctuary Home showing live SDK status & 3 mode entry buttons.
2. `02-consent-gate.png` — Explicit Consent Gate (`vg-consent-2026-r2-v2`) with disclosures & retention selector.
3. `03-live-garden-signals.png` — Live Camera Garden with `LIVE_RUNNING` signal cards & timestamps (requires `PRESAGE_API_KEY` + webcam).
4. `04-demo-mode-banner.png` — Demo Simulation showing the permanent amber `DEMO MODE` disclaimer banner.
5. `05-mindfulness-studio.png` — Camera-Free Mindfulness Studio 4–6 pacer & 1m/3m/5m programs.
6. `06-goals-and-help.png` — Personal Goals & Seeds progression plus Help & Known Limitations page.
