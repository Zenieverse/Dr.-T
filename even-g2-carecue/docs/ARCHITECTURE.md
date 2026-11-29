# Architecture — Dr. T CareCue G2

CareCue G2 is designed around **three strict boundaries**:
1. **Optical Simplicity (`576 × 288` Monochrome):** Distills long Telegram messages into short word-wrapped cards and 3 concise candidate drafts tailored for Even Realities G2 waveguides.
2. **Deliberate Wearer Control (`CONFIRM_SEND` + Single-Use Challenge):** AI drafts never auto-send. Every outbound reply or test ping requires a server-issued, single-use, short-lived confirmation token bound to the authenticated session, thread, action, and reply text hash.
3. **Zero Client Secret Exposure:** Telegram Bot credentials (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_DEFAULT_CHAT_ID`), Gemini API keys (`GEMINI_API_KEY`), and challenge signing secrets remain exclusively on the Express backend.

---

## System Topology

```
+------------------------------------------------------------------------------+
| Even Realities G2 Glasses (576 x 288 4-bit Monochrome) + R1 Ring / Temples   |
|  - @evenrealities/even_hub_sdk@0.0.16                                        |
|  - CreateStartUpPageContainer / RebuildPageContainer / TextContainerUpgrade  |
|  - Events: onEvenHubEvent, onDeviceStatusChanged, onLaunchSource             |
|  - Honest Scope: Visual display + R1/temple gestures only (no mic/cam/voice) |
+--------------------------------------+---------------------------------------+
                                       |
                                       v
+------------------------------------------------------------------------------+
| Wearable WebView & Browser Simulator (even-g2-carecue/CareCueG2Module.tsx)   |
|  - Routes: /carecue-g2 (Even Hub standalone) & /?tab=carecue-g2 (Console)    |
|  - Pure 7-Screen State Machine (g2Protocol.ts):                              |
|    HOME -> INCOMING_MESSAGE -> AI_SUMMARY -> REPLY_DRAFT -> CONFIRM_SEND     |
|         -> SENT  (+ SETTINGS: brightness 1-4, compact type, session toggle)  |
|  - In-Memory Auth: Firebase ID Token (Verified Wearer) or Signed Guest Token |
|  - Offline Awareness + 10s AbortController Timeouts + Graceful Bridge Fallback |
+--------------------------------------+---------------------------------------+
                                       | HTTPS REST (/api/carecue/*) + Origin Check
                                       v
+------------------------------------------------------------------------------+
| Express Backend Router (even-g2-carecue/server.ts)                           |
|  - Auth & RBAC:                                                              |
|    * Unauthenticated GET /status -> redacted capability flags only           |
|    * POST /auth/guest -> short-lived HMAC-signed gdemo.* sandbox session     |
|    * Guest Sandbox -> synthetic_demo & simulated_webhook threads only        |
|    * Verified Wearer (Firebase verified email + optional allowlist) -> live  |
|      @DrTCareCueBot poll, verify-bot, session pause/resume, live/test sends  |
|  - Single-Use Confirmation Gate:                                             |
|    * POST /confirm/challenge -> 120s single-use HMAC token (cck1.*)          |
|    * Bound to jti, actorId, action, messageId, and sha256(replyText)         |
|    * Atomic consumption + 409 CONFIRMATION_REPLAYED / DUPLICATE_SEND_PREVENTED |
|  - Guards: Same-Origin CSRF check, sliding-window rate limits, bot[REDACTED] |
+----------------------+-----------------------------------+-------------------+
                       |                                   |
                       v                                   v
+--------------------------------------+  +------------------------------------+
| Telegram Bot API Client              |  | Server-Side AI Summarizer          |
| (even-g2-carecue/telegramClient.ts)  |  | (even-g2-carecue/aiService.ts)     |
|  - https://api.telegram.org only     |  |  - @google/genai (gemini-4-hydrogen)|
|  - getMe, getUpdates, sendMessage    |  |  - <=44 char headline, <=3 bullets |
|  - redirect: 'manual', 10s timeout   |  |  - 3 unverified short drafts       |
|  - Masks tokens & chat IDs in logs   |  |  - Deterministic offline fallback  |
+--------------------------------------+  +------------------------------------+
```

---

## Seven-Screen Monochrome State Machine

| Screen | Container Layout (`576 × 288`) | Primary Inputs | Failure / Lock Handling |
| :--- | :--- | :--- | :--- |
| `HOME` | Header + 2-row `ListContainer` + Footer | `R1_NEXT/PREV`, `R1_SELECT`, `TEMPLE_BACK` -> Settings | Clear connection pill (`TG LIVE`, `TG PAUSED`, `TG DEMO`) |
| `INCOMING_MESSAGE` | Header + Word-wrapped `TextContainer` + Footer | `R1_NEXT/PREV` thread cycle, `R1_SELECT` -> AI Summary | Overflow `(+N chars)` indicator; empty queue guidance |
| `AI_SUMMARY` | Header + Headline/Bullets/Ask + Footer | `R1_SELECT` -> Drafts, `TEMPLE_BACK` -> Message | Header flips to `FAILED` + error summary when `lastError` set |
| `REPLY_DRAFT` | Header (`DRAFT · UNCONFIRMED`) + 3-row `ListContainer` | `R1_NEXT/PREV` tone (`Direct`/`Warm`/`Defer`), `R1_SELECT` | Custom console edits reset pending challenge safely |
| `CONFIRM_SEND` | Header + Recipient/Reply preview + Gate Prompt | `Confirm & Send` button; Left/Right Temple or Back cancels | Shows `PENDING CONFIRM`, `PAUSED`, `SENT LOCKED`, or `FAILED` |
| `SENT` | Header (`DELIVERED`) + Telegram `message_id` receipt | `R1_SELECT` / `TEMPLE_BACK` -> Home | Locked (`REPLIED`) so duplicate dispatches fail with `409` |
| `SETTINGS` | Header (`B:1..4/4`) + 3-row `ListContainer` | Cycle brightness, toggle compact type, pause/reconnect bot | Disconnecting pauses all live bot polling/sending (`409 SESSION_PAUSED`) |

---

## Security & Privacy Controls

- **Fail-Closed Route Protection:** Every data-reading and mutating route requires a verified Bearer token (`401 UNAUTHORIZED` otherwise). Unauthenticated `GET /api/carecue/status` exposes only non-sensitive capability flags.
- **Role-Based Separation (`guest_sandbox` vs `wearer_verified`):** First-time visitors and hackathon judges can test the full 7-screen synthetic G2 flow immediately in an isolated Guest Sandbox (`gdemo.*`), while live `@DrTCareCueBot` operations require verified Google sign-in (and optional `CARECUE_AUTHORIZED_EMAILS` allowlist). Guest Sandbox sessions never receive or interact with `telegram_bot_api` messages (`403 WEARER_AUTHORIZATION_REQUIRED`).
- **Tamper-Proof Confirmation Challenge:** Submitting `wearerConfirmed: true` alone is insufficient. Outbound `/telegram/send` and `/telegram/test-send` validate and atomically consume a short-lived (`120s`) single-use `cck1.*` token minted by `/confirm/challenge` matching the caller session, target thread, action, and reply SHA-256 digest.
- **Privacy-Safe Diagnostics:** Audit entries record event types and character counts (`38 chars`) rather than message contents, reply bodies, or credentials. Telegram URLs and error strings strip `bot<token>` and Bearer/challenge tokens before logging or returning responses.
