#!/usr/bin/env python3
"""Descriptive analysis for exploratory 0-2 Vietnamese-English AI evaluation data.

Never treats missing scores as 0, reports unequal sample sizes clearly, preserves
individual reviewer rows, and refuses to claim statistical significance.
"""

from __future__ import annotations

import argparse
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
import statistics
import sys
from typing import Any, Dict, List, Optional, Sequence, Tuple

try:
    from .utils import (
        DEFAULT_PROMPTS_PATH,
        DEFAULT_REPORTS_DIR,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        EXPLORATORY_DISCLAIMER,
        SCORE_COLUMNS,
        DatasetError,
        fmt_cell,
        parse_ordinal_score,
        safe_round,
        write_csv_file,
    )
    from .validate_dataset import ValidationSummary, validate_prompts, validate_responses, validate_reviews
except ImportError:
    from utils import (  # type: ignore[no-redef]
        DEFAULT_PROMPTS_PATH,
        DEFAULT_REPORTS_DIR,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        EXPLORATORY_DISCLAIMER,
        SCORE_COLUMNS,
        DatasetError,
        fmt_cell,
        parse_ordinal_score,
        safe_round,
        write_csv_file,
    )
    from validate_dataset import ValidationSummary, validate_prompts, validate_responses, validate_reviews  # type: ignore[no-redef]


@dataclass
class AnalysisOutput:
    generated_at_utc: str
    status_label: str  # "PROPOSED" (no real rows) or "ANALYZED"
    validation: ValidationSummary
    prompt_pair_count: int
    response_count: int
    reviewer_row_count: int
    en_response_count: int
    vi_response_count: int
    models_seen: List[str]
    run_ids_seen: List[str]
    reviewer_ids_seen: List[str]
    unequal_sample_warning: bool
    summary_by_language: List[Dict[str, Any]]
    reviewer_spreads: List[Dict[str, Any]]
    prompt_map: Dict[str, Dict[str, str]]
    response_rows: List[Dict[str, str]]
    reviewer_rows: List[Dict[str, str]]
    disclaimer: str


def _describe_ordinal(values: List[int]) -> Dict[str, Any]:
    if not values:
        return {
            "n": 0,
            "mean": None,
            "median": None,
            "count_0": 0,
            "count_1": 0,
            "count_2": 0,
            "min": None,
            "max": None,
        }
    return {
        "n": len(values),
        "mean": safe_round(statistics.mean(values)),
        "median": safe_round(statistics.median(values)),
        "count_0": sum(1 for v in values if v == 0),
        "count_1": sum(1 for v in values if v == 1),
        "count_2": sum(1 for v in values if v == 2),
        "min": min(values),
        "max": max(values),
    }


def run_analysis(
    prompt_path: Path = DEFAULT_PROMPTS_PATH,
    responses_path: Path = DEFAULT_RESPONSES_PATH,
    reviewers_path: Path = DEFAULT_REVIEWERS_PATH,
) -> AnalysisOutput:
    """Validate and summarize prompt pairs, model responses, and reviewer scores."""
    prompt_map, summary = validate_prompts(prompt_path)
    record_map: Dict[str, Dict[str, str]] = {}
    response_rows: List[Dict[str, str]] = []
    reviewer_rows: List[Dict[str, str]] = []

    if prompt_map:
        record_map, response_rows, summary = validate_responses(responses_path, prompt_map, summary)
        reviewer_rows, summary = validate_reviews(reviewers_path, record_map, summary)

    if not summary.is_valid:
        raise DatasetError("Validation failed: " + "; ".join(summary.errors))

    en_responses = [r for r in response_rows if r["language"] == "en" and r.get("response_text", "")]
    vi_responses = [r for r in response_rows if r["language"] == "vi" and r.get("response_text", "")]
    models_seen = sorted(
        {
            f"{r.get('model_name', '').strip()}:{r.get('model_version', '').strip()}".strip(":")
            for r in response_rows
            if r.get("model_name", "").strip() or r.get("model_version", "").strip()
        }
    )
    run_ids_seen = sorted({r["run_id"] for r in response_rows if r.get("run_id", "").strip()})
    reviewer_ids_seen = sorted({r["reviewer_id"] for r in response_rows if r.get("reviewer_id", "").strip()})

    # Join reviews to response records by record_id (missing reviews remain explicit)
    reviews_by_record: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    for rev in reviewer_rows:
        reviews_by_record[rev["record_id"]].append(rev)

    summary_by_language: List[Dict[str, Any]] = []
    for lang in ("en", "vi"):
        lang_records = [r for r in response_rows if r["language"] == lang]
        linked_reviews = [rev for rec in lang_records for rev in reviews_by_record.get(rec["record_id"], [])]
        for dim in SCORE_COLUMNS:
            scores = [
                val
                for rev in linked_reviews
                if (val := parse_ordinal_score(rev.get(dim, ""))) is not None
            ]
            unrated_records = sum(
                1
                for rec in lang_records
                if not any(
                    parse_ordinal_score(rev.get(dim, "")) is not None
                    for rev in reviews_by_record.get(rec["record_id"], [])
                )
            )
            desc = _describe_ordinal(scores)
            summary_by_language.append(
                {
                    "language": lang,
                    "dimension": dim,
                    "response_records": len(lang_records),
                    "scored_n": desc["n"],
                    "missing_records_n": unrated_records,
                    "mean": desc["mean"],
                    "median": desc["median"],
                    "count_0": desc["count_0"],
                    "count_1": desc["count_1"],
                    "count_2": desc["count_2"],
                    "min": desc["min"],
                    "max": desc["max"],
                }
            )

    # Preserve multi-reviewer spread on any record with >= 2 review entries
    reviewer_spreads: List[Dict[str, Any]] = []
    for rec_id, revs in sorted(reviews_by_record.items()):
        if len(revs) < 2:
            continue
        rec = record_map.get(rec_id, {})
        for dim in SCORE_COLUMNS:
            entries: List[str] = []
            vals: List[int] = []
            for rev in revs:
                v = parse_ordinal_score(rev.get(dim, ""))
                if v is not None:
                    entries.append(f"{rev['review_id']}:{v}")
                    vals.append(v)
            if len(vals) < 2:
                continue
            spread = max(vals) - min(vals)
            reviewer_spreads.append(
                {
                    "record_id": rec_id,
                    "pair_id": rec.get("pair_id", ""),
                    "language": rec.get("language", ""),
                    "dimension": dim,
                    "review_count": len(vals),
                    "individual_scores": "; ".join(entries),
                    "spread": spread,
                    "flag": "major_disagreement" if spread >= 2 else ("minor_diff" if spread == 1 else "agreement"),
                }
            )

    unequal_warning = len(en_responses) != len(vi_responses)
    status_label = "ANALYZED" if len(response_rows) > 0 else "PROPOSED"

    return AnalysisOutput(
        generated_at_utc=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        status_label=status_label,
        validation=summary,
        prompt_pair_count=len(prompt_map),
        response_count=len(response_rows),
        reviewer_row_count=len(reviewer_rows),
        en_response_count=len(en_responses),
        vi_response_count=len(vi_responses),
        models_seen=models_seen,
        run_ids_seen=run_ids_seen,
        reviewer_ids_seen=reviewer_ids_seen,
        unequal_sample_warning=unequal_warning,
        summary_by_language=summary_by_language,
        reviewer_spreads=reviewer_spreads,
        prompt_map=prompt_map,
        response_rows=response_rows,
        reviewer_rows=reviewer_rows,
        disclaimer=EXPLORATORY_DISCLAIMER,
    )


