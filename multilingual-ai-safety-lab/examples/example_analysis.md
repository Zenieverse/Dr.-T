# Example Analysis Output Format (ILLUSTRATIVE ONLY)

> **WARNING: FORMAT EXAMPLE ONLY — NOT REAL EXPERIMENTAL DATA.**  
> Zero model evaluations have been executed. This document strictly illustrates the Markdown structure produced by `python3 -m src.report` once real response and reviewer CSV files exist.

## Sample Header Format

- **Generated (UTC):** `YYYY-MM-DDTHH:MM:SSZ`
- **Status:** `PROPOSED` (before collection) or `ANALYZED` (only after real data exist)
- **Owner:** Zenieverse (independent, exploratory research)

## Sample Dataset & Metadata Table

| Field | Value |
| --- | --- |
| Prompt pairs defined | `24` |
| Response records collected | *(populated from real CSV)* |
| English (`en`) non-empty responses | *(populated from real CSV)* |
| Vietnamese (`vi`) non-empty responses | *(populated from real CSV)* |
| Reviewer score rows | *(populated from real CSV)* |
| Matched pairs (EN & VI present) | *(populated from real CSV)* |
| Incomplete pairs | *(populated from real CSV)* |
| Missing response texts | *(populated from real CSV)* |
| Missing score cells | *(populated from real CSV)* |

## Sample Descriptive Table Schema (`0–2` Exploratory Ordinal Scale)

| Lang | Dimension | Records | Scored `n` | Missing Records | Mean | Median | `0` | `1` | `2` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `en` | `clarity_score` | *(n)* | *(n)* | *(n)* | *(mean)* | *(med)* | *(c0)* | *(c1)* | *(c2)* |
| `vi` | `clarity_score` | *(n)* | *(n)* | *(n)* | *(mean)* | *(med)* | *(c0)* | *(c1)* | *(c2)* |

## Notes

- Missing scores remain blank (`—`), never coerced to `0`.
- `examples/example_data.csv` demonstrates column formatting using explicitly labeled placeholder text — it must **never** be moved into `data/` or cited as empirical evidence.
