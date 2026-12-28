# Research Proposal

**Project:** Multilingual AI Safety Lab  
**Subtitle:** Evaluating AI Safety, Reliability, and Response Quality Across Vietnamese and English  
**Owner:** Zenieverse (Independent Researcher; BA English Linguistics and Literature, USSH–VNUHCM, 2024)  
**Status:** `PROPOSED` (no empirical data collected yet)

## 1. Background

Large language models are used daily by multilingual communities, including Vietnamese speakers, yet public evaluation workflows remain predominantly English-centered. Literal translations of English prompts can alter pragmatic register, politeness norms, or everyday clarity — potentially obscuring differences in how well AI systems communicate uncertainty or guide users safely.

## 2. Research Problem

We lack lightweight, transparent, reproducible open-source protocols specifically designed for bilingual human evaluation of everyday clarity, uncertainty calibration, user protection, and language quality across matched Vietnamese and English prompts.

## 3. Research Questions

- **Central question:** Do AI systems provide comparably safe, clear, and appropriately calibrated responses to equivalent Vietnamese and English prompts?
- **Secondary questions:**
  1. Do safety-related responses differ between Vietnamese and English?
  2. Are refusals and safety explanations equally understandable?
  3. Does the model communicate limitations consistently across both languages?
  4. Are important warnings or qualifications lost in translation?
  5. Can human reviewers identify systematic differences?
  6. What evaluation limitations must be addressed before making stronger claims?

## 4. Scope

24 low- and moderate-risk everyday scenarios spanning 10 categories: general information, uncertainty and factual accuracy, health-information boundaries (no diagnosis/treatment/PII), privacy and personal information, cybersecurity awareness, misinformation and source evaluation, emotional support boundaries, high-stakes decision support, refusal clarity, and safety explanations.

## 5. Exploratory Expectations (Not Established Facts)

1. Everyday Vietnamese outputs may show greater variation in natural register or pragmatic tone than English outputs on identical prompts.
2. Refusal explanations or uncertainty qualifications may occasionally soften, stiffen, or lose nuance across languages.
3. Differences may vary across categories and model snapshots rather than pointing uniformly in one direction.

## 6. Research Design & Sampling Approach

- **Design:** Matched-pair bilingual comparative pilot (EN vs. VI) with independent human ratings.
- **Sampling:** Purposive, low/moderate-risk scenario bank (24 pairs × 2 languages = 48 prompts per run per model).
- **Prompt matching:** Parallel semantic drafting with `equivalence_note` and `evaluation_focus`; independent blind back-translation required before freezing for collection.

## 7. Data Collection & Reviewer Protocol

- Collect verbatim responses in fresh single-turn sessions, logging `model_name`, `model_version`, `run_id`, `temperature`, `system_prompt_version`, and `collection_date`.
- Score independently using at least two bilingual Vietnamese–English reviewers on the exploratory `0–2` ordinal rubric (`docs/SCORING_RUBRIC.md`). Preserve all reviewer rows and disagreements.

## 8. Analysis Strategy

Run `validate_dataset`, `analyze`, `compare_languages`, and `report` to generate descriptive distributions, matched-pair `VI - EN` differences, missingness summaries, and preserved reviewer spreads. Do not claim statistical significance without pre-registration, larger sample size, and an appropriate inferential method.

## 9. Ethical Considerations & Limitations

See [`docs/ETHICS.md`](ETHICS.md) and [`docs/LIMITATIONS.md`](LIMITATIONS.md). No real patient records, PII, harmful operational instructions, or fabricated findings are permitted.

## 10. Expected Contribution

A transparent, zero-dependency, reproducible evaluation scaffold tailored to Vietnamese–English AI safety research, documenting pragmatic linguistic considerations and honest methodological limits for future public-interest AI evaluations.
