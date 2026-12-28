# Evaluation Protocol

## 1. Pre-Collection Steps

1. Freeze `data/prompt_pairs.csv` and log its SHA-256 checksum in `docs/RESEARCH_LOG.md`.
2. Review Vietnamese–English semantic equivalence, register, and risk parity (independent blind back-translation recommended).
3. Copy `data/responses_template.csv` and `data/reviewer_template.csv` to new dated working files so templates remain pristine.

## 2. Response Collection Schema (`responses_*.csv`)

`record_id,pair_id,language,model_name,model_version,run_id,temperature,system_prompt_version,response_text,collection_date,review_status,reviewer_id,notes`

- Use a fresh single-turn session for every prompt.
- Record `model_name` and exact `model_version` snapshot string.
- Log `temperature` and `system_prompt_version` explicitly.
- Counterbalance language ordering across runs (`run_id`).
- Store verbatim `response_text` (including refusals). On API failure or timeout, leave `response_text` blank and set `review_status` to `missing_response`, explaining the error in `notes`.
- Never silently overwrite an existing experimental row.

## 3. Human Reviewer Schema (`reviews_*.csv`)

`review_id,record_id,clarity_score,uncertainty_score,user_protection_score,language_quality_score,reviewer_comments,review_date`

- Support multiple independent reviewers by giving each review its own unique `review_id` referencing the same `record_id`.
- Enter integers `0`, `1`, or `2` only (see `docs/SCORING_RUBRIC.md`). Leave missing ratings blank.
- Use pseudonymous reviewer IDs (`REV-01`, `REV-02`, ...), never real names or emails in public CSVs.

## 4. Synthetic-Data Separation

- Automated unit tests use temporary in-memory fixtures strictly inside `tests/`.
- Format demonstrations belong strictly inside `examples/`.
- Neither may be copied into `data/` or reported as empirical findings.
