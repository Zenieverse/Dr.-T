# Installation Guide — Dr. T CareCue G2

## Prerequisites

- **Node.js** `20+` and **npm** `10+`
- Repository checkout of `Zenieverse/Dr.-T`
- Optional for live Telegram Bot API testing:
  - A Telegram bot token created via `@BotFather` (`TELEGRAM_BOT_TOKEN`)
  - Sign-in via Firebase Google Auth (`Sign in with Google for Live Bot`)
- Optional for live AI summaries/drafts: `GEMINI_API_KEY`
- Optional for hardware packaging / official Even Hub simulator:
  - `@evenrealities/evenhub-cli`
  - `@evenrealities/evenhub-simulator`

## 1. Install Dependencies

From the repository root:

```bash
npm install
```

`@evenrealities/even_hub_sdk` (`^0.0.16`), `@google/genai`, `express`, `tsx`, `typescript`, and `vite` are declared in root `package.json`.

## 2. Configure Server Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env` with real tokens):

```bash
cp .env.example .env
```

Optional server-side variables:
- `GEMINI_API_KEY` (falls back cleanly to deterministic formatter if omitted)
- `TELEGRAM_BOT_TOKEN` (falls back cleanly to synthetic demo / webhook simulation if omitted)
- `TELEGRAM_DEFAULT_CHAT_ID` (enables live `Send Test Message` delivery verification)
- `CARECUE_AUTHORIZED_EMAILS` (optional comma-separated Google email allowlist for live bot operations)

See [`ENVIRONMENT.md`](./ENVIRONMENT.md) for details.

## 3. Run Locally on Port 3000

```bash
npm run dev
```

Open:
- **Full Console + 576×288 Simulator:** `http://localhost:3000/?tab=carecue-g2`
- **Standalone Even Hub Wearable WebView:** `http://localhost:3000/carecue-g2`

> **Guest Sandbox vs Live Bot Mode:** Opening CareCue G2 immediately provisions a safe Guest Sandbox session so anyone can inspect the 7-screen monochrome simulator, simulate messages, summarize drafts, and test single-use confirmation gating. Click **Sign in with Google for Live Bot** in the Telegram verification bar to unlock live `@DrTCareCueBot` polling and delivery.

## 4. Verify Before Submitting

```bash
npm run test:carecue
npm run test:carebridge
npm run test:hatbridge
npm run lint
npm run build:dev
```
