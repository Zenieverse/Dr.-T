# ZENIEVERSE — 2026: The Human × AI Chronicle

Interactive dark-midnight museum archive documenting Zenieverse's 2026 projects for the **DEV New Year Challenge**.

## Highlights

- **Opening cinematic**: *"One year. Many worlds. One builder."*
- **Interactive 2026 timeline**: Four chapters (`Foundation`, `Q2`, `Q3`, `Q4`) linked to full accession dossiers.
- **Collection gallery**: Search and filter by all 7 categories (`Healthcare AI`, `Creative AI`, `XR`, `Biotech`, `Enterprise AI`, `Agentic Systems`, `Community Impact`) and 5 verification statuses (`shipped`, `submitted`, `tested`, `prototype`, `in progress`).
- **Reflections & Gemini Studio**: Server-side `POST /api/chronicle/reflect` integration using `@google/genai` (`gemini-helium`, `store: false`) with zero client API-key inputs. Full offline reflection editing, `localStorage` persistence, Markdown copy, and JSON export work everywhere including static GitHub Pages.
- **Live derived metrics**: All counts and distribution bars are computed directly from `ARCHIVE_PROJECTS` — zero fabricated awards, user counts, or deployments.
- **2027 vision chapter**: Concrete next-year milestones grounded in open repository tasks.
- **Shareable & exportable**: URL query filters (`?category=...&status=...&q=...&project=...`) plus one-click full JSON archive export.

## Evidence & Privacy Policy

- Every entry in `src/components/chronicle/archiveData.ts` cites verified repository paths, statuses, commit SHAs, or public links.
- Draft holds and incomplete physical QA (such as Living Sound Garden VR, Afterlight Horizon assembly, VitalGarden R2 live-camera capture, and ClawOps unset Gateway secrets) are disclosed openly.
- BioSafe is explicitly noted as implemented inside the repository as `MorphoTwin OS` (non-clinical research concept).
- No private health records, family information, identity documents, or credentials are bundled in the archive or sent to Gemini.

## Running Locally

Inside the main Dr. T application:

- Navigate to **2026 Chronicle** in the top navigation bar or Command Palette (`Cmd/Ctrl + K`).
- Direct deep link: `/?tab=chronicle` (aliases: `#chronicle`, `#2026`, `#archive`).

### Optional Gemini Reflection Endpoint

Set `GEMINI_API_KEY` on the server environment (`POST /api/chronicle/reflect`). The browser never stores or collects API keys. On static hosting where `/api/chronicle/reflect` is absent, the panel shows an honest offline notice while keeping local reflection editing and export fully functional.

## Verification

```bash
npm run test:chronicle
npm run build:chronicle
```

`npm run build:chronicle` outputs a standalone, zero-secret static site into `chronicle-dist/` using `base: './'`, copying only the six Chronicle images from `public/assets/chronicle/` and omitting unrelated Dr. T public assets and Firebase environment variables.

## GitHub Pages Deployment

A manual workflow is provided at `.github/workflows/chronicle-pages.yml` to build `chronicle-dist/` and publish it via GitHub Pages without altering the main Dr. T backend or production deployment.
