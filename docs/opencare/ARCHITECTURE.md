# Dr. T OpenCare Network — Architecture

## 1. High-Level System Architecture

```mermaid
flowchart TB
  Visitor["Visitor Browser (BYOK keys + local consent/audit state)"]

  subgraph Host["Dr. T Host (Express + Vite/React)"]
    Tab["React Command Center (?tab=opencare)"]
    MW["OpenCare Static Middleware\n(CORS on exact discovery files,\nCSP on sandbox-worker.js,\ndotfiles: allow, bridge framing)"]
  end

  subgraph SiteA["Standalone Agentic Site: /opencare/"]
    MA["agent-manifest.json + opencare.network.json\n+ links.json + .well-known/nsdeploy*.json"]
    RT["Unchanged Official runtime/ (39 files)"]
    SA["site-actions.js (9 typed actions)"]
    BA["bridge/action-bridge.html\n(2 public non-PII read actions)"]
  end

  subgraph SiteB["Demo Partner Site: /opencare-partner/ (NOT a real provider)"]
    MB["agent-manifest.json + partner_directory.network.json\n+ .well-known/nsdeploy*.json"]
    BB["bridge/action-bridge.html\n(3 public non-PII read actions)"]
    PD["Synthetic Demo Fixtures (4 listings)"]
  end

  LLM["Optional Visitor BYOK Router\n(Otari US/EU, OpenAI, or Gemini OpenAI-compat)"]

  Visitor --> Tab
  Visitor --> SiteA
  Tab -->|"Live CORS fetch"| MA
  Tab -->|"Live CORS fetch"| MB
  Tab -->|"Direct client-side BYOK (never via Dr. T server)"| LLM
  RT -->|"Direct client-side BYOK"| LLM
  MW --> SiteA
  MW --> SiteB
  SiteA -->|"Consent-gated cross-site call\n(closed peer_policy + allowed_peers)"| BB
  BB --> PD
```

## 2. Seven-Agent Network Topology (`opencare.hocon`)

```mermaid
flowchart LR
  User["Visitor Request"] --> Orch["opencare_orchestrator\n(front_man)"]
  Orch --> Intake["health_intake_agent\n(structure criteria)"]
  Orch --> Context["clinical_context_agent\n(plain-language summary,\nnon-diagnostic)"]
  Orch --> Safety["safety_sentinel\n(deterministic rules,\nzero LLM override)"]
  Orch --> Nav["care_navigator\n(administrative checklist)"]
  Orch --> Disc["resource_discovery_agent\n(CORS manifest validation)"]
  Orch --> Consent["consent_guardian\n(PII refusal, versioned consent,\naudit trail)"]
  Orch -.->|"Approved partner only\n(non-PII criteria)"| Partner["partner_directory\n(directory_orchestrator)"]
  Partner --> Access["accessibility_checker"]
```

## 3. Protocol Conformance Mapping

| Requirement | Implementation |
| --- | --- |
| Discovery protocol | `nsdeploy` (`/.well-known/nsdeploy.json`, `/.well-known/nsdeploy-agent.json`) |
| Linking protocol | `nsdeploy-link/v1` (`links.json` + `partner_rules` in `opencare.hocon`) |
| Agent manifest | `public/opencare/agent-manifest.json` (`peer_policy.mode: "closed"`, allow-listed origin) |
| Resolved network file | Compiled with official `build_network.mjs` (`0 errors, 0 warnings`) |
| Reference runtime | Official 39-file `runtime/` copied verbatim without edits |
| Default BYOK router | `https://api.otari.ai/api/v1` (`alibaba/qwen3.8-flash`) |
| Storage isolation | Visitor browser `localStorage` (`drt_opencare_runtime_v1` & `drt_opencare_byok_v1`) |
