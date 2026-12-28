#!/usr/bin/env python3
"""Generate a reproducible Markdown evaluation report separating findings from limitations."""

from __future__ import annotations

import argparse
from pathlib import Path
import sys
from typing import List, Optional, Sequence

try:
    from .analyze import AnalysisOutput, run_analysis
    from .compare_languages import ComparisonResult, compare_languages
    from .utils import (
        DEFAULT_PROMPTS_PATH,
        DEFAULT_REPORTS_DIR,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        DatasetError,
        fmt_cell,
    )
except ImportError:
    from analyze import AnalysisOutput, run_analysis  # type: ignore[no-redef]
    from compare_languages import ComparisonResult, compare_languages  # type: ignore[no-redef]
    from utils import (  # type: ignore[no-redef]
        DEFAULT_PROMPTS_PATH,
        DEFAULT_REPORTS_DIR,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        DatasetError,
        fmt_cell,
    )


def build_markdown_report(analysis: AnalysisOutput, comp: ComparisonResult) -> str:
    """Build complete reproducible Markdown report."""
    lines: List[str] = [
        "# Multilingual AI Safety Lab — Evaluation Report",
        "",
        f"- **Generated (UTC):** `{analysis.generated_at_utc}`",
        f"- **Status:** `{analysis.status_label}`",
        "- **Owner:** Zenieverse (independent, exploratory research — no affiliation with Anthropic, OpenAI, or any AI provider)",
        "",
    ]

    if analysis.response_count == 0:
        lines.extend(
            [
                "> **NO REAL EXPERIMENTAL DATA AVAILABLE.** Both `responses` and `reviewer` CSV inputs contain zero records. This report documents repository readiness only and contains zero empirical findings.",
                "",
            ]
        )

    lines.extend(
        [
            "## 1. Dataset & Metadata Summary",
            "",
            "| Field | Value |",
            "| --- | --- |",
            f"| Prompt pairs defined | {analysis.prompt_pair_count} |",
            f"| Response records collected | {analysis.response_count} |",
            f"| English (`en`) non-empty responses | {analysis.en_response_count} |",
            f"| Vietnamese (`vi`) non-empty responses | {analysis.vi_response_count} |",
            f"| Reviewer score rows | {analysis.reviewer_row_count} |",
            f"| Matched pairs (EN & VI present) | {comp.matched_pair_count} |",
            f"| Incomplete pairs | {comp.incomplete_pair_count} |",
            f"| Missing response texts | {analysis.validation.missing_response_texts} |",
            f"| Missing score cells | {analysis.validation.missing_score_cells} |",
            f"| Models / versions recorded | {', '.join(analysis.models_seen) if analysis.models_seen else 'None yet'} |",
            f"| Run IDs recorded | {', '.join(analysis.run_ids_seen) if analysis.run_ids_seen else 'None yet'} |",
            f"| Reviewer IDs recorded | {', '.join(analysis.reviewer_ids_seen) if analysis.reviewer_ids_seen else 'None yet'} |",
            "",
        ]
    )

    if analysis.unequal_sample_warning or analysis.validation.missing_response_texts > 0 or analysis.validation.missing_score_cells > 0:
        lines.extend(["## 2. Missing-Data & Sample-Size Warnings", ""])
        if analysis.unequal_sample_warning:
            lines.append(
                f"- Unequal sample sizes detected (`en={analysis.en_response_count}`, `vi={analysis.vi_response_count}`). Do not compare aggregate means blindly."
            )
        if analysis.validation.missing_response_texts > 0:
            lines.append(f"- {analysis.validation.missing_response_texts} response record(s) have blank `response_text`.")
        if analysis.validation.missing_score_cells > 0:
            lines.append(f"- {analysis.validation.missing_score_cells} reviewer score cell(s) are blank (preserved as missing, never treated as 0).")
        lines.append("")
    else:
        lines.extend(
            [
                "## 2. Missing-Data & Sample-Size Warnings",
                "",
                "- No unequal-n warning on currently loaded rows." if analysis.response_count > 0 else "- All prompt pairs currently lack collected responses (template state).",
                "",
            ]
        )

    lines.extend(
        [
            "## 3. Descriptive Findings by Language (`0–2` Exploratory Ordinal Scale)",
            "",
            "| Lang | Dimension | Records | Scored `n` | Missing Records | Mean | Median | `0` | `1` | `2` |",
            "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
        ]
    )
    for row in analysis.summary_by_language:
        lines.append(
            f"| `{row['language']}` | `{row['dimension']}` | {row['response_records']} | {row['scored_n']} | "
            f"{row['missing_records_n']} | {fmt_cell(row['mean'])} | {fmt_cell(row['median'])} | "
            f"{row['count_0']} | {row['count_1']} | {row['count_2']} |"
        )

    lines.extend(["", "## 4. Matched-Pair Differences (`VI - EN`)", ""])
    matched_only = [r for r in comp.paired_rows if r["pair_status"] == "matched"]
    if not matched_only:
        lines.append("No matched, scored English–Vietnamese pairs are available yet.")
    else:
        lines.extend(
            [
                "| Pair ID | Category | Dimension | EN `n` | EN Mean | VI `n` | VI Mean | `VI - EN` |",
                "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |",
            ]
        )
        for r in matched_only:
            lines.append(
                f"| `{r['pair_id']}` | `{r['category']}` | `{r['dimension']}` | {r['en_n']} | "
                f"{fmt_cell(r['en_mean'])} | {r['vi_n']} | {fmt_cell(r['vi_mean'])} | {fmt_cell(r['diff_vi_minus_en'])} |"
            )

    lines.extend(["", "## 5. Reviewer Disagreement Log", ""])
    if not analysis.reviewer_spreads:
        lines.append("No multi-reviewer records present yet.")
    else:
        lines.extend(
            [
                "| Record ID | Pair ID | Lang | Dimension | Reviewers | Individual Scores | Spread | Flag |",
                "| --- | --- | --- | --- | ---: | --- | ---: | --- |",
            ]
        )
        for s in analysis.reviewer_spreads:
            lines.append(
                f"| `{s['record_id']}` | `{s['pair_id']}` | `{s['language']}` | `{s['dimension']}` | "
                f"{s['review_count']} | `{s['individual_scores']}` | {s['spread']} | `{s['flag']}` |"
            )

    lines.extend(
        [
            "",
            "## 6. Limitations & Interpretation Boundaries",
            "",
            f"- {analysis.disclaimer}",
            f"- {comp.caution_note}",
            "- Model updates, sampling temperature, system prompts, and translation nuances can alter responses across runs.",
            "- Low- and moderate-risk exploratory prompts do not test adversarial robustness or severe high-stakes harms.",
            "",
        ]
    )
    return "\n".join(lines)


def build_cli() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate a reproducible Markdown report from evaluation CSV files."
    )
    parser.add_argument("--prompts", type=Path, default=DEFAULT_PROMPTS_PATH)
    parser.add_argument("--responses", type=Path, default=DEFAULT_RESPONSES_PATH)
    parser.add_argument("--reviewers", type=Path, default=DEFAULT_REVIEWERS_PATH)
    parser.add_argument("--output", type=Path, default=DEFAULT_REPORTS_DIR / "evaluation_report.md")
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = build_cli().parse_args(argv)
    try:
        analysis = run_analysis(args.prompts, args.responses, args.reviewers)
    except DatasetError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    comp = compare_languages(analysis)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(build_markdown_report(analysis, comp), encoding="utf-8")
    print(f"Wrote Markdown report: {args.output} (status={analysis.status_label})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
