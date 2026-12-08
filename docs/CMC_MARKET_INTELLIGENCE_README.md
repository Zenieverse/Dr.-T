# Dr. T — CMC Market Intelligence Agent

**Hackathon:** Build with CMC: API Hackathon, Round 2 (`#BuildwithCMC`)  
**Track:** AI Agents and Automation  
**Module Tab ID:** `cmc-intelligence` (integrated inside the Zenieverse Dr. T multi-agent platform)

---

## 1. Product Overview

**Dr. T CMC Market Intelligence Agent** is an independent, non-clinical cryptocurrency market intelligence module built inside the existing Dr. T workspace. It connects server-side **CoinMarketCap Pro API v1** retrieval with a traceable 6-stage **Gemini (`gemini-4-hydrogen`)** analytical pipeline and **Model Context Protocol (MCP)** tool interfaces.

Unlike generic price tickers or ungrounded AI chat wrappers, every query visibly separates **Observed CoinMarketCap Facts** (timestamps, spot prices, market caps, 24h volumes, and dominance metrics verbatim from CMC API responses) from **AI Analytical Interpretation** and explicit **Data Scope & Limitations**—never fabricating prices, never hiding missing upstream keys, and never providing personalized investment advice.

---

## 2. System Architecture

```text
+-----------------------------------------------------------------------------+
|  Browser UI — Dr. T Workspace (?tab=cmc-intelligence)                       |
|  CmcIntelligenceWorkspace.tsx                                               |
|  [Overview] [Explorer] [AI Analyst] [Smart Alerts] [Compare] [Evidence] [About]
+--------------------------------------+--------------------------------------+
                                       | HTTPS / Same-Origin JSON (/api/cmc/*)
                                       v
+-----------------------------------------------------------------------------+
|  Express Server Module (src/server/cmc/)                                    |
|                                                                             |
|  1. cmcRouter.ts (/api/cmc/status, /global-metrics, /listings, /quotes,     |
|                   /info, /compare, /agent/query, /alerts/*, /evidence, /mcp)|
|                                                                             |
|  2. cmcClient.ts                                                            |
|     - Server-only X-CMC_PRO_API_KEY (from process.env.CMC_API_KEY)          |
|     - TTL Cache (listings: 60s, quotes: 45s, info: 1h, global: 60s)         |
|     - 429 Cooldown & Pacing Guard (Retry-After honored)                     |
|     - Redacted API Evidence Log (secrets stripped)                          |
|                                                                             |
|  3. cmcAgentService.ts (6-Stage Pipeline)                                   |
|     User Query -> Intent Recognition -> CMC API Tool -> Data Validation     |
|     -> Gemini Analysis (gemini-4-hydrogen) -> Evidence-backed Response      |
|                                                                             |
|  4. cmcAlertStore.ts (.data/cmc-intelligence-alerts.json)                   |
|  5. cmcMcpServer.ts (5 MCP Tools via JSON-RPC 2.0 at /api/cmc/mcp)          |
+---------------------+-----------------------------------+-------------------+
                      |                                   |
                      v                                   v
      CoinMarketCap Pro API v1                   Google GenAI SDK
      https://pro-api.coinmarketcap.com          gemini-4-hydrogen
```

---

## 3. Environment Setup (Server-Side Only)

Add the following variables to your server environment (never prefix `CMC_API_KEY` with `VITE_` and never expose it in browser code):

```env
CMC_API_KEY=your_coinmarketcap_pro_api_key
CMC_API_BASE_URL=https://pro-api.coinmarketcap.com
GEMINI_API_KEY=your_gemini_api_key
```

Start the platform locally:

```bash
npm install
npm run dev
```

Open the module directly at:
`http://127.0.0.1:3000/?tab=cmc-intelligence`

Run the automated test suite:

```bash
npm run test:cmc
```

---

## 4. API Endpoints (Dr. T Express Proxy)

| Method & Path | Upstream CMC Endpoint | Description |
|---|---|---|
| `GET /api/cmc/status` | — | Honest readiness check (`hasCmcApiKey`, `hasGeminiApiKey`, cache & rate-limit state) |
| `GET /api/cmc/global-metrics` | `/v1/global-metrics/quotes/latest` | Global crypto market cap, 24h volume, BTC/ETH dominance |
| `GET /api/cmc/listings` | `/v1/cryptocurrency/listings/latest` | Ranked asset explorer (`limit`, `start`, `convert`, `sort`) |
| `GET /api/cmc/quotes` | `/v1/cryptocurrency/quotes/latest` | Multi-symbol/slug live quote lookup (`symbol=BTC,ETH` or `slug=bitcoin`) |
| `GET /api/cmc/info` | `/v1/cryptocurrency/info` | Official project metadata, category, launch date, website & docs |
| `GET /api/cmc/compare` | `/quotes/latest` + `/info` | Normalized side-by-side matrix for 2–15 assets |
| `POST /api/cmc/agent/query` | Global + Quotes/Listings + Info | Runs the 6-stage AI Market Intelligence pipeline |
| `GET/POST/PATCH/DELETE /api/cmc/alerts` | — | Persistent smart alert rules (`.data/cmc-intelligence-alerts.json`) |
| `POST /api/cmc/alerts/evaluate` | `/v1/cryptocurrency/quotes/latest` | Evaluates active price & 24h volatility rules against live quotes |
| `GET /api/cmc/evidence` | — | Redacted API activity log, cache telemetry, and MCP schemas |
| `GET/POST /api/cmc/mcp` | All 4 CMC endpoints + Agent | MCP discovery manifest & JSON-RPC 2.0 tool execution |

