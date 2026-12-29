# OpenCare static public hosting — GitHub Pages

## Purpose

This is a separate static publication path for the two self-contained Open Agentic Web sites. It avoids the AI Studio / Google Frontend cookie-check redirect observed on the current preview origin. It does **not** replace the full Dr. T application host or claim that the application backend/MCP routes are hosted by GitHub Pages.

## Published layout

After GitHub Pages is enabled and the workflow succeeds:

- `<Pages base URL>/opencare/` — Dr. T OpenCare Network (7 agents, 9 browser actions).
- `<Pages base URL>/opencare-partner/` — synthetic demonstration partner directory (2 agents, 3 public read actions).

The deployment script copies only the two static site directories, adds `.nojekyll` so `.well-known` discovery files are retained, and rewrites the published copies' same-origin peer and navigation URLs. The source files used by the main Dr. T application are not modified.

## One-time repository setting

The repository currently reports GitHub Pages disabled (`has_pages=false`). A workflow using the default `GITHUB_TOKEN` cannot create a Pages site when none exists. Enable it once:

1. Open [Dr.-T repository Settings → Pages](https://github.com/Zenieverse/Dr.-T/settings/pages).
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Return to Actions and run **Deploy OpenCare static sites to GitHub Pages** (or merge/push the workflow to `main`, which triggers it when OpenCare static files change).

This is a repository setting only; it does not change Cloud Run traffic, secrets, Firebase, or production routing.

## Verification

The workflow prepares the static artifact, deploys it with the official Pages actions, and performs post-deploy HTTP checks for both JSON manifests and both `.well-known/nsdeploy.json` resources. After deployment, run the unchanged official Cognizant Chrome Stage 1 acceptance workflow against the two Pages URLs. Do not mark the challenge's public acceptance gate complete until both full Stage 1 checks pass, including browser/page checks.

The static site uses browser-side BYOK. It does not host Dr. T's application API or MCP facade. Do not enter real patient information. The partner directory remains synthetic demo data.

## Current status

Prepared in branch `feat/opencare-github-pages-public-host`. Deployment is not yet live: Pages must first be enabled in repository Settings, and the Pages workflow must complete successfully. The original AI Studio preview remains a candidate only, not a verified public endpoint.
