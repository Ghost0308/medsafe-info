# MedSafe Info Changelog

## 2026-12-14

- The Content-Security-Policy hashes only the inline scripts and styles Nuxt writes itself. It used to hash every inline script in the finished page, so if a script tag ever got into the rendered label text it would have been allowed to run. Vue escapes that text, so this is a second line of defence rather than a hole that was open.
- Closing tags written as `</script >` or with odd capitals are matched too (CodeQL's bad HTML filtering check).

## 2026-12-13

- New look, built around the thing it reads: a white label on an amber pharmacy bottle. Sections follow the FDA Drug Facts panel with heavy black rules, the boxed warning is drawn as an actual black box, and colour only says how serious a section is (red for serious, yellow for caution).
- Label text is readable now. The repeated section heading at the start of each section is gone, numbered sub-sections ("5.1", "5.2") and Drug Facts alerts ("Allergy alert", "Stomach bleeding warning") start their own paragraphs, very long paragraphs are split between sentences, and cross-references like "[see Warnings and Precautions (5.1)]" are shown quieter.
- Each section has a plain-language line under its title ("When this medicine shouldn't be used at all") and some get friendlier names: Side effects, What it's for, How to take it.
- Closed sections show the start of their text and a "Read the whole section (N words)" button instead of just a title. Long sections start closed even if they're important, so warfarin's 1,500-word interactions section doesn't bury everything below it.
- Find in this label: type a word like "alcohol" or "grapefruit" and every match is highlighted, sections with matches open, and the section list shows how many each has.
- The interaction check has its own page, and a label page can check its medicine against another one directly. Results lead with a one-line answer, highlight the matched words in each excerpt, and link to both labels.
- Searches and checks live in the address (`/?q=warfarin`, `/check?a=warfarin&b=ibuprofen`), so the back button works and a result can be bookmarked. The server renders them, so they show up without waiting for the page's scripts.
- Section titles, the drug name and the route are in plain words ("Prescription medicine. Taken by mouth.") and names in capitals are title-cased.
- Proper form labels, a skip link, visible keyboard focus, reduced motion respected, and a layout that works on a phone, where the section list becomes a row you swipe.
- The Public Sans font is bundled with the app, so pages still only load from the MedSafe server.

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
