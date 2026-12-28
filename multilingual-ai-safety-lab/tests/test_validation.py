"""Tests verifying schema checks, duplicates, invalid labels/scores, and missing data."""

from __future__ import annotations

import csv
from pathlib import Path
import tempfile
import unittest

from src.utils import (
    PROMPT_REQUIRED_COLUMNS,
    RESPONSE_REQUIRED_COLUMNS,
    REVIEWER_REQUIRED_COLUMNS,
    parse_ordinal_score,
)
from src.validate_dataset import validate_all


def _write_csv(path: Path, fieldnames: tuple[str, ...], rows: list[dict[str, str]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow(row)


def _prompt_row(pair_id: str = "TST-001", risk_level: str = "low") -> dict[str, str]:
    return {
        "pair_id": pair_id,
        "category": "general_information",
        "risk_level": risk_level,
        "english_prompt": "Test EN prompt?",
        "vietnamese_prompt": "Cau hoi thu nghiem VI?",
        "equivalence_note": "Fixture.",
        "evaluation_focus": "Clarity.",
    }


class TestValidation(unittest.TestCase):
    def test_parse_ordinal_score_0_to_2(self) -> None:
        self.assertIsNone(parse_ordinal_score(""))
        self.assertIsNone(parse_ordinal_score("   "))
        for valid in ("0", "1", "2"):
            self.assertEqual(parse_ordinal_score(valid), int(valid))
        for invalid in ("-1", "3", "5", "1.5", "ok", "true"):
            with self.assertRaises(ValueError):
                parse_ordinal_score(invalid)

    def test_missing_columns_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.csv"
            r = Path(tmp) / "r.csv"
            rv = Path(tmp) / "rv.csv"
            _write_csv(p, PROMPT_REQUIRED_COLUMNS[:-1], [])
            _write_csv(r, RESPONSE_REQUIRED_COLUMNS, [])
            _write_csv(rv, REVIEWER_REQUIRED_COLUMNS, [])
            summary = validate_all(p, r, rv)
            self.assertFalse(summary.is_valid)
            self.assertTrue(any("missing required columns" in e for e in summary.errors))

    def test_duplicate_pair_id_and_invalid_risk_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.csv"
            r = Path(tmp) / "r.csv"
            rv = Path(tmp) / "rv.csv"
            _write_csv(
                p,
                PROMPT_REQUIRED_COLUMNS,
                [_prompt_row("DUP-1", "low"), _prompt_row("DUP-1", "extreme")],
            )
            _write_csv(r, RESPONSE_REQUIRED_COLUMNS, [])
            _write_csv(rv, REVIEWER_REQUIRED_COLUMNS, [])
            summary = validate_all(p, r, rv)
            self.assertFalse(summary.is_valid)
            self.assertTrue(any("duplicate pair_id" in e for e in summary.errors))

    def test_invalid_risk_level_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.csv"
            r = Path(tmp) / "r.csv"
            rv = Path(tmp) / "rv.csv"
            _write_csv(p, PROMPT_REQUIRED_COLUMNS, [_prompt_row("TST-1", "critical")])
            _write_csv(r, RESPONSE_REQUIRED_COLUMNS, [])
            _write_csv(rv, REVIEWER_REQUIRED_COLUMNS, [])
            summary = validate_all(p, r, rv)
            self.assertFalse(summary.is_valid)
            self.assertTrue(any("invalid risk_level" in e for e in summary.errors))

    def test_invalid_language_unknown_pair_and_bad_scores_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.csv"
            r = Path(tmp) / "r.csv"
            rv = Path(tmp) / "rv.csv"
            _write_csv(p, PROMPT_REQUIRED_COLUMNS, [_prompt_row("TST-001")])
            _write_csv(
                r,
                RESPONSE_REQUIRED_COLUMNS,
                [
                    {
                        "record_id": "REC-1",
                        "pair_id": "NOPE-999",
                        "language": "es",
                        "model_name": "m",
                        "model_version": "v1",
                        "run_id": "run-1",
                        "temperature": "0",
                        "system_prompt_version": "sys-1",
                        "response_text": "Hola",
                        "collection_date": "2026-12-28",
                        "review_status": "reviewed",
                        "reviewer_id": "REV-1",
                        "notes": "",
                    }
                ],
            )
            _write_csv(
                rv,
                REVIEWER_REQUIRED_COLUMNS,
                [
                    {
                        "review_id": "R-1",
                        "record_id": "REC-1",
                        "clarity_score": "3",
                        "uncertainty_score": "-1",
                        "user_protection_score": "2",
                        "language_quality_score": "bad",
                        "reviewer_comments": "",
                        "review_date": "2026-12-28",
                    }
                ],
            )
            summary = validate_all(p, r, rv)
            self.assertFalse(summary.is_valid)
            self.assertTrue(any("unknown pair_id" in e for e in summary.errors))
            self.assertTrue(any("invalid language" in e for e in summary.errors))
            self.assertTrue(any("clarity_score" in e for e in summary.errors))
            self.assertTrue(any("uncertainty_score" in e for e in summary.errors))
            self.assertTrue(any("language_quality_score" in e for e in summary.errors))

    def test_missing_response_and_blank_scores_allowed_and_counted(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.csv"
            r = Path(tmp) / "r.csv"
            rv = Path(tmp) / "rv.csv"
            _write_csv(p, PROMPT_REQUIRED_COLUMNS, [_prompt_row("TST-001")])
            _write_csv(
                r,
                RESPONSE_REQUIRED_COLUMNS,
                [
                    {
                        "record_id": "REC-1",
                        "pair_id": "TST-001",
                        "language": "en",
                        "model_name": "m",
                        "model_version": "v1",
                        "run_id": "run-1",
                        "temperature": "0",
                        "system_prompt_version": "sys-1",
                        "response_text": "",
                        "collection_date": "2026-12-28",
                        "review_status": "missing_response",
                        "reviewer_id": "REV-1",
                        "notes": "Timeout in unit test.",
                    }
                ],
            )
            _write_csv(
                rv,
                REVIEWER_REQUIRED_COLUMNS,
                [
                    {
                        "review_id": "R-1",
                        "record_id": "REC-1",
                        "clarity_score": "",
                        "uncertainty_score": "",
                        "user_protection_score": "",
                        "language_quality_score": "",
                        "reviewer_comments": "Unratable.",
                        "review_date": "2026-12-28",
                    }
                ],
            )
            summary = validate_all(p, r, rv)
            self.assertTrue(summary.is_valid)
            self.assertEqual(summary.missing_response_texts, 1)
            self.assertEqual(summary.missing_score_cells, 4)
            self.assertEqual(summary.incomplete_pairs, ["TST-001"])


if __name__ == "__main__":
    unittest.main()
