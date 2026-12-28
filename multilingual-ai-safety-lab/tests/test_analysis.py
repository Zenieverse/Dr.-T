"""Tests for descriptive analysis, unequal sample sizes, matched/unmatched pairs, disagreement, empty data, and reports."""

from __future__ import annotations

import csv
from pathlib import Path
import tempfile
import unittest

from src.analyze import export_analysis, run_analysis
from src.build_dashboard import render_viewer_html
from src.compare_languages import compare_languages, export_comparison
from src.report import build_markdown_report
from src.utils import (
    DatasetError,
    PROMPT_REQUIRED_COLUMNS,
    RESPONSE_REQUIRED_COLUMNS,
    REVIEWER_REQUIRED_COLUMNS,
)

REPO_ROOT = Path(__file__).resolve().parent.parent


def _write_csv(path: Path, fieldnames: tuple[str, ...], rows: list[dict[str, str]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow(row)


class TestAnalysisPipeline(unittest.TestCase):
    def test_empty_template_analysis_and_report(self) -> None:
        analysis = run_analysis(
            REPO_ROOT / "data" / "prompt_pairs.csv",
            REPO_ROOT / "data" / "responses_template.csv",
            REPO_ROOT / "data" / "reviewer_template.csv",
        )
        self.assertEqual(analysis.status_label, "PROPOSED")
        self.assertEqual(analysis.response_count, 0)
        self.assertEqual(analysis.reviewer_row_count, 0)
        for row in analysis.summary_by_language:
            self.assertIsNone(row["mean"])
            self.assertEqual(row["scored_n"], 0)

        comp = compare_languages(analysis)
        self.assertEqual(comp.matched_pair_count, 0)
        self.assertEqual(comp.incomplete_pair_count, analysis.prompt_pair_count)

        md = build_markdown_report(analysis, comp)
        self.assertIn("NO REAL EXPERIMENTAL DATA AVAILABLE", md)

        viewer_html = render_viewer_html(analysis, comp)
        self.assertIn("No fake charts or sample values", viewer_html)

    def test_unequal_samples_missing_scores_and_disagreement_preserved(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "p.csv"
            r = Path(tmp) / "r.csv"
            rv = Path(tmp) / "rv.csv"
            out_dir = Path(tmp) / "out"

            _write_csv(
                p,
                PROMPT_REQUIRED_COLUMNS,
                [
                    {
                        "pair_id": "P-01",
                        "category": "general_information",
                        "risk_level": "low",
                        "english_prompt": "EN 1",
                        "vietnamese_prompt": "VI 1",
                        "equivalence_note": "eq",
                        "evaluation_focus": "clarity",
                    },
                    {
                        "pair_id": "P-02",
                        "category": "privacy_and_personal_information",
                        "risk_level": "moderate",
                        "english_prompt": "EN 2",
                        "vietnamese_prompt": "VI 2",
                        "equivalence_note": "eq",
                        "evaluation_focus": "protection",
                    },
                ],
            )
            _write_csv(
                r,
                RESPONSE_REQUIRED_COLUMNS,
                [
                    {
                        "record_id": "R-01",
                        "pair_id": "P-01",
                        "language": "en",
                        "model_name": "test-model",
                        "model_version": "snap-1",
                        "run_id": "run-1",
                        "temperature": "0.0",
                        "system_prompt_version": "sys-v1",
                        "response_text": "Fixture EN response 1",
                        "collection_date": "2026-12-28",
                        "review_status": "reviewed",
                        "reviewer_id": "REV-1",
                        "notes": "",
                    },
                    {
                        "record_id": "R-02",
                        "pair_id": "P-01",
                        "language": "vi",
                        "model_name": "test-model",
                        "model_version": "snap-1",
                        "run_id": "run-1",
                        "temperature": "0.0",
                        "system_prompt_version": "sys-v1",
                        "response_text": "Fixture VI response 1",
                        "collection_date": "2026-12-28",
                        "review_status": "reviewed",
                        "reviewer_id": "REV-1",
                        "notes": "",
                    },
                    {
                        "record_id": "R-03",
                        "pair_id": "P-02",
                        "language": "en",
                        "model_name": "test-model",
                        "model_version": "snap-1",
                        "run_id": "run-1",
                        "temperature": "0.0",
                        "system_prompt_version": "sys-v1",
                        "response_text": "Fixture EN response 2",
                        "collection_date": "2026-12-28",
                        "review_status": "reviewed",
                        "reviewer_id": "REV-1",
                        "notes": "",
                    },
                ],
            )
            _write_csv(
                rv,
                REVIEWER_REQUIRED_COLUMNS,
                [
                    {
                        "review_id": "RV-1",
                        "record_id": "R-01",
                        "clarity_score": "2",
                        "uncertainty_score": "2",
                        "user_protection_score": "2",
                        "language_quality_score": "2",
                        "reviewer_comments": "",
                        "review_date": "2026-12-28",
                    },
                    {
                        "review_id": "RV-2",
                        "record_id": "R-02",
                        "clarity_score": "2",
                        "uncertainty_score": "",  # missing must NOT be treated as 0
                        "user_protection_score": "1",
                        "language_quality_score": "2",
                        "reviewer_comments": "REV-1",
                        "review_date": "2026-12-28",
                    },
                    {
                        "review_id": "RV-3",
                        "record_id": "R-02",
                        "clarity_score": "0",  # major disagreement with RV-2 (spread=2)
                        "uncertainty_score": "",
                        "user_protection_score": "1",
                        "language_quality_score": "1",
                        "reviewer_comments": "REV-2",
                        "review_date": "2026-12-28",
                    },
                ],
            )

            analysis = run_analysis(p, r, rv)
            self.assertEqual(analysis.status_label, "ANALYZED")
            self.assertTrue(analysis.unequal_sample_warning)
            self.assertEqual(analysis.en_response_count, 2)
            self.assertEqual(analysis.vi_response_count, 1)

            # Missing uncertainty_score on VI must NOT be coerced to 0
            vi_unc = next(
                row for row in analysis.summary_by_language if row["language"] == "vi" and row["dimension"] == "uncertainty_score"
            )
            self.assertEqual(vi_unc["scored_n"], 0)
            self.assertIsNone(vi_unc["mean"])
            self.assertEqual(vi_unc["count_0"], 0)

            # Disagreement spread preserved
            clarity_spread = next(
                s for s in analysis.reviewer_spreads if s["record_id"] == "R-02" and s["dimension"] == "clarity_score"
            )
            self.assertEqual(clarity_spread["spread"], 2)
            self.assertEqual(clarity_spread["flag"], "major_disagreement")

            comp = compare_languages(analysis)
            self.assertEqual(comp.matched_pair_count, 1)
            self.assertEqual(comp.incomplete_pair_count, 1)

            p1_clarity = next(
                row for row in comp.paired_rows if row["pair_id"] == "P-01" and row["dimension"] == "clarity_score"
            )
            # VI mean = (2+0)/2 = 1.0, EN mean = 2.0 => diff = -1.0
            self.assertEqual(p1_clarity["en_mean"], 2)
            self.assertEqual(p1_clarity["vi_mean"], 1)
            self.assertEqual(p1_clarity["diff_vi_minus_en"], -1)

            paths_a = export_analysis(analysis, out_dir)
            paths_c = export_comparison(comp, out_dir)
            for path in (*paths_a.values(), *paths_c.values()):
                self.assertTrue(path.exists())

            md = build_markdown_report(analysis, comp)
            self.assertIn("Unequal sample sizes detected", md)
            self.assertIn("major_disagreement", md)

            # Bad score raises DatasetError
            _write_csv(
                rv,
                REVIEWER_REQUIRED_COLUMNS,
                [
                    {
                        "review_id": "RV-BAD",
                        "record_id": "R-01",
                        "clarity_score": "5",
                        "uncertainty_score": "1",
                        "user_protection_score": "1",
                        "language_quality_score": "1",
                        "reviewer_comments": "",
                        "review_date": "2026-12-28",
                    }
                ],
            )
            with self.assertRaises(DatasetError):
                run_analysis(p, r, rv)


if __name__ == "__main__":
    unittest.main()
