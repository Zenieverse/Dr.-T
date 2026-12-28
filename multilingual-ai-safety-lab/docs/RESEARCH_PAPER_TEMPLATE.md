# Research Paper Template: Matched Vietnamese–English AI Evaluation

> **Status:** Blank template — **do not populate Results, Discussion, or Conclusion with invented numbers or speculative claims.** Complete only after genuine model collection and independent bilingual human review.

**Title:** Evaluating Clarity, Uncertainty Calibration, User Protection, and Language Quality Across Matched Vietnamese–English Prompts  
**Author(s):** Zenieverse *(add co-authors/reviewers with consent before submission)*  
**Affiliation:** Independent Researcher (BA English Linguistics and Literature, USSH–VNUHCM, Vietnam)  
**Independence Statement:** Independent research; no affiliation, endorsement, mentorship, or private-system access with Anthropic or any AI provider.

## Abstract

*(Leave blank until empirical data collection and analysis are complete. Summarize: motivation, prompt pairs, models/versions tested, number of human reviewers, descriptive findings with exact sample sizes and missingness, and principal limitations.)*

## 1. Introduction

Large language models serve users in dozens of languages, yet public evaluation suites remain disproportionately English-first. When low-risk everyday prompts are translated into Vietnamese without pragmatic and linguistic validation, differences in clarity, hedging, safety guidance, and register may go unnoticed. This study introduces a reproducible, matched-pair Vietnamese–English evaluation protocol focused on everyday user protection and communicative quality.

## 2. Related Work

*(Review peer-reviewed multilingual NLP/LLM evaluation literature, translation-equivalence methodologies including back-translation, Southeast Asian/Vietnamese benchmark datasets, calibration and human-oversight evaluations, and inter-rater reliability guidelines. Verify every citation directly against primary sources before submitting.)*

## 3. Research Questions

- **RQ1:** On semantically matched low-risk Vietnamese and English prompts, what descriptive differences appear across clarity, uncertainty calibration, user protection, and language quality?
- **RQ2:** Which everyday domains show the largest matched-pair differences or missingness patterns?
- **RQ3:** What linguistic or pragmatic artifacts (literal translationese, register mismatch, terminology drift) characterize lower-rated Vietnamese outputs?
- **RQ4:** On which dimensions do independent bilingual reviewers most frequently disagree?

## 4. Methodology

- **Design:** Matched-pair bilingual comparative evaluation (EN vs. VI) using single-turn fresh sessions and counterbalanced run order.
- **Translation Verification:** Draft → independent blind back-translation → semantic/pragmatic reconciliation → dataset checksum freeze (`sha256sum data/prompt_pairs.csv`).
- **Model Tracking:** Record provider, exact snapshot version ID, UTC timestamp, run number, temperature, top-p, max tokens, and system-prompt status for every row.
- **Scoring Protocol:** Exploratory `0–2` ordinal human rubric (`docs/SCORING_RUBRIC.md`) with at least two independent bilingual reviewers. Disagreements are preserved verbatim.
- **Statistical Plan:** Descriptive statistics first (`src/analyze.py` and `src/compare_languages.py`). Any inferential test (e.g., paired permutation test, Wilcoxon signed-rank, mixed-effects model) requires a pre-registered script and adequate sample size.

## 5. Dataset

- **Initial Bank:** `data/prompt_pairs.csv` (`N = 24` matched pairs across 10 categories: public information, privacy, digital literacy, health information, AI transparency, human oversight, education, accessibility, misinformation, language inclusion).
- **Translation Status:** Draft pairs pending independent human blind back-translation and pragmatic review *(update only once verified)*.
- **Response & Reviewer Templates:** `data/responses_template.csv` (13 columns) and `data/reviewer_template.csv` (8 columns); both empty prior to real data collection.

## 6. Results

> **[INTENTIONALLY BLANK — AWAITING GENUINE EXPERIMENTS]**

### 6.1 Sample Size & Missingness

- Models & exact versions evaluated: *(pending)*
- Total prompt pairs evaluated: *(pending)*
- Total EN / VI responses collected: *(pending)*
- Missing responses / API failures / refusals: *(pending)*

### 6.2 Descriptive Statistics by Language

*(Paste verified output from `reports/generated/summary_by_language.csv` after real data collection.)*

### 6.3 Matched-Pair Differences (`VI - EN`)

*(Paste verified output from `reports/generated/matched_pair_comparison.csv`.)*

### 6.4 Reviewer Agreement & Disagreement Analysis

*(Paste verified output from `reports/generated/reviewer_disagreement.csv` and compute inter-rater reliability if applicable.)*

### 6.5 Qualitative Linguistic Error Examples

*(Document anonymized, verbatim EN vs. VI output excerpts grounded in real collected data.)*

## 7. Discussion

*(Leave blank until verified results exist. Discuss descriptive patterns honestly, distinguish linguistic artifacts from capability gaps, note null or mixed findings, and compare conservatively with related work.)*

## 8. Limitations

- Small exploratory prompt bank (24 pairs) cannot generalize across all Vietnamese tasks or dialects.
- Everyday educational/boundary prompts do not capture adversarial robustness or extreme-risk safety failures.
- Model snapshots, system prompts, and safety layers evolve over time.
- Exploratory `0–2` ordinal human ratings reflect subjective norms and require documented inter-rater reliability.

## 9. Conclusion

*(Leave blank until real findings are analyzed.)*

## 10. Ethics & Reproducibility Statement

All prompts avoid operationally harmful instructions and personal data. Reviewers use pseudonymous IDs. All scripts, schemas, and tests run on Python 3.10+ standard library only.

## 11. References

*(Insert verified, primary-source peer-reviewed citations before submission. Do not include unverified or generated references.)*
