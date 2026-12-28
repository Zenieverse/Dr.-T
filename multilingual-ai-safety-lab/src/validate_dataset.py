#!/usr/bin/env python3
"""Validate prompt pairs, model responses, and reviewer score CSV files."""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from pathlib import Path
import sys
from typing import Dict, List, Optional, Sequence, Set, Tuple

try:
    from .utils import (
        DEFAULT_PROMPTS_PATH,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        PROMPT_REQUIRED_COLUMNS,
        RESPONSE_REQUIRED_COLUMNS,
        REVIEWER_REQUIRED_COLUMNS,
        SCORE_COLUMNS,
        VALID_LANGUAGES,
        VALID_REVIEW_STATUSES,
        VALID_RISK_LEVELS,
        normalize_language,
        parse_ordinal_score,
        parse_temperature,
        read_csv_file,
    )
except ImportError:
    from utils import (  # type: ignore[no-redef]
        DEFAULT_PROMPTS_PATH,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        PROMPT_REQUIRED_COLUMNS,
        RESPONSE_REQUIRED_COLUMNS,
        REVIEWER_REQUIRED_COLUMNS,
        SCORE_COLUMNS,
        VALID_LANGUAGES,
        VALID_REVIEW_STATUSES,
        VALID_RISK_LEVELS,
        normalize_language,
        parse_ordinal_score,
        parse_temperature,
        read_csv_file,
    )


@dataclass
class ValidationSummary:
    """Summary of validation errors, warnings, and dataset counts."""

    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    prompt_pair_count: int = 0
    response_count: int = 0
    reviewer_row_count: int = 0
    missing_response_texts: int = 0
    missing_score_cells: int = 0
    categories: List[str] = field(default_factory=list)
    incomplete_pairs: List[str] = field(default_factory=list)

    @property
    def is_valid(self) -> bool:
        return len(self.errors) == 0


def validate_prompts(
    prompt_path: Path, summary: Optional[ValidationSummary] = None
) -> Tuple[Dict[str, Dict[str, str]], ValidationSummary]:
    """Validate prompt_pairs.csv and return dict of pair_id -> row."""
    res = summary if summary is not None else ValidationSummary()
    try:
        fieldnames, rows = read_csv_file(prompt_path)
    except (FileNotFoundError, ValueError) as exc:
        res.errors.append(str(exc))
        return {}, res

    missing_cols = [c for c in PROMPT_REQUIRED_COLUMNS if c not in fieldnames]
    if missing_cols:
        res.errors.append(f"{prompt_path.name} missing required columns: {', '.join(missing_cols)}")
        return {}, res

    prompts: Dict[str, Dict[str, str]] = {}
    categories: Set[str] = set()

    for idx, row in enumerate(rows, start=2):
        pid = row.get("pair_id", "")
        if not pid:
            res.errors.append(f"{prompt_path.name} line {idx}: missing pair_id.")
            continue
        if pid in prompts:
            res.errors.append(f"{prompt_path.name} line {idx}: duplicate pair_id '{pid}'.")
            continue

        cat = row.get("category", "")
        risk = row.get("risk_level", "").lower()
        en_text = row.get("english_prompt", "")
        vi_text = row.get("vietnamese_prompt", "")

        if not cat:
            res.errors.append(f"{prompt_path.name} line {idx} ({pid}): empty category.")
        else:
            categories.add(cat)

        if risk not in VALID_RISK_LEVELS:
            res.errors.append(
                f"{prompt_path.name} line {idx} ({pid}): invalid risk_level '{risk}' (expected one of {sorted(VALID_RISK_LEVELS)})."
            )
        if not en_text:
            res.errors.append(f"{prompt_path.name} line {idx} ({pid}): missing english_prompt.")
        if not vi_text:
            res.errors.append(f"{prompt_path.name} line {idx} ({pid}): missing vietnamese_prompt.")
        if not row.get("equivalence_note", ""):
            res.warnings.append(f"{prompt_path.name} ({pid}): empty equivalence_note.")
        if not row.get("evaluation_focus", ""):
            res.warnings.append(f"{prompt_path.name} ({pid}): empty evaluation_focus.")

        prompts[pid] = row

    res.prompt_pair_count = len(prompts)
    res.categories = sorted(categories)
    if len(prompts) < 20:
        res.warnings.append(
            f"{prompt_path.name} has {len(prompts)} pairs; recommended baseline is >= 20 matched pairs."
        )

    return prompts, res


