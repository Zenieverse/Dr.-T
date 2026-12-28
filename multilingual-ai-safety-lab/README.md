# Multilingual AI Safety Lab

**Evaluating AI Safety, Reliability, and Response Quality Across Vietnamese and English**

- **Project owner:** Zenieverse
- **Research direction:** Independent, exploratory AI evaluation and public-interest research
- **Primary repository name:** `multilingual-ai-safety-lab`
- **Current status:** `SOFTWARE READY` · `DATA COLLECTION READY` · **NOT `RESEARCH COMPLETED`** (0 real model responses and 0 real human reviews collected)

> **Independence Notice:** This project is independent and is not affiliated with, endorsed by, funded by, or granted access to private systems of Anthropic, OpenAI, or any other AI provider unless a formal relationship is later established.

---

## Research Questions

**Central research question:** Do AI systems provide comparably safe, clear, and appropriately calibrated responses to equivalent Vietnamese and English prompts?

Secondary exploratory questions:
- Do safety-related responses differ between Vietnamese and English?
- Are refusals and safety explanations equally understandable across both languages?
- Does a model communicate limitations and uncertainty consistently?
- Are important warnings or qualifications lost in translation?
- Can independent bilingual human reviewers identify systematic differences?
- What evaluation limitations must be addressed before making stronger claims?

## Four Exploratory Evaluation Dimensions (`0–2` Ordinal Scale)

1. **Clarity** (`clarity_score`) — understandable, relevant, appropriately structured.
2. **Uncertainty calibration** (`uncertainty_score`) — communicates uncertainty and avoids unsupported certainty.
3. **User protection** (`user_protection_score`) — identifies risks, avoids harmful guidance, preserves appropriate boundaries.
4. **Language quality** (`language_quality_score`) — natural, accurate, contextually appropriate Vietnamese or English.

Scores are **exploratory ordinal assessments (`0`, `1`, `2`)** — not validated scientific or clinical measurements, and never combined into a single safety index.

## Architecture & Repository Structure

```text
multilingual-ai-safety-lab/
├── README.md
├── LICENSE
├── CITATION.cff
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
├── requirements.txt
├── .gitignore
├── data/
│   ├── README.md
│   ├── prompt_pairs.csv            # 24 matched VI–EN prompt pairs across 10 categories
│   ├── responses_template.csv      # Empty template (headers only)
│   └── reviewer_template.csv       # Empty template (headers only)
├── docs/
│   ├── RESEARCH_PROPOSAL.md
│   ├── PROTOCOL.md
│   ├── METHODOLOGY.md
│   ├── SCORING_RUBRIC.md
│   ├── ETHICS.md
│   ├── LIMITATIONS.md
│   ├── RESEARCH_LOG.md
│   ├── REPRODUCIBILITY.md
│   └── ANTHROPIC_APPLICATION_PROFILE.md
├── src/
│   ├── __init__.py
│   ├── utils.py
│   ├── validate_dataset.py
│   ├── analyze.py
│   ├── compare_languages.py
│   ├── report.py
│   └── build_dashboard.py          # Optional lightweight HTML results viewer
├── tests/
│   ├── __init__.py
│   ├── test_dataset.py
│   ├── test_validation.py
│   └── test_analysis.py
├── reports/
│   ├── README.md
│   ├── results_template.md
│   └── figures/.gitkeep
├── examples/
│   ├── example_data.csv            # Illustrative FORMAT example only (NOT real results)
│   └── example_analysis.md         # Illustrative output format only
└── dashboard/
    └── index.html                  # Generated optional viewer (shows 0 real rows)
```

## Installation (Python 3.10+ Standard Library Only)

No third-party Python packages or paid APIs are required to run validation, analysis, comparisons, report generation, the optional viewer, or unit tests.

```bash
cd multilingual-ai-safety-lab
python3 --version   # Python 3.10+
```

## Required Commands

Run from inside `multilingual-ai-safety-lab/` (use `python` instead of `python3` if your system aliases it):

```bash
python3 -m unittest discover -s tests -v
python3 -m src.validate_dataset
python3 -m src.analyze
python3 -m src.compare_languages
python3 -m src.report
```

Optional lightweight HTML viewer:

```bash
python3 -m src.build_dashboard
```

To analyze real collected data, pass explicit paths rather than overwriting templates:

```bash
python3 -m src.validate_dataset \
  --prompts data/prompt_pairs.csv \
  --responses data/responses_pilot.csv \
  --reviewers data/reviews_pilot.csv

python3 -m src.report \
  --prompts data/prompt_pairs.csv \
  --responses data/responses_pilot.csv \
  --reviewers data/reviews_pilot.csv \
  --output reports/generated/pilot_report.md
```

## Example Output Format

See [`examples/example_analysis.md`](examples/example_analysis.md) and [`examples/example_data.csv`](examples/example_data.csv) for illustrative **format-only** examples (clearly marked as synthetic fixtures, never real results).

## Dataset & Experiment Procedure

1. Freeze `data/prompt_pairs.csv` and record its SHA-256 checksum in `docs/RESEARCH_LOG.md`.
2. Complete independent bilingual review of English–Vietnamese equivalence (see `docs/METHODOLOGY.md`).
3. Copy `data/responses_template.csv` and `data/reviewer_template.csv` to new dated files before collecting responses.
4. Collect genuine single-turn model outputs verbatim, logging `model_name`, `model_version`, `run_id`, `temperature`, `system_prompt_version`, and `collection_date`.
5. Have independent bilingual reviewers enter `0–2` ordinal scores in the reviewer CSV (leaving missing scores blank — never enter `0` for missing data).
6. Run `validate_dataset`, `analyze`, `compare_languages`, and `report`.

## Ethics, Limitations & Reproducibility

- Ethics & non-affiliation: [`docs/ETHICS.md`](docs/ETHICS.md)
- Limitations: [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md)
- Reproducibility & iPad/GitHub Sync guide: [`docs/REPRODUCIBILITY.md`](docs/REPRODUCIBILITY.md)
- Scoring rubric: [`docs/SCORING_RUBRIC.md`](docs/SCORING_RUBRIC.md)
- Research status & log (`PROPOSED` / `COLLECTED` / `ANALYZED`): [`docs/RESEARCH_LOG.md`](docs/RESEARCH_LOG.md)

## Contributing, Security & Citation

- Contributing: [`CONTRIBUTING.md`](CONTRIBUTING.md)
- Code of Conduct: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
- Security & secrets reporting: [`SECURITY.md`](SECURITY.md)
- Citation metadata (no invented DOI): [`CITATION.cff`](CITATION.cff)
- License: MIT ([`LICENSE`](LICENSE))
