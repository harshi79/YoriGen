# Project memory

## Product intent & audience

- "ORIGEN" — fully client-side developer toolkit for generating test card fixtures, looking up BIN prefix metadata, and cleaning up card-number text (Card Sorter). Intended for developers; test-data only, not for real payments.
- Also ships an Android build via Capacitor.
- Includes a small production static server (health checks, caching headers, path-traversal protection) and deploy configs for Docker, Railway, and Render; CI configured.

## Brand personality & voice

- Developer-focused, casual and practical tone.

## Visual design & UX direction

- iOS-feel motion layer added (v1.3+): springy press states on buttons/tabs/history rows, tab-switch page rise with staggered panel cascade, spring-bounce on selected tab with icon rotate-and-grow, hover lift on cards with soft shadow, toast slides up like an iOS banner, guide dialog opens as a bottom sheet with blurred fading backdrop, result rows (BIN metadata, history) fade upward in sequence, 3D tilt on the ORIGEN logo hover.
- Motion constraint the user values: lightweight/not heavy, fully optimized — only transform/opacity animations (never layout), GPU-friendly, ~0.5 KB gzipped added.
- Accessibility: all animations disabled automatically under the device "reduce motion" setting.
- Header shows a version badge (currently "v1.3").
- Generator: browser-only, inline validation errors, prominent "test data only" labeling.
- Lookup: displays only redacted/sanitized responses.
- Sorter: local-only processing, preserves unrecognized pasted lines rather than dropping them.

## Decisions, constraints & rationale

- No backend database — intentional; all tools run client-side.
- Privacy-by-design patterns: BIN lookup sends only 6–8 digit prefix, redacts card-like numbers in responses, strips sensitive fields before display; sorter never uploads pasted data.
- Comprehensive docs and test suites maintained (724 unit tests, 10 server tests; lint + build clean) — re-verified after the animation layer landed.
- Animation implementation appended as a CSS layer plus small JS hooks (toast class toggle, heading animation on tab change) rather than a framework change.

## Open questions & assumptions

- Version mismatch: header badge "v1.3" vs package version 1.0.0 — unresolved; user may want them aligned.
- User seems receptive to polish/refinement passes (asked for richer animations); more UI enhancement requests may follow.