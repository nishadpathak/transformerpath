'use strict';
const assert = require('assert');
const bd = require('../lib/best-directories');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const specs = { companies: [
  { slug: 'a', name: 'A', country: 'Germany',
    mva: { max: 100, basis: 'unit_rating', scope: 'group', source_url: 'https://a.example', quote: 'up to 100 MVA', verified: '2026-12-11' },
    max_voltage_kv: { value: 132, scope: 'group', source_url: 'https://a.example', quote: '132 kV', verified: '2026-12-11' },
    plants: [{ label: 'Plant 1', city: 'X', country: 'Germany', status: 'operating', source_url: 'https://a.example' },
             { label: 'Plant 2', status: 'planned', source_url: 'https://a.example' },
             { label: 'Plant 3' }],
    datasheets: [{ title: 'Power transformers', url: 'https://a.example/ds.pdf' }] },
  { slug: 'b', name: 'B', country: 'Germany', mva: null, max_voltage_kv: null, plants: [] },
  { slug: 'c', name: 'C', country: 'France',
    mva: { max: 50, basis: 'unknown', scope: 'group', source_url: 'https://c.example', quote: '50 MVA', verified: '2026-12-11' } }
]};
const companies = [
  { slug: 'a', name: 'A', roles: ['Power Transformer Manufacturer'], facility_ids: ['f1'],
    headquarters: { country: 'Germany', city: 'X' }, website: 'https://a.example',
    capabilities: ['Power transformers'], sources: { capability_source: 'https://a.example' },
    commercial_status: 'LISTED' },
  { slug: 'b', name: 'B', roles: ['Power Transformer Manufacturer'], facility_ids: [],
    headquarters: { country: 'Germany', city: '—' }, website: '', capabilities: [], sources: {} },
  { slug: 'd', name: 'D Trading', roles: [], facility_ids: [],
    headquarters: { country: 'UAE', city: 'Dubai' }, website: '', capabilities: ['Transformer trading and distribution'], sources: {} }
];
const specBySlug = Object.fromEntries(specs.companies.map(c => [c.slug, c]));

/* 1 spec density */
const dens = bd.specDensityReport(specs, '2026-12-11');
ok(dens.with_both_maxima === 1 && dens.tracked === 3, 'density both');
ok(dens.plants.operating === 1 && dens.plants.planned === 1 && dens.plants.status_unknown === 1, 'plant status separated');
ok(dens.enrichment_queue[0].slug === 'c', 'one-field-missing Tier-1 queued first');
ok(bd.validateSpecRecord(specs.companies[0]).ok, 'valid record passes');
ok(!bd.validateSpecRecord({ slug: 'x', mva: { max: 10 } }).ok, 'unsourced figure rejected');
ok(!bd.validateSpecRecord({ plants: [{ label: 'P', status: 'operating' }] }).ok, 'status without source rejected');

/* 2 parametric */
const index = bd.parametricIndex(companies, specBySlug);
ok(index.find(r => r.slug === 'a').datasheets.length === 1, 'sourced datasheet linked');
ok(index.find(r => r.slug === 'b').datasheets.length === 0, 'no invented datasheet');
const facets = bd.facetCounts(index);
ok(facets.spec_coverage.with_mva === 1 && facets.spec_coverage.total === 3, 'facet spec coverage honest');
const search = bd.parametricSearch(index, { country: 'Germany', min_mva: 80, min_kv: 100 });
ok(search.matched.join() === 'a' && search.unknown_spec_count === 1, 'range search + unknown counted not failed');
ok(bd.parametricSearch(index, { has_datasheet: true }).matched.join() === 'a', 'datasheet facet');

/* 3 verified artefact */
const va = bd.verifiedArtefact(companies[0], specBySlug.a, {});
ok(!va.artefact_issuable && va.missing.includes('legal_identity'), 'no artefact until evidenced');
const full = Object.fromEntries(bd.VERIFIED_CHECKLIST.map(([k]) =>
  [k, { source_url: 'https://a.example', checked: '2026-12-11' }]));
const va2 = bd.verifiedArtefact(companies[0], specBySlug.a, full);
ok(va2.artefact_issuable && /not certification/.test(va2.artefact.not_certification), 'artefact with not-certification wording');

/* 4 structured data */
const sp = bd.structuredProfile(companies[1], null);
ok(sp.json_ld.name === 'B' && !('url' in sp.json_ld), 'only fields on file emitted');
ok(sp.structured_fields_missing.includes('website'), 'missing structured fields named');

/* 5 transaction signals earned only */
ok(bd.transactionSignals({ rfqs: [], reviews: [] }).response === null, 'no fake response signal');
ok(bd.transactionSignals({ reviews: [{ rating: 5 }] }).rating === null, 'no fake rating');
const sig = bd.transactionSignals({
  rfqs: Array.from({ length: 5 }, (_, i) => ({ sent_at: '2026-12-01T00:00:00Z',
    responded_at: i < 4 ? '2026-12-01T12:00:00Z' : null })),
  reviews: [{ rating: 5 }, { rating: 4 }, { rating: 5 }] });
ok(sig.response.response_rate === 0.8 && sig.response.median_response_hours === 12, 'earned response signal');
ok(sig.rating.average === 4.7, 'earned rating');

/* 6 factory vs trader */
ok(bd.factoryVsTrader(companies[0]).type === 'manufacturer_with_facility_evidence', 'factory evidenced');
ok(bd.factoryVsTrader(companies[1]).type === 'manufacturer_facility_unknown', 'unknown not labelled trader');
ok(bd.factoryVsTrader(companies[2]).type === 'trader_or_distributor', 'trader only on evidence');

/* 7 AVL framing */
const avl = bd.avlFraming({ slug: 'a', source: 'Utility list', last_verified: '2025-01-01' }, '2026-12-11');
ok(/Approved elsewhere/.test(avl.label) && /own prequalification/.test(avl.disclaimer), 'approved-elsewhere + disclaimer');
ok(avl.freshness === 'stale_over_12_months_reverify', 'stale AVL flagged');
ok(bd.avlFraming({}, '2026-12-11').freshness === 'unverified_date_unknown', 'undated AVL flagged');

/* payment never an input: flipping commercial_status changes nothing */
const flipped = companies.map(c => ({ ...c, commercial_status: 'FEATURED_PAID' }));
assert.deepStrictEqual(bd.parametricIndex(flipped, specBySlug).map(r => r.slug),
  index.map(r => r.slug)); n++;
console.log('best-directories.test.js OK (' + n + ' checks)');
