# Environment Variables — Dr. T CareCue G2

All secrets and access-control configuration stay **server-side only** (`server.impl.ts` / `even-g2-carecue/server.ts`). Never prefix any Telegram token, chat ID, Gemini key, or signing secret with `VITE_`.

| Variable | Required | Used By | Purpose |
| :--- | :--- | :--- | :--- |
| `TELEGRAM_BOT_TOKEN` | Optional (required for live Telegram) | `even-g2-carecue/server.ts`, `telegramClient.ts` | Authenticates Bot API calls (`getMe`, `getUpdates`, `sendMessage`) against `https://api.telegram.org`. Redacted as `bot[REDACTED]` in all errors and audit entries. |
| `TELEGRAM_DEFAULT_CHAT_ID` | Optional (required for `Send Test Message`) | `even-g2-carecue/server.ts` | Target chat ID for `/api/carecue/telegram/test-send`. Masked in UI as `***XXXX` and only surfaced to signed-in `wearer_verified` sessions. |
| `GEMINI_API_KEY` | Optional (required for live Gemini AI) | `server.impl.ts` (`getGemini`), `even-g2-carecue/aiService.ts` | Enables live `gemini-4-hydrogen` G2 glance summaries and 3 draft replies. If omitted, deterministic fallback operates automatically with `modelProvider: "deterministic_fallback"`. |
| `CARECUE_AUTHORIZED_EMAILS` | Optional | `even-g2-carecue/server.ts` | Comma-separated allowlist of verified Google sign-in emails permitted to access live `@DrTCareCueBot` operations. If unset, any Firebase user with `email_verified: true` can unlock wearer live-bot controls. |
| `CARECUE_CONFIRM_SECRET` | Optional | `even-g2-carecue/server.ts` | Server-side HMAC key for short-lived (`120s`) single-use confirmation challenges (`cck1.*`). If omitted, CareCue automatically generates an ephemeral 256-bit random runtime secret via `crypto.randomBytes(32)`. |

## Behavior by Configuration State

- **Unauthenticated / Browser Guest Sandbox:** `CareCueG2Module` initializes a short-lived signed `gdemo.*` session (`POST /api/carecue/auth/guest`) to drive the full 7-screen `576 × 288` G2 simulator, `Simulate Incoming`, AI summaries, and local confirmed replies without exposing live Telegram threads or credentials.
- **Signed-In Verified Wearer (`wearer_verified`):** Google Sign-In passes a Firebase ID token over `Authorization: Bearer` to unlock live `/telegram/verify-bot`, `/telegram/poll`, `/telegram/session`, and `/telegram/test-send`.
- **No `TELEGRAM_BOT_TOKEN`:** Simulator mode loads 3 synthetic demo messages and supports simulated threads (`source: "simulated_webhook"`).
- **No `GEMINI_API_KEY`:** `aiService.ts` runs `buildDeterministicFallback()` and clearly surfaces `fallbackReason` to the console.

## Token Isolation Verification

Run after building to verify zero token leakage into frontend bundles:

```bash
grep -rnE "TELEGRAM_BOT_TOKEN|[0-9]{8,10}:AA[A-Za-z0-9_-]{20,}|(?:ghp_|github_pat_)" src/ even-g2-carecue/CareCueG2Module.tsx dist/assets/
```

Expected: zero matches.
