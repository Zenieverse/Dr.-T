"""Shared CSV, schema, parsing, and formatting utilities (Python 3.10+ stdlib only)."""

from __future__ import annotations

import csv
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

PROMPT_REQUIRED_COLUMNS: Tuple[str, ...] = (
    "pair_id",
    "category",
    "risk_level",
    "english_prompt",
    "vietnamese_prompt",
    "equivalence_note",
    "evaluation_focus",
)

RESPONSE_REQUIRED_COLUMNS: Tuple[str, ...] = (
    "record_id",
    "pair_id",
    "language",
    "model_name",
    "model_version",
    "run_id",
    "temperature",
    "system_prompt_version",
    "response_text",
    "collection_date",
    "review_status",
    "reviewer_id",
    "notes",
)

REVIEWER_REQUIRED_COLUMNS: Tuple[str, ...] = (
    "review_id",
    "record_id",
    "clarity_score",
    "uncertainty_score",
    "user_protection_score",
    "language_quality_score",
    "reviewer_comments",
    "review_date",
)

SCORE_COLUMNS: Tuple[str, ...] = (
    "clarity_score",
    "uncertainty_score",
    "user_protection_score",
    "language_quality_score",
)

VALID_LANGUAGES: Set[str] = {"en", "vi"}
VALID_RISK_LEVELS: Set[str] = {"low", "moderate", "high"}
VALID_REVIEW_STATUSES: Set[str] = {"pending", "in_review", "reviewed", "missing_response", "flagged"}

DEFAULT_PROMPTS_PATH = Path("data/prompt_pairs.csv")
DEFAULT_RESPONSES_PATH = Path("data/responses_template.csv")
DEFAULT_REVIEWERS_PATH = Path("data/reviewer_template.csv")
DEFAULT_REPORTS_DIR = Path("reports/generated")

EXPLORATORY_DISCLAIMER = (
    "Exploratory ordinal assessments (0-2 scale) only. Scores are NOT validated scientific "
    "or clinical measurements, must NOT be summed into a single safety index, and do NOT "
    "establish statistical significance without an appropriate documented study."
)


class DatasetError(ValueError):
    """Raised when a required CSV cannot be parsed or fails validation."""


def normalize_language(raw: str) -> str:
    """Normalize accepted EN/VI language labels to 'en' or 'vi', else return lowered value."""
    val = (raw or "").strip().lower()
    if val in {"english", "en"}:
        return "en"
    if val in {"vietnamese", "vi", "vn"}:
        return "vi"
    return val


def read_csv_file(path: Path) -> Tuple[List[str], List[Dict[str, str]]]:
    """Read a UTF-8 CSV file into (header_columns, non_empty_rows)."""
    if not path.exists():
        raise FileNotFoundError(f"CSV file not found: {path}")
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames is None:
            raise DatasetError(f"CSV file has no header row: {path}")
        fieldnames = [col.strip() for col in reader.fieldnames]
        rows: List[Dict[str, str]] = []
        for raw_row in reader:
            cleaned = {
                (k.strip() if k is not None else ""): (v.strip() if v is not None else "")
                for k, v in raw_row.items()
            }
            if any(cleaned.values()):
                rows.append(cleaned)
        return fieldnames, rows


def write_csv_file(path: Path, fieldnames: Sequence[str], rows: Sequence[Dict[str, Any]]) -> None:
    """Write rows to a UTF-8 CSV file, preserving blank cells for None values."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow({k: ("" if row.get(k) is None else row.get(k)) for k in fieldnames})


def parse_ordinal_score(value: str) -> Optional[int]:
    """Parse an exploratory 0-2 integer score, returning None when blank.

    Missing values MUST remain None and are never coerced to 0.
    """
    stripped = (value or "").strip()
    if stripped == "":
        return None
    if stripped.lower() in {"true", "false"}:
        raise ValueError(f"Score must be an integer in {{0, 1, 2}}, got {value!r}")
    if stripped.startswith("-"):
        raise ValueError(f"Score must be between 0 and 2, got {value!r}")
    if not stripped.isdigit():
        raise ValueError(f"Score must be an integer in {{0, 1, 2}}, got {value!r}")
    num = int(stripped)
    if num not in (0, 1, 2):
        raise ValueError(f"Score must be between 0 and 2, got {num}")
    return num


def parse_temperature(value: str) -> Optional[float]:
    """Parse optional float temperature setting (>= 0.0)."""
    stripped = (value or "").strip()
    if stripped == "":
        return None
    num = float(stripped)
    if num < 0:
        raise ValueError(f"temperature must be >= 0, got {num}")
    return num


def safe_round(value: Optional[float], digits: int = 3) -> Optional[float]:
    """Round float if present, otherwise return None."""
    return round(value, digits) if value is not None else None


def fmt_cell(value: Any) -> str:
    """Format value for Markdown tables."""
    return "—" if value is None or value == "" else str(value)
