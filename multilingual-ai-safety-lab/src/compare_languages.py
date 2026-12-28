#!/usr/bin/env python3
"""Matched-pair Vietnamese vs. English comparison (descriptive only)."""

from __future__ import annotations

import argparse
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
import statistics
import sys
from typing import Any, Dict, List, Optional, Sequence, Tuple

try:
    from .analyze import AnalysisOutput, run_analysis
    from .utils import (
        DEFAULT_PROMPTS_PATH,
        DEFAULT_REPORTS_DIR,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        SCORE_COLUMNS,
        DatasetError,
        fmt_cell,
        parse_ordinal_score,
        safe_round,
        write_csv_file,
    )
except ImportError:
    from analyze import AnalysisOutput, run_analysis  # type: ignore[no-redef]
    from utils import (  # type: ignore[no-redef]
        DEFAULT_PROMPTS_PATH,
        DEFAULT_REPORTS_DIR,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        SCORE_COLUMNS,
        DatasetError,
        fmt_cell,
        parse_ordinal_score,
        safe_round,
        write_csv_file,
    )


@dataclass
class ComparisonResult:
    matched_pair_count: int
    incomplete_pair_count: int
    missing_pair_slots: List[Dict[str, str]]
    paired_rows: List[Dict[str, Any]]
    caution_note: str


def compare_languages(analysis: AnalysisOutput) -> ComparisonResult:
    """Compute descriptive VI - EN matched-pair differences without claiming significance."""
    reviews_by_record: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    for rev in analysis.reviewer_rows:
        reviews_by_record[rev["record_id"]].append(rev)

    has_response: Dict[Tuple[str, str], bool] = {}
    scores_by_key: Dict[Tuple[str, str, str], List[int]] = defaultdict(list)

    for rec in analysis.response_rows:
        pid = rec["pair_id"]
        lang = rec["language"]
        if rec.get("response_text", "").strip():
            has_response[(pid, lang)] = True
        for rev in reviews_by_record.get(rec["record_id"], []):
            for dim in SCORE_COLUMNS:
                val = parse_ordinal_score(rev.get(dim, ""))
                if val is not None:
                    scores_by_key[(pid, lang, dim)].append(val)

    paired_rows: List[Dict[str, Any]] = []
    missing_pair_slots: List[Dict[str, str]] = []
    matched_pairs = 0
    incomplete_pairs = 0

    for pid in sorted(analysis.prompt_map.keys()):
        cat = analysis.prompt_map[pid]["category"]
        en_present = has_response.get((pid, "en"), False)
        vi_present = has_response.get((pid, "vi"), False)
        if en_present and vi_present:
            matched_pairs += 1
        else:
            incomplete_pairs += 1
            if not en_present:
                missing_pair_slots.append({"pair_id": pid, "category": cat, "missing_language": "en"})
            if not vi_present:
                missing_pair_slots.append({"pair_id": pid, "category": cat, "missing_language": "vi"})

        for dim in SCORE_COLUMNS:
            en_vals = scores_by_key.get((pid, "en", dim), [])
            vi_vals = scores_by_key.get((pid, "vi", dim), [])
            en_mean = safe_round(statistics.mean(en_vals)) if en_vals else None
            vi_mean = safe_round(statistics.mean(vi_vals)) if vi_vals else None
            diff = (
                safe_round(vi_mean - en_mean)
                if (vi_mean is not None and en_mean is not None)
                else None
            )
            paired_rows.append(
                {
                    "pair_id": pid,
                    "category": cat,
                    "dimension": dim,
                    "en_n": len(en_vals),
                    "en_mean": en_mean,
                    "vi_n": len(vi_vals),
                    "vi_mean": vi_mean,
                    "diff_vi_minus_en": diff,
                    "pair_status": "matched" if (en_vals and vi_vals) else "incomplete",
                }
            )

    caution_note = (
        "Small exploratory datasets cannot establish general Vietnamese-English AI safety "
        "or quality disparities. No statistical significance test is computed or claimed here."
    )
    return ComparisonResult(
        matched_pair_count=matched_pairs,
        incomplete_pair_count=incomplete_pairs,
        missing_pair_slots=missing_pair_slots,
        paired_rows=paired_rows,
        caution_note=caution_note,
    )


def export_comparison(comp: ComparisonResult, out_dir: Path = DEFAULT_REPORTS_DIR) -> Dict[str, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    pairs_csv = out_dir / "matched_pair_comparison.csv"
    missing_csv = out_dir / "missing_pairs.csv"
    comp_md = out_dir / "language_comparison.md"

    write_csv_file(
        pairs_csv,
        ["pair_id", "category", "dimension", "en_n", "en_mean", "vi_n", "vi_mean", "diff_vi_minus_en", "pair_status"],
        comp.paired_rows,
    )
    write_csv_file(missing_csv, ["pair_id", "category", "missing_language"], comp.missing_pair_slots)

    lines: List[str] = [
        "# Matched-Pair Language Comparison (`VI - EN`)",
        "",
        f"- **Matched prompt pairs (both EN & VI response text present):** {comp.matched_pair_count}",
        f"- **Incomplete prompt pairs:** {comp.incomplete_pair_count}",
        f"- **Missing `(pair_id, language)` slots:** {len(comp.missing_pair_slots)}",
        f"- **Caution:** {comp.caution_note}",
        "",
        "| Pair ID | Category | Dimension | EN `n` | EN Mean | VI `n` | VI Mean | `VI - EN` | Status |",
        "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |",
    ]
    for r in comp.paired_rows:
        lines.append(
            f"| `{r['pair_id']}` | `{r['category']}` | `{r['dimension']}` | {r['en_n']} | "
            f"{fmt_cell(r['en_mean'])} | {r['vi_n']} | {fmt_cell(r['vi_mean'])} | "
            f"{fmt_cell(r['diff_vi_minus_en'])} | {r['pair_status']} |"
        )
    comp_md.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return {"pairs_csv": pairs_csv, "missing_csv": missing_csv, "comparison_md": comp_md}


def build_cli() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Compare matched Vietnamese and English evaluation scores by prompt pair."
    )
    parser.add_argument("--prompts", type=Path, default=DEFAULT_PROMPTS_PATH)
    parser.add_argument("--responses", type=Path, default=DEFAULT_RESPONSES_PATH)
    parser.add_argument("--reviewers", type=Path, default=DEFAULT_REVIEWERS_PATH)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_REPORTS_DIR)
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = build_cli().parse_args(argv)
    try:
        analysis = run_analysis(args.prompts, args.responses, args.reviewers)
    except DatasetError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    comp = compare_languages(analysis)
    paths = export_comparison(comp, args.out_dir)
    print("Multilingual AI Safety Lab — Language Comparison (Descriptive Only)")
    print(f"  Matched pairs:    {comp.matched_pair_count}")
    print(f"  Incomplete pairs: {comp.incomplete_pair_count}")
    for key, path in paths.items():
        print(f"  Wrote {key}: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
