# Autonomous routines — lessons applied 2026-12-17

Source lesson (paraphrased, no copying): a directory plus newsletter can
compound when routines do health checks, pre-send review, daily
analytics-led improvement, and periodic win-back — and when better
models make the product better, not obsolete.

## Already running on TransformerPath
- Twice-daily Intel (morning/evening), daily ops, email audit, Stripe ops,
  social preparation. Do not duplicate these.

## Gaps this adds
1. **Pre-send review gate** — before any newsletter/social send: check
   every number/date against its source, remove spam/slop, confirm
   anonymisation (no buyer/company identity in RFQ copy), confirm links
   resolve live. No send if a claim is unverified.
2. **Win-back (gated)** — only after a real sending system, consent and
   SPF/DMARC are live. Draft only until then; never invent subscribers.
3. **Reverse-prompting, weekly** — ask, in order: What is the best next
   improvement for visitors -> claims -> sales? Which page would a better
   model make more useful (AEO/llms, calculators, evidence)? Which small
   bet stacks on an existing asset (Intel -> newsletter, directory ->
   claim, book -> Learning, RFQ -> Featured) instead of a new silo?
   Record the answer, implement the top item, measure next week.
4. **Competitor = validation** — a rival feature is a lead to verify
   independently, never copy text/data/design. Log in competitor watch.
5. **Painkiller gate before building** — every new bet goes through
   `lib/painkiller-gate.js` (`evaluateBet`): what should we actually
   sell (money/time/status payoff, pain worsening), does the TP edge
   overlap it, and will anyone pay (cheapest honest test, one real
   payment within 7 days, first 10 by hand)? Vitamin or
   ad-spend-dependent = park; no demand evidence = test-first; build
   only with demand evidence, edge overlap, a real payment path and
   the red-team pushback done ("why does this fail, where are we
   kidding ourselves?"). No deceptive simulated checkout; real
   checkout or a labelled waitlist only. Current verdicts:
   `docs/offer-painkiller-audit-2026-12-17.md`.
6. **Free sample before pitching** — Featured/Verified outreach goes
   through `lib/free-sample-outreach.js` (`evaluateProspect`): inbound
   listing requests and already-spending prospects (exhibitors, tender
   bidders/awardees, paid directory/magazine presence) get a free
   profile sample first — sourced facts with source + date, plant vs
   group maximums separated, missing items "To confirm", claim link,
   opt-out. No invented traffic/leads/testimonials, no ranking promise,
   email only, no ad spend. Cold samples stay gated until SPF/DMARC
   publish and the claim-pilot cap is explicitly approved. Plan and
   first-10-by-hand test: `docs/free-sample-sales-2026-12-17.md`.
7. **Small-bets scorecard** — track each asset separately (Intel,
   directory claims, book/Learning, RFQ, tenders, events) by visitors,
   claims and revenue; kill or park the lowest after 4 weeks of real data.
   LanguagePath stays parked until directed otherwise.

## Guardrails
Vendor-neutral, no personal name/phone, no fake data/counts/testimonials,
free tools only, payment buys visibility/verification labour never ranking.
