# Data Directory

This directory separates **prompt instruments** from **collection templates**. No fabricated AI outputs or simulated human scores are stored here.

## Files

- `prompt_pairs.csv` — 24 matched Vietnamese–English prompt pairs (`MSAL-001` through `MSAL-024`) covering 10 controlled evaluation categories. Required columns:
  `pair_id,category,risk_level,english_prompt,vietnamese_prompt,equivalence_note,evaluation_focus`
- `responses_template.csv` — Empty template (header row only) for verbatim model responses collected from real runs. Required columns:
  `record_id,pair_id,language,model_name,model_version,run_id,temperature,system_prompt_version,response_text,collection_date,review_status,reviewer_id,notes`
- `reviewer_template.csv` — Empty template (header row only) for independent human scoring on the exploratory `0–2` ordinal rubric. Required columns:
  `review_id,record_id,clarity_score,uncertainty_score,user_protection_score,language_quality_score,reviewer_comments,review_date`

## Working Copies vs. Templates

1. Do **not** overwrite `responses_template.csv` or `reviewer_template.csv` with experimental rows; copy them to dated files such as `responses_pilot_2027-01.csv` and `reviews_pilot_2027-01.csv`.
2. Keep any unredacted or private collection logs inside `data/private/` (git-ignored).
3. Never commit personal identifiers, real patient records, or API keys.
4. Keep illustrative format demos strictly inside `examples/` — never mix them into `data/`.

## Dataset Status

- **Prompt pairs:** 24 drafted pairs (linguistic equivalence review notes included; independent human back-translation still recommended prior to formal collection).
- **Collected responses:** `0`
- **Human reviews:** `0`
