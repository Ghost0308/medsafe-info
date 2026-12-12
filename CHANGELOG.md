# MedSafe Info Changelog

## 2026-12-12

- Searches pick the closest label instead of whatever openFDA lists first. "lisinopril" used to return a lisinopril and hydrochlorothiazide combination label, and "ibuprofen" an OTC label with no interactions section.
- Prescription labels in the current format keep their warnings in `warnings_and_cautions`, which wasn't read, so warfarin had no "Warnings & precautions" section. Fixed.
- OTC labels show their Drug Facts sections, and every label shows its date and a DailyMed link.
- The interaction check also catches class-level warnings ("NSAIDs", "coumarin anticoagulants", "ACE inhibitors"), matches names without their salt ("warfarin" for "warfarin sodium"), and reports each finding with its excerpt.
- Label lookups are cached for an hour, an optional `NUXT_OPENFDA_API_KEY` raises the openFDA limit, and an openFDA rate limit shows a plain "busy" message.
- Pages get a Content-Security-Policy built from hashes of Nuxt's inline scripts, with no `unsafe-inline`, plus `Permissions-Policy` and `Cross-Origin-Opener-Policy`.
- Overrode `tar` and `minimatch` in Nuxt's build tooling to clear open advisories.
- Added type checking, coverage thresholds, CI, security scanning, Dependabot, SECURITY.md and an MIT license.

## 2026-12-01

- Extracted shared openFDA helpers into `server/utils/openfda.ts` with Lucene query sanitization (`sanitizeDrugTerm`), word-boundary snippet extraction (`scanForMention`), and proper `404` vs `502` upstream error differentiation.
- Fixed UI interaction card to render warning/contraindication cross-mentions in addition to interaction-section matches, display auditable evidence snippets, and support form Enter submission.
- Added quick-example chips, session recent searches, section jump links, collapsible label sections, and print support.
- Added `routeRules` security headers in `nuxt.config.ts` and Vitest unit tests in `tests/openfda.test.ts`.
- Replaced starter README and added `CHANGELOG.md`, `docs/BACKLOG.md`, and `.env.example`.
