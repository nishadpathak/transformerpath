# Offer painkiller audit — 2026-12-17 (internal)

Lesson applied (paraphrased from a one-person-business video): before
building, ask (1) what should we actually sell — a painkiller people
already pay to solve, paying for money, time or status, not a vitamin;
(2) where is the unfair advantage and does it overlap that pain;
(3) will anyone actually pay — cheapest honest test for one real
payment within 7 days, first 10 by hand; then red-team it: "Now push
back on me. Tell me why this fails. Where am I kidding myself?"
Gate logic: `lib/painkiller-gate.js` (`evaluateBet`), tested in
`tests/painkiller-gate.test.js`. This audit is internal; nothing here
is a public claim.

## What people already pay for around TransformerPath

Consultant/service menus and inbound email are the frustration list:

- Suppliers email catalogues and listing requests asking to be seen by
  buyers (inbound listing/portfolio requests are recurring; three
  named in the 2026-12-17 email audit trail alone). Pain: invisibility
  to buyers. Pays for: money, status.
- Buyers/RFQ senders email TransformerPath expecting a quote — they
  cannot easily find who can build it, by when, at what fair price.
  Pain: supplier discovery/verification. Pays for: money, time.
- Engineers pay for training/PDH elsewhere (affiliate programmes
  exist because demand exists); one buyer paid $199 for Learning and
  then asked for design depth and phone access. Pain: practical
  design competence. Pays for: time, status.
- Inspection/QA and tender-intelligence are paid services in this
  industry (affiliate/partner programmes exist); quote comparison is
  done in spreadsheets by hand. Pain: award risk, tender tracking.
  Pays for: money, time.

## Unfair advantage, and where it overlaps

Evidence-graded, vendor-neutral directory (999 manufacturers, 92
manufacturing countries, census 2026-12-15) + twice-daily Intel +
engineering/Learn (26-chapter book, calculators, 3D) in one place,
with payment buying visibility/verification labour only — never
ranking or evidence. Overlap is strongest where neutrality itself is
the product: supplier shortlisting, tender/award scope, quote
comparison, and practical design learning tied to real equipment.
It does not overlap generic breadth (more hubs/pages for their own
sake): that is the vitamin to park behind distribution.

## Gate verdicts on current offers (evidence as of 2026-12-17)

Baseline honesty: all-time Stripe gross $299 (one $199 Learning sale
2026-12-14 plus an earlier unattributed $100, not counted as demand
evidence below), 0 subscriptions, roughly 11 users/day. No offer
below has earned "build more breadth" yet; every verdict is
test-first — sell to the first 10 by hand, then build what payment
proves.

| Offer | Pays for | Demand evidence | Verdict | 7-day / first-10 test |
|---|---|---|---|---|
| Learning $199/12mo | time, status | 1 real payment; buyer asked for more design depth | test-first | Offer the finished book/calculators by hand to the next 10 engineer inbound/claim contacts; measure checkout starts, not compliments |
| Featured $299/yr + Verified $499 | money, status | 3+ inbound listing requests, 0 sales | test-first | Reply by hand to inbound portfolio senders with claim link + paid options (already the revenue-reply routine); cold claim pilot stays gated on SPF/DMARC + explicit cap |
| Tenders CSV $99 (267 tenders, 16 open, 74 awards) | money, time | none recorded | test-first | Contextual CTA is live in the pending stack; hand-offer the dated snapshot to tender/RFQ inbound askers; do not claim a live feed |
| Quote Equalizer Pro $29/mo waitlist | money, time | none; checkout fail-closed (no real Stripe product/link yet) | test-first | Labelled waitlist only; no payment test until a real product, entitlement and fulfilment test exist |
| Daily Brief founding list | time | founding list only; email edition not sending | test-first | Free list only until SPF/DMARC + Beehiiv sending domain/DKIM + test authentication pass; never sell an unsent newsletter |
| New breadth feature with no money/time/status payoff | — | — | park | Vitamin: parked behind visitors -> claims -> sales |

## Red team (why this fails, where we are kidding ourselves)

- Distribution, not product, is the constraint: ~11 users/day cannot
  validate five offers at once. Sequence tests; do not build in
  parallel and call it validation.
- One $199 sale is proof of one painkiller for one buyer, not
  product-market fit. The next 10 hand-sold conversations are the test.
- Suppliers asking for a free listing is not willingness to pay;
  Featured/Verified must be asked for, by hand, with the neutral
  boundary stated (payment never buys ranking/evidence).
- A waitlist with no checkout (Quote Equalizer) and a newsletter
  that is not sending (Daily Brief) cannot produce the one real
  payment; counting signups as demand would be kidding ourselves.
- No deceptive payment tests: no simulated checkout, no fake card
  capture, no invented subscribers, testimonials or counts. Real
  configured checkout or an explicitly labelled waitlist only.
- Free tools only: a test that needs ad spend is parked, not funded.

## Standing rule added

Every new bet goes through `evaluateBet` before build time is spent:
vitamin or ad-spend-dependent = park; no demand evidence =
test-first (7 days, first 10 by hand, honest payment path); build
only with painkiller payoff, edge overlap, demand evidence, real
payment path and red-team done. Record the verdict in the weekly
reverse-prompting routine (`docs/autonomous-routines.md`).
