# Project memory

## Product intent & audience

- "ORIGEN" — fully client-side developer toolkit for generating test card fixtures, looking up BIN prefix metadata, and cleaning up card-number text (Card Sorter). Intended for developers; test-data only, not for real payments.
- Also ships an Android build via Capacitor.
- Includes a small production static server (health checks, caching headers, path-traversal protection) and deploy configs for Docker, Railway, and Render; CI configured.

## Brand personality & voice

- Developer-focused, casual and practical tone.

## Visual design & UX direction

- iOS-feel motion layer (v1.3+): springy press states, staggered panel cascade on tab switch, spring-bounce tabs with icon rotate-and-grow, hover lift on cards, iOS-banner-style toasts, bottom-sheet guide dialog with blurred backdrop, sequential fade-up result rows, 3D tilt on logo hover.
- Sound layer (Web Audio API, no audio files): quiet "tick" on taps, gentle two-note pop on successful generation; sounds synthesized on the fly (<0.5 KB gzipped added). Sound settings toggle (On by default, persisted). Browser autoplay policy means sounds work naturally from first tap.
- Sound effects exist only in the web app; Android app not covered yet.
- Motion constraint the user values: lightweight, GPU-friendly — only transform/opacity animations, never layout.
- Accessibility: animations disabled under the device "reduce motion" setting. (Audio-under-reduced-motion not yet addressed — assumption: unaffected.)
- Header shows a version badge (currently "v1.3").
- Generator: browser-only, inline validation errors, prominent "test data only" labeling.
- Lookup: displays only redacted/sanitized responses.
- Sorter: local-only processing, preserves unrecognized pasted lines.

## Decisions, constraints & rationale

- No backend database — intentional; all tools run client-side.
- Privacy-by-design: BIN lookup sends only 6–8 digit prefix, redacts card-like numbers in responses, strips sensitive fields before display; sorter never uploads pasted data.
- Sound engine chosen as Web Audio synthesis over audio files to avoid downloads/tracking and keep bundle tiny — consistent with the lightweight-motion constraint.
- Sounds wired via a sound module plus a global tap listener in main.ts; Settings toggle placed above the lookup-history setting.
- Comprehensive docs and test suites maintained (724 unit tests, 10 server tests; lint + build clean) — re-verified after both the animation and sound layers.
- Motion/audio features added as small CSS layers and JS hooks rather than a framework change.

## Open questions & assumptions

- Version mismatch: header badge "v1.3" vs package version 1.0.0 — unresolved; user may want them aligned.
- Whether to bring sound effects to the Android app — user not yet asked/answered.
- User is receptive to polish/refinement passes (requested richer animations, then sounds); expect more UX enhancement requests.