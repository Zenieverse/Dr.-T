# Presage VitalGarden v2.0.0-r2 — Release Evidence Directory

**Status:** Infrastructure Ready — Physical-camera capture `NOT STARTED` (held until physical webcam acceptance passes on Development).

> Do **not** commit empty placeholder images or fabricated video links. Capture genuine screenshots and video directly from an authenticated browser session with a real webcam and server-side `PRESAGE_API_KEY`.

---

## Target Capture Environments

1. **Development (Capture First):**
   `https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=vitalgarden`
2. **Shared Preview (Publish & Smoke-Test Only After Development Acceptance Passes):**
   `https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=vitalgarden`

---

## Required Screenshot Files (Save Here)

Place the 6 genuine PNG captures inside `docs/evidence/vitalgarden/` with these exact filenames:

| File | Required UI State & Verification Criteria | Capture Status |
| :--- | :--- | :--- |
| `01-home.png` | **Sanctuary Home (`?tab=vitalgarden`)** showing `VitalGarden v2.0.0-r2`, SmartSpectra SDK `v3.4.0` readiness (`LIVE_READY`), **Live Camera Garden**, **Mindfulness Studio (Camera-Free)**, and **zero simulated vitals**. | `NOT STARTED` |
| `02-consent.png` | **Explicit Consent Gate (`vg-consent-2026-r2-v2`)** displaying disclosures, retention window selector (`7 / 30 / 90 days` or `Manual Only`), SmartSpectra aggregate telemetry switch, and default-OFF AI reflection toggle before camera activation. | `NOT STARTED` |
| `03-live-camera.png` | **Live Camera Capture (`SIGNAL_ACQUIRING`)** immediately after granting consent and webcam permission, showing active video preview alongside visible **Pause** and **Stop** controls. | `NOT STARTED` |
| `04-live-measurements.png` | **Verified Decoded Sensing (`LIVE_RUNNING`)** from a consenting human subject showing fresh decoded SmartSpectra breathing metrics (`breathing.rate` RPM, `breathing.amplitude`, `breathing.upperTrace`) with valid timestamps (`< 6s` old), responsive botanical canopy animation, `authVerified: true` on `/api/vitalgarden/status`, and Pulse/HRV/Expression cards honestly marked `UNAVAILABLE` (`—`) on CPU-only Linux (or decoded when run on a Vulkan-capable GPU host). | `NOT STARTED` |
| `05-mindfulness-studio.png` | **Camera-Free Mindfulness Studio** with webcam off, showing the 4–6 visual breathing pacer, `1m / 3m / 5m` presets, and participation-only botanical progression. | `NOT STARTED` |
| `06-privacy-and-consent-withdrawal.png` | **Privacy & Consent Withdrawal** showing inline **Withdraw Consent & Revoke Camera** confirmation, hardware camera indicator turned off, and subsequent live start blocked until re-consented. | `NOT STARTED` |

---

## Required Walkthrough Video (2–3 Minutes)

Follow [`docs/VITALGARDEN_DEMO_SCRIPT.md`](../../VITALGARDEN_DEMO_SCRIPT.md) (`~2m 45s`) using an unedited screen + webcam recording from the authenticated browser:

1. **[0:00 – 0:25]** Sanctuary Home & SmartSpectra v3.4.0 readiness (`LIVE_READY`).
2. **[0:25 – 0:55]** Explicit Consent Gate (`vg-consent-2026-r2-v2`), retention selection, and default-OFF AI reflection.
3. **[0:55 – 1:40]** Live webcam sensing (`SIGNAL_ACQUIRING` → `LIVE_RUNNING`), genuine decoded metrics, **Pause / Resume**, **Retry Live Camera Check**, **Stop**, and **Withdraw Consent & Revoke Camera** (plus optional Round One ↔ Round Two cross-tab verification on `?tab=presagesense`).
4. **[1:40 – 2:15]** Camera-Free Mindfulness Studio (`1m / 3m / 5m`) & participation-only tree/seed progression.
5. **[2:15 – 2:45]** History filters (`All`, `Live Camera`, `Mindfulness Studio`), JSON export, and `Help & Scope`.

### Security & Redaction Checklist Before Publishing Video / Screenshots
- Verify **no `PRESAGE_API_KEY` or `GEMINI_API_KEY`** values appear in any frame, browser DevTools network tab, or terminal window.
- Do not expose `sessionToken` capability headers or private account emails/UIDs in DevTools captures.
- Confirm `04-live-measurements.png` captures genuine decoded metrics (`LIVE_RUNNING`) rather than `DEMO_MODE` or unavailable placeholders.
