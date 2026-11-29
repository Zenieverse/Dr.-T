# DoraHacks Submission Copy — Even Realities G2 Hackathon 2026

> Ready-to-paste competition listing for [dorahacks.io/hackathon/even-realities](https://dorahacks.io/hackathon/even-realities/detail#prizes).

---

## 1. Project Name
**Dr. T CareCue G2 — Telegram, Without Looking Down**

## 2. Tagline
Understand Telegram at a glance. Reply with intention. Stay in control.

## 2b. One-Sentence Differentiator
Dr. T CareCue G2 adds a dedicated Telegram-to-wearable workflow that retrieves messages, generates AI summaries, drafts replies, and lets the wearer explicitly control delivery.

## 3. Selected Track & Special Prize Target
- **Primary Track:** Messaging & News
- **Special Prize Target:** Best Telegram Integration

## 4. Team Size & Pre-Existing Code Disclosure
- **Team Size:** Solo developer (1 member — `Zenieverse`)
- **Hackathon Build Period:** November 23–29, 2026
- **Pre-Existing vs Hackathon Code:** The broader **Dr. T** web workspace (`src/`, CareBridge, HatBridge, and shared server infrastructure) is pre-existing platform code authored before this event and kept intact. All **CareCue G2** modules inside `even-g2-carecue/`—the 7-screen `576 × 288` Even Hub SDK protocol (`g2Protocol.ts`), wearable UI & optical simulator (`CareCueG2Module.tsx`), hardened Telegram Bot backend & single-use confirmation gate (`server.ts`, `telegramClient.ts`), `gemini-4-hydrogen` G2 formatter (`aiService.ts`), automated tests (`tests/carecue.test.ts`), and documentation (`even-g2-carecue/docs/`)—were created during **November 23–29, 2026**.

## 5. Problem Statement
When your hands or attention are occupied—walking between shifts, commuting, cooking, or coordinating time-sensitive logistics—pulling out a smartphone to read multi-paragraph Telegram updates breaks situational presence. Yet naive smart-glasses chatbots that auto-send AI-written messages introduce unacceptable risk: a single hallucinated confirmation ("Yes, approved") sent silently to a colleague or group chat causes real harm.

## 6. Solution Overview
**Dr. T CareCue G2** brings structured, calm Telegram triage onto Even Realities G2 smart glasses in **7 minimal `576 × 288` monochrome screens**, controlled by Even R1 ring swipes/taps and temple gestures:

1. **`01. HOME`** — Displays connection state (`TG LIVE` / `TG PAUSED` / `TG DEMO`), open message count, latest thread snippet, and entry to Inbox or Settings.
2. **`02. INCOMING_MESSAGE`** — R1-scrollable Telegram queue with sender, timestamp, word-wrapped text lines, and overflow hint.
3. **`03. AI_SUMMARY`** — Server-side `@google/genai` (`gemini-4-hydrogen`) condenses noisy messages into a `<= 44`-char glance headline, up to 3 short bullets, operational urgency (`LOW`/`MEDIUM`/`HIGH`), and a single recommended ask—degrading cleanly to deterministic formatting if AI quota is unavailable.
4. **`04. REPLY_DRAFT`** — Displays 3 R1-selectable reply tones (`Direct`, `Warm`, `Defer`), always badged `DRAFT · UNCONFIRMED`.
5. **`05. CONFIRM_SEND`** — Mandatory wearer review gate showing recipient, final reply text, and deliberate confirmation trigger. Back/Temple cancels cleanly without sending.
6. **`06. SENT`** — Live Telegram `message_id` delivery confirmation receipt (or local receipt in Guest Sandbox mode) and permanent duplicate-send lock.
7. **`07. SETTINGS`** — Live SDK brightness stepping (`1/4–4/4` via `TextContainerUpgrade`), compact typography toggle, and instant **Disconnect / Reconnect** session kill switch.

## 7. Why Even Realities G2
Even Realities G2's `576 × 288` green monochrome micro-LED display rewards extreme typographic restraint: zero decorative chrome, short word-wrapped lines, explicit state badges (`PENDING CONFIRM`, `FAILED`, `PAUSED`, `SENT LOCKED`), and physical R1 ring/temple input mappings using only verified `@evenrealities/even_hub_sdk@0.0.16` APIs (`CreateStartUpPageContainer`, `RebuildPageContainer`, `TextContainerProperty`, `ListContainerProperty`, `MenuContainerProperty`, `TextContainerUpgrade`, `validateEvenHubPageContainer`, `onEvenHubEvent`, `onDeviceStatusChanged`, `onLaunchSource`). No microphone, speaker, camera, or voice-to-text capabilities are invented for G2 hardware.

## 8. How Telegram Bot API Is Used
- **Dedicated Server Bot (`@DrTCareCueBot`):** Communicates directly with `https://api.telegram.org` (`getMe`, `getUpdates`, `sendMessage`) with manual redirects (`redirect: 'manual'`), 10s request timeouts, and automatic token scrubbing (`bot[REDACTED]`).
- **Honest Permission Boundary:** Standard Telegram Bot API bots only read direct `/start` conversations with the bot or group chats where an admin explicitly adds the bot—never unrelated private user-to-user DMs.
- **Anti-Duplicate Delivery Lock:** Once a thread is answered, `status: 'REPLIED'` persists server-side and returns `409 DUPLICATE_SEND_PREVENTED` on any repeat send attempt.

## 9. Security & Privacy Architecture
- **Guest Sandbox vs Verified Wearer RBAC:** Anonymous visitors open a short-lived signed Guest Sandbox (`gdemo.*`) that powers the full 7-screen synthetic G2 workflow while isolating live `@DrTCareCueBot` threads and controls (`403 WEARER_AUTHORIZATION_REQUIRED`) until verified Google sign-in.
- **Tamper-Proof Single-Use Confirmation Gate:** Outbound dispatches do not trust raw booleans (`wearerConfirmed: true`). Staging confirmation mints a short-lived (`120s`) single-use HMAC challenge (`cck1.*`) bound to actor session, action, thread ID, and reply SHA-256 hash—blocking forged, tampered, altered, expired, cross-actor, or replayed dispatches (`403` / `409`).
- **Zero Client Secrets & Privacy-Safe Audits:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_DEFAULT_CHAT_ID`, and `GEMINI_API_KEY` stay strictly on the Express backend (`process.env`). Audit logs record action types and character lengths rather than private message content.

## 10. Key Technical Challenges & Solutions
- **Preventing Silent AI Sends Over Stateless REST:** Replaced boolean client confirmation flags with server-issued, single-use HMAC confirmation challenges verified atomically before `sendMessage`.
- **Readable Wrapping on a `576 × 288` Monochrome Box:** Built word-boundary wrapping with overflow counters (`+N chars`) and clear `FAILED` / `PAUSED` / `SENT LOCKED` HUD badges instead of mid-word truncation.
- **Honest Host Integration Without Disrupting Dr. T:** Mounted CareCue safely alongside existing CareBridge and HatBridge clinical routes with automated regression checks across every module.

## 11. Built During Hackathon vs Pre-Existing Workspace
- **Built During Nov 23–29, 2026:** `even-g2-carecue/*` (SDK bridge protocol, 7-screen HUD UI & simulator, hardened Express router, Telegram client, Gemini adapter, test suite, and submission docs) + minimal tab/route wiring in host router (`server.impl.ts`, `src/App.tsx`, `src/components/layout/Navbar.tsx`, `src/components/layout/CommandPalette.tsx`).
- **Pre-Existing Platform Code:** Dr. T shell, Firebase Auth, CareBridge, HatBridge, PayFlow, and clinical modules.

## 12. Verification Status & Honest Hardware Disclosure
- **Automated Tests & Typecheck:** **Verified** (`npm run test:carecue` security + SDK suite, `test:carebridge`, `test:hatbridge`, Firestore security rules, `tsc --noEmit`, `npm run lint`, and `npm run build:dev`).
- **Browser `576 × 288` Simulator & Local Runtime:** **Verified** on `http://localhost:3000/?tab=carecue-g2` and `/carecue-g2` against `@DrTCareCueBot`.
- **Physical Even Realities G2 & R1 Hardware:** **NOT TESTED** in cloud sandbox (no BLE glasses paired). Prepared complete step-by-step physical validation protocol in [`PHYSICAL_DEVICE_TEST_CHECKLIST.md`](./PHYSICAL_DEVICE_TEST_CHECKLIST.md).

## 13. Build & Reproduction Steps
```bash
npm install
npm run test:carecue && npm run lint && npm run build:dev
npm run dev
# Open http://localhost:3000/?tab=carecue-g2 (Console) or http://localhost:3000/carecue-g2 (Wearable)
```

## 14. Links & Demo Collateral
- **GitHub Repository:** `https://github.com/Zenieverse/Dr.-T`
- **Live Dev URL:** `https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/?tab=carecue-g2`
- **Standalone Even Hub Entry:** `/carecue-g2` (`even-g2-carecue/app.json`)
- **3-Minute Demo Video URL:** `[ADD_UPLOADED_VIDEO_URL_BEFORE_SUBMITTING]`
- **Demo Storyboard:** [`docs/DEMO_SCRIPT_3MIN.md`](./DEMO_SCRIPT_3MIN.md)
- **Screenshot Checklist:** [`docs/SCREENSHOTS.md`](./SCREENSHOTS.md)

## 15. What's Next After Hackathon
- Pair physical Even Realities G2 + R1 hardware over Even App QR launch to sign off every step in [`PHYSICAL_DEVICE_TEST_CHECKLIST.md`](./PHYSICAL_DEVICE_TEST_CHECKLIST.md).
- Add persistent encrypted thread/delivery store for multi-device restarts and optional Telegram webhook mode with signature verification for instant push wakeups.
