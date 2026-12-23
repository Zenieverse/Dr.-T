# VitalGarden R2 — Market Readiness & Demo Pack

**Status:** Planning and disclosure pack; not a certification, clinical validation, or completed release.
**Last updated:** 2026-12-23
**Current product:** Dr. T VitalGarden v2.0.0-r2

## 1. Product definition

VitalGarden is a two-mode wellbeing experience within Dr. T:

- **Live Camera Garden:** optional, consent-led contactless respiratory wellness sensing using Presage SmartSpectra where the device, browser and server runtime support it.
- **Mindfulness Studio:** camera-free guided breathing and mindfulness.

Initial positioning: a privacy-conscious respiratory wellness and mindfulness experience. It is not a diagnostic, treatment, emergency-response or clinical-monitoring product.

## 2. Release status and evidence boundary

The GitHub main release gate passed for the commit reported as 00fcb295510c539d4187e3b5c2ffae2eb80c570b. The deployment report says the Development service is live and its local health endpoints returned HTTP 200. Shared Preview was not freshly published by the agent. Physical camera acceptance remains blocked/unverified.

Do not confuse:
- LIVE_READY: runtime/key configuration is available.
- LIVE_RUNNING plus a genuine decoded packet: a live SDK session has produced a measurement.
- authVerified: true: only acceptable as evidence when observed during a genuine decoded session.
- Passing automated tests: not proof of physical camera acceptance, clinical accuracy, privacy compliance or commercial readiness.

## 3. Demo recording script (2:30–2:55)

**Recording rule:** use the real deployed application and real SDK output. Never replace biometric readings with mock data, animations or edited values. If live decoding cannot be acquired, record the blocker and do not claim success.

### Before recording
- Publish the reviewed build to Shared Preview and record source SHA and active revision.
- Use a camera-enabled desktop browser and a consenting adult participant.
- Close unrelated tabs and notifications; do not expose identifiers, credentials or personal data.
- Confirm consent wording matches actual data handling.
- Ensure adequate lighting, stable framing and network.
- Capture six genuine screenshots separately.

### 0:00–0:25 — Introduce
Show Dr. T → VitalGarden. Say: “VitalGarden is a two-mode wellbeing experience. Live Camera Garden offers optional contactless respiratory sensing where supported. Mindfulness Studio remains available without a camera. This is a non-diagnostic wellness experience.”

### 0:25–0:50 — Consent
Show the consent gate before requesting camera permission. Explain camera use, processing, retention, optionality and revocation. Grant consent only after the participant has read and agreed.

### 0:50–1:40 — Real SmartSpectra session
Show visible self-view, actual respiratory metrics and timestamps. State the exact metric set supported by the deployed runtime. Show LIVE_RUNNING and authVerified: true only if genuinely observed during decoded packets. Do not imply unavailable pulse, HRV or expression metrics are measured.

### 1:40–2:05 — Freshness
Interrupt the signal and demonstrate expiry after the documented six-second freshness window. Explain that stale readings are removed rather than displayed as current.

### 2:05–2:30 — Mindfulness Studio
Show camera-free 1-, 3- and 5-minute experiences. Explain that camera permission is not needed.

### 2:30–2:50 — Stop and revoke
Stop capture and revoke consent. Show preview stops, camera indicator turns off, session is invalidated and post-revocation frame submissions are rejected.

### 2:50–2:55 — Close
“VitalGarden: a calmer way to explore breathing and mindfulness, with consent, transparency and honest limitations.”

### Six genuine screenshot requirements
1. Consent gate before permission.
2. Active visible camera preview after consent.
3. Genuine decoded respiratory metric and timestamp.
4. authVerified: true during the genuine decoded session.
5. Stale-signal expiry after the freshness window.
6. Stop/revoke and post-revoke rejection.

Keep originals unaltered. Record capture date, deployed revision and filename in an evidence manifest. Remove personal identifiers from captures without altering technical evidence.

## 4. Privacy and data handling — publication checklist

Before publishing a privacy notice, verify the deployed source, cloud configuration, Presage agreement and actual logging behavior.

Explain to users:
- Why camera access is requested and which signals are attempted.
- That camera use is optional and Mindfulness Studio works without it.
- What is processed in the browser, application server and by vendors.
- Whether derived metrics, session diagnostics or preferences are stored.
- Actual retention, deletion and backup-expiry behavior.
- Whether optional AI reflection or vendor telemetry is enabled.
- How to stop capture, revoke consent and request deletion.

The implementation dossier describes transient in-memory frame processing, no intentional video storage, SDK telemetry disabled by default, and optional AI reflection off by default. These must be verified against the deployed build, proxy/logging pipeline, vendor contract and environment before making unconditional public promises. Identify actual subprocessors and processing regions. Do not infer data residency from the Cloud Run region alone.

## 5. Security and threat-model acceptance

| Risk | Required control | Evidence before launch |
|---|---|---|
| Secret exposure | Server-side secret storage; client-bundle and log scan | Secret scan and bundle inspection |
| Cross-user access | Authenticated owner scope on every session/frame operation | Two-account negative authorization tests |
| Replay after revocation | Invalidate session/capability and reject later frames | Live revocation and replay test |
| Malformed/oversized frames | Schema validation, size bounds and rate limiting | Boundary and abuse tests |
| Stale/misleading readings | Timestamp validation and freshness expiry | Physical browser interruption test |
| Native SDK failure | Serialized lifecycle and deterministic cleanup | Restart, stress and error-path tests |
| Sensitive logs | Redact tokens, frames and unnecessary identifiers | Inspect application and cloud logs |
| Supply-chain risk | Lockfile and dependency vulnerability review | Dependency audit |

Also verify TLS, IAM least privilege, backup/deletion workflow, incident response owner and support contact. Do not claim HIPAA, SOC 2, ISO 27001, penetration-test certification or other compliance without a correctly scoped audit/certification.

## 6. Supported-platform policy

Do not mark a browser/device as supported merely because the page loads. Test camera permission, visible preview, frame transport, SDK decoding, stale expiry, recovery, stop/revoke and accessibility on each target combination.

| Platform | Current status |
|---|---|
| Desktop Chrome / Edge | Physical acceptance pending |
| Desktop Safari | Physical acceptance pending |
| iPad Safari | Physical acceptance pending |
| iPhone Safari | Physical acceptance pending |
| Android Chrome | Physical acceptance pending |

The supplied deployment report describes Linux x64 CPU mode without Vulkan. The currently requested metrics are respiratory outputs: breathing.rate, breathing.amplitude and breathing.upperTrace. Cardio and facial-expression metrics are unavailable unless a compatible inference runtime is positively detected and validated. Never show unavailable values as zero or normal.

## 7. Private beta and validation plan

### Stage 0 — Engineering acceptance
- Automated checks pass on the exact release SHA.
- Shared Preview is freshly published and revision recorded.
- A consenting adult completes a real browser camera session.
- Genuine SmartSpectra 3.4.0 respiratory packets and timestamps are visible.
- authVerified is true only during valid decoded session evidence.
- Stale readings expire; stop/revoke releases camera and rejects later frames.
- Six genuine screenshots and an unedited demo recording are captured.

### Stage 1 — Usability beta
Run a small, voluntary, opt-in beta with adults. Keep it non-clinical and provide the camera-free alternative. Measure onboarding comprehension, consent understanding, signal acquisition success, interruption/recovery, stop/revoke reliability, browser compatibility, accessibility and user understanding of limitations. Minimize collection and define retention/deletion before recruitment.

### Stage 2 — Technical validation
Test across device models, lighting, distance, motion, camera quality and network conditions. For accuracy claims, use an appropriate reference instrument and qualified study design. Report sample size, protocol, exclusions, confidence intervals, failure cases and limitations. Usability tests do not establish clinical accuracy.

### Stage 3 — Clinical/regulatory pathway
Before clinical claims or healthcare deployment, obtain specialist advice in each target jurisdiction on intended purpose, device classification, clinical evaluation, quality management, privacy and post-market responsibilities.

## 8. Commercial strategy — hypotheses, not validated demand

Potential segments to validate one at a time:
- Individual wellness users.
- Wellness studios or employee wellbeing programs.
- Healthcare organizations only for non-clinical pilots after privacy, security, procurement and regulatory review.

Business model options:
- Freemium individual experience.
- Paid wellness subscription.
- B2B wellness license.
- Dr. T platform add-on.

Do not set final pricing until Presage commercial rights and fees, cloud compute, storage, optional AI, payment fees, taxes, support and regional costs are known. Confirm SDK licensing, usage limits, redistribution terms and vendor obligations.

### Claims policy
Only make claims supported by evidence: optional camera sensing, guided mindfulness, and actual supported respiratory outputs. Do not claim diagnosis, disease detection, clinical-grade accuracy, medical-grade vital signs, emergency monitoring, guaranteed outcomes or regulatory clearance without the required evidence and authorization.

## 9. Launch gates

### Competition demo gate
- [ ] Shared Preview freshly published from reviewed main SHA.
- [ ] Authenticated preview health and active revision recorded.
- [ ] Physical camera test passes with genuine decoded packets.
- [ ] Freshness, stale expiry, stop and revocation demonstrated.
- [ ] Six genuine screenshots captured.
- [ ] 2–3 minute demo video recorded.
- [ ] Consent and Data Handling disclosure checked against actual behavior.
- [ ] Official challenge rules, eligibility and submission format rechecked.

### Commercial pilot gate
- [ ] Privacy notice, terms, consent and data-handling disclosures reviewed.
- [ ] Presage and other vendor commercial rights/contracts confirmed.
- [ ] Security review and cross-account authorization tests completed.
- [ ] Supported-device matrix based on actual tests.
- [ ] Support, incident response, monitoring, backups and deletion process ready.
- [ ] Beta usability and technical validation reviewed.
- [ ] Target-market legal and regulatory assessment completed.
- [ ] Unit economics and pricing validated.

## 10. Operational publication rule

Shared Preview publication is a manual Google AI Studio inline Publish action. GitHub CI does not publish Shared Preview. After publication, record the source SHA, Cloud Run service and active revision; authenticate and verify the application and endpoints. An unauthenticated 302 cookie-check redirect is not proof of health. Keep Development, Shared Preview and any future Production environment separate.

**Release decision:** Automated gate passed per the supplied report. Shared Preview publication, physical acceptance, evidence capture and DEV submission remain pending. Commercial launch is not approved by this document.
