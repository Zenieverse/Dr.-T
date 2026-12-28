# Reproducibility Checklist

Complete and check off each item before publishing any empirical report from this repository.

- [ ] **Dataset frozen:** `data/prompt_pairs.csv` SHA-256 checksum recorded in `docs/RESEARCH_LOG.md`.
- [ ] **Translation audited:** All 24 prompt pairs passed independent blind back-translation and pragmatic review (recorded in `docs/RESEARCH_LOG.md`).
- [ ] **Zero PII & zero secrets:** Confirmed no API keys, `.env` files, personal names, emails, or private transcripts exist in any tracked file.
- [ ] **Exact model versions logged:** Every response row records `model_name`, `model_version`, `run_id`, `temperature`, `system_prompt_version`, and `collection_date`.
- [ ] **Counterbalanced collection:** EN/VI collection order documented and all API errors/refusals logged explicitly as missing or verbatim outputs (no cherry-picking).
- [ ] **Independent human review:** At least two bilingual Vietnamese–English reviewers scored each evaluated response blindly using `docs/SCORING_RUBRIC.md` (`0–2` ordinal scale) into `reviewer_template.csv`.
- [ ] **Disagreement preserved:** Both reviewer rows retained; `reviewer_disagreement.csv` inspected for spreads `>= 1` (and severe `= 2`).
- [ ] **Validator passed:** `python3 -m src.validate_dataset` exits `0` with zero errors.
- [ ] **Analysis & comparison generated cleanly:** `python3 -m src.analyze`, `python3 -m src.compare_languages`, and `python3 -m src.report` executed with descriptive-only caution retained.
- [ ] **Tests passed:** `python3 -m unittest discover -s tests -v` exits `0`.
- [ ] **Honest reporting:** Limitations, missingness, negative/null findings, and non-affiliation statement included.
