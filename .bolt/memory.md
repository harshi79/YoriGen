# Project memory

## Product intent & audience

- "ORIGEN" — fully client-side developer toolkit (test card fixtures, BIN prefix lookup, Card Sorter, plus a Dev Utils tab of misc developer tools). For developers; test-data only, not for real payments.
- Dev Utils now has nine tools: encoder/decoder, hash, API-key generator, JWT inspector, plus JSON (validate/format/minify with error messages), Unix time converter, case converter, and two earlier tools.
- Also ships an Android build via Capacitor (feature parity with web is incomplete).
- Includes a production static server (health checks, caching, path-traversal protection) and deploy configs for Docker, Railway, Render; CI configured.

## Brand personality & voice

- Developer-focused, casual and practical tone; plain-language explanations of what tools do and why.

## Visual design & UX direction

- iOS-feel motion layer (v1.3+): springy press states, staggered tab-switch panel cascade, spring-bounce tabs with icon rotate-and-grow, hover lift on cards, iOS-banner toasts, bottom-sheet guide with blurred backdrop, sequential fade-up result rows, 3D logo tilt.
- Web Audio synthesized sounds (tick on tap, two-note success pop; no audio files, <0.5 KB gzipped); toggle in Settings, on by default, persisted. Web only, not Android.
- Motion constraint user values: lightweight, GPU-friendly — transform/opacity only, never layout.
- Accessibility: animations disabled under "reduce motion".
- Dev Utils UI: tidy icon grid of tools, per-line results each with its own copy button, "use as input" chaining button, smart-detection chip when pasted content looks like a JWT/JSON, Ctrl/Cmd+Enter to run, per-tool input persistence, API-key length picker (16–64).
- Learned: icons used in markup must be registered in the icon module or they silently don't render — audit was done and all are registered now.
- Removed redundant blur effects that were hurting scroll performance.

## Decisions, constraints & rationale

- No backend database — intentional; all tools client-side, local-only processing.
- Privacy-by-design: BIN lookup sends only 6–8 digit prefix, redacts card-like numbers, strips sensitive fields; sorter never uploads pasted data.
- Sound engine is Web Audio synthesis to avoid downloads/tracking and keep the bundle tiny.
- Refusal rationale (established, keep): declined adding fake cardholder names to the card generator — combined with number lists in Card Sorter it would produce complete card records; user accepted this.
- Unicode correctness: Base64 and JWT handling fixed for accented letters/emoji; watch for similar encoding issues in new tools.
- Fixed earlier bug: API-key count vs length were wrongly coupled.
- Comprehensive docs/tests maintained; suite now 756 checks (includes Dev Utils tests), lint + build clean, re-verified after each feature round.
- New features added as small CSS layers / JS hooks, no framework change.

## Open questions & assumptions

- Version mismatch: header badge "v1.3" vs package version 1.0.0 — unresolved.
- Whether to bring sounds (and new Dev Utils tools) to the Android app — not yet asked/answered.
- User is receptive to polish/enhancement passes; expect more UX requests. Latest round not yet visually verified by user — awaiting click-through feedback.
- Audio behavior under "reduce motion" assumed unaffected; not addressed.