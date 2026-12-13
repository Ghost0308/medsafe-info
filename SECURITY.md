# Security policy

## What MedSafe Info handles

The drug names people search for. They go to the server, which looks them up on openFDA and keeps the label in an in-memory cache for an hour. Nothing is written to disk, there are no accounts and no analytics, and the browser only ever talks to the MedSafe server. Recent searches are kept in the page's memory and are gone on reload.

Search terms can still be sensitive (they hint at someone's health), so the server doesn't log them, and pages send `Referrer-Policy: no-referrer` so a click through to DailyMed doesn't carry anything with it. Searches are in the page address (`/?q=warfarin`) so the back button and bookmarks work, which means they end up in the browser's history like any other search. Recent searches are never written to browser storage.

## Threat model

| Risk | What MedSafe Info does |
|---|---|
| Script injection through label text or search terms | Vue escapes everything it renders and nothing uses `v-html`. Highlighting and cross-reference styling split the text into pieces that are still rendered as text. Each page's Content-Security-Policy allows only the app's own scripts and a hash of each inline script Nuxt adds, with no `unsafe-inline`. The hashes are taken from the parts of the page Nuxt writes, never from the rendered label text, so an injected script tag wouldn't be on the list |
| Query injection into openFDA | Terms go inside a quoted phrase after quotes, backslashes and grouping characters are removed, and are capped at 100 characters |
| Leaking the openFDA API key | It's server-only runtime config. Upstream errors are replaced with a fixed message, because they contain the request URL and the key with it |
| Someone burning the shared openFDA quota | Lookups are cached (200 entries, one hour). An openFDA rate limit comes back as a 503 with a plain message |
| Unsafe links | DailyMed links are only built from a set id that matches the UUID format, and open with `noopener noreferrer` |
| Being framed or sniffed | `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and the API responses get `default-src 'none'` |
| A tampered dependency | The lockfile is committed, CI installs with `npm ci --ignore-scripts` and runs `npm audit` and `npm audit signatures`, and Dependabot waits 7 days before new releases |

A deliberate gap: there's no per-client rate limit, so a public deployment can still be made to call openFDA once per distinct drug name. Put it behind a proxy with rate limiting if that matters.

Out of scope: the accuracy of the FDA's label data, and medical judgement in general. The interaction check is a text scan and says so on every result.

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately through GitHub instead:

https://github.com/Ghost0308/medsafe-info/security/advisories/new

I'll reply within 7 days, and if the report checks out I'll aim to ship a fix within 90 days, usually much sooner, and credit you if you'd like that.
