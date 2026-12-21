# AEO citable core + selective UGC policy (2026-12-17)

## Citable core rule
Every main hub (Intel, Tenders, Markets, Events, Pricing, Learn, RFQ,
Grids, Data) opens directly below its H1 with one 40–65 word,
self-contained answer: exact scope, key numbers/standards, descriptive
cluster links, and the boundary — informational reference, not a product
certification; unstated values stay To confirm. Implemented in
`lib/citable-core.js`, injected into source by
`scripts/inject-citable-core.js` and re-stamped into dist by
`build-seo-pass.js` so hub regeneration cannot drop it.

Counts are bound to `data/site-stats.json` (census 2026-12-15: 999
manufacturers / 92 countries, 267 tenders / 16 open, 74 awards
11 confirmed / 39 inferred / 24 unknown, 151 grids / 166 operators,
305 projects, 149 upcoming events) and prices to `lib/paid-listings.js`
(Tenders CSV $99, Learning $199 / 12 months, Engineering Pro $599).
Refund wording is conditional per Terms, never a blanket guarantee.
Supplied stale figures (272 tenders, 17 open, "16 Dec baseline") are
not used.

## Question headings, tables, provenance
Guides keep question-led H2/H3 with a direct answer in the first 1–2
sentences, compact comparison tables (IEC vs IEEE, cooling codes, test
scope, plan tiers) with caveats, and FAQPage JSON-LD mirroring visible
text. Confirmed vs inferred vs unknown scope, To-confirm placeholders,
source/check dates and historical-reference labelling (e.g. LME metals,
20 Aug 2026) are stated in copy and mirrored in schema; no invented
ratings, capacities, prices or certification claims.

## Selective UGC — rationale
Broad unmoderated UGC is not required for AEO and can hurt authority in
heavy electrical engineering. Answer engines and engineering buyers
prioritise sourced accuracy, standards alignment and accountability over
crowd volume; unverified MVA ratings, ambiguous tender scope or loose
DGA/test interpretations must never enter citable answers as verified
fact.

Structured contributions that do help, behind the gate in
`lib/ugc-moderation.js` (`evaluateUgcSubmission`):

| Type | Review | Public label |
|---|---|---|
| RFQ inquiry | Editorial review + anonymisation/redaction; buyer contact never public | User-supplied inquiry summary — reviewed and redacted; ratings are buyer-stated, not verified |
| Correction / directory submission | Cited source required; checked before any record changes; never auto-published | Corrected record — checked against a cited source |
| Article / case study / application note | Editorial review; unverified claims never presented as verified | Editorial / Contributed / Sponsored — acceptance is not endorsement |
| Workspace revision | None — private workflow data | Private to browser/account; never public or indexed |

Payment or Verified status never influences a moderation outcome,
ranking or evidence. Unknown submission types and missing fields are
named and parked, never guessed.
