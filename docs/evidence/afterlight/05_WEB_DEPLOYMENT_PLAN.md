# 05 — Phase 6 Web Reference Deployment Plan (`/afterlight` & `/?tab=afterlight`)

**Status:** **`NOT DEPLOYED`** *(Public unauthenticated browser URL does not exist yet; current `ais-pre-...run.app` endpoint redirects to `/__cookie_check.html` for AI Studio auth).*

---

## 1. Current Routing & Build Compatibility Findings

1. **Working App Routes (`src/App.tsx`):**
   - Embedded platform tab: `/?tab=afterlight` (`src/App.tsx:109`)
   - Standalone full-screen game route: `/afterlight` (`src/App.tsx:150-152`)
   - Both serve `HTTP 200` on local port `3000` (`npm run build` outputs `dist/` + `dist/server.cjs`).
2. **Existing `vercel.json` Constraint (Do NOT Overwrite SoundGarden):**
   - `vercel.json` at the repo root is dedicated exclusively to `Living Sound Garden` (`npm run build:soundgarden:public` -> `dist-soundgarden`). Do **not** alter `vercel.json` or break `Living Sound Garden`.
3. **Firebase Build Guardrail in `vite.config.ts`:**
   - `vite.config.ts` calls `resolveAndValidateClientFirebaseConfig()`, which blocks `VITE_RUNTIME_ENV=production` builds if production `VITE_FIREBASE_*` keys are missing—even though `AfterlightGame` itself only uses client-side `localStorage` and requires zero Firebase or backend API calls!

---

## 2. Two Safe Options for Publishing a Public Unauthenticated Browser Version

### Option A (Recommended Fastest Path): Standalone Static Afterlight Build (`vite.afterlight.config.ts`)
Because `src/afterlight/` is 100% client-side (React + Tailwind + Web Audio + `localStorage` + static `.jpg` assets), you can publish `/afterlight` as a lightweight static site on **Vercel**, **Cloudflare Pages**, or **Firebase Hosting** without touching `vercel.json` or provisioning production Firebase keys:
1. Deploy a separate standalone project targeting an isolated Vite config (`root`/`entry` mounting `<AfterlightGame standalone />` directly) OR configure a dedicated static host build with `vite build` output `dist-afterlight/`.
2. Configure SPA rewrite (`/* -> /index.html`) so `/afterlight` and `/` both resolve cleanly with `HTTP 200`.

### Option B: Full Dr. T Cloud Run Public Deployment (AI Studio Publish)
1. Click **Publish** in Google AI Studio (Cloud Run production deploy running `npm run build` + `node server.ts` on port `3000`) with **unauthenticated public access (`allUsers` invoker)** enabled in Google Cloud Run, AND set the required production `VITE_FIREBASE_*` env vars so `vite.config.ts` passes cleanly.
2. Confirm `/afterlight` and `/?tab=afterlight` load directly over HTTPS without redirecting to Google Sign-In or `/__cookie_check.html`.

---

## 3. Mandatory Post-Deploy Verification Gate (Before Marking Live)

Do **not** claim the web version is deployed until an **incognito / unauthenticated** external browser check confirms all 7 steps on the final public HTTPS URL:
1. `curl -I <PUBLIC_URL>/afterlight` returns `HTTP/2 200` (not `302` login redirect).
2. `Afterlight` title screen, 3 difficulties, `Start Game`, `How to Play`, and `Horizon Pack` modal render cleanly.
3. Clicking `Start Game` enters `Day 1/30` HUD.
4. Gathering raw resources, crafting `Purified Water`, constructing `Shelter Quarter`, and assigning workers update UI state and `localStorage`.
5. Advancing days triggers Day 3 Crisis (`Silted Wellspring`) and resolves a choice without console errors.
6. Ending screen or Pause menu `Restart` resets cleanly to Day 1.
7. Existing Dr. T tabs remain unaffected when visiting `/?tab=afterlight`.