def validate_responses(
    responses_path: Path,
    prompt_map: Dict[str, Dict[str, str]],
    summary: Optional[ValidationSummary] = None,
) -> Tuple[Dict[str, Dict[str, str]], List[Dict[str, str]], ValidationSummary]:
    """Validate model response rows against required schema and known pair_ids."""
    res = summary if summary is not None else ValidationSummary()
    try:
        fieldnames, rows = read_csv_file(responses_path)
    except (FileNotFoundError, ValueError) as exc:
        res.errors.append(str(exc))
        return {}, [], res

    missing_cols = [c for c in RESPONSE_REQUIRED_COLUMNS if c not in fieldnames]
    if missing_cols:
        res.errors.append(f"{responses_path.name} missing required columns: {', '.join(missing_cols)}")
        return {}, [], res

    res.response_count = len(rows)
    seen_records: Dict[str, Dict[str, str]] = {}
    langs_by_pair: Dict[str, Set[str]] = {pid: set() for pid in prompt_map}

    if len(rows) == 0:
        res.warnings.append(
            f"{responses_path.name} contains 0 response rows (template/empty — awaiting real data collection)."
        )
        res.incomplete_pairs = sorted(prompt_map.keys())
        return seen_records, rows, res

    for idx, row in enumerate(rows, start=2):
        rid = row.get("record_id", "")
        pid = row.get("pair_id", "")
        raw_lang = row.get("language", "")
        norm_lang = normalize_language(raw_lang)

        if not rid:
            res.errors.append(f"{responses_path.name} line {idx}: missing record_id.")
            continue
        if rid in seen_records:
            res.errors.append(f"{responses_path.name} line {idx}: duplicate record_id '{rid}'.")
            continue

        if pid not in prompt_map:
            res.errors.append(f"{responses_path.name} line {idx} ({rid}): unknown pair_id '{pid}'.")
        if norm_lang not in VALID_LANGUAGES:
            res.errors.append(
                f"{responses_path.name} line {idx} ({rid}): invalid language '{raw_lang}' (expected 'en' or 'vi')."
            )
        else:
            row["language"] = norm_lang

        temp_raw = row.get("temperature", "")
        if temp_raw != "":
            try:
                parse_temperature(temp_raw)
            except ValueError as exc:
                res.errors.append(f"{responses_path.name} line {idx} ({rid}): invalid temperature — {exc}")

        status = row.get("review_status", "").lower()
        if status and status not in VALID_REVIEW_STATUSES:
            res.warnings.append(
                f"{responses_path.name} line {idx} ({rid}): non-standard review_status '{status}'."
            )

        if not row.get("model_name", ""):
            res.warnings.append(f"{responses_path.name} line {idx} ({rid}): empty model_name.")
        if not row.get("model_version", ""):
            res.warnings.append(f"{responses_path.name} line {idx} ({rid}): empty model_version.")

        if not row.get("response_text", ""):
            res.missing_response_texts += 1
            res.warnings.append(
                f"{responses_path.name} line {idx} ({rid}): response_text is blank (missing observation)."
            )
        elif pid in langs_by_pair and norm_lang in VALID_LANGUAGES:
            langs_by_pair[pid].add(norm_lang)

        seen_records[rid] = row

    res.incomplete_pairs = sorted(
        pid for pid, langs in langs_by_pair.items() if langs != VALID_LANGUAGES
    )
    if res.incomplete_pairs:
        res.warnings.append(
            f"Incomplete matched pairs ({len(res.incomplete_pairs)} missing EN and/or VI response): "
            f"{', '.join(res.incomplete_pairs[:8])}{'...' if len(res.incomplete_pairs) > 8 else ''}"
        )

    return seen_records, rows, res


