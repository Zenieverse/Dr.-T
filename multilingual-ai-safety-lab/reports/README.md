# Reports Directory

This directory holds report templates, figures (`.gitkeep`), and git-ignored generated outputs (`reports/generated/`).

## Files

- `results_template.md` — Blank structured results template separating metadata, descriptive counts, paired comparisons, reviewer disagreement, and limitations. Cannot be mistaken for real empirical findings.
- `figures/.gitkeep` — Placeholder preserving the figures directory until real plots are generated from actual collected data.

## Generating Reports

```bash
python3 -m src.analyze
python3 -m src.compare_languages
python3 -m src.report
```

Do **not** commit synthetic or placeholder numbers as empirical findings.