---

## 5. MCP Tool Definitions (`/api/cmc/mcp`)

1. **`cmc_get_global_metrics`** — `{ convert?: "USD" | "EUR" | "GBP" | "JPY" | "BTC" | "ETH" }`
2. **`cmc_get_listings`** — `{ limit?: number, convert?: string, sort?: "market_cap" | "volume_24h" | "percent_change_24h" }`
3. **`cmc_get_quotes`** — `{ symbol?: string, slug?: string, convert?: string }`
4. **`cmc_get_asset_info`** — `{ symbol?: string, slug?: string }`
5. **`cmc_analyze_market_query`** — `{ query: string, convert?: string, focusSymbols?: string[] }`

Example JSON-RPC 2.0 request:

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

## 6. Redacted API Evidence Log Format

Every upstream or cached CoinMarketCap request writes a sanitized record to the in-memory ring buffer exposed at `GET /api/cmc/evidence` and rendered in the **API Activity & Evidence** tab:

```json
{
  "requestId": "cmc-a1b2c3d4e5",
  "timestamp": "2026-12-08T08:40:00.000Z",
  "endpoint": "/v1/cryptocurrency/quotes/latest",
  "method": "GET",
  "querySummary": "symbol=BTC,ETH&convert=USD",
  "statusCode": 200,
  "latencyMs": 142,
  "cacheHit": false,
  "creditCount": 1,
  "outcome": "success",
  "redactedHeaders": {
    "Accept": "application/json",
    "X-CMC_PRO_API_KEY": "[REDACTED]"
  },
  "responseSummary": "200 OK · 2 payload key(s)/item(s) · credit_count=1."
}
```

When `CMC_API_KEY` is not set in server environment variables, `GET /api/cmc/*` returns HTTP `503` with `code: "CMC_API_KEY_NOT_CONFIGURED"` and never substitutes synthetic prices.

---

## 7. CoinMarketCap API Integration Feedback

- **Consistent Plan Error Codes:** Handling `error_code` values (`1001`/`1002` auth, `1005`/`1006`/`1007` plan restriction, `1008`+ rate limits) alongside standard HTTP status codes made graceful degradation clean on Hobbyist/Basic tiers.
- **Quotes Payload Shape Difference:** `v1/cryptocurrency/quotes/latest` can return either single objects or arrays per symbol key when duplicate tickers exist; normalizing both shapes prevents edge-case UI crashes on smaller-cap assets.
- **TTL Caching Value:** Grouping quote evaluations for Smart Alerts into batched `symbol=BTC,ETH,...` calls paired with a 45s–60s TTL cache sharply reduces daily CMC credit burn during interactive sessions.

---

## 8. DoraHacks Submission Copy

### Project Title
**Dr. T CMC Market Intelligence Agent**

### Short Tagline (Track: AI Agents and Automation)
Evidence-grounded cryptocurrency market analyst & MCP tool server powered by CoinMarketCap Pro API v1 and Gemini (`gemini-4-hydrogen`), built inside the Dr. T multi-agent platform.

### DoraHacks Project Description
**Dr. T CMC Market Intelligence Agent** (`#BuildwithCMC`, Round 2 — AI Agents and Automation) transforms live CoinMarketCap Pro API v1 telemetry into verifiable, structured market intelligence without hallucinations or hidden API keys.

**Key Capabilities:**
- **Server-Side CoinMarketCap Integration:** Queries `/v1/global-metrics/quotes/latest`, `/v1/cryptocurrency/listings/latest`, `/v1/cryptocurrency/quotes/latest`, and `/v1/cryptocurrency/info` behind a server-only Express proxy with TTL caching, rate-limit cooldown tracking, and redacted request evidence logs.
- **6-Stage Traceable AI Agent Pipeline:** Executes `User Query -> Intent Recognition -> CMC API Tool -> Data Validation -> Gemini Analysis -> Evidence-backed Response`, strictly separating observed CoinMarketCap numbers (with endpoint & timestamp citations) from AI analytical commentary.
- **MCP-Compatible Tool Server (`/api/cmc/mcp`):** Exposes 5 typed JSON-RPC 2.0 tools so external agents and IDE clients can invoke CMC market lookups and structured analysis directly.
- **Smart Alerts & Side-by-Side Comparison:** Configurable price and 24h percentage-change alerts evaluated against live quotes, plus multi-asset comparison matrices across 6 quote currencies (`USD`, `EUR`, `GBP`, `JPY`, `BTC`, `ETH`).
- **Strict Honesty & Non-Advisory Guardrails:** Never fabricates prices when `CMC_API_KEY` is absent, never exposes keys to the browser, and frames all output strictly as informational market intelligence rather than financial advice.

---

## 9. X / Twitter Launch Post Draft

> Just shipped **Dr. T CMC Market Intelligence Agent** for **#BuildwithCMC** (Round 2 — AI Agents & Automation)!
>
> Built with CoinMarketCap Pro API v1 + Gemini + MCP JSON-RPC 2.0 tools:
> - Live Global Metrics, Ranked Explorer & Asset Inspector
> - 6-stage traceable AI Analyst separating raw CMC facts from interpretation
> - Smart Price & Volatility Alerts + Redacted API Evidence Log
>
> Check it out on DoraHacks: <INSERT_DORAHACKS_SUBMISSION_URL>
> #BuildwithCMC #CoinMarketCap #AIAgents #MCP