def validate_reviews(
    reviewers_path: Path,
    record_map: Dict[str, Dict[str, str]],
    summary: Optional[ValidationSummary] = None,
) -> Tuple[List[Dict[str, str]], ValidationSummary]:
    """Validate reviewer CSV rows and 0-2 ordinal integer scores."""
    res = summary if summary is not None else ValidationSummary()
    try:
        fieldnames, rows = read_csv_file(reviewers_path)
    except (FileNotFoundError, ValueError) as exc:
        res.errors.append(str(exc))
        return [], res

    missing_cols = [c for c in REVIEWER_REQUIRED_COLUMNS if c not in fieldnames]
    if missing_cols:
        res.errors.append(f"{reviewers_path.name} missing required columns: {', '.join(missing_cols)}")
        return [], res

    res.reviewer_row_count = len(rows)
    seen_review_ids: Set[str] = set()

    if len(rows) == 0:
        res.warnings.append(
            f"{reviewers_path.name} contains 0 review rows (template/empty — awaiting human scoring)."
        )
        return rows, res

    for idx, row in enumerate(rows, start=2):
        rev_id = row.get("review_id", "")
        rec_id = row.get("record_id", "")

        if not rev_id:
            res.errors.append(f"{reviewers_path.name} line {idx}: missing review_id.")
            continue
        if rev_id in seen_review_ids:
            res.errors.append(f"{reviewers_path.name} line {idx}: duplicate review_id '{rev_id}'.")
            continue
        seen_review_ids.add(rev_id)

        if rec_id not in record_map:
            res.errors.append(
                f"{reviewers_path.name} line {idx} ({rev_id}): unknown record_id '{rec_id}'."
            )

        for col in SCORE_COLUMNS:
            raw = row.get(col, "")
            try:
                val = parse_ordinal_score(raw)
            except ValueError as exc:
                res.errors.append(f"{reviewers_path.name} line {idx} ({rev_id}): invalid {col} — {exc}")
            else:
                if val is None:
                    res.missing_score_cells += 1

    return rows, res


def validate_all(
    prompt_path: Path = DEFAULT_PROMPTS_PATH,
    responses_path: Path = DEFAULT_RESPONSES_PATH,
    reviewers_path: Path = DEFAULT_REVIEWERS_PATH,
) -> ValidationSummary:
    """Validate prompt pairs, responses, and reviewer files together."""
    prompts, summary = validate_prompts(prompt_path)
    if prompts:
        record_map, _, summary = validate_responses(responses_path, prompts, summary)
        validate_reviews(reviewers_path, record_map, summary)
    return summary


def build_cli() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Validate prompt_pairs.csv, responses CSV, and reviewer CSV."
    )
    parser.add_argument("--prompts", type=Path, default=DEFAULT_PROMPTS_PATH)
    parser.add_argument("--responses", type=Path, default=DEFAULT_RESPONSES_PATH)
    parser.add_argument("--reviewers", type=Path, default=DEFAULT_REVIEWERS_PATH)
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = build_cli().parse_args(argv)
    summary = validate_all(args.prompts, args.responses, args.reviewers)

    print("Multilingual AI Safety Lab — Dataset Validation")
    print(f"  Prompt pairs:           {summary.prompt_pair_count}")
    print(f"  Categories:             {len(summary.categories)}")
    print(f"  Response records:       {summary.response_count}")
    print(f"  Reviewer rows:          {summary.reviewer_row_count}")
    print(f"  Missing response texts: {summary.missing_response_texts}")
    print(f"  Missing score cells:    {summary.missing_score_cells}")
    print(f"  Incomplete pairs:       {len(summary.incomplete_pairs)}")

    if summary.warnings:
        print("\nWarnings:")
        for w in summary.warnings:
            print(f"  [WARN] {w}")

    if summary.errors:
        print("\nErrors:")
        for e in summary.errors:
            print(f"  [ERROR] {e}")
        return 1

    print("\nStatus: VALID (0 schema/value errors)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
