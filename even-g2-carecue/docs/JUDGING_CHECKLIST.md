# Judging Checklist — DoraHacks Even Realities Hackathon 2026

**Project:** Dr. T CareCue G2 — *Telegram, Without Looking Down*  
**Track:** Messaging & News · **Special Prize:** Best Telegram Integration

---

## 1. Track Fit — Messaging & News

- [x] **Real problem solved on smart glasses:** Eliminates phone pull-outs for urgent Telegram triage while hands/eyes are busy.
- [x] **Calm optical design (`576 × 288` monochrome):** 7 focused screens (`HOME -> INCOMING_MESSAGE -> AI_SUMMARY -> REPLY_DRAFT -> CONFIRM_SEND -> SENT -> SETTINGS`) with word-boundary wrapping, brightness control (`1/4–4/4`), and compact typography toggle.
- [x] **Honest G2 + R1 interaction model:** All navigation flows through `reduceCareCueGesture` mapped to official `@evenrealities/even_hub_sdk@0.0.16` `OsEventTypeList` / `EventSourceType` / `menuItemClickEvent`. Zero invented audio/camera/microphone assumptions.
- [x] **Official SDK Validation:** Automated tests assert `validateEvenHubPageContainer()` returns `valid: true` across all 7 screens with zero container overflows beyond `576 × 288`.

## 2. Special Prize — Best Telegram Integration

- [x] **Real Telegram Bot API backend:** `telegramClient.ts` talks directly to `https://api.telegram.org` (`getMe`, `getUpdates`, `sendMessage`) with explicit redirects disabled (`redirect: 'manual'`) and 10s timeouts.
- [x] **Live verified test bot:** `@DrTCareCueBot` (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_DEFAULT_CHAT_ID`) verified on server without leaking any secret to client bundles (`VITE_*` free).
- [x] **Clear Permission Scope Disclosure:** Transparently documents Telegram Bot API `/start` & group-member boundaries (never impersonates arbitrary private DMs).
- [x] **Human-in-the-Loop Confirmation + Anti-Duplicate Lock:** Outbound sends enforce a server-issued, single-use `cck1.*` confirmation token matched to recipient/message/text (`403` without / `409` on replay) plus persistent `REPLIED` lock (`409 DUPLICATE_SEND_PREVENTED`).
- [x] **Emergency Session Kill Switch:** Settings `Disconnect Session` pauses bot polling and outbound dispatch immediately (`409 SESSION_PAUSED`).

## 3. Competition Governance & Transparency

- [x] **Solo Team & Build-Period Disclosure:** Documented in `README.md` and `DORAHACKS_SUBMISSION.md` (1 solo developer; CareCue built Nov 23–29, 2026 inside pre-existing Dr. T repo; `src/`, CareBridge, HatBridge untouched).
- [x] **Honest Verification Boundaries:**
  - Automated security + SDK tests: **Verified**
  - Browser `576 × 288` simulator & dev server runtime: **Verified**
  - Physical Even Realities G2 waveguide & R1 hardware: **Honest `NOT TESTED`** (ready checklist in `docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md`)
- [x] **Submission Collateral Complete:**
  - `even-g2-carecue/README.md`
  - `even-g2-carecue/docs/ARCHITECTURE.md`
  - `even-g2-carecue/docs/DORAHACKS_SUBMISSION.md`
  - `even-g2-carecue/docs/DEMO_SCRIPT_3MIN.md`
  - `even-g2-carecue/docs/SCREENSHOTS.md`
  - `even-g2-carecue/docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md`
  - `even-g2-carecue/docs/TEST_REPORT.md`
