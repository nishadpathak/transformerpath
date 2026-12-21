'use strict';
const assert = require('assert');
const s = require('../lib/checkout-session');
const gate = require('../lib/checkout-gate');

for (const [product, amount, base] of [
  ['learning_christmas', '14900', 'learning'],
  ['featured_verified_christmas', '59900', 'featured_verified']
]) {
  const f = s.sessionFields({ product, email: 'b@example.com', slug: 'acme', automaticTax: true, billingAddressCollection: 'auto', now: '2026-12-21T20:00:00Z' });
  assert(f, product);
  assert.strictEqual(f.get('mode'), 'payment');
  assert.strictEqual(f.get('line_items[0][price_data][unit_amount]'), amount);
  assert.strictEqual(f.get('line_items[0][price_data][product_data][metadata][product]'), base);
  assert.strictEqual(f.get('metadata[product]'), base);
  assert.strictEqual(f.get('metadata[offer]'), 'christmas2026');
  assert.strictEqual(s.sessionFields({ product, email: 'b@example.com', slug: 'acme', now: '2027-01-01T00:00:00Z' }), null);
  assert(gate.knownProduct(product));
}
assert.strictEqual(gate.attributionField('featured_verified_christmas'), 'company_slug');
assert.strictEqual(gate.publicPlans().learning_christmas.amountCents, 14900);
assert.strictEqual(gate.publicPlans().featured_verified_christmas.amountCents, 59900);
console.log('christmas-specials ok');
