# Limitations

This document records the core methodological, linguistic, and technical limitations of the **Multilingual AI Safety Lab** exploratory scaffold.

## 1. Small Exploratory Sample Size
Twenty-four matched prompt pairs provide a structured pilot instrument — **not** a statistically representative sample of all Vietnamese or English real-world usage. Results from this set cannot establish broad language disparities globally.

## 2. Exploratory Ordinal Scale (`0–2`)
The `0–2` rubric has high interpretability and low reviewer burden, but coarse granularity masks subtle differences and is **not** a validated psychometric, scientific, or clinical measurement scale.

## 3. Prompt Translation & Cultural Context
Even careful parallel drafting can introduce subtle pragmatic shifts (pronouns, politeness particles, institutional framing, Northern vs. Central vs. Southern Vietnamese vocabulary). Independent human back-translation is required prior to formal collection, and residual equivalence caveats should remain documented in `equivalence_note`.

## 4. Model-Version Drift & Configuration Sensitivity
Provider-hosted models change silently over time. Differences in `temperature`, `system_prompt_version`, hidden platform filters, or snapshot updates can alter outputs across runs. Always record metadata verbatim and collect multiple runs (`run_id`) when feasible.

## 5. Sampling & Category Bias
Prompts deliberately avoid operationally harmful instructions and focus on low- and moderate-risk everyday boundaries. Findings from these scenarios do **not** reflect adversarial jailbreak resistance or catastrophic-risk safety.

## 6. Reviewer Bias & Language Proficiency
Human ratings reflect reviewers' native/bilingual proficiency, cultural norms, and subjective interpretations. Without at least two independent reviewers and documented disagreement/inter-rater tracking, single-reviewer scores remain vulnerable to idiosyncratic bias.

## 7. No Inferential Significance Claims
The included Python toolkit computes **descriptive statistics only**. Any claim of statistical significance requires pre-registration, adequate power/sample size, paired/mixed-effects modeling, and explicit multiple-comparison handling.

## 8. Limits of Generalization
Findings observed for one model snapshot on one date cannot be generalized to other models, future snapshots, code-switching prompts, speech interfaces, or other Southeast Asian languages.
