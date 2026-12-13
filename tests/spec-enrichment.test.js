#!/usr/bin/env node
/* Tier-1 sourced-spec enrichment: gate, scope/basis, queue honesty. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { coverage, queue, validateEnrichment, SPEC_PAGE_MIN } = require('../lib/spec-enrichment');
const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manufacturer-specs.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sourced-spec-fields.json'), 'utf8'));
const by = {}; specs.companies.forEach(c => { by[c.slug] = c; });

assert.strictEqual(SPEC_PAGE_MIN, 5, 'gate must not be lowered');
assert.deepStrictEqual(validateEnrichment(specs, '2026-12-11'), []);
assert.strictEqual(specs.count, specs.companies.length);

/* Enriched 2026-12-11 from manufacturer pages/catalogues. */
const expected = {
  'ge-vernova': [1500, 765, 'group_product_line', 'product_line_range'],
  'vantran-industries': [10, 46, 'company_product_line', 'unit_rating'],
  'mitsubishi-electric-power-products-meppi': [3000, 765, 'subsidiary_product_line', 'bank_capacity'],
  'hd-hyundai-electric': [1500, 800, 'group_product_line', 'product_line_range'],
  'iljin-electric': [1000, 765, 'group_product_line', 'product_line_range'],
  'ls-electric': [800, 550, 'group_product_line', 'product_line_range'],
};
Object.entries(expected).forEach(([slug, [mva, kv, scope, basis]]) => {
  const c = by[slug]; assert.ok(c, slug);
  assert.strictEqual(c.mva.max, mva, slug + ' mva');
  assert.strictEqual(c.max_voltage_kv.value, kv, slug + ' kv');
  assert.strictEqual(c.mva.scope, scope); assert.strictEqual(c.max_voltage_kv.scope, scope);
  assert.strictEqual(c.mva.basis, basis);
  assert.strictEqual(c.mva.verified, '2026-12-11');
  assert.ok(/^https:\/\//.test(c.mva.source_url) && c.mva.quote.length > 5, slug + ' citation');
  assert.deepStrictEqual(c.plants, [], slug + ' plant unknown stays unknown');
});

const cov = coverage(specs.companies, extra.companies);
const usa = cov.find(c => c.slug === 'usa');
const korea = cov.find(c => c.slug === 'south-korea');
assert.strictEqual(usa.withBoth, 5, 'USA both-maxima count');
assert.strictEqual(usa.qualifies, true, 'USA clears gate on evidence');
assert.deepStrictEqual(usa.bothSlugs, ['ge-vernova', 'mitsubishi-electric-power-products-meppi', 'resolute-grid', 'vantran-industries', 'virginia-transformer-corp']);
assert.strictEqual(korea.withBoth, 4, 'South Korea close but below gate');
assert.strictEqual(korea.qualifies, false, 'gate not lowered for Korea');
assert.ok(!korea.bothSlugs.includes('hico-technology'), 'HICO duplicate/Memphis scope must not double-count Korea');
cov.filter(c => c.slug !== 'usa').forEach(c => assert.strictEqual(c.qualifies, false, c.label));

/* Queue file matches recomputation and proposes no values. */
const qdoc = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/spec-enrichment-queue.json'), 'utf8'));
assert.strictEqual(qdoc.gate, 5);
assert.deepStrictEqual(qdoc.queue, queue(specs.companies, extra.companies));
qdoc.queue.forEach(q => { assert.strictEqual(q.status, 'unknown_until_sourced'); assert.ok(!('value' in q)); });

/* Validator catches blurred scope / payment-driven evidence. */
const bad = JSON.parse(JSON.stringify(specs));
bad.companies.find(c => c.slug === 'ge-vernova').mva.scope = 'plant';
assert.ok(validateEnrichment(bad, '2026-12-11').length > 0);
const paid = JSON.parse(JSON.stringify(specs));
paid.companies.find(c => c.slug === 'ge-vernova').mva.paid = true;
assert.ok(validateEnrichment(paid, '2026-12-11').some(e => e.includes('payment')));

console.log('SPEC ENRICHMENT OK usa=' + usa.withBoth + ' korea=' + korea.withBoth + ' queued=' + qdoc.queue.length);