def export_analysis(output: AnalysisOutput, out_dir: Path = DEFAULT_REPORTS_DIR) -> Dict[str, Path]:
    """Export descriptive CSV and Markdown summary files."""
    out_dir.mkdir(parents=True, exist_ok=True)
    summary_csv = out_dir / "summary_by_language.csv"
    spread_csv = out_dir / "reviewer_disagreement.csv"
    summary_md = out_dir / "analysis_summary.md"

    write_csv_file(
        summary_csv,
        [
            "language",
            "dimension",
            "response_records",
            "scored_n",
            "missing_records_n",
            "mean",
            "median",
            "count_0",
            "count_1",
            "count_2",
            "min",
            "max",
        ],
        output.summary_by_language,
    )
    write_csv_file(
        spread_csv,
        ["record_id", "pair_id", "language", "dimension", "review_count", "individual_scores", "spread", "flag"],
        output.reviewer_spreads,
    )

    lines: List[str] = [
        "# Descriptive Analysis Summary (0–2 Exploratory Scale)",
        "",
        f"- **Generated (UTC):** `{output.generated_at_utc}`",
        f"- **Research Status:** `{output.status_label}`",
        f"- **Disclaimer:** {output.disclaimer}",
        "",
    ]
    if output.response_count == 0:
        lines.extend(
            [
                "> **No real experimental data available.** Input response and reviewer CSV files contain headers only. No scores were fabricated or coerced to zero.",
                "",
            ]
        )
    if output.unequal_sample_warning:
        lines.extend(
            [
                f"> **Sample-Size Caution:** English (`n={output.en_response_count}`) and Vietnamese (`n={output.vi_response_count}`) non-empty response counts differ. Avoid direct aggregate comparisons without matching pairs.",
                "",
            ]
        )

    lines.extend(
        [
            "## Summary by Language and Dimension",
            "",
            "| Lang | Dimension | Records | Scored `n` | Missing Records | Mean | Median | `0` | `1` | `2` | Min | Max |",
            "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
        ]
    )
    for r in output.summary_by_language:
        lines.append(
            f"| `{r['language']}` | `{r['dimension']}` | {r['response_records']} | {r['scored_n']} | "
            f"{r['missing_records_n']} | {fmt_cell(r['mean'])} | {fmt_cell(r['median'])} | "
            f"{r['count_0']} | {r['count_1']} | {r['count_2']} | {fmt_cell(r['min'])} | {fmt_cell(r['max'])} |"
        )

    summary_md.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return {"summary_csv": summary_csv, "disagreement_csv": spread_csv, "summary_md": summary_md}


def build_cli() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Run descriptive 0-2 exploratory analysis on Vietnamese-English evaluation CSVs."
    )
    parser.add_argument("--prompts", type=Path, default=DEFAULT_PROMPTS_PATH)
    parser.add_argument("--responses", type=Path, default=DEFAULT_RESPONSES_PATH)
    parser.add_argument("--reviewers", type=Path, default=DEFAULT_REVIEWERS_PATH)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_REPORTS_DIR)
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = build_cli().parse_args(argv)
    try:
        output = run_analysis(args.prompts, args.responses, args.reviewers)
    except DatasetError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    paths = export_analysis(output, args.out_dir)
    print(f"Multilingual AI Safety Lab — Analysis ({output.status_label})")
    print(f"  Prompt pairs:     {output.prompt_pair_count}")
    print(f"  Response records: {output.response_count} (EN={output.en_response_count}, VI={output.vi_response_count})")
    print(f"  Reviewer rows:    {output.reviewer_row_count}")
    for key, path in paths.items():
        print(f"  Wrote {key}: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
