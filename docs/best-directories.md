# Best-directories gaps — fix batch (2026-12-11)

Most important directories first. Library: `lib/best-directories.js`,
report: `data/best-directories-report.json` (regenerate with
`node build-best-directories.js`), tests: `tests/best-directories.test.js`.
Vendor-neutral throughout: payment/commercial status is never an input to
any score, ordering, label or signal. Nothing faked; unknowns stay unknown.

## 1. Spec density (TransformerVendors benchmark)
- Tracked spec records: 150; both sourced MVA+kV maxima: 25 (was 16 before this batch); MVA 26, kV 26.
- Every figure requires value + quote + source_url + verified date + scope
  (plant vs group/product line) + MVA basis — enforced by
  `validateSpecRecord`.
- Plants: operating/planned only where an official source states it
  (7 operating sourced this batch, 0 planned, 12 status-unknown — flagged, not upgraded).
- Enrichment queue (125) prioritised Tier-1 countries, one-field-missing
  first. Separate maxima ≠ same-plant combination evidence.
- 6 spec slugs are not in canonical companies (ge-vernova, sgb-smit-group,
  hico-technology, weg, emerald-transformer,
  al-hassanain-transformers-and-switchgear-wll) — canonical slug mapping
  review needed; not silently merged.

## 2. Parametric search (GlobalSpec/Thomasnet)
- `parametricIndex` over all 2,001 companies: country/capability/
  entity-type/role facets + sourced MVA/kV ranges + datasheet links only
  where an official URL is on file (2 companies after this batch).
- Spec-range search counts unknown-spec companies separately; they are
  neither matched nor failed. Alphabetical; payment never orders.

## 3. Verified artefact (Alibaba Verified)
- 7-item evidence checklist (identity, website, facility, capability
  source, sourced specs, contact route, claim ownership). Artefact
  issuable only when every item is evidenced; wording states it is an
  evidence report, not certification/type-test/utility prequalification.

## 4. Structured company data (Kompass/ENF)
- schema.org Organization JSON-LD emitted only from fields on file;
  missing structured fields named per company. No invented founding
  dates, headcounts or ratings.

## 5. Transaction signals (Alibaba/IndiaMART)
- Earned only: response rate/median hours after ≥5 real RFQs, rating
  after ≥3 verified reviews. Below threshold the signal is null with a
  stated reason — never a fake number. Signals cannot be bought.

## 6. Factory vs trader (Made-in-China)
- 1,043 manufacturer-with-facility-evidence; 473 manufacturer,
  facility unknown (explicitly not labelled trader); 0 trader/distributor
  on current evidence. Each label carries basis, evidence list and what
  sourced evidence would change it.

## 7. AVL framing (Inspection-for-Industry)
- "Approved elsewhere" label + own-prequalification disclaimer wired into
  `approved-vendors.html`; listing ≠ capability evidence ≠ utility
  approval. AVL records: 1 on file; staleness >12 months flagged for
  re-verification, undated flagged unknown.

Enriched this batch from official pages (2026-12-11): Mitsubishi Electric
(3,000 MVA bank / 1,050 kV, Ako Works named plant), Toshiba (1,500/1,200),
SGB-SMIT (1,200/765 + Regensburg/Sibiu plants + datasheet), CG Power
(1,500/765), Elsewedy (750/500), WEG (500/550), Specialtrasfo (200/145),
Hammond (60/145 + datasheet), TMC (30/52), Schneider MVA-only (100; kV
figure was insulation level, not rated voltage — left unknown). Rejected:
BHEL tender-dispatch unit (not a capability maximum), HICO identity
unconfirmed, Royal Smit shared-line figure (group record covers it),
China XD (no official figure found).

## Follow-ups (merge batch / enrichment)
- Spec enrichment batches from the queue (official pages only).
- Datasheet URL capture during enrichment; plant status sourcing.
- Canonical slug mapping for the 6 orphan spec records.
- Wire parametric index into manufacturers hub UI; verified checklist
  into profile/claim templates.
