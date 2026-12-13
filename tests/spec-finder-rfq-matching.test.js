#!/usr/bin/env node
/* Spec finder / RFQ matching honesty: unknown specs never matched,
 * group/annual-capacity MVA never satisfies a unit rating, unparseable
 * or unknown-category requests match nobody, payment-blind order,
 * evidence labels describe the figure, calculator/TCO links present. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const engine = require(path.join(root, 'rfq-engine.js'));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function co(over) {
  return Object.assign({
    name: 'Maker', slug: 'maker', country: 'India', region: 'Asia',
    products: ['PT'], reported_mva: '160 MVA', reported_voltage: '220 kV',
    factories: [{ city: 'Pune', country: 'India' }],
    research_status: 'ACTIVE_CONFIRMED', research_completeness: 5,
    company_reported: false, last_verified: '2026-12-01',
    sources: { capability_source: 'Maker brochure', capability_note: 'Pune plant range' },
    featured: false, verified: false, commercial_status: 'LISTED', listing_tier: 'listed'
  }, over || {});
}
const req = { category: 'Power Transformer', rating: '100 MVA', voltage: '132 / 33 kV', destination: '' };
const names = (r) => r.matches.map((m) => m.name);

// Parsing: ranges, kVA, winding order, commas, volts.
assert.equal(engine._ratingMva('30–350 MVA'), 350);
assert.equal(engine._ratingMva('1,000 kVA'), 1);
assert.equal(engine._ratingMva('large'), 0);
assert.equal(engine._voltageKv('33 / 132 kV'), 132);
assert.equal(engine._voltageKv('11000 V'), 11);

// A sourced figure covering the spec matches, with labels + combination note.
let r = engine._explainWith(req, [co()], []);
assert.deepEqual(names(r), ['Maker']);
assert.equal(r.matches[0].evidence_label, 'sourced figure');
assert.match(r.matches[0].reasons.join(' '), /do not prove the same plant/);
assert.equal(r.matches[0].featured, undefined);

// Unknown MVA or kV never matches a spec request.
r = engine._explainWith(req, [co({ reported_mva: null }), co({ name: 'NoKv', slug: 'nokv', reported_voltage: null })], []);
assert.equal(r.matches.length, 0);
assert.equal(r.excluded_unknown_spec, 2);

// Group/annual and capacity-scale MVA never satisfy a unit rating.
r = engine._explainWith(req, [
  co({ name: 'Group', slug: 'g', reported_mva: '450,000 MVA', reported_voltage: '800 kV',
       sources: { capability_source: 'Annual report', capability_note: 'Global network annual capacity' } }),
  co({ name: 'Capacity', slug: 'c', reported_mva: '75,000 MVA', reported_voltage: '765 kV',
       sources: { capability_source: 'Dossier', capability_note: 'Manufacturing capacity documented' } })
], []);
assert.equal(r.matches.length, 0);
assert.equal(r.excluded_capacity_figure, 2);

// Below-spec and substring-product makers are excluded.
r = engine._explainWith(req, [
  co({ name: 'Small', slug: 's', reported_mva: '50 MVA' }),
  co({ name: 'Substring', slug: 'sub', products: ['PTX'] }),
  co({ name: 'Empty', slug: 'e', products: [''] }),
  co({ name: 'NotMaker', slug: 'n', research_status: 'NOT_TRANSFORMER_MANUFACTURER' })
], []);
assert.equal(r.matches.length, 0);

// Unknown category / unparseable spec match nobody (never silently ignored).
assert.ok(engine._explainWith({ category: '', rating: '100 MVA' }, [co()], []).error);
assert.ok(engine._explainWith({ category: 'Widgets' }, [co()], []).error);
assert.ok(engine._explainWith({ category: 'Power Transformer', rating: 'large' }, [co()], []).error);
assert.equal(engine._explainWith({ category: 'Power Transformer', rating: 'large' }, [co()], []).matches.length, 0);

// Destination: exact place only — Niger is not Nigeria, city+country works.
r = engine._explainWith({ ...req, destination: 'Niger' },
  [co({ country: 'Nigeria', factories: [{ city: 'Lagos', country: 'Nigeria' }] })], []);
assert.equal(r.matches.length, 0);
r = engine._explainWith({ ...req, destination: 'Pune, India' }, [co()], []);
assert.deepEqual(names(r), ['Maker']);
assert.match(r.matches[0].reasons.join(' '), /delivery capability not confirmed/);
assert.doesNotMatch(r.matches[0].reasons.join(' '), /Manufactures\/serves/);

// Payment-blind: flipping commercial fields changes neither set nor order.
const pool = [
  co({ name: 'Alpha', slug: 'a', research_completeness: 5 }),
  co({ name: 'Beta', slug: 'b', research_completeness: 5 }),
  co({ name: 'Gamma', slug: 'g2', research_completeness: 9 })
];
const before = names(engine._explainWith(req, pool, []));
const paid = pool.map((c, i) => ({ ...c, featured: i === 0, verified: i === 0,
  commercial_status: i === 0 ? 'FEATURED' : 'LISTED', listing_tier: i === 0 ? 'featured' : 'listed', paid: i === 0 }));
assert.deepEqual(names(engine._explainWith(req, paid, [])), before);
assert.deepEqual(before, ['Gamma', 'Alpha', 'Beta']); // completeness, then name

// Accessories: no spec figure -> never match a spec request; category-only
// match is labelled unknown, with no invented completeness/region/evidence.
const acc = [{ name: 'Bushing Co', slug: 'bushing-co', country: 'India',
  categories: ['Bushings (HV, LV)'], verification_status: 'Unclaimed', evidence_source: '' }];
r = engine._explainWith({ category: 'Bushings', rating: '', voltage: '245 kV' }, [], acc);
assert.equal(r.matches.length, 0);
r = engine._explainWith({ category: 'Bushings', rating: '', voltage: '' }, [], acc);
assert.equal(r.matches.length, 1);
assert.equal(r.matches[0].evidence_label, 'unknown');
assert.equal(r.matches[0].research_completeness, 0);
assert.equal(r.matches[0].region, '');
assert.match(r.matches[0].reasons.join(' '), /Rating\/voltage unknown/);

// Category-only OEM match says capability is unknown/not checked.
r = engine._explainWith({ category: 'Power Transformer' }, [co({ reported_mva: null, reported_voltage: null })], []);
assert.equal(r.matches.length, 1);
assert.equal(r.matches[0].evidence_label, 'unknown');
assert.match(r.matches[0].reasons.join(' '), /unknown, not checked/);

// Real census: every spec match truly covers the spec with a usable figure.
const intel = JSON.parse(read('data/manufacturer-intel.json'));
const accs = JSON.parse(read('data/accessories.json'));
r = engine._explainWith(req, intel.companies, accs.suppliers);
assert.ok(r.matches.length > 0, 'real spec matches exist');
for (const m of r.matches) {
  assert.ok(engine._ratingMva(m.reported_mva) >= 100 && engine._ratingMva(m.reported_mva) <= 2000, m.name);
  assert.ok(engine._voltageKv(m.reported_voltage) >= 132, m.name);
  assert.ok(m.evidence_label && m.spec_scope_label, m.name);
}
assert.ok(r.excluded_unknown_spec > 100, 'unknown-spec makers excluded at scale');
assert.ok(r.excluded_capacity_figure > 0, 'capacity figures excluded at scale');

// Entry points + calculator/TCO links, no invented price.
const compare = read('compare.html');
assert.match(compare, /id="specFinder"/);
assert.match(compare, /unknown specs are never matched/i);
assert.match(compare, /calculator\.html#tco/);
assert.match(compare, /rfq-engine\.js/);
assert.match(read('calculator.html'), /id="tco"/);
const rfq = read('rfq.html');
assert.match(rfq, /unknown specs are never matched/);
assert.match(rfq, /calculator\.html#tco/);
assert.match(rfq, /evidence_label/);

console.log('spec finder / RFQ matching: PASS (' + r.matches.length + ' real matches for 100 MVA / 132 kV)');
