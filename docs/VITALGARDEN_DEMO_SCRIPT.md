# Presage VitalGarden — Demo Script & Screenshot Checklist (`v2.0.0-r2`)

**Target Duration:** ~2 minutes 45 seconds  
**Framing Reminder:** Show real decoded CPU breathing telemetry (`breathing.rate`, `breathing.amplitude`, `breathing.upperTrace`) and keep unavailable Pulse/HRV/Expression cards visible with `—` (`UNAVAILABLE`) and the CPU capability notice—never substitute simulated data during Live Camera walkthroughs.

---

## 1. Walkthrough Script

### [0:00 – 0:25] Sanctuary Home & Runtime Readiness
- **Visual:** Open `/?tab=vitalgarden` on **Sanctuary Home**. Point out **Live SmartSpectra SDK Status** (`LIVE_READY`), the explicit metric list (`breathing.rate, breathing.amplitude, breathing.upperTrace`), and the CPU capability notice explaining why breathing runs in CPU mode while pulse/HRV/expressions require a compatible inference runtime.
- **Narration:** "Welcome to VitalGarden—a living garden powered by human breathing inside Dr. T. Powered by `@smartspectra/node-sdk` v3.4.0, VitalGarden turns contactless respiratory sensing and camera-free mindfulness into a calm, non-diagnostic sanctuary."

### [0:25 – 0:55] Consent Gate, Retention & Privacy Controls
- **Visual:** Click **Enter Live Camera Garden** to open **Consent Gate** (`vg-consent-2026-r2-v2`). Highlight the six plain-language disclosures, the `enableTelemetry` switch (explicitly OFF by default, overriding the upstream SDK default), default-OFF AI reflections switch, and retention selector (`7 / 30 / 90 days` or `Manual Only`).
- **Narration:** "Before the camera is ever requested, users review clear disclosures—including upstream Presage API processing limits—choose how long summaries are kept, and see aggregate SDK telemetry defaulting OFF unless opted in. Video frames are processed strictly in RAM and never stored."

### [0:55 – 1:45] Live Camera Garden (Real CPU Breathing Sensing & 12-Stage Diagnostics)
- **Visual (Authenticated Browser + Physical Webcam):** Grant consent -> point out the visible mirrored self-view with face & upper-chest guide -> watch `SIGNAL_ACQUIRING` transition to `LIVE_RUNNING` once steady breathing rate/amplitude/trace decode -> show measured capture/transport FPS (`>= 24 FPS`), `authVerified: true`, canopy breathing responding gently to real upper-chest motion, and **Pause / Resume** -> cover or step out briefly to demonstrate honest `SIGNAL_QUALITY_INSUFFICIENT` recovery coaching -> click **Stop Session** and verify the webcam indicator light turns off.
- **Narration:** "Once framed in steady light, 240x180 RGB frames stream at 24–30 FPS into SmartSpectra custom input. As genuine breathing packets decode, the canopy breathes with you—while unavailable pulse and HRV cards stay honestly marked unavailable rather than faking zeros."

### [1:45 – 2:15] Camera-Free Mindfulness Studio & Goals
- **Visual:** Open **Mindfulness Studio** -> preview the 1-minute, 3-minute, and 5-minute guided pauses and the 4–6 visual pacer -> open **Goals & Seeds** showing self-selected minute targets, UTC daily streaks, seeds, and 5 tree stages.
- **Narration:** "No camera is required to tend your garden. Mindfulness Studio offers 1–5 minute camera-free sessions where your tree grows strictly from consistent practice."

### [2:15 – 2:45] History, Consent Revocation & Scope Transparency
- **Visual:** Open **History** (`All` / `Live Camera` / `Mindfulness Studio` filters + **Export JSON**) -> open **Consent & Privacy** to show one-click **Withdraw Consent & Revoke Camera** -> briefly visit **Help & Scope** (`v2.0.0-r2`) showing non-diagnostic disclaimers and known limitations.

---

## 2. Genuine Screenshot Checklist (Capture After Physical Camera Acceptance)

1. `01-home.png` — Sanctuary Home showing `LIVE_READY`, requested CPU breathing metrics, and CPU capability notice.
2. `02-consent.png` — Explicit Consent Gate (`vg-consent-2026-r2-v2`) with disclosures & retention selector.
3. `03-live-camera.png` — Active live camera session with visible mirrored preview, framing guide, measured FPS, and Pause/Stop controls (`SIGNAL_ACQUIRING`).
4. `04-live-measurements.png` — `LIVE_RUNNING` with real timestamped Breathing Rate (RPM) + 12-stage diagnostics (`authVerified: true`) and honest `UNAVAILABLE` Pulse/HRV/Expression cards.
5. `05-mindfulness-studio.png` — Camera-Free Mindfulness Studio 4–6 pacer & 1m/3m/5m programs.
6. `06-privacy-and-consent-withdrawal.png` — Privacy Settings & live consent withdrawal confirmation.
