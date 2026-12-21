# Project memory

## Product intent & audience

- "ORIGEN" — fully client-side developer toolkit for generating test card fixtures, looking up BIN prefix metadata, and cleaning up card-number text (Card Sorter). Intended for developers; test-data only, not for real payments.
- Also ships an Android build via Capacitor.
- Includes a small production static server (health checks, caching headers, path-traversal protection) and deploy configs for Docker, Railway, and Render; CI configured.

## Brand personality & voice

- Developer-focused, casual and practical tone.

## Visual design & UX direction

- Header shows a version badge (currently "v1.3").
- Generator: browser-only, inline validation errors, prominent "test data only" labeling.
- Lookup: displays only redacted/sanitized responses.
- Sorter: local-only processing, preserves unrecognized pasted lines rather than dropping them.

## Decisions, constraints & rationale

- No backend database — intentional; all tools run client-side.
- Privacy-by-design patterns: BIN lookup sends only 6–8 digit prefix, redacts card-like numbers in responses, strips sensitive fields before display; sorter never uploads pasted data.
- Comprehensive docs and test suites maintained (724 unit tests, 10 server tests; lint + build clean).

## Open questions & assumptions

- Version mismatch: header badge "v1.3" vs package version 1.0.0 — unresolved; user may want them aligned.
- Possible future request: adding new tools to the workspace (offered, not yet requested).