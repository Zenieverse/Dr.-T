# Dr. T CareCue G2 — GitHub Codespaces Publication Guide

**Repository:** `https://github.com/Zenieverse/Dr.-T`  
**Target Branch:** `feat/even-g2-carecue`  
**Expected Base Commit:** `d734ded15eb8dcd1ffbc4421ba78ecccc13b169b`  
**Patch File:** `carecue-g2-readiness-d734ded1.patch`  
**Verified Patch Size:** `27,508` bytes  
**Verified Patch SHA-256:** `d3bd7538ad947796110e16f58edb4433093c3c2daea1bb862feb3049c89b8848`  
**Publication Status:** Prepared in AI Studio; **not** committed or pushed to GitHub (this execution shell has no `GH_TOKEN`, `GITHUB_TOKEN`, or `.git` directory).

---

## Before You Start: Download the Patch on iPad

Download `carecue-g2-readiness-d734ded1.patch` into your **iPad Files** app (for example, `Downloads` or `On My iPad`) using either:

- **Authenticated AI Studio Preview URL (in the same logged-in Safari/iPad browser session):**  
  `https://ais-dev-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app/carecue-g2-readiness-d734ded1.patch`  
  *(Confirmed `HTTP 200`, `27,508` bytes on the local Vite/Express server at `127.0.0.1:3000`; external requests require your logged-in AI Studio session cookie.)*
- **AI Studio Artifacts Panel:** Download `carecue-g2-readiness-d734ded1.patch` directly from the generated Artifacts list in this session.

---

## Step-by-Step Codespaces Publication

### 1. Open `Zenieverse/Dr.-T` in GitHub
1. Open Safari on your iPad and navigate to `https://github.com/Zenieverse/Dr.-T`.
2. Switch the branch selector from `main` to **`feat/even-g2-carecue`**.

### 2. Open or Create a Codespace on `feat/even-g2-carecue`
1. Tap the green **`<> Code`** button, select the **Codespaces** tab.
2. Open an existing Codespace on **`feat/even-g2-carecue`**, or tap **`Create codespace on feat/even-g2-carecue`**.
3. Wait for the VS Code web editor and integrated terminal (`Terminal -> New Terminal`) to finish loading.

### 3. Upload the Patch from the iPad Files App into the Codespace
1. In the Codespace Explorer sidebar (left panel), tap/long-press empty space in the repository root (or open the three-dot menu in the Explorer header) and select **Upload...**.
2. Choose **Choose Files** / **Browse** and select `carecue-g2-readiness-d734ded1.patch` from the **iPad Files** app.
3. Confirm `carecue-g2-readiness-d734ded1.patch` appears in the repository root (`/workspaces/Dr.-T/carecue-g2-readiness-d734ded1.patch`).

### 4. Verify the Current Branch and Base Commit
Run in the Codespace terminal:

```bash
git fetch origin
git checkout feat/even-g2-carecue
git pull --ff-only origin feat/even-g2-carecue

git rev-parse HEAD
```

- The expected base commit is:
  ```text
  d734ded15eb8dcd1ffbc4421ba78ecccc13b169b
  ```
- **Stop if the branch has advanced:** If `git rev-parse HEAD` outputs a different SHA, **do not apply or force-push**. Inspect `git log -n 5 --oneline` and reconcile safely before continuing.

### 5. Check the Patch Checksum
Verify the uploaded file matches the exact verified checksum and byte count:

```bash
sha256sum carecue-g2-readiness-d734ded1.patch
```

Expected output:
```text
d3bd7538ad947796110e16f58edb4433093c3c2daea1bb862feb3049c89b8848  carecue-g2-readiness-d734ded1.patch
```
If the checksum differs, delete the uploaded copy and re-download the patch before proceeding.

### 6. Run `git apply --check`
Dry-run the patch to ensure a clean apply with zero conflicts:

```bash
git apply --check carecue-g2-readiness-d734ded1.patch
```

### 7. Apply the Patch
Apply the verified seven-file patch:

```bash
git apply carecue-g2-readiness-d734ded1.patch
```

Confirm `even-g2-carecue/BUILD_VERIFICATION_HANDOFF.md` is unchanged and only the seven approved files were touched:

```bash
git status --short
```

### 8. Run CareCue, CareBridge, HatBridge, and Lint Checks
Run all verification suites in the Codespace terminal (install dependencies with `npm ci` first if `node_modules` is not yet present):

```bash
npm run test:carecue
npm run test:carebridge
npm run test:hatbridge
npm run lint
```

Expected results:
- `test:carecue`: **8/8** passed
- `test:carebridge`: **15/15** passed
- `test:hatbridge`: **12/12** passed
- `npm run lint` (`tsc --noEmit`): **0** TypeScript errors

### 9. Stage Only the Seven Approved Files
Do **not** stage `carecue-g2-readiness-d734ded1.patch` or any unrelated files:

```bash
git add \
  even-g2-carecue/types.ts \
  even-g2-carecue/g2Protocol.ts \
  even-g2-carecue/CareCueG2Module.tsx \
  even-g2-carecue/tests/carecue.test.ts \
  even-g2-carecue/README.md \
  even-g2-carecue/docs/TEST_REPORT.md \
  even-g2-carecue/docs/PHYSICAL_DEVICE_TEST_CHECKLIST.md
```

Verify staged changes before committing:

```bash
git diff --cached --name-only
```

Only those exact seven paths should appear.

### 10. Commit and Push Normally to `feat/even-g2-carecue`
Never push or merge to `main`, and never use `--force`:

```bash
git commit -m "fix(carecue-g2): harden Even Hub SDK bridge lifecycle and add physical G2 checklist"
git push origin feat/even-g2-carecue
```

*(Optional cleanup after pushing: remove the untracked local `carecue-g2-readiness-d734ded1.patch` copy with `rm carecue-g2-readiness-d734ded1.patch`.)*

### 11. Verify the Resulting GitHub Commit
Check the pushed commit locally and on GitHub:

```bash
git rev-parse HEAD
git show --stat HEAD
```

Then refresh `https://github.com/Zenieverse/Dr.-T/commits/feat/even-g2-carecue` in Safari and confirm:
- The new commit appears on `feat/even-g2-carecue` with parent `d734ded15eb8dcd1ffbc4421ba78ecccc13b169b`.
- Exactly the seven approved files under `even-g2-carecue/` were changed.
- `even-g2-carecue/BUILD_VERIFICATION_HANDOFF.md` and `main` remain untouched.
