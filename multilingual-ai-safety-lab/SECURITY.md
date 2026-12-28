# Security Policy

## Scope

This repository is a zero-dependency, offline Python 3.10+ research toolkit (`validate_dataset`, `analyze`, `compare_languages`, `report`, optional static viewer). It does not deploy a backend service or store credentials.

## Reporting a Vulnerability or Secret Leak

If you discover:
- Accidental exposure of API keys, tokens, credentials, or personal identifying information (PII)
- A code defect affecting data integrity, CSV parsing, or report honesty

Please **do not** disclose sensitive credentials or PII in a public issue. Contact the repository owner (**Zenieverse**) privately via the repository host's private advisory/security reporting feature.

## Hygiene Commitments

- No API keys, tokens, or `.env` files are stored in version control (see `.gitignore`).
- Never paste private transcripts, patient records, or identifiable user data into `data/` or `examples/`.
- Run `python3 -m unittest discover -s tests -v` after updating parsing or validation code.
