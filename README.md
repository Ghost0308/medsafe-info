# MedSafe Info - Medication Safety Reference

MedSafe Info is a medication safety lookup and heuristic label-scanning tool backed by the U.S. FDA openFDA drug-label API. It surfaces boxed warnings, contraindications, warnings, interactions, and adverse reactions in plain sight without exposing raw upstream API errors.

> Always confirm medication questions with a pharmacist or clinician. Not medical advice.

## Features

- **Official FDA Drug-Label Search (`/api/drug?q=`)**: queries openFDA by brand or generic name, normalizes safety sections cleanly, and provides quick-example chips, section jump links, collapsible cards, and print support.
- **Heuristic Pairwise Interaction Scan (`/api/interaction?a=&b=`)**: fetches both drug labels, scans `drug_interactions`, `warnings`, and `contraindications` using word-boundary matching, and returns auditable text excerpts for every match.
- **Security-First Proxy**: sanitizes Lucene query terms server-side, returns clean `400`/`404`/`502` responses, and sets security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).

## Stack

- Nuxt 4 + Vue 3 + TypeScript
- Nitro server routes
- Vitest

## Local Setup

```bash
npm install
npm run dev -- --port 4313
```

## Checks

```bash
npm test
npm run build
```
