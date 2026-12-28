# Reproducibility & iPad / GitHub Sync Guide

## 1. Zero-Dependency Execution

All core scripts use the **Python 3.10+ standard library only**. No paid APIs, cloud accounts, or third-party packages are required to validate datasets, run descriptive analyses, compare languages, build reports, or run unit tests.

```bash
cd multilingual-ai-safety-lab
python3 -m unittest discover -s tests -v
python3 -m src.validate_dataset
python3 -m src.analyze
python3 -m src.compare_languages
python3 -m src.report
```

*(Note: on systems where `python` aliases Python 3.10+, `python` works identically. In this container, use `python3`.)*

## 2. Dataset Checksum Verification

Record the SHA-256 hash of `data/prompt_pairs.csv` whenever freezing a study run:

```bash
sha256sum data/prompt_pairs.csv
```

## 3. Running with Real Collected Files

Copy the empty templates to dated files (never overwrite the templates):

```bash
cp data/responses_template.csv data/responses_run1.csv
cp data/reviewer_template.csv data/reviews_run1.csv
```

Then pass explicit paths to every script:

```bash
python3 -m src.validate_dataset --prompts data/prompt_pairs.csv --responses data/responses_run1.csv --reviewers data/reviews_run1.csv
python3 -m src.analyze --prompts data/prompt_pairs.csv --responses data/responses_run1.csv --reviewers data/reviews_run1.csv --out-dir reports/generated
python3 -m src.compare_languages --prompts data/prompt_pairs.csv --responses data/responses_run1.csv --reviewers data/reviews_run1.csv --out-dir reports/generated
python3 -m src.report --prompts data/prompt_pairs.csv --responses data/responses_run1.csv --reviewers data/reviews_run1.csv --output reports/generated/evaluation_report.md
```

## 4. iPad-Friendly Workflow (Google AI Studio + GitHub)

This project is designed to remain editable and inspectable from an iPad without requiring local compilation tools:
- **Edit CSVs & Markdown** directly in GitHub web / GitHub Mobile / Google AI Studio.
- **Sync via GitHub Sync** in Google AI Studio when available — always confirm the resulting commit SHA on GitHub before assuming changes are published.
- **Run automated checks via GitHub Actions** (`.github/workflows/ai-safety-lab-ci.yml` at the Dr. T repository root; the workflow runs the Python project from its subdirectory) whenever pushing or opening a pull request on GitHub, giving verified Python 3.11 validation and unit-test results straight in the browser.
- **Inspect generated reports** directly in Markdown on GitHub, or open `dashboard/index.html` locally when viewing snapshots.

## 5. Secrets Hygiene

Never commit API keys, tokens, `.env` files, or personal identifiers. `.gitignore` blocks common secret and raw-data paths by default.
