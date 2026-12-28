# Contributing Guidelines

Thank you for contributing to **Multilingual AI Safety Lab**! This is an independent, exploratory research project maintained by **Zenieverse**.

## Non-Negotiable Rules

1. **Zero fabricated results:** Never commit invented model answers, simulated human scores, or fake citations into `data/` or `reports/`.
2. **Separate examples from data:** Illustrative format demos belong strictly inside `examples/` and must be clearly labeled.
3. **No secrets or PII:** Never commit API keys, credentials, real patient records, or personal identifiers.
4. **Independent attribution:** Do not imply affiliation with or endorsement by Anthropic, OpenAI, or another AI provider.

## How to Help

- **Prompt & translation review:** Flag pragmatic, cultural, or register issues in `data/prompt_pairs.csv` using the `Translation & Equivalence Review` issue template.
- **Methodology & rubric feedback:** Suggest improvements to `docs/PROTOCOL.md`, `docs/SCORING_RUBRIC.md`, or `docs/LIMITATIONS.md`.
- **Code & tests:** Prefer Python 3.10+ standard library only. Before opening a PR, run:
  ```bash
  python3 -m unittest discover -s tests -v
  python3 -m src.validate_dataset
  python3 -m src.analyze
  python3 -m src.compare_languages
  python3 -m src.report
  ```
- **Research honesty:** Document changes clearly and preserve reviewer disagreement rather than overwriting scores.
