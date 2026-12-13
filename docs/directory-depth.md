# Directory depth batch (2026-12-11)

Local branch `directories-depth-batch` on competitor-gaps tip; merges ride
twice-daily Intel. Vendor-neutral: payment/commercial status is never an
input to depth score, ordering, classification or filters.

## Coverage before/after (measured, `data/directory-depth-report.json`)
Before: no unified depth report; capability vocabulary 271 raw values;
duplicate queue stale (2026-09-11); AVL not indexed; factory/trader
undistinguished; spec×country filters not shareable/validated.
After (2,001 canonical companies): website 1,743 · country 1,851 ·
city 488 · capabilities 1,515 · capability source 54 · facilities 1,043 ·
sourced specs 144 · avg depth 51.1 (deep 38 / partial 1,263 / thin 700).
Entity types: manufacturer with facility evidence 1,043; manufacturer
facility unknown 473 (explicitly NOT labelled trader); labs 195;
material 126; service 108; logistics 48; unknown 8; trader/distributor 0
(no capability text met the evidence bar — honest zero).
Taxonomy: 271 raw → 20 canonical filter labels, original text preserved,
unclassified listed in report. Parent graph: 15 sourced links, 0 issues.
AVL index: 1 record on file, sourced — absence is not disapproval.
Duplicates: 3 exact-name groups + 55 shared-domain groups queued for
sourced merge review (no auto-merge; plants/subsidiaries stay separate).
Notable find: TARIL exists twice (full profile + thin duplicate, same
website) — merge review, not a missing company.

## Built
- `lib/directory-depth.js`: depthScore, taxonomy, entityType
  (factory-vs-trader evidence rules), parentGraph (source/cycle checks),
  compareMatrix (alphabetical, spec unknowns explicit), ownerDashboard
  (missing-field tasks, zero-safe analytics), encode/decode/applyFilters
  (shareable spec×country; sourced maxima only, unknown-spec counted),
  avlIndex, duplicateReview, coverageReport.
- `build-directory-depth.js` → `data/directory-depth-report.json`.
- `data/missing-companies-batch2-candidates.json`: Batch 2 verified
  candidates NKT A/S + LS Cable & System (SUPPORTED, deduped, not
  published); Batch 3 queue (PLP, TE Connectivity energy, KDN — source
  check needed); rejected Dawonsys (not a transformer maker) + TARIL
  (already present, duplicate).
- `tests/directory-depth.test.js` (37 checks) + claim-funnel regression pass.

## Flagged / next
- Spec enrichment is the bottleneck: 144/2,001 sourced specs, 54 capability
  sources, city 488/2,001. Enrichment batches must cite source+date per field.
- Wiring depth/dashboard/filters into profile + hub templates is the merge-queue step.
- Duplicate merges need sourced evidence per pair before any 301.
- Batch 2 candidates publish only via normal profile generation after
  official-site confirmation (secondary sources today).
