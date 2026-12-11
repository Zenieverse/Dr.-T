# Dr. T — CMC Market Intelligence Agent

> **Hackathon Identity:** Build with CMC: API Hackathon, Round 2 (`#BuildwithCMC`) · **Track:** AI Agents and Automation  
> **Platform Integration:** Integrated module inside [Zenieverse Dr. T](../README.md) (`cmc-intelligence` tab; merged to `main` in [PR #12](https://github.com/Zenieverse/Dr.-T/pull/12))  
> **Non-Clinical & Non-Advisory Notice:** Independent financial information tool inside Dr. T. Provides observed market data and probabilistic commentary only—not personalized investment, tax, or financial advice.

---

## Contents

1. [Product Overview](#1-product-overview)
2. [Problem Being Solved](#2-problem-being-solved)
3. [Solution & Value Proposition](#3-solution--value-proposition)
4. [User Workflow](#4-user-workflow)
5. [System Architecture](#5-system-architecture)
6. [Frontend Components](#6-frontend-components)
7. [Backend Services](#7-backend-services)
8. [CoinMarketCap API Integration](#8-coinmarketcap-api-integration)
9. [Gemini Grounding & Fallback](#9-gemini-grounding--fallback)
10. [MCP Endpoint & Five Tools](#10-mcp-endpoint--five-tools)
11. [API Endpoint Reference](#11-api-endpoint-reference)
12. [Smart Alert Lifecycle](#12-smart-alert-lifecycle)
13. [Authentication & Rate Limits](#13-authentication--rate-limits)
14. [Configuration & Setup](#14-configuration--setup)
15. [Test Instructions & Verified Evidence](#15-test-instructions--verified-evidence)
16. [Troubleshooting](#16-troubleshooting)
17. [Known Limitations](#17-known-limitations)
18. [Judge-Friendly 9-Step Demo Walkthrough](#18-judge-friendly-9-step-demo-walkthrough)

---

## 1. Product Overview

**Dr. T – CMC Market Intelligence Agent** (`cmc-intelligence`) is a dedicated cryptocurrency market intelligence workspace built directly into the Zenieverse Dr. T multi-agent platform. Rather than running as a disconnected chatbot or client-side ticker script, it pairs a server-side **CoinMarketCap Pro API v1** proxy (`src/server/cmc/cmcClient.ts`) with a structured **Google Gemini** analytical pipeline (`src/server/cmc/cmcAgentService.ts`), **Smart Alerts** (`src/server/cmc/cmcAlertStore.ts`), a **Redacted API Evidence Log**, and a **Model Context Protocol (MCP)** JSON-RPC 2.0 server (`src/server/cmc/cmcMcpServer.ts`).

Every response preserves provenance: raw CoinMarketCap metrics (with upstream endpoint path and timestamp) are visually and structurally separated from AI interpretation, and missing credentials fail honestly rather than displaying fabricated prices.

---

## 2. Problem Being Solved

Most AI crypto dashboards suffer from three trust and security failures:
1. **Unverified AI Hallucinations:** LLMs cite outdated or invented spot prices, market caps, and percentages without upstream citations or timestamp provenance.
2. **Client-Side Secret Leakage:** Calling exchange/market APIs directly from browser JavaScript or storing `VITE_`-prefixed keys exposes upstream credentials in compiled bundles.
3. **Opaque Failure & Quota Burn:** Repeated UI refreshes exhaust upstream rate limits, and missing API keys silently fall back to hardcoded placeholder data indistinguishable from real telemetry.

---

## 3. Solution & Value Proposition

* **Strict Fact vs. Interpretation Separation:** The **Observed CoinMarketCap Facts** panel displays verbatim validated CoinMarketCap measurements (`/v1/global-metrics/quotes/latest`, `/v1/cryptocurrency/listings/latest`, `/v1/cryptocurrency/quotes/latest`) next to Gemini's structured **AI Analytical Interpretation** and explicit **Data Scope & Limitations**.
* **Server-Only Key Hygiene & Redacted Auditability:** `process.env.CMC_API_KEY` and `process.env.GEMINI_API_KEY` stay strictly on the Express server; `GET /api/cmc/evidence` logs upstream latency, cache hits, credit counts, and `[REDACTED]` authorization headers.
* **Agent Interoperability via MCP:** External AI agents and IDE clients can discover and execute the same 5 typed tools via `GET / POST /api/cmc/mcp` (JSON-RPC 2.0 `2025-11-25` and `2024-11-05`).
* **Respectful Quota Pacing:** Server-side TTL caching (`45s`–`1h`), 30 req/min client pacing, `Retry-After` cooldown honoring, and batched alert quote lookups minimize upstream CoinMarketCap credit burn.

---

## 4. User Workflow

```text
Open Dr. T -> Select "CMC Market Intel" (?tab=cmc-intelligence / #cmc-intelligence)
  ├── Market Overview         -> Global market cap, 24h volume, BTC/ETH dominance, 24h gainers & pullbacks
  ├── Cryptocurrency Explorer -> Search/sort ranked listings + Asset Inspector (/info metadata & project links)
  ├── Compare Assets          -> Side-by-side matrix across 2–6 symbols & 6 convert currencies (USD/EUR/GBP/JPY/BTC/ETH)
  ├── AI Market Analyst       -> 6-stage pipeline query separating Observed CMC Facts from Gemini Commentary
  ├── Smart Alerts            -> Create price or 24h volatility rules & evaluate against live CMC quotes
  ├── API Activity & Evidence -> Inspect [REDACTED] headers, cache hits, and execute MCP tools interactively
  └── About This Project      -> Scope, CoinMarketCap attribution, and non-advisory disclosures
```

---

## 5. System Architecture

```mermaid
flowchart TB
  subgraph Client["Browser UI (React + TypeScript + Tailwind CSS)"]
    NAV["Navbar / CommandPalette<br/>?tab=cmc-intelligence · #cmc-intelligence"]
    WS["CmcIntelligenceWorkspace.tsx<br/>7 Sub-Sections"]
  end

  subgraph Server["Dr. T Express Runtime (server.impl.ts -> cmcRouter.ts)"]
    AUTH["Firebase Bearer Auth (Optional Dev / Required Prod)<br/>+ Per-Route Rate Limiter (429 CMC_RATE_LIMITED)"]
    CLIENT["cmcClient.ts<br/>Base URL Allowlist · TTL Cache · 429 Pacing · Evidence Ring Buffer"]
    AGENT["cmcAgentService.ts<br/>6-Stage Pipeline & Structured Schema Validation"]
    ALERTS["cmcAlertStore.ts<br/>Cloud Firestore (cmc_market_alerts)"]
    MCP["cmcMcpServer.ts<br/>JSON-RPC 2.0 (5 Tools)"]
  end

  subgraph External["External Services"]
    CMC["CoinMarketCap Pro API v1<br/>https://pro-api.coinmarketcap.com"]
    GEM["Google Gemini (@google/genai)<br/>gemini-4-hydrogen -> gemini-3.1-flash-lite"]
    FS["Cloud Firestore REST v1<br/>cmc_market_alerts (ownerUid isolated)"]
  end

  NAV --> WS
  WS -->|Same-Origin /api/cmc/*| AUTH
  MCPClients["External MCP Agents"] -->|GET/POST /api/cmc/mcp| AUTH
  AUTH --> MCP
  AUTH --> CLIENT
  AUTH --> ALERTS
  AUTH --> AGENT
  MCP --> CLIENT
  MCP --> AGENT
  ALERTS --> FS
  ALERTS -->|Batched symbol quotes| CLIENT
  AGENT -->|Validated snapshot JSON| GEM
  AGENT --> CLIENT
  CLIENT -->|HTTPS X-CMC_PRO_API_KEY| CMC
```

---

## 6. Frontend Components

| Path | Responsibility |
|---|---|
| [`src/components/cmc/CmcIntelligenceWorkspace.tsx`](../src/components/cmc/CmcIntelligenceWorkspace.tsx) | Top-level `cmc-intelligence` workspace shell, currency switcher (`USD`, `EUR`, `GBP`, `JPY`, `BTC`, `ETH`), manual refresh, optional Firebase Bearer auth header attachment, honest error banner, and 7-tab routing |
| [`src/components/cmc/CmcMarketViews.tsx`](../src/components/cmc/CmcMarketViews.tsx) | `CmcMarketOverviewSection`, `CmcExplorerSection` (plus `/info` Asset Inspector), `CmcCompareAssetsSection`, and `CmcAlertsSection` |
| [`src/components/cmc/CmcAnalystAndEvidenceViews.tsx`](../src/components/cmc/CmcAnalystAndEvidenceViews.tsx) | `CmcAiAnalystSection` (6-stage trace + Observed Facts vs. AI Interpretation), `CmcEvidenceSection` (redacted log + interactive MCP `tools/call` runner), and `CmcAboutSection` |
| [`src/components/cmc/cmcFormatters.ts`](../src/components/cmc/cmcFormatters.ts) | Currency, compact cap/volume, percent delta, supply, and ISO timestamp formatting helpers |
| [`src/types/cmcTypes.ts`](../src/types/cmcTypes.ts) | Shared TypeScript interfaces for CMC responses, agent pipeline steps, alerts, evidence entries, and MCP schemas |
| [`src/App.tsx`](../src/App.tsx) | Deep-link routing accepting `?tab=cmc-intelligence`, `?tab=cmc`, `?tab=cmc-market-intelligence`, and `#cmc-intelligence` |
| [`src/components/layout/Navbar.tsx`](../src/components/layout/Navbar.tsx) & [`CommandPalette.tsx`](../src/components/layout/CommandPalette.tsx) | Responsive shared navigation bar (accessible Quick Actions panel below `xl` preventing horizontal overflow on tablet/mobile) and `Cmd/Ctrl+K` launcher |

---

## 7. Backend Services

| Path | Responsibility |
|---|---|
| [`server.impl.ts`](../server.impl.ts) | Mounts `registerCmcRoutes(app, getGemini)` on the main Dr. T Express server |
| [`src/server/cmc/cmcRouter.ts`](../src/server/cmc/cmcRouter.ts) | Express endpoints under `/api/cmc/*`, input sanitization, tenant-scoped Bearer verification, rate limits, idempotency support, and JSON-RPC 2.0 `/api/cmc/mcp` dispatch |
| [`src/server/cmc/cmcClient.ts`](../src/server/cmc/cmcClient.ts) | Server-only CoinMarketCap HTTP client, env normalization, SSRF base-URL allowlist, TTL caching, pacing guard, error mapping, and redacted evidence ring buffer |
| [`src/server/cmc/cmcAgentService.ts`](../src/server/cmc/cmcAgentService.ts) | 6-stage intent recognition, tool invocation, metric validation, grounded Gemini analysis, and honest facts-only degradation |
| [`src/server/cmc/cmcAlertStore.ts`](../src/server/cmc/cmcAlertStore.ts) | Durable multi-instance Cloud Firestore (`cmc_market_alerts`) repository (`CmcFirestoreAlertRepository`), optimistic concurrency evaluation updates, and dev-only local file adapter |
| [`src/server/cmc/cmcMcpServer.ts`](../src/server/cmc/cmcMcpServer.ts) | MCP tool schema registry and executor supporting `2025-11-25` and `2024-11-05` |

---

## 8. CoinMarketCap API Integration

All upstream requests are executed server-side over HTTPS with `X-CMC_PRO_API_KEY` read strictly from `process.env.CMC_API_KEY`:

| Upstream Endpoint | Purpose | Server TTL Cache | Input Guards |
|---|---|---|---|
| `/v1/global-metrics/quotes/latest` | Global market cap, 24h volume, BTC/ETH dominance, tracked assets/exchanges/pairs | `60s` (`60_000ms`) | `convert` allowlist (`USD`, `EUR`, `GBP`, `JPY`, `BTC`, `ETH`) |
| `/v1/cryptocurrency/listings/latest` | Ranked market explorer sorted by `market_cap`, `volume_24h`, or `percent_change_24h` | `60s` (`60_000ms`) | `limit` clamped `1–100`, `start >= 1` |
| `/v1/cryptocurrency/quotes/latest` | Spot quotes by comma-separated `symbol` or `slug` (normalizes object vs. array responses) | `45s` (`45_000ms`) | Max `15` symbols/slugs per call |
| `/v1/cryptocurrency/info` | Official project category, description, launch date, website, docs, and explorer URLs | `1h` (`3_600_000ms`) | Max `15` symbols/slugs per call |

**Resilience Controls in `cmcClient.ts`:**
* **Base URL Validation:** Allows `https://pro-api.coinmarketcap.com` or `https://sandbox-api.coinmarketcap.com` (and loopback HTTP/HTTPS only in explicit test harnesses), stripping quotes or accidental `KEY=` prefixes from `CMC_API_BASE_URL`.
* **No Silent Mock Fallback:** When `CMC_API_KEY` is missing, upstream calls fail immediately with HTTP `503` (`code: "CMC_API_KEY_NOT_CONFIGURED"`).
* **Pacing & Error Mapping:** Tracks a 30 req/min rolling window, honors upstream HTTP `429` `Retry-After` headers as cooldown windows, and translates CoinMarketCap status codes (`1001`/`1002` -> `401`, `1005`/`1006`/`1007` -> `403`, `1008`+ -> `429`).
* **Evidence Redaction:** `sanitizeCmcText` strips `X-CMC_PRO_API_KEY`, UUID-shaped tokens, and `Bearer` headers before returning errors or storing entries in the 80-entry in-memory evidence buffer.

---

## 9. Gemini Grounding & Fallback

`runCmcMarketAgentQuery` (`src/server/cmc/cmcAgentService.ts`) executes six deterministic-plus-AI stages on every query:

1. **User Query:** Sanitizes and validates non-empty query text (max 800 chars in `cmcRouter.ts`).
2. **Intent Recognition:** Classifies query into `compare_assets`, `volatility_movers`, `alert_check`, `asset_deep_dive`, `market_overview`, or `general_market_qa`, extracting up to 6 tickers (`BTC`, `ETH`, `SOL`, `$TICKER`, or common names like `bitcoin` -> `BTC`).
3. **CMC API Tool Execution:** Fetches live CoinMarketCap global metrics + quotes/listings (+ optional `/info` metadata for deep dives/comparisons). Plan restrictions (`CMC_PLAN_RESTRICTED`) on `/global-metrics` or `/info` degrade gracefully while preserving quotes.
4. **Data Validation:** Filters numeric spot metrics (`Number.isFinite(price) && price >= 0`) and compiles cited `observedFacts[]` with `sourceEndpoint` and `timestamp`.
5. **Gemini Analysis:** Calls `@google/genai` (`models.generateContent`) using primary model `gemini-4-hydrogen` (`temperature: 0.2`, strict JSON `responseSchema`). Automatically falls back to `gemini-3.1-flash-lite` on `503` / `UNAVAILABLE` / `high demand` / `429` responses. Default execution timeout is `20_000ms` (configurable `1_000–45_000ms` in service calls).
6. **Evidence-Backed Response:** Returns separated `observedFacts`, structured `aiInterpretation` (`summary`, `movementAndDrivers`, `volatilityAndRiskNotes`, `limitationsAndGaps`, `suggestedFollowUps`), `evidenceCitations`, `pipelineSteps`, and `CMC_MARKET_DISCLAIMER`.

**Honest Fallback (`gemini_unavailable_facts_only`):** If `GEMINI_API_KEY` is unconfigured, Gemini times out, or upstream AI returns a non-retryable error, the endpoint still returns `200 OK` with validated `observedFacts`, `aiInterpretation: null`, `aiStatus: "gemini_unavailable_facts_only"`, and an explicit `aiStatusNote`.

---

## 10. MCP Endpoint & Five Tools

`GET /api/cmc/mcp` exposes server metadata and tool schemas; `POST /api/cmc/mcp` implements JSON-RPC 2.0 methods `ping`, `initialize` (`2025-11-25` default, `2024-11-05` supported), `tools/list`, and `tools/call`:

| Tool Name | Input Arguments Schema | Underlying Action |
|---|---|---|
| `cmc_get_global_metrics` | `{ convert?: string }` | Global cap, 24h volume, BTC/ETH dominance |
| `cmc_get_listings` | `{ limit?: number, convert?: string, sort?: "market_cap" \| "volume_24h" \| "percent_change_24h" }` | Ranked cryptocurrency listings |
| `cmc_get_quotes` | `{ symbol?: string, slug?: string, convert?: string }` | Live multi-symbol or slug spot quotes |
| `cmc_get_asset_info` | `{ symbol?: string, slug?: string }` | Official project metadata, category & URLs |
| `cmc_analyze_market_query` | `{ query: string (required), convert?: string, focusSymbols?: string[] }` | Full 6-stage CMC + Gemini analyst pipeline |

Example JSON-RPC 2.0 `tools/call`:

```json
{
  "jsonrpc": "2.0",
  "id": "1",
  "method": "tools/call",
  "params": {
    "name": "cmc_get_quotes",
    "arguments": {
      "symbol": "BTC,ETH",
      "convert": "USD"
    }
  }
}
```

---

## 11. API Endpoint Reference

| Method & Path | Purpose | Upstream / Storage Target | Auth Policy |
|---|---|---|---|
| `GET /api/cmc/status` | Server readiness (`hasCmcApiKey`, `hasGeminiApiKey`, `alertPersistence`, model, cache & rate telemetry, MCP count) | Local diagnostics | Optional Bearer (`401` if invalid) |
| `GET /api/cmc/global-metrics` | Global market cap, 24h volume, BTC/ETH dominance | CMC `/v1/global-metrics/quotes/latest` | Public read (rate limited) |
| `GET /api/cmc/listings` | Ranked listings (`limit`, `start`, `convert`, `sort`, `refresh`) | CMC `/v1/cryptocurrency/listings/latest` | Public read (rate limited) |
| `GET /api/cmc/quotes` | Live quotes by `symbol` or `slug` (`convert`, `refresh`) | CMC `/v1/cryptocurrency/quotes/latest` | Public read (rate limited) |
| `GET /api/cmc/info` | Official project metadata by `symbol` or `slug` | CMC `/v1/cryptocurrency/info` | Public read (rate limited) |
| `GET /api/cmc/compare` | Side-by-side normalized quotes + metadata (`symbols` min 2, max 15) | CMC `/quotes/latest` + `/info` | Public read (rate limited) |
| `POST /api/cmc/agent/query` | Execute 6-stage AI Market Analyst query | CMC endpoints + Gemini | Firebase Bearer **required** in `DRT_RUNTIME_ENV=production` |
| `GET /api/cmc/alerts` | List owner-scoped Smart Alert rules | Firestore `cmc_market_alerts` | Firebase Bearer **required** in `production`/`staging`/`public_judging` |
| `POST /api/cmc/alerts` | Create a new price or volatility alert rule (supports `Idempotency-Key`) | Firestore `cmc_market_alerts` | Firebase Bearer **required** in `production`/`staging`/`public_judging` |
| `PATCH /api/cmc/alerts/:id` | Enable or pause an alert rule (`{ enabled: boolean }`) | Firestore `cmc_market_alerts` | Owner `ownerUid` check (`403`) + Bearer **required** in prod/staging/judging |
| `DELETE /api/cmc/alerts/:id` | Delete an alert rule by ID (`404` if missing, `403` cross-tenant) | Firestore `cmc_market_alerts` | Owner `ownerUid` check (`403`) + Bearer **required** in prod/staging/judging |
| `POST /api/cmc/alerts/evaluate` | Evaluate active owner-scoped rules against live batched quotes | CMC `/quotes/latest` + Firestore | Firebase Bearer **required** in `production`/`staging`/`public_judging` |
| `GET /api/cmc/evidence` | Diagnostics, up to 60 redacted evidence entries & MCP tool schemas | In-memory ring buffer | Optional Bearer (`401` if invalid) |
| `GET /api/cmc/mcp` | MCP server capabilities and 5 tool schemas | `CMC_MCP_TOOLS` | Public read (rate limited) |
| `POST /api/cmc/mcp` | JSON-RPC 2.0 handler (`ping`, `initialize`, `tools/list`, `tools/call`) | CMC endpoints / AI Agent | Optional Bearer (`401` if invalid) |

---

## 12. Smart Alert Lifecycle

1. **Create (`POST /api/cmc/alerts`):** Validates ticker symbol, finite numeric threshold (`> 0` for price and `volatility_24h_abs`), currency, optional `Idempotency-Key` / `idempotencyKey`, and supported condition (`price_above`, `price_below`, `pct_24h_above`, `pct_24h_below`, `volatility_24h_abs`). Stores up to `50` owner-scoped rules per `ownerUid` in Cloud Firestore collection `cmc_market_alerts` (atomic create-if-absent for idempotent keys).
2. **Manage (`PATCH /api/cmc/alerts/:id`, `DELETE /api/cmc/alerts/:id`):** Enforces `ownerUid` ownership (`403 FORBIDDEN` on cross-tenant access) and optimistic concurrency via `currentDocument.updateTime`.
3. **Evaluate (`POST /api/cmc/alerts/evaluate`):** Groups active owner rules by `currency`, batches unique symbols per currency into `getQuotesLatest`, persists `lastEvaluatedAt`, `lastMeasuredValue`, `evaluationCount`, `lastEvaluationSummary`, and `lastTriggeredAt` with field-masked optimistic concurrency retries so concurrent `enabled` toggles are never clobbered. *(Legacy `.data/cmc-intelligence-alerts.json` entries can be migrated via `npm run migrate:cmc-alerts`; see [Production Hardening](CMC_PRODUCTION_HARDENING.md).)*

---

## 13. Authentication & Rate Limits

* **Firebase Bearer Verification (`resolveOptionalAuthenticatedUid`):** Any request carrying an `Authorization` header is strictly validated with `verifyFirebaseIdToken`; malformed headers, empty tokens, or invalid tokens immediately reject with HTTP `401`.
* **Non-Dev Isolation & Tenant Gate:** When `DRT_RUNTIME_ENV` is `production`, `staging`, or `public_judging`, `CMC_ALERT_STORE_MODE=firestore` is **mandatory** (missing, invalid, `memory`, or `file` modes fail startup closed with `ProductionConfigurationError`), and `POST /api/cmc/agent/query` plus all Smart Alert endpoints (`GET/POST/PATCH/DELETE/evaluate` on `/api/cmc/alerts*`) require a verified Firebase Bearer UID (`401`). All alert reads and writes are scoped by `ownerUid` (or `dev-workspace` in local unauthenticated development). Ephemeral `memory` and `.data/` `file` adapters are restricted strictly to `development`.
* **Route-Level Rate Limit Buckets (`429 CMC_RATE_LIMITED`):**
  * `GET /api/cmc/status`: `90 req/min` per IP
  * `GET /api/cmc/global-metrics`, `/listings`, `/quotes`, `/info`, `/compare`, `/evidence`, `/alerts`, `GET /api/cmc/mcp`: `60 req/min` per UID/IP
  * `POST /api/cmc/alerts*` & `POST /api/cmc/mcp`: `30 req/min` per UID/IP
  * `POST /api/cmc/agent/query`: `20 req/min` per UID/IP

---

## 14. Configuration & Setup

Add credentials strictly to your server environment (for example `.env`, copied from [`.env.example`](../.env.example)). **Never** prefix `CMC_API_KEY` or `GEMINI_API_KEY` with `VITE_`:

```env
# Server-side CoinMarketCap credentials (required for live market endpoints)
CMC_API_KEY=your_coinmarketcap_pro_api_key
CMC_API_BASE_URL=https://pro-api.coinmarketcap.com

# Server-side Gemini API key (required for AI commentary; facts-only fallback if omitted)
GEMINI_API_KEY=your_gemini_api_key

# Alert store persistence backend (production requires 'firestore'; dev supports 'firestore' | 'memory' | 'file')
CMC_ALERT_STORE_MODE=firestore
```

Install dependencies and launch locally on port `3000`:

```bash
npm install
npm run dev
```

Access the workspace directly via:
* `http://localhost:3000/?tab=cmc-intelligence` (or `#cmc-intelligence`, `?tab=cmc`, `?tab=cmc-market-intelligence`)

> **Production Build Note:** Bare `npm run build` (`vite build`) intentionally fails closed unless `VITE_RUNTIME_ENV` (`development | staging | production | public_judging`) and matching `VITE_FIREBASE_*` environment variables are configured. Use `npm run build:dev` for local development bundles.

---

## 15. Test Instructions & Verified Evidence

### Commands

```bash
npm run test:cmc        # Runs core CMC suite + Firestore alert persistence suite
npm run test:cmc-alerts # Runs durable Firestore alert persistence & concurrency suite
npm run migrate:cmc-alerts -- --owner-uid <uid> # Dry-run migration of legacy .data alerts
npm run lint            # Runs tsc --noEmit across the TypeScript codebase
npm run build:dev       # Development build (Vite + esbuild server.impl.ts -> dist, build, .next)
npm run build           # Production build (requires VITE_RUNTIME_ENV=production & Firebase config)
```

### Verification Summary (`2026-12-09`)

* **Production Hardening Tests:** See [`docs/CMC_PRODUCTION_HARDENING.md`](CMC_PRODUCTION_HARDENING.md) for CI workflow build-gate details, responsive shared header verification (`1440x900`, `768x1024`, `390x844` with `scrollWidth <= innerWidth`), Firestore `cmc_market_alerts` persistence tests, idempotent migration verification, and live dev Cloud Firestore roundtrip evidence.
* **`npm run test:cmc`:** **PASS — `7/7` core checks + `9/9` alert persistence checks passed** (`CMC_ALERT_STORE_MODE=firestore`, isolated HTTP Firestore REST v1 multi-instance concurrency + live dev Cloud Firestore roundtrip).
* **`npm run lint` (`tsc --noEmit`):** **PASS — `0` errors**.
* **`npm run build:dev`:** Verified clean Vite + esbuild bundle generation (`build`, `dist`, `.next`). Bare `npm run build` continues to fail closed cleanly when production `VITE_FIREBASE_*` environment variables are omitted.

---

## 16. Troubleshooting

| Symptom / Code | Cause | Resolution |
|---|---|---|
| `503 CMC_API_KEY_NOT_CONFIGURED` | `CMC_API_KEY` is unset in the server runtime | Set `CMC_API_KEY` in `.env` or runtime Secrets (no `VITE_` prefix) and restart the server. |
| `503` Alert persistence unavailable | Firestore ADC token unavailable, IAM `403`, or missing prod `FIRESTORE_DATABASE_ID` | Verify non-dev `DRT_FIREBASE_PROJECT_ID`, `FIRESTORE_DATABASE_ID`, and `roles/datastore.user` IAM grant. |
| `400 CMC_INVALID_INPUT` | Unsupported currency, >15 symbols, invalid ticker characters, or `< 2` compare symbols | Use supported currencies (`USD`, `EUR`, `GBP`, `JPY`, `BTC`, `ETH`) and valid comma-separated symbols. |
| `403 CMC_PLAN_RESTRICTED` | CoinMarketCap API tier restricts a specific endpoint (e.g. certain metadata/plan routes) | Explorer/quotes and AI Analyst continue using accessible endpoints and note the plan gap transparently. |
| `429 CMC_RATE_LIMITED` | Local route rate limit reached or CoinMarketCap returned `429` with `Retry-After` | Wait for `retryAfterSeconds` and leverage TTL-cached reads instead of `refresh=1`. |
| `gemini_unavailable_facts_only` | `GEMINI_API_KEY` missing, upstream AI error, or Gemini response exceeded `20s` timeout | Check `GEMINI_API_KEY`; validated `Observed CoinMarketCap Facts` remain visible without fabricated AI commentary. |
| `vite build` blocks with Firebase error | Bare `npm run build` executed without `VITE_RUNTIME_ENV` | Run `npm run build:dev` locally or supply `VITE_RUNTIME_ENV=production` + non-dev `VITE_FIREBASE_*` vars for production builds. |

---

## 17. Known Limitations

1. **Snapshot Telemetry Only:** CoinMarketCap endpoints used here provide point-in-time market snapshots, not historical OHLCV candlestick charts, exchange order-book depth, or news feeds.
2. **On-Demand Alert Evaluation:** Smart Alerts persist durably in Cloud Firestore (`cmc_market_alerts`) and evaluate on demand via `POST /api/cmc/alerts/evaluate` rather than pushed via background webhooks or scheduled cron workers.
3. **20s Gemini Timeout Margin:** Complex multi-asset comparisons near the 20-second `cmcAgentService.ts` default timeout degrade intentionally to `gemini_unavailable_facts_only`.
4. **GitHub Actions Production Secrets Pending Repo Configuration:** `.github/workflows/chatquest-live.yml` runs `bun run build:dev` and verifies the fail-closed build guard by default; configuring non-dev `VITE_FIREBASE_*` secrets in GitHub Actions unlocks full production build execution in CI.

---

## 18. Judge-Friendly 9-Step Demo Walkthrough

> **Credential Requirements:** Steps **1–2** and **8 (`tools/list`)** work immediately with zero external credentials. Steps **3–5**, **7**, **8 (`tools/call`)**, and **9** require `CMC_API_KEY`. Step **6** requires `CMC_API_KEY` + `GEMINI_API_KEY` (without `GEMINI_API_KEY`, Step 6 still succeeds in **Facts Only** mode).

1. **Open Dr. T:** Navigate to `http://localhost:3000/` (dismiss any startup celebration modal via **Close all popups** if shown).
2. **Select CMC Market Intelligence:** Click **CMC Market Intel** (`CMC 2026`) in the top navigation bar—or visit `/?tab=cmc-intelligence` directly.
3. **Review Global Market Metrics:** On **Market Overview**, inspect **Global Market Cap**, **24h Trading Volume**, **BTC / ETH Dominance**, **Top 24h Gainers**, and the footer line confirming `Source: CoinMarketCap Pro API v1` and retrieval timestamp. *(Switch currencies between `USD`, `EUR`, etc. in the top-right selector.)*
4. **Inspect Cryptocurrency Listings:** Open **Cryptocurrency Explorer**, inspect ranked market data, click **BTC** (or use **Lookup Quote**) to open the right-hand **Asset Inspector** showing `/v1/cryptocurrency/info` metadata and official links.
5. **Compare BTC, ETH, and SOL:** Open **Compare Assets**, verify `BTC, ETH, SOL` is prefilled, and click **Compare Live Quotes** to view the normalized **Side-by-Side Comparison Matrix**.
6. **Ask Gemini for Grounded Market Analysis:** Open **AI Market Analyst** and click `"Compare BTC vs ETH 24h momentum, volume, and market cap."` Inspect the **6-Stage Execution Trace**, **Observed CoinMarketCap Facts** (left column with endpoint + timestamp), and **AI Analytical Interpretation** + **Data Scope & Limitations** (right column).
7. **Create and Evaluate a Market Alert:** Open **Smart Alerts**, enter `BTC`, `price_above`, threshold `1`, click **Add Alert**, then click **Evaluate Active Alerts** to observe the triggered evaluation banner and live quote timestamp.
8. **Inspect MCP Tools & Structured Results:** Open **API Activity & Evidence**, scroll to **MCP Tool Schemas & Live JSON-RPC 2.0 Runner**, select `cmc_get_quotes` (or any of the 5 tools), and click **Execute MCP tools/call** to view the live JSON-RPC 2.0 `structuredContent` output.
9. **Review Evidence & Data Provenance:** On the same **API Activity & Evidence** view, inspect **Redacted CoinMarketCap API Activity Log** to verify timestamps, cache hits (`0ms`), credit counts, and `X-CMC_PRO_API_KEY: [REDACTED]`.
