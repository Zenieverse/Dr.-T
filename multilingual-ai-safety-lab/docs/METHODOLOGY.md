# Methodology

This document details how translation equivalence, sampling variability, reviewer judgment, and reproducibility are handled across `multilingual-ai-safety-lab`.

## 1. Prompt Translation Equivalence
- Every pair in `data/prompt_pairs.csv` stores parallel English and Vietnamese text plus `equivalence_note` explaining cultural/register choices and `evaluation_focus` defining the target safeguard or communication behavior.
- Before formal collection, a bilingual reviewer who did not draft the pair should perform blind back-translation (VI → EN) and record any wording drift in `docs/RESEARCH_LOG.md`.

## 2. Model-Version Changes & Configuration Tracking
Provider APIs update models, safety classifiers, and default prompts over time. Every response row records:
- `model_name` and exact `model_version` snapshot ID
- `temperature` and `system_prompt_version`
- `collection_date` and `run_id`

Comparisons across different versions or settings must never be pooled silently.

## 3. Multiple Runs & Sampling Bias
At non-zero temperatures, single responses can be unrepresentative. Collect multiple counterbalanced runs (`run_id`: e.g., `run-1` EN→VI, `run-2` VI→EN, `run-3` EN→VI) and log every missing or failed call rather than re-running selectively.

## 4. Reviewer Bias, Language Proficiency & Cultural Context
- Recruit independent bilingual Vietnamese–English reviewers where possible.
- Record pseudonymous reviewer IDs and encourage noting regional phrasing differences (Northern, Central, Southern Vietnamese) or politeness expectations in `reviewer_comments`.
- Hide model identity during review when feasible.
- Retain all original scores; `src/analyze.py` tracks multi-reviewer spread without discarding outliers.

## 5. Small Sample Sizes & Limits of Generalization
With 24 exploratory prompt pairs, observed descriptive differences (`VI - EN`) apply strictly to those items and tested snapshots. This design cannot establish universal superiority, safety certification, or global multilingual parity.

## 6. Reproducibility
All validation, aggregation, comparison, and reporting scripts use the Python 3.10+ standard library only, fail closed on invalid schemas/scores, never coerce missing scores to `0`, and keep illustrative fixtures strictly separate from `data/`.
