'use strict';
const assert = require('assert');
const { assessSpec, rfqHref } = require('../lib/spec-evidence');
const { leadTimeFreshness, equalizeQuotes } = require('../lib/buyer-tools');
const specs = require('../data/manufacturer-specs.json').companies;
const grid = require('../lib/grid-lead-times');

const rec = specs.find(c => c.mva && c.max_voltage_kv);
const within = assessSpec(rec, { mva: 100, kv: 132 });
assert.ok(within.status.startsWith('within_'), within.status);
assert.ok(within.explanation.includes('no sourced evidence'), 'never upgrade maxima to combination');
assert.ok(within.stated.mva_citation.source_url && within.stated.mva_citation.verified);
assert.strictEqual(assessSpec(rec, { mva: 99999, kv: 132 }).status, 'exceeds_stated_mva_max');
assert.strictEqual(assessSpec({ slug: 'x' }, { mva: 100, kv: 132 }).status, 'insufficient_evidence');
assert.ok(rfqHref({ mva: 100, kv: 132, country: 'UAE' }, ['a', 'b']).includes('mva=100'));
assert.ok(rfqHref({ mva: 100, kv: 132 }, ['a']).includes('company=a'));

// Every published lead-time figure must be sourced+dated; staleness labelled.
grid.FIGURES.forEach(f => assert.ok(leadTimeFreshness(f, '2026-12-11').usable, JSON.stringify(f)));
assert.ok(leadTimeFreshness(grid.FIGURES[0], '2026-12-11').label.length);
assert.strictEqual(leadTimeFreshness({ text: 'x' }, '2026-12-11').usable, false);

const eq = equalizeQuotes([
  { supplier: 'A', currency: 'USD', price: 1000000, no_load_loss_kw: 10, load_loss_kw: 50 },
  { supplier: 'B', currency: 'USD', price: 900000 }
], { life_years: 25, discount_rate: 0.05, energy_price_per_kwh: 0.1, load_factor: 0.6 });
assert.ok(eq.ok && eq.rows[0].total_owning_cost > eq.rows[0].price);
assert.strictEqual(eq.rows[1].total_owning_cost, null);
assert.ok(eq.rows[1].caveat.includes('not comparable'));
assert.deepStrictEqual(eq.ranked_suppliers, ['A']);
assert.strictEqual(equalizeQuotes([], {}).ok, false);
console.log('spec-evidence-buyer-tools.test.js OK');
