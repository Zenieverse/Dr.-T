# Security, Privacy, Safety & Consent Model

## 1. Deterministic Safety Boundaries (Zero Autonomous LLM Authority)

Emergency and urgent escalation checks run exclusively in deterministic regex rules (`OpenCareSafetyEngine.evaluate()` in `public/opencare/js/opencare-core.js` and mirrored in `src/modules/opencare/services/opencareClient.ts`).

- **Emergency escalation cues** (chest pain/pressure, severe shortness of breath, stroke signs, uncontrolled bleeding/seizure, self-harm/overdose, severe allergic reaction) immediately halt automated care-navigation delegation and instruct the visitor to contact local emergency services (911 US/Canada, 115 Vietnam, 112 EU/UK).
- **Urgent clinician review cues** (high fever, rapidly worsening symptoms, adverse medication reactions) advise prompt licensed clinician review.
- **Non-diagnostic notice** is attached to every plan and safety result.

## 2. Data Minimization & PII Refusal

Before creating a care-navigation plan or recording a partner consent decision:

- Free-text goals are checked for email addresses, phone numbers, and SSN/national ID patterns and refused when matched.
- Proposed partner `sharedFields` are checked against `/(name|email|phone|ssn|dob|birth|address|mrn|patient|diagnosis|record)/i`, catching both `camelCase` (`patientEmail`) and `snake_case` (`date_of_birth`).
- Only non-personal service criteria (`serviceType`, `language`, `requireStepFree`, `requireTelehealth`, `requireEveningHours`) may be sent to partner directories.

## 3. Explicit Consent & Optimistic Concurrency

- Visitors preview the exact origin, purpose, and payload fields before approving or declining.
- `record_consent_decision` requires `expectedVersion` matching the current store version to prevent stale approvals.
- Approved origins can be revoked at any time for future requests.
- Every plan creation, manifest discovery, and consent decision appends an entry to the browser-local audit log (`drt_opencare_runtime_v1`).

## 4. Closed Peer Policy & Static Hosting Hardening

- `public/opencare/agent-manifest.json` declares `peer_policy.mode: "closed"` and restricts cross-origin calls to explicit `allowed_peers`.
- `server.impl.ts` sets:
  - `Access-Control-Allow-Origin: *` **only** on the exact public discovery files (`agent-manifest.json`, `*.network.json`, `links.json`, `agent-mcp.json`, `/.well-known/nsdeploy.json`, `/.well-known/nsdeploy-agent.json`) and removes CORS headers on other files in `/opencare/` and `/opencare-partner/`.
  - `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on both `runtime/sandbox-worker.js` files.
  - `dotfiles: 'allow'` so `/.well-known/` files resolve cleanly.
  - `X-Frame-Options` removed and framing permitted under `/bridge/*` only.

## 5. Bring-Your-Own-Key (BYOK) Privacy

- No LLM API keys are bundled in `public/opencare/`, `public/opencare-partner/`, or React source files.
- Keys entered in Model Settings are stored exclusively in visitor `localStorage` (`drt_opencare_byok_v1`), never forwarded to Dr. T servers, and can be deleted in one click via **Delete Saved Key**.
- Existing Dr. T Firestore security rules (`firestore.rules`) remain untouched and hardened.
