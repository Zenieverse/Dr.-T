# Dr. T CareCue G2 — Telegram, Without Looking Down

**DoraHacks Even Realities Hackathon 2026**  
- **Track:** Messaging & News  
- **Special Prize Target:** Best Telegram Integration  
- **Team:** Solo Developer (`Zenieverse` · 1 team member)  
- **Hackathon Build Period:** **November 23–29, 2026**  
- **Repository (`main` PR #10 merged at `1ebba621`):** [`https://github.com/Zenieverse/Dr.-T`](https://github.com/Zenieverse/Dr.-T)  
- **Live Development Demo URL:** [`https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=carecue-g2`](https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=carecue-g2)  
- **Standalone Even Hub Wearable Route:** `/carecue-g2` (or `/?wearable=1`)

---

## Pre-Existing Code & Build-Period Disclosure (Solo Team)

In accordance with hackathon transparency rules:
- **Team Size:** Solo developer (1 member).
- **Hackathon Work (November 23–29, 2026):** All CareCue G2 wearable code, Even Hub SDK protocol state machine, Telegram Bot API backend routes, Gemini summarization/drafting service, RBAC + single-use confirmation security layer, 7-screen UI + optical simulator, regression tests, and competition documentation in [`even-g2-carecue/`](./) were newly designed and built during **November 23–29, 2026**.
- **Pre-Existing Platform Code:** The host **Dr. T** repository (`src/`, `server.impl.ts`, CareBridge, HatBridge, PayFlow, Presage Sense, and clinical modules) is pre-existing platform code created before this hackathon and preserved untouched aside from minimal navigation/route mounting.
- **Test Accounts & Data Hygiene:** Live Telegram integration uses dedicated `@BotFather` test bot `@DrTCareCueBot` (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_DEFAULT_CHAT_ID`) strictly on the Express backend; zero API keys, bot tokens, or personal Telegram messages are committed. Browser visitors without Google Sign-In run inside an isolated signed Guest Sandbox (`gdemo.*`) against synthetic fixtures (`even-g2-carecue/syntheticData.ts`).

---

## Security & Architecture Highlights

```
+------------------------------------------------------------------------------+
| Even Realities G2 (576x288 Monochrome) & R1 Ring / Temple Inputs             |
|  - @evenrealities/even_hub_sdk@0.0.16                                        |
|  - CreateStartUpPageContainer / RebuildPageContainer / TextContainerUpgrade  |
|  - Events: onEvenHubEvent, onDeviceStatusChanged, onLaunchSource             |
+--------------------------------------+---------------------------------------+
                                       |
                                       v
+------------------------------------------------------------------------------+
| CareCue Wearable & Simulator Client (even-g2-carecue/CareCueG2Module.tsx)    |
|  - 7-Screen Word-Wrapped State Machine (g2Protocol.ts):                      |
|    HOME -> INCOMING_MESSAGE -> AI_SUMMARY -> REPLY_DRAFT -> CONFIRM_SEND     |
|         -> SENT  (+ SETTINGS: brightness 1-4, compact type, session pause)   |
|  - In-Memory Auth: Firebase ID token (Verified Wearer) or Guest Sandbox      |
|  - Offline banner + 10s AbortController timeout + explicit FAILED/PAUSED HUD |
+--------------------------------------+---------------------------------------+
                                       | HTTPS REST (/api/carecue/*)
                                       v
+------------------------------------------------------------------------------+
| Express Server Backend (even-g2-carecue/server.ts)                           |
|  - Auth & RBAC:                                                              |
|    * Unauthenticated GET /status -> minimal capability flags only            |
|    * POST /auth/guest -> short-lived HMAC gdemo.* Guest Sandbox session      |
|    * Guest Sandbox -> synthetic_demo / simulated_webhook threads only        |
|    * Verified Wearer (Firebase verified email) -> live @DrTCareCueBot routes |
|  - Single-Use Confirmation Gate:                                             |
|    * POST /confirm/challenge -> 120s HMAC cck1.* token bound to actorId,     |
|      action, messageId, and sha256(replyText)                                |
|    * Blocks unconfirmed (403), tampered/expired/cross-actor (403),           |
|      replayed (409), duplicate REPLIED sends (409), & CSRF Origin mismatch   |
|  - telegramClient.ts: Bot API getMe/getUpdates/sendMessage (redirect: manual,|
|    10s timeout, bot[REDACTED] scrubbing)                                     |
|  - aiService.ts: @google/genai (gemini-4-hydrogen) + deterministic fallback  |
+------------------------------------------------------------------------------+
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for full route and security sequence details.

## 7-Screen Wearable Flow (`576 × 288` px, 4-bit Monochrome)

1. **`HOME`** — Telegram connection status (`TG LIVE` / `TG PAUSED` / `TG DEMO`), open unread count, latest thread preview, and quick menu to **Inbox** or **Settings**.
2. **`INCOMING_MESSAGE`** — R1-scrollable Telegram thread queue (`Up`/`Down`), word-wrapped body lines with `(+N chars)` overflow hint, and status badge (`UNREAD` / `SUMMARIZED` / `SENT`).
3. **`AI_SUMMARY`** — Server-generated concise `glanceHeadline` (`<= 44` chars), max 3 short bullet points, operational urgency (`LOW`/`MEDIUM`/`HIGH`), recommended ask, or explicit `FAILED` recovery card if an error occurs.
4. **`REPLY_DRAFT`** — R1-selectable short reply options (`Direct`, `Warm`, `Defer`), always labeled `DRAFT · UNCONFIRMED`.
5. **`CONFIRM_SEND`** — Mandatory wearer review gate showing recipient, final word-wrapped reply text, server challenge status (`PENDING CONFIRM`), `PAUSED`, `FAILED`, or `SENT LOCKED`. Back/Temple cancels cleanly.
6. **`SENT`** — Delivery confirmation showing recipient and live Telegram `message_id` (or local receipt in Guest Sandbox mode).
7. **`SETTINGS`** — Optical brightness (`1/4`–`4/4` via `TextContainerUpgrade`), compact typography toggle, and Telegram bot session Disconnect/Reconnect kill switch (`POST /api/carecue/telegram/session`).

## Telegram Bot API Permissions & Hardware Honesty

- **Telegram Bot API Scope:** Bots only read direct `/start` messages sent to the bot or group messages where the bot was added by an admin—never arbitrary private user-to-user DMs.
- **Secret Isolation:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_DEFAULT_CHAT_ID`, and `GEMINI_API_KEY` reside strictly on the server (`process.env`). All logs scrub `bot[REDACTED]`, `Bearer [REDACTED]`, and `cck1.[REDACTED]`, and audit logs never store raw message text.
- **Even G2 Hardware Honesty:** Built strictly around verified `@evenrealities/even_hub_sdk@0.0.16` APIs. No microphone, camera, speaker, or voice-input hardware is assumed or invented for Even G2.

## Quick Setup & One-Tap iPad Demo

```bash
npm install
cp .env.example .env   # Optional: set GEMINI_API_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_DEFAULT_CHAT_ID
npm run dev            # Starts Express + Vite on http://localhost:3000
```

- **Full Console + LIVE DEMO & TEST CENTER (`RUN FULL LIVE DEMO` / `RUN SAFE SIMULATED DEMO`):** `http://localhost:3000/?tab=carecue-g2`
- **Standalone Even Hub Wearable Entry:** `http://localhost:3000/carecue-g2`
- **Verify All Suites:** `npm run test:carecue && npm run test:carebridge && npm run test:hatbridge && npm run lint && npm run build:dev`

Inside `/?tab=carecue-g2`, **LIVE DEMO & TEST CENTER** provides `CONNECT TELEGRAM` (7-screen guided account connection), `VERIFY BOT`, `TEST CONNECTION`, `RUN FULL LIVE DEMO`, `RUN SAFE SIMULATED DEMO`, `STOP DEMO`, `RUN AGAIN`, `DEMO RECORDING MODE` (120–150s synchronized voiceover teleprompter + distraction-free iPad layout), a 17-item Final Test Report, and `GENERATE FINAL SUBMISSION` (18 editable DoraHacks fields with per-field Copy and `COPY ALL`).

## Verification Status Matrix

| Scope | Status | Details |
| :--- | :--- | :--- |
| **Automated Security & SDK Tests** | **Verified** | `npm run test:carecue` (**14/14**), `npm run test:carebridge` (**15/15**), `npm run test:hatbridge` (**12/12**), `test-firestore-security-rules.ts` (**33/33**), `test:payflow` (**34/34**), `test:presage` (**5/5**), `tsc --noEmit` & `npm run lint` (`exit 0`), `npm run build:dev` (`exit 0`). |
| **Optical Browser Simulator & Demo Center** | **Verified** | `576 × 288` 4-bit monochrome HUD simulator, one-tap `▶ RUN FULL DEMO & TEST` guided E2E flow, and `@evenrealities/even_hub_sdk@0.0.16` `validateEvenHubPageContainer` checks across all 7 screens. |
| **Local Dev Runtime (`127.0.0.1:3000`)** | **Verified** | Express server routes verified (`GET /carecue-g2`, `/?tab=carecue-g2`, redacted `GET /api/carecue/status`, `POST /api/carecue/auth/guest`, authenticated queue & challenge gates). |
| **Physical Even Realities G2 & R1 Hardware** | **Not Yet Verified (`NOT TESTED`)** | No physical G2/R1 hardware attached in sandbox. Run [`docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md`](docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md) on paired hardware before physical sign-off. |

## Documentation Index

- [Architecture & Security Model](docs/ARCHITECTURE.md)
- [DoraHacks Submission Copy](docs/DORAHACKS_SUBMISSION.md)
- [3-Minute Competition Demo Storyboard](docs/DEMO_SCRIPT_3MIN.md)
- [Judging Alignment Checklist](docs/JUDGING_CHECKLIST.md)
- [Screenshot & Visual Capture Checklist](docs/SCREENSHOTS.md)
- [Installation & Setup](docs/INSTALLATION.md)
- [Environment Variables](docs/ENVIRONMENT.md)
- [Simulator & Physical G2 QR Pairing Guide](docs/SIMULATOR_AND_PAIRING.md)
- [Physical G2 & R1 Device Test Checklist](docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md)
- [Verification & Test Report](docs/TEST_REPORT.md)
