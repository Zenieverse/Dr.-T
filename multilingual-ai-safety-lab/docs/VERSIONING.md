# Versioning Strategy

This project versions **code/tooling** and **prompt datasets** transparently using semantic versioning (`MAJOR.MINOR.PATCH`).

## Code & Documentation (`VERSION` / Git tags)

- **`MAJOR` (`1.0.0`):** Breaking changes to required CSV columns, scoring rubric scale definitions, or output report formats.
- **`MINOR` (`0.2.0`):** Backwards-compatible additions (new CLI flags, new dashboard features, additional analysis exports).
- **`PATCH` (`0.1.1`):** Bug fixes, typo corrections, and test improvements that do not alter evaluation meaning.

## Prompt Dataset (`data/prompt_pairs.csv`)

- **Stable `pair_id`:** Once a study begins, never reuse or silently repurpose an existing `pair_id` (e.g., `MSAL-001`).
- **Substantive wording edits:** If a prompt's meaning changes after back-translation review or pilot collection, either publish a new dataset tag (e.g., `dataset-v1.1.0`) or assign a new `pair_id` and deprecate the old one in `docs/RESEARCH_LOG.md`.
- **Checksums:** Record the SHA-256 hash of `data/prompt_pairs.csv` alongside each collected response dataset:
  ```bash
  sha256sum data/prompt_pairs.csv
  ```

## Pre-Release / Scaffold Stage

- **`0.1.0` (Superseded draft):** Initial 12-pair, 1–5 rubric draft scaffold.
- **`0.2.0` (Current):** Open-source reproducible research scaffold with 24 draft matched Vietnamese–English prompt pairs across 10 categories (pending human back-translation), empty `responses_template.csv` (13 columns) and `reviewer_template.csv` (8 columns), exploratory `0–2` ordinal rubric, validation/analysis/comparison/report/viewer modules, and 11 unit tests. No empirical dataset release exists yet.
