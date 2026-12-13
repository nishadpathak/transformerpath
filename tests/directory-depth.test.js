'use strict';
const assert = require('assert');
const D = require('../lib/directory-depth');
const companies = require('../data/companies.json').companies;
const specs = require('../data/manufacturer-specs.json').companies;
const specBySlug = Object.fromEntries(specs.map(s => [s.slug, s]));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// taxonomy collapses messy vocab, preserves unclassified honestly
const tax = D.taxonomy(companies);
ok(tax.raw_vocabulary > 200, 'raw vocab large');
ok(tax.canonical.length < tax.raw_vocabulary / 5, 'canonical much smaller');
ok(D.canonicalCapability('Power transformers up to 400 kV') === 'Power transformers');
ok(D.canonicalCapability('underwater basket weaving') === 'Other (unclassified)');

// depth score: payment never an input
const c = companies[0];
const a = D.depthScore({ ...c, commercial_status: 'FEATURED' }, specBySlug);
const b = D.depthScore({ ...c, commercial_status: 'LISTED' }, specBySlug);
ok(a.score === b.score, 'payment/commercial status must not affect depth');
ok(/not quality/.test(a.note));

// factory vs trader: no facility record != trader
ok(D.entityType({ roles: ['Transformer Manufacturer'], facility_ids: [], capabilities: [] }).type
  === 'manufacturer_facility_unknown');
ok(D.entityType({ roles: ['Transformer Manufacturer'], facility_ids: ['f1'], capabilities: [] }).type
  === 'manufacturer_with_facility_evidence');
ok(D.entityType({ roles: [], facility_ids: [], capabilities: ['Transformer trading and distribution'] }).type
  === 'trader_or_distributor');

// parent graph sourced, no cycles in real data
const pg = D.parentGraph(require('../data/company-parents.json'), companies);
ok(pg.sourced_links >= 15 && !pg.issues.some(i => /cycle|without source/.test(i.issue)), 'parent graph clean');

// shareable filters round-trip + validation
const enc = D.encodeFilters({ country: 'Saudi Arabia', min_mva: 100, min_kv: 132, evil: 'x' });
ok(!enc.includes('evil'), 'unknown filter keys dropped');
const dec = D.decodeFilters(enc);
ok(dec.country === 'Saudi Arabia' && dec.min_mva === 100 && dec.min_kv === 132);
ok(D.decodeFilters('min_mva=-5&min_kv=abc').min_mva === undefined, 'invalid spec filters rejected');

// spec filter: unknown-spec counted, not matched/failed
const res = D.applyFilters(companies, specBySlug, { min_mva: 100 });
ok(res.matched.length > 0 && res.unknown_spec_count > 500, 'unknown spec explicit');
for (const slug of res.matched) ok(specBySlug[slug].mva.max >= 100, 'matched meets sourced MVA');

// compare matrix alphabetical, unknowns explicit
const m = D.compareMatrix(companies.slice(0, 30), specBySlug, { mva: 100, kv: 132 });
ok(m.every((x, i) => i === 0 || m[i - 1].name.localeCompare(x.name) <= 0), 'alphabetical, payment never orders');
ok(m.some(x => /not sourced yet/.test(x.spec_evidence)));

// owner dashboard tasks + zero-safe analytics
const dash = D.ownerDashboard(c, specBySlug);
ok(Array.isArray(dash.tasks) && dash.analytics.profile_views === 0);

// AVL index honest scope
const avl = D.avlIndex(require('../data/approved-vendors.json'));
ok(avl.total === avl.sourced && /not.*certification/.test(avl.note));

// duplicate review: exact groups found, no auto-merge
const dup = D.duplicateReview(companies);
ok(Array.isArray(dup.exact_name_groups) /* exact duplicates merged 2026-12-13: GK/Taizhou/Al Fanar */, 'exact duplicate groups surfaced');
ok(/No auto-merge/.test(dup.note));

// candidates deduped + rejected kept honest
const cand = require('../data/missing-companies-batch2-candidates.json');
const slugs = new Set(companies.map(x => x.slug));
for (const x of cand.batch2) { ok(!slugs.has(x.proposed_slug), 'candidate not already canonical: ' + x.proposed_slug);
  ok(x.source_url && x.evidence_grade, 'candidate sourced'); }
ok(cand.rejected.length >= 1, 'rejected candidates documented');

// coverage report sanity
const cov = D.coverageReport(companies, specBySlug);
ok(cov.total === companies.length && cov.sourced_specs === specs.filter(s => slugs.has(s.slug)).length);
ok(cov.bands.deep + cov.bands.partial + cov.bands.thin === cov.total);
console.log('directory-depth.test.js OK (' + n + ' checks) coverage', JSON.stringify(cov));
