# Dr. T – CMC Market Intelligence Agent
## Release Manifest

**Manifest status:** Reconstructed release record  
**Prepared:** 2026-12-09  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**Target branch:** `feat/cmc-market-intelligence`  
**Application tab ID:** `cmc-intelligence`  
**Release state:** Feature implementation and reported verification complete; production deployment not performed.

> This manifest was reconstructed from the project and verification details available in the release conversation because the original locally prepared `/app/applet/RELEASE_MANIFEST.md` could not be uploaded. It is not represented as a byte-for-byte copy of that original 15,526-byte file. Verification statements below distinguish reported test evidence from the GitHub actions performed for this commit.

---

## 1. Product identity

- **Product:** Dr. T – CMC Market Intelligence Agent
- **Host application:** Dr. T by Zenieverse
- **Purpose:** AI-assisted cryptocurrency market intelligence using CoinMarketCap market data and Gemini-generated analysis grounded in retrieved market facts.
- **Integration approach:** An additional workspace/tab inside the existing Dr. T application. This is not a separate application or repository.
- **Feature branch:** `feat/cmc-market-intelligence`
- **Repository default branch:** `main`

**Short description**

AI-powered crypto intelligence integrated into Dr. T, combining live CoinMarketCap data and Gemini to deliver market insights, asset comparisons, volatility analysis, and smart alerts.

**Suggested tags**

AI Agents, CoinMarketCap, Crypto, Blockchain, Gemini, Market Intelligence, Data Analytics, MCP, DeFi, Web3.

## 2. Scope and user-facing capabilities

The CMC Intelligence workspace provides:

- Global cryptocurrency market metrics.
- Cryptocurrency listings and ranking views.
- Asset quote retrieval and multi-asset comparisons.
- Asset metadata and information lookup.
- Gemini-assisted market-query analysis grounded in CoinMarketCap facts.
- Alert creation, retrieval, update, deletion, and evaluation.
- Evidence/status visibility for data provenance and service state.
- A dedicated CoinMarketCap MCP endpoint exposing market-data and analysis tools.

The workspace is integrated into the existing Dr. T navigation and tab routing.

## 3. Frontend implementation

Primary frontend files reported for the feature:

- `src/components/cmc/CmcIntelligenceWorkspace.tsx`
- `src/components/cmc/CmcMarketViews.tsx`
- `src/components/cmc/CmcAnalystAndEvidenceViews.tsx`
- `src/components/cmc/cmcFormatters.ts`
- `src/types/cmcTypes.ts`

Application integration points:

- `src/App.tsx`
- `src/types.ts`
- `src/components/layout/Navbar.tsx`
- `src/components/layout/CommandPalette.tsx`

The workspace is addressed by the tab ID `cmc-intelligence` and the reported browser route `/?tab=cmc-intelligence`.

## 4. Backend implementation

CMC backend modules:

- `src/server/cmc/cmcClient.ts` — CoinMarketCap API client.
- `src/server/cmc/cmcAgentService.ts` — market-query orchestration and Gemini analysis.
- `src/server/cmc/cmcAlertStore.ts` — alert persistence and operations.
- `src/server/cmc/cmcMcpServer.ts` — MCP protocol endpoint and tool registration.
- `src/server/cmc/cmcRouter.ts` — HTTP routes, authentication/rate-limit integration, and request handling.

Server integration is registered in `server.impl.ts`. The application uses the existing Express server and shared authentication/rate-limit helpers rather than a separate CMC server.

### HTTP API surface

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/cmc/status` | Service/configuration status |
| GET | `/api/cmc/global-metrics` | Global market metrics |
| GET | `/api/cmc/listings` | Cryptocurrency listings |
| GET | `/api/cmc/quotes` | Asset quotes |
| GET | `/api/cmc/info` | Asset metadata |
| GET | `/api/cmc/compare` | Asset comparison |
| POST | `/api/cmc/agent/query` | Gemini-assisted market analysis |
| GET | `/api/cmc/alerts` | Retrieve alerts |
| POST | `/api/cmc/alerts` | Create an alert |
| PATCH | `/api/cmc/alerts` | Update an alert |
| DELETE | `/api/cmc/alerts` | Delete an alert |
| POST | `/api/cmc/alerts/evaluate` | Evaluate alert conditions |
| GET | `/api/cmc/evidence` | Sanitized evidence/provenance |
| GET, POST | `/api/cmc/mcp` | CoinMarketCap MCP endpoint |

## 5. MCP tools

The CMC MCP endpoint is separate from the existing Health Alert MCP endpoint. It is mounted at `/api/cmc/mcp` and reports five JSON-RPC 2.0 tools:

1. `cmc_get_global_metrics`
2. `cmc_get_listings`
3. `cmc_get_quotes`
4. `cmc_get_asset_info`
5. `cmc_analyze_market_query`

The reported protocol initialization used protocol version `2025-11-25`.

## 6. Runtime configuration and secret handling

Configuration variables documented for the feature:

- `CMC_API_KEY`
- `CMC_API_BASE_URL` (documented default: `https://pro-api.coinmarketcap.com`)
- `GEMINI_API_KEY`

Secrets must be supplied through the deployment/runtime secret manager or AI Studio Secrets. They must not be committed to source control, included in this manifest, embedded in frontend bundles, or exposed in logs or evidence responses.

The Gemini integration uses the `@google/genai` SDK and lazy runtime initialization. Presence of a configured key alone is not proof of successful upstream authentication; live endpoint checks are required to establish connectivity.

Runtime environment validation is handled through `src/server/runtimeEnvironment.ts`. The project is designed to fail closed when required production/staging Firebase or Firestore configuration is missing. A development build must explicitly select its development runtime environment.

## 7. Verification record

The following results are transcribed from the AI Studio verification report supplied for this release. They are not a claim that this manifest commit reran those tests.

### Automated checks reported

| Check | Reported result |
|---|---|
| `npm run test:cmc` | PASS — 7 verification suites, 83 assertions |
| `compile_applet` | PASS |
| `lint_applet` / `tsc --noEmit` | PASS — 0 TypeScript errors |
| `npm run build:dev` with `VITE_RUNTIME_ENV=development` | PASS |
| Headless Chromium CMC tab smoke check | PASS — 0 console errors and 0 warnings |

The reported development build processed 1,999 Vite modules and generated `dist/server.cjs`, `build/`, and `.next/` artifacts.

A bare `npm run build` without an explicit `VITE_RUNTIME_ENV` was reported to fail closed by design. This is an intentional environment-safety check, not a successful production build.

### Live integration checks reported

The AI Studio report dated 2026-12-08 recorded:

- `GET /api/cmc/status` returned HTTP 200.
- Global metrics, listings, quotes, and asset-info routes returned HTTP 200 with live CoinMarketCap data.
- The MCP endpoint initialized, listed five tools, and all five reported tool calls returned successful structured payloads.
- `POST /api/cmc/agent/query` returned HTTP 200 with `aiStatus: grounded_gemini`, a six-step pipeline, and five observed CoinMarketCap facts paired with Gemini commentary.
- Invalid bearer authorization was rejected with HTTP 401 on tested status/alert routes.
- A request burst triggered HTTP 429 with code `CMC_RATE_LIMITED`.
- The evidence endpoint redacted the CoinMarketCap credential as `[REDACTED]`.
- The report recorded no exposed keys in `dist/assets/`.

Example live market values in the report were time-stamped 2026-12-08 and are historical evidence only; they are not current market quotes.

### Test scripts and documentation

- `scripts/test-cmc-intelligence.ts`
- `docs/CMC_MARKET_INTELLIGENCE_README.md`
- `.env.example` documents required variable names without containing production secrets.

## 8. Security and operational notes

- Never commit real API keys, Gemini credentials, GitHub tokens, private keys, or populated `.env` files.
- Keep upstream credentials server-side.
- Preserve authentication and rate limiting on protected routes.
- Keep evidence output sanitized.
- Do not treat a successful local development build as proof of staging or production readiness.
- Verify CMC and Gemini credentials independently in each environment.
- Verify Firebase/Firestore configuration and access controls in the target environment before deployment.
- Review logs and error responses to ensure secrets and sensitive request headers are not exposed.

The AI Studio report stated that its manifest secret scan was clean and found no API keys, Gemini credentials, GitHub tokens, private keys, `.env*` files, build artifacts, or ZIP contents in the prepared manifest. This reconstructed file contains no credentials.

## 9. Release status and limitations

| Area | Status |
|---|---|
| Feature branch exists | Reported and independently checked in GitHub during this conversation |
| CMC implementation files | Reported as present on feature branch |
| Automated CMC tests | PASS as reported by AI Studio |
| TypeScript/lint | PASS as reported by AI Studio |
| Development build | PASS as reported by AI Studio |
| Live CMC/Gemini integration | PASS as reported by AI Studio on 2026-12-08 |
| Secret hygiene | PASS as reported by AI Studio |
| Release manifest | Reconstructed for this commit |
| Production deployment | NOT DEPLOYED |
| Pull request / merge | NOT CREATED / NOT MERGED as part of this action |

No production deployment is authorized or claimed by this manifest commit. No merge to `main` is performed by this action.

## 10. Release references

- Repository: https://github.com/Zenieverse/Dr.-T
- Feature branch: https://github.com/Zenieverse/Dr.-T/tree/feat/cmc-market-intelligence
- Manifest path after commit: `RELEASE_MANIFEST.md`
- Manifest URL: https://github.com/Zenieverse/Dr.-T/blob/feat/cmc-market-intelligence/RELEASE_MANIFEST.md

---

**Commit intent:** Add this reconstructed release manifest to the feature branch only, preserving the existing default branch and all unrelated application modules.
