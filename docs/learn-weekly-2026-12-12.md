# TP Learn weekly self-improvement — 2026-12-12 (weekend packet)

Method: public IEC/IEEE/CIGRE **topics** only (designations as read-further
pointers); all new content, worked numbers and self-check items are original.
No standards text reproduced. No PDH/CEU or faculty claims.

## Gap analysis finding (important)
`data/course-depth.json` was frozen at 2026-10-14 because
`build-course-depth.js` measured `masterclass.html`, which is gitignored and
absent on clones — so the old queue (Ch.16/11/20 at ~114–126 words) was stale.
The served chapters are far deeper. Fixed the audit to measure the committed
payload (`functions/lib/masterclass-chapters.js` + supplements) and regenerated:
23 paid chapters measured (free Ch.1–3 are in the public preview, not this
payload), 6 marker-based depth flags remain: Ch.11, 14, 15, 16, 17, 24.

## Deepened this week (thinnest measured chapters)
Original supplements in `functions/lib/masterclass-supplements.js`, appended at
serve time to entitled readers only (survives payload regeneration):
- **Ch.24 Fire/Environment** 476 → 1,054 words: ester fluids & retrofill
  (residual-oil worked check, moisture by relative saturation, compatibility),
  containment sizing worked volume (firewater dominates oil), RFQ lines, self-check.
  Covers the previously uncovered "ester fluids in depth" topic.
- **Ch.14 Inrush/Overfluxing** 513 → 975 words: GIC/DC bias in depth
  (half-cycle saturation, bias-vs-magnetising-current worked check, core-form
  susceptibility, system effects), RFQ/study lines, self-check.
  Covers the previously uncovered "GIC / DC bias" topic.
- **Ch.23 Impulse/Stress Control** 527 → 935 words: VFTO, arrester separation
  effect worked check (steepness × round-trip time), failure modes, RFQ lines,
  self-check.

Each supplement: concept, worked numbers (labelled illustrative), failure
modes, spec/RFQ lines, 3-question self-check, read-further designations
(IEC 60296/61099/62770, IEC 60076-3/-4/-8, CIGRE A2.63, A2.77, A2/D1.71–72,
A2/C4/D1.77 — designations last verified 2026-12-11, within the 180-day rule).

## Remaining queue (next weeks, thinnest first)
Ch.22 Tap-Changers (543w), Ch.17 Protection (553w), Ch.10 Losses (602w),
Ch.18 Procurement (691w), Ch.15 Special Types (698w), Ch.16 Installation/Life
(734w). Uncovered topics still open: harmonics/K-factor, online monitoring
architecture, digital twin, LCA/carbon, site sound, supplier qualification,
silver corrosion, renewables GSU failures.

## Animations/tools
Learn animations catalogue is not on `main` (it lives on an unmerged branch),
so no animation links were added this week rather than linking to pages that
do not exist on main. Calculator/tools pages exist; chapter tool links to be
wired when the animations branch merges.

## Verification
`node build-course-depth.js` regenerated; `tests/learn-weekly-supplements.test.js`
passes (substance, self-check/RFQ presence, no PDH/faculty claims, pass-through).
Merge in an Intel window per programme; this branch is `learn-weekly-2026-12-12`.
