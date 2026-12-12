# MedSafe Info Backlog

## Shipped

- Server proxy `/api/drug` normalizing openFDA drug-label safety sections.
- Heuristic pairwise scanner `/api/interaction` with word-boundary matching and auditable evidence snippets.
- Collapsible section jump bar, quick examples, recent searches, and print view.
- Unit tests (`tests/openfda.test.ts`), security headers, and project documentation.

## Next

1. Autocomplete suggestions via openFDA `count=openfda.generic_name.exact`.
2. Direct link to DailyMed / FDA full SPL label by `applicationNumber` or `set_id`.
3. Compare multiple medications side-by-side for shared adverse reactions.
