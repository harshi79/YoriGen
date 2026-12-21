# Project memory

## Product intent & audience

- "ORIGEN" — fully client-side developer toolkit (test card fixtures, BIN prefix lookup, Card Sorter, plus a Dev Utils tab of misc developer tools). For developers; test-data only, not for real payments.
- Dev Utils: nine tools — UUID, secret-key generator, Base64, URL encoding, hash, JWT inspector, JSON (validate/format/minify), Unix time converter, case converter.
- Ships Android build via Capacitor. Android app now has feature parity for Dev Utils (port completed): all nine utilities, suggestion chip for pasted content, key-length picker, per-line copy, "use as input" chaining, per-tool input persistence. Offline; results cleared on app close.
- Android bottom bar now has five tabs (Utils between Sorter and Settings); swipe navigation; docs and help/guides updated to list Dev Utils.
- Production static server (health checks, caching, path-traversal protection); deploy configs for Docker, Railway, Render; CI configured.

## Brand personality & voice

- Developer-focused, casual and practical tone; plain-language explanations of what tools do and why. JWT help copy includes a warning that decoding a token does not prove it's genuine.

## Visual design & UX direction

- iOS-feel motion layer (v1.3+): springy press states, staggered tab-switch panel cascade, spring-bounce tabs with icon rotate-and-grow, hover lift on cards, iOS-banner toasts, bottom-sheet guide with blurred backdrop, sequential fade-up result rows, 3D logo tilt.
- Web Audio synthesized sounds (tick on tap, two-note success pop; no audio files, <0.5 KB gzipped); toggle in Settings, on by default, persisted. Web only — not yet ported to Android.
- Motion constraint user values: lightweight, GPU-friendly — transform/opacity only, never layout.
- Accessibility: animations disabled under "reduce motion".
- Dev Utils UI: tidy icon grid of tools, per-line results with copy buttons, "use as input" chaining, smart-detection chip for JWT/JSON-like pasted content, Ctrl/Cmd+Enter to run (web), per-tool input persistence, API-key length picker (16–64).
- Icons used in markup must be registered in the icon module or they silently don't render — all registered currently.
- Removed redundant blur effects that were hurting scroll performance.

## Decisions, constraints & rationale

- No backend database — intentional; all tools client-side, local-only processing.
- Privacy-by-design: BIN lookup sends only 6–8 digit prefix, redacts card-like numbers, strips sensitive fields; sorter and Dev Utils never upload pasted data; Android Dev Utils clears results on app close.
- Sound engine is Web Audio synthesis to avoid downloads/tracking and keep the bundle tiny.
- Refusal rationale (established, keep): declined adding fake cardholder names to the card generator — combined with Card Sorter number lists it would produce complete card records; user accepted.
- Unicode correctness: Base64 and JWT handling fixed for accented letters/emoji; watch for similar encoding issues in new tools.
- Android port followed existing shared-logic pattern; Android end-to-end tests updated from four to five tabs, but simulated-phone-browser tests could not be run locally — only build/lint verified.
- "Clear session history" intentionally clears only recent lookups, not Dev Utils state.
- Comprehensive docs/tests maintained (756 checks incl. Dev Utils tests), lint + builds clean; re-verified after each feature round.
- New features added as small CSS layers / JS hooks, no framework change.

## Open questions & assumptions

- Version mismatch: header badge "v1.3" vs package version 1.0.0 — unresolved.
- Sounds and iOS-style "glass look" remain web-only on Android — not yet requested/ported.
- Audio behavior under "reduce motion" assumed unaffected; not addressed.
- User is receptive to polish/enhancement passes; expect more UX requests. Android Dev Utils port not yet visually verified by user — awaiting feedback; web test suite run locally, Android e2e not.