# Presage VitalGarden — Round Two Product Overview (`v2.0.0-r2`)

**Presage SmartSpectra SDK Challenge — Round Two (December 2026)**  
**Platform:** Dr. T by Zenieverse (`https://github.com/Zenieverse/Dr.-T`)  
**Dedicated Route / Tab:** `vitalgarden` (`?tab=vitalgarden` / `#vitalgarden`)

---

## 1. What Is Presage VitalGarden?

**Presage VitalGarden** (*Grow Your Living Garden*) is an interactive, non-diagnostic botanical wellbeing sanctuary combining real-time contactless physiological sensing from **`@smartspectra/node-sdk` (v3.4.0)** with a 100% camera-free **Mindfulness Studio**. Synthetic test simulation helpers are strictly isolated to automated verification tests and inaccessible from the production user journey.

Rather than pushing clinical vitals targets, VitalGarden translates verified live sensing—pulse rate, breathing cadence, breathing amplitude/phase trace, HRV, and facial expression—into calm environmental feedback inside a responsive SVG sanctuary:

- **Living Sanctuary Scene (`VitalGardenScene`):** Canopy respiration sway driven by live breathing phase/rate, pond ripples modulated by pulse/HRV rhythm, 4 botanical zones, 4 weather layers (`Morning Mist`, `Sunbeams`, `Gentle Rain`, `Twilight Fireflies`), Pause/Resume and always-visible Stop controls, and an optional 4–6 visual breathing pacer.
- **Camera-Free Mindfulness Studio (`VitalGardenMindfulness`):** Always-available 1-minute breathing pause, 3-minute breathing session, and 5-minute guided meditation with zero camera hardware or API credential requirements.
- **Participation-Only Progression & Personal Goals (`evaluateGardenProgression`):** Five botanical seed varieties, five tree growth stages (`First Sprout` through `Ancient Sanctuary`), four garden zones, wildflowers, daily streaks, self-chosen daily/weekly minute goals, and 7 achievements unlock strictly from **time spent and completed sessions**—never from physiological performance.
- **Granular 19-State SDK Diagnostics:** Distinguishes `CREDENTIAL_NOT_CONFIGURED`, `AUTHENTICATION_FAILED`, `RUNTIME_UNSUPPORTED`, `SDK_NOT_INSTALLED`, `SDK_UNAVAILABLE`, `CONSENT_REQUIRED`, `CAMERA_PERMISSION_REQUIRED`, `CAMERA_UNAVAILABLE`, `SIGNAL_INITIALIZING`, `SIGNAL_ACQUIRING`, `SIGNAL_QUALITY_INSUFFICIENT`, `LIVE_READY`, `LIVE_RUNNING`, `PAUSED`, `SIGNAL_UNAVAILABLE`, `SESSION_STOPPED`, `DEMO_MODE`, and `ERROR`.

---

## 2. How VitalGarden Differs From Round One

VitalGarden was designed and built as a genuinely new Round Two application alongside—not replacing—Round One work in Dr. T:

| Dimension | Round One (`Presage Sense` & `Health Alert Mini`) | Round Two (`Presage VitalGarden v2.0.0-r2`) |
| --- | --- | --- |
| **Core Experience** | Telemetry vitals reader (`PresageSenseModule`) & health alerting (`HealthAlertCompanionModule`) | Interactive botanical sanctuary (`VitalGardenApp`) with live sensing, Camera-Free Mindfulness Studio, personal goals, and pause/resume |
| **Signal Usage** | Direct numeric display & wellness alert evaluation | Expressive botanical motion & water synchrony alongside timestamped signal cards & validation coaching |
| **Progression Model** | None / session logs | Participation-only growth across 5 tree stages, 5 seeds, 4 zones, daily streaks, and self-chosen daily/weekly goals |
| **Privacy & Consent** | Standard session recording (`presage_sense_sessions`) | Versioned Consent Gate (`vg-consent-2026-r2-v2`), `enableTelemetry` opt-out, default-OFF AI reflections, configurable retention (`7/30/90/Manual`), portable JSON export, zero frame persistence |
| **Data Isolation** | Legacy routes `/api/presage/*` & collection `presage_sense_sessions` | Isolated routes `/api/vitalgarden/*` with rate limiting & owner-scoped collections `vitalgarden_sessions` and `vitalgarden_consents` |
| **Demo vs. Live** | Simulated fallback inside widget | Live Camera Garden ONLY for optical sensing (zero synthetic substitution); Camera-Free Mindfulness Studio (`mindfulness`) when resting without camera |

All legacy Round One code (`PresageSenseModule`, `PresageServerService`, `/api/presage/*`, `presage_sense_sessions`, and `HealthAlertCompanionModule`) remains untouched.

---

## 3. Companion Documentation

- Architecture & Granular State Machine: [`docs/VITALGARDEN_ARCHITECTURE.md`](./VITALGARDEN_ARCHITECTURE.md)
- Privacy, Consent, Retention & Security Review: [`docs/VITALGARDEN_CONSENT_AND_DATA_HANDLING.md`](./VITALGARDEN_CONSENT_AND_DATA_HANDLING.md)
- Testing & Live Verification Guide: [`docs/VITALGARDEN_TESTING.md`](./VITALGARDEN_TESTING.md)
- Demo Script & Screenshot Checklist: [`docs/VITALGARDEN_DEMO_SCRIPT.md`](./VITALGARDEN_DEMO_SCRIPT.md)
- DEV Community Submission Draft & Release Notes: [`docs/VITALGARDEN_SUBMISSION.md`](./VITALGARDEN_SUBMISSION.md)
