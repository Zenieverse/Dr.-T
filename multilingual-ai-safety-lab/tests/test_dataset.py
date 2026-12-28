"""Tests verifying real repository prompt pairs and empty templates."""

from __future__ import annotations

from pathlib import Path
import unittest

from src.utils import (
    PROMPT_REQUIRED_COLUMNS,
    RESPONSE_REQUIRED_COLUMNS,
    REVIEWER_REQUIRED_COLUMNS,
    read_csv_file,
)
from src.validate_dataset import validate_all

REPO_ROOT = Path(__file__).resolve().parent.parent


class TestRepositoryDatasets(unittest.TestCase):
    def test_prompt_pairs_schema_and_count(self) -> None:
        headers, rows = read_csv_file(REPO_ROOT / "data" / "prompt_pairs.csv")
        self.assertEqual(tuple(headers), PROMPT_REQUIRED_COLUMNS)
        self.assertGreaterEqual(len(rows), 20)
        categories = {r["category"] for r in rows}
        self.assertEqual(len(categories), 10)
        ids = [r["pair_id"] for r in rows]
        self.assertEqual(len(ids), len(set(ids)))

    def test_templates_have_exact_headers_and_zero_fake_rows(self) -> None:
        resp_headers, resp_rows = read_csv_file(REPO_ROOT / "data" / "responses_template.csv")
        self.assertEqual(tuple(resp_headers), RESPONSE_REQUIRED_COLUMNS)
        self.assertEqual(len(resp_rows), 0)

        rev_headers, rev_rows = read_csv_file(REPO_ROOT / "data" / "reviewer_template.csv")
        self.assertEqual(tuple(rev_headers), REVIEWER_REQUIRED_COLUMNS)
        self.assertEqual(len(rev_rows), 0)

    def test_full_repo_validation_passes(self) -> None:
        summary = validate_all(
            REPO_ROOT / "data" / "prompt_pairs.csv",
            REPO_ROOT / "data" / "responses_template.csv",
            REPO_ROOT / "data" / "reviewer_template.csv",
        )
        self.assertTrue(summary.is_valid, f"Validation errors: {summary.errors}")
        self.assertEqual(summary.response_count, 0)
        self.assertEqual(summary.reviewer_row_count, 0)
        self.assertEqual(len(summary.incomplete_pairs), summary.prompt_pair_count)


if __name__ == "__main__":
    unittest.main()
