# MedSafe Info Changelog

## 2026-12-01

- Extracted shared openFDA helpers into `server/utils/openfda.ts` with Lucene query sanitization (`sanitizeDrugTerm`), word-boundary snippet extraction (`scanForMention`), and proper `404` vs `502` upstream error differentiation.
- Fixed UI interaction card to render warning/contraindication cross-mentions in addition to interaction-section matches, display auditable evidence snippets, and support form Enter submission.
- Added quick-example chips, session recent searches, section jump links, collapsible label sections, and print support.
- Added `routeRules` security headers in `nuxt.config.ts` and Vitest unit tests in `tests/openfda.test.ts`.
- Replaced starter README and added `CHANGELOG.md`, `docs/BACKLOG.md`, and `.env.example`.
