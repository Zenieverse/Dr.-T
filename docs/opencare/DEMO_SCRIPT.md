# Dr. T OpenCare Network — Narrated Demo Script (< 2 Minutes)

**Target length:** 1 minute 50 seconds  
**Tone:** Calm, clear, factual, zero hype. Disclose clearly that the partner directory uses synthetic demonstration data.

---

**[0:00 – 0:15] Problem & Vision**  
*Screen:* Open Dr. T at `/?tab=opencare` (Network Overview tab).  
*Narration:* "Finding accessible, multilingual care often means clicking through disconnected clinic websites with no shared privacy boundary. Dr. T OpenCare Network turns Dr. T into a conforming Open Agentic Web node using the official `nsdeploy` protocol: one open web, many trusted agents, better coordinated care."

**[0:15 – 0:35] 7 Specialized Agents & Standalone Site**  
*Screen:* Click **Agent Explorer**, briefly highlight `opencare_orchestrator`, `safety_sentinel`, and `consent_guardian`. Then click **Open Standalone Agentic Site** (`/opencare/`).  
*Narration:* "Our network publishes seven specialized agents and nine typed website actions via standard `agent-manifest.json` and `.well-known/nsdeploy.json` files. The standalone bundle uses the unchanged official reference runtime and exposes only two non-personal read actions on its cross-origin bridge."

**[0:35 – 0:55] Live Open Web Discovery**  
*Screen:* Return to `/?tab=opencare`, click **Open Web Discovery**, click **Probe /opencare-partner/ (Demo Partner)** to validate the manifest live over CORS.  
*Narration:* "In Open Web Discovery, Dr. T fetches and validates an independently hosted demonstration partner manifest live over CORS—showing its front agent, declared actions, and bridge status. We label it clearly: it is a synthetic demonstration directory, not a real healthcare provider."

**[0:55 – 1:20] Safety Sentinel & PII Refusal**  
*Screen:* Click **Care Coordination**. Click **Test Emergency Boundary** and run it; show immediate red emergency escalation and halted delegation. Then click **Test PII Refusal** and show email rejection.  
*Narration:* "Safety boundaries never rely on autonomous LLM judgment. When emergency cues like chest pain appear, our deterministic Safety Sentinel stops delegation and directs the visitor to local emergency services. Personal identifiers like emails or phone numbers are refused before storage or partner lookup."

**[1:20 – 1:42] Consent Gate & Demo Partner Match**  
*Screen:* Click **Sample: Telehealth VI**, run **Safety Screen & Create Plan**, review the minimal non-PII JSON payload preview, and click **Approve & Query Demo Partner**. Then click **Trust & Consent** to show the audit trail and revoke button.  
*Narration:* "For non-emergency navigation, the Care Navigator builds a local checklist, then pauses at a field-by-field consent preview containing zero personal data. Approving queries the synthetic directory for Vietnamese telehealth options and writes a revocable record into the local audit log."

**[1:42 – 1:50] Local BYOK & Closing**  
*Screen:* Briefly flash **Model Settings** (showing Otari US default & browser-only notice) and **Impact Dashboard** (real session counters).  
*Narration:* "Any API key stays strictly inside the visitor's browser, and every metric comes from real local session records. Thank you for reviewing Dr. T OpenCare Network."
