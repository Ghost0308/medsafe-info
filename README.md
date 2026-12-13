# MedSafe Info

MedSafe Info looks up a medicine's official FDA label through openFDA and shows the parts that matter for safety first: the boxed warning, contraindications, warnings, drug interactions and adverse reactions. It can also scan two labels for mentions of each other.

It's a reference, not medical advice. Always check medication questions with a pharmacist or a doctor.

## What it does

- Search by brand or generic name. A search usually matches dozens of labels (repackagers, combination products, OTC versions), so it picks the closest one: an exact name match first, then a single ingredient, then a prescription label, then the newest. Over-the-counter labels show their Drug Facts sections ("Do not use", "Ask a doctor before use" and so on).
- Each result shows the label date and links to the full label on DailyMed.
- The label text is cleaned up to be readable: sub-sections and Drug Facts alerts get their own paragraphs, cross-references are shown quieter, and each section has a plain-language line saying what it's for. "Find in this label" highlights a word (alcohol, grapefruit, driving) everywhere it appears.
- The interaction check (on its own page, or from any label) reads both labels' interaction, warning and contraindication text. It reports when a label names the other drug, and also when it only names the other drug's class, like "NSAIDs" or "coumarin anticoagulants", since labels often warn about whole classes. Every finding comes with the excerpt it's based on.

The interaction check is a text scan. It can't tell how serious an interaction is, and finding nothing doesn't mean a combination is safe.

## Running it locally

You need Node 22.12 or newer.

```bash
npm install
npm run dev -- --port 4313
```

## Running it for real

```bash
npm ci
npm run build
HOST=127.0.0.1 PORT=3000 node .output/server/index.mjs
```

Without an API key, openFDA allows 1,000 requests a day per IP. If more than a few people will use it, get a free key from https://open.fda.gov/apis/authentication/ and set `NUXT_OPENFDA_API_KEY`. It stays on the server. Lookups are cached in memory for an hour, so repeat searches don't count against the limit.

## Checks

```bash
npx nuxt prepare
npm run typecheck
npm run test:coverage   # fails below the thresholds in vitest.config.ts
npm run build
```

CI runs those on Node 22 and 24, then starts the built server and checks its security headers and input validation. It also runs `npm audit`, `npm audit signatures`, zizmor on the workflows and gitleaks, plus CodeQL and OpenSSF Scorecard once the repo is public.

`package.json` overrides `tar` and `minimatch` inside Nuxt's build tooling (`@vercel/nft` and `archiver`), because the versions they pin have open advisories. Neither is part of the built server.

## License

MIT. Label text comes from openFDA, which is public domain.
