# MedSafe Info Backlog

## Shipped

- Server proxy `/api/drug` normalizing openFDA drug-label safety sections.
- Heuristic pairwise scanner `/api/interaction` with word-boundary matching and auditable evidence snippets.
- Collapsible section jump bar, quick examples, recent searches, and print view.
- Unit tests (`tests/openfda.test.ts`), security headers, and project documentation.
- Closest-label ranking, class-level interaction matches, DailyMed links and label dates, cached lookups and a hashed CSP.
- Redesign with readable label text, plain-language section names, find in this label, a separate check page and searches in the address.

## Next

1. Autocomplete suggestions via openFDA `count=openfda.generic_name.exact`.
2. Compare multiple medications side-by-side for shared adverse reactions.
3. A per-client rate limit for public deployments.
