# CareBridge Navigator — Codegeist 2026 Evidence Package Checklist

**Date prepared:** December 20, 2026  
**Repository:** https://github.com/Zenieverse/Dr.-T  
**Forge App ID:** `ari:cloud:ecosystem::app/ffcf37e7-dc12-4199-9be4-363d7f477cda`  
**Verified CI baseline:** `CareBridge Forge Verification` Run #128 (`50484923311`, `completed/success`) — https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311

> **Integrity rule:** Do **not** substitute the three brand graphics in `docs/marketplace/assets/` (`carebridge_listing_banner_*.jpg`, `carebridge_marketplace_logo_*.jpg`, `carebridge_workflow_overview_*.jpg`) for real product screenshots. Never fabricate browser states, live Atlassian responses, tickets, or signed-in sessions.

## Why automated screenshots were not captured inside this sandbox
This container does **not** include headless browser binaries (`chromium`, `google-chrome`, `playwright`, `puppeteer`, or `wkhtmltoimage`) and cannot open the authenticated owner session. Capture the real screenshots below from your browser and save them into `docs/marketplace/evidence/`.

## Optional Evidence Screenshots (Internal Checklist; Not an Official Submission Prerequisite)

**Owner-reported progress (December 21, 2026):** 4 of the 7 screenshots have been captured. The specific filenames and whether all four have been uploaded to this repository were not independently confirmed during this update; therefore individual rows remain unverified until matched to actual files. Do not recapture screenshots solely to satisfy this internal seven-item checklist. The official competition submission does not impose this exact seven-screenshot checklist.

| # | Filename | Exact Surface to Capture | What Must Be Clearly Visible | Status |
|---|---|---|---|---|
| 1 | `01-carebridge-landing-sandbox.png` | `?tab=carebridge` → **1. Care Overview** (after clicking **Load Sample Preview Sandbox**) | Product title `Dr. T — CareBridge`, honest Atlassian status pill (`Unauthorized` / `Unavailable`), `Mode: Sample Preview Sandbox`, amber **Synthetic Sample Preview Sandbox Active** warning, and **Non-Emergency & Non-Diagnostic Boundary** banner. | **OWNER REPORTS 4/7 CAPTURED — FILE/NAME NOT VERIFIED** |
| 2 | `02-four-bucket-reentry-brief.png` | `?tab=carebridge` → **6. Care Re-entry Brief** | All 4 buckets side-by-side: `Bucket 1 · VERIFIED SOURCE INFORMATION` (explicitly keeping sample fixtures out), `Bucket 2 · USER-RECORDED INFORMATION`, `Bucket 3 · AI-GENERATED SUGGESTION — UNCONFIRMED`, `Bucket 4 · MISSING OR UNAVAILABLE CONTEXT`, plus the **Human Approval Required & Non-Clinical Scope** footer. | **PENDING OWNER CAPTURE** |
| 3 | `03-provenance-and-sources.png` | `?tab=carebridge` → **3. Clinical Knowledge Hub** (with Sample Preview fixtures loaded) | Clear `[Sample Fixture]` provenance label, side-by-side split between **Original Source Excerpt** and **AI-Generated Summary (Not Run)**, and honest unverified labeling. | **PENDING OWNER CAPTURE** |
| 4 | `04-human-approval-gate.png` | `?tab=carebridge` → **4. Jira Service Management** & **7. Privacy & Consent** | Default-off **Jira Service Management Follow-Up Consent** (`Disabled by Default`), explicit confirmation gating before any JSM write, and policy version `cb-jsm-followup-v1`. | **PENDING OWNER CAPTURE** |
| 5 | `05-followup-task-ledger-phi-guard.png` | `?tab=carebridge` → **2. Care Coordination** | Task ledger with `cb-sample-task-1`/`2`, provenance tags, expanded **Task Audit History**, and **Data Minimization Guard** blocking a fake synthetic test pattern (e.g., `000-00-0000` or fake email — never real data). | **PENDING OWNER CAPTURE** |
| 6 | `06-honest-connection-limitation.png` | `?tab=carebridge` → **4. Jira Service Management** → **Atlassian Connection Status** | Read-only status matrix showing honest `Unauthorized` / `FAILED` result (trace IDs safe; **blur/crop nothing that hides the blocker, and never expose secrets or personal emails**). | **PENDING OWNER CAPTURE** |
| 7 | `07-ci-run-128-verification.png` | GitHub Actions Run #128 (`https://github.com/Zenieverse/Dr.-T/actions/runs/50484923311`) | Green `completed/success` check on `CareBridge Forge Verification` for commit `318693eb`, showing `npm ci`, `typecheck`, `test:approval`, `build:ui`, `validate:manifest`, and Rovo limits passing. | **PENDING OWNER CAPTURE** |

### Privacy check before uploading any screenshot
- [ ] Zero API tokens, cookies, Authorization headers, or secrets visible.
- [ ] Zero real patient data, SSNs, MRNs, DOBs, phone numbers, or diagnoses.
- [ ] Personal email addresses cropped/redacted where not required.
- [ ] Sample fixtures clearly labeled `Sample Fixture` / `Sample Preview Sandbox` (never cropped to look like live Jira/Confluence).
- [ ] Every caption states whether it shows **Sample Preview Sandbox** or **Live Verified CI Evidence**.
