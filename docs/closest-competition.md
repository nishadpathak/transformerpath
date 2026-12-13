# Closest-competition batch

Watch first: TransformerVendors; Transformers Magazine + Academy (one
competitor); Mercell. Also DirectIndustry, CWIEME Berlin, Enlit Europe.
Benchmarks: Achilles UVDB, TED, CIGRE A2, OMICRON/Megger/Weidmann
(no vendor endorsement).

## Built

- `lib/closest-competition.js` — watch priorities; plant-combination
  evidence tiers (demonstrated at plant only with sourced plant MVA+kV;
  separate group maxima stay unproven; planned/unsourced never count);
  European shortlist (alphabetical within tier, payment-blind, spec +
  shortlist carried into RFQ); listing vs capability evidence vs sourced
  utility approval labelling; product-first comparison entries; tender
  saved searches + bid workflow stages; TED-style notice/amendment/
  deadline/award chains; pre-show exhibitor hub (sourced links only).
- `build-closest-competition.js` → `europe-shortlist.html` +
  `data/closest-competition.json`.
- `tests/closest-competition.test.js` — 34 checks.

## Honest state (example spec 100 MVA at 132 kV)

396 European companies assessed: 0 demonstrated at plant, 3 within
stated maxima (Efacec, Hitachi Energy, Siemens Energy — combination
unproven), 393 insufficient evidence. Plant-level sourced MVA/kV is the
bottleneck; enrichment must add plant records with source + date, never
upgrade group maxima. Tender chains: 267, 0 with amendments on file,
36 with awards. CWIEME Berlin 2027 has no sourced exhibitor list yet —
none claimed.

## Follow-ups

- Sourced plant-level spec enrichment for European manufacturers.
- Wire saved searches/bid workflow into tenders UI + alerts sender.
- Exhibitor lists per edition from organiser sources only.
- Weekly competitor watch checks the three watch-first rivals first.
