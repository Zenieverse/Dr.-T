# Research Log

Status labels used across all entries:
- **`PROPOSED`** — research design, prompt bank, or tooling prepared; no real empirical collection yet.
- **`COLLECTED`** — actual verbatim model responses recorded from real model versions.
- **`ANALYZED`** — actual collected and human-reviewed data processed through the analysis pipeline.

> Do **not** mark any study as completed solely because software, prompts, or templates exist.

| Date | Project Version | Dataset Version | Model & Version | Config | Collection Procedure | Methodology Changes | Known Errors / Caveats | Reviewer Status | Analysis Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-28 | `0.1.0` | `draft-12-pairs` | None (not run) | N/A | Scaffold created | Initial 12-pair, 1–5 draft | Superseded by `0.2.0` | None | `PROPOSED` |
| 2026-12-28 | `0.2.0` | `draft-24-pairs` | None (not run) | N/A | Templates empty; no collection executed | Expanded to 24 matched EN–VI pairs across 10 categories; separated `responses_template.csv` & `reviewer_template.csv`; adopted exploratory `0–2` ordinal rubric; added `utils.py`, `compare_languages.py`, `report.py`, split tests, and illustrative format examples | Independent human blind back-translation of all 24 pairs pending; zero real responses/reviews collected | Pending recruitment | `PROPOSED` |

## Entry Notes (2026-12-28 — `v0.2.0`)

- **Current readiness:** `SOFTWARE READY` · `DATA COLLECTION READY` · **NOT `RESEARCH COMPLETED`**.
- **Next genuine human milestones:**
  1. Freeze `data/prompt_pairs.csv` SHA-256 checksum after bilingual back-translation review.
  2. Collect real single-turn EN & VI responses from documented model snapshot(s).
  3. Complete independent human `0–2` scoring with at least two bilingual reviewers.
  4. Record new row above marked `COLLECTED`, then `ANALYZED` after exporting verified reports.
