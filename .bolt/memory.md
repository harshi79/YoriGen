# Project memory

## Product intent & audience

- "ORIGEN" — fully client-side developer toolkit (test card fixtures, BIN prefix lookup, Card Sorter, Dev Utils tab of nine misc tools). For developers; test-data only, not for real payments.
- Dev Utils: nine tools — UUID, secret-key generator, Base64, URL encoding, hash, JWT inspector, JSON (validate/format/minify), Unix time converter, case converter.
- Multi-platform: web, Android (Capacitor, feature parity with Dev Utils), and Windows (Electron) — Windows builds as installer and portable EXE with app icon.
- Offline/local-only; results cleared on app close on Android.
- Deployment: Vercel (static site, config committed), plus existing static server with health checks/caching and Docker/Railway/Render configs.
- CI: GitHub Actions builds APK on push, plus EXE workflow (installer + portable EXE artifacts); README documents build commands and CI table.

## Brand personality & voice

- Developer-focused, casual and practical tone; plain-language explanations. JWT help copy warns decoding does not prove a token is genuine.

## Visual design & UX direction

- iOS-feel motion layer (v1.3+): springy press states, staggered tab-switch panel cascade, spring-bounce tabs with icon rotate-and-grow, hover lift on cards, iOS-banner toasts, bottom-sheet guide with blurred backdrop, sequential fade-up result rows, 3D logo tilt.
- Web Audio synthesized sounds (tick on tap, two-note success pop; no audio files, <0.5 KB gzipped); toggle in Settings, on by default, persisted. Web only — not ported to Android/Windows.
- Motion constraint: lightweight, GPU-friendly — transform/opacity only, never layout. Animations disabled under "reduce motion".
- Dev Utils UI: icon grid of tools, per-line results with copy buttons, "use as input" chaining, smart-detection chip for JWT/JSON-like pasted content, Ctrl/Cmd+Enter to run (web), per-tool input persistence, API-key length picker (16–64).
- Icons in markup must be registered in the icon module or they silently don't render — all registered currently.
- Removed redundant blur effects that hurt scroll performance.

## Decisions, constraints & rationale

- No backend database — intentional; all tools client-side, local-only processing.
- Privacy-by-design: BIN lookup sends only 6–8 digit prefix, redacts card-like numbers, strips sensitive fields; sorter and Dev Utils never upload pasted data; Android clears results on app close.
- Sound engine is Web Audio synthesis to avoid downloads/tracking and keep the bundle tiny.
- Refusal rationale (established, keep): declined fake cardholder names in the card generator — combined with Card Sorter lists it would produce complete card records; user accepted.
- Unicode correctness: Base64 and JWT handling fixed for accented letters/emoji; watch for similar encoding issues in new tools.
- Android port followed shared-logic pattern; Android e2e updated from four to five tabs but simulated-phone tests couldn't run locally — only build/lint verified.
- Windows EXEs are unsigned; expected "unknown publisher" warning — signing requires a paid certificate (future option).
- "Clear session history" intentionally clears only recent lookups, not Dev Utils state.
- Comprehensive docs/tests maintained (763 checks), lint + builds clean; re-verified after each feature round.
- A sandbox reset previously wiped the Electron/Vercel work once; it was rebuilt and verified afterward — be aware resets can drop platform configs.
- New features added as small CSS layers / JS hooks, no framework change.

## Open questions & assumptions

- Version mismatch: header badge "v1.3" vs package version 1.0.0 — unresolved.
- Sounds and iOS-style "glass look" web-only on Android/Windows — not yet requested/ported.
- Audio behavior under "reduce motion" assumed unaffected; not addressed.
- User requested Vercel hosting guidance and README refresh; user has not yet confirmed successful Vercel deploy or downloaded EXE/APK artifacts — awaiting feedback.
- User is receptive to polish/enhancement passes; expect more UX requests.