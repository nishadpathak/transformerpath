/* Monetization alignment: contextual CTAs, honest refund/brief copy, ad-free workflow pages. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const { ctaFor, stampCta, price } = require('../lib/monetization-cta');
const ads = require('../adsense-inject');

/* Prices come from config, not copy. */
assert.strictEqual(price('csv_tenders'), '$99');
assert.strictEqual(price('learning'), '$199');
assert.strictEqual(price('engineering_pro'), '$599');
assert.strictEqual(price('verified_manufacturer'), '$499');
assert.strictEqual(price('no_such_product'), '');

/* Persona placement. */
assert.ok(ctaFor('tenders.html').includes('data-tp-monetization="dataset"'));
assert.ok(ctaFor('tenders/category/open-transformer-tenders/index.html').includes('$99'));
assert.ok(ctaFor('markets/saudi-arabia/index.html').includes('dataset'));
assert.ok(ctaFor('awards.html').includes('dataset'));
assert.ok(ctaFor('guides/factory-acceptance-tests/index.html').includes('data-tp-monetization="engineer"'));
assert.ok(ctaFor('calculator.html').includes('$599'));
assert.ok(ctaFor('explorer.html').includes('$199'));
assert.ok(ctaFor('manufacturers/capability/765-kv/index.html').includes('data-tp-monetization="supplier"'));
assert.ok(ctaFor('events.html').includes('supplier'));
assert.ok(ctaFor('intel.html').includes('data-tp-monetization="intel"'));

/* Offer pages themselves stay clean. */
['pricing.html', 'data.html', 'subscribe.html', 'claim.html', 'verified.html', 'checkout/index.html']
  .forEach(function (rel) { assert.strictEqual(ctaFor(rel), '', rel); });

/* Honest copy: no blanket refund guarantee, no "daily email" claim,
 * Verified is not certification, payment never buys ranking. */
const all = ['tenders.html', 'guides/factory-acceptance-tests/index.html',
  'manufacturers.html', 'intel.html'].map(ctaFor).join('');
assert.ok(all.includes('conditions apply'));
assert.ok(!/14-day (money-back )?guarantee|full refund|no-questions/i.test(all));
assert.ok(all.includes('not yet sending'));
assert.ok(!/in your inbox (every|each) (day|morning)/i.test(all));
assert.ok(all.includes('not an IEC/IEEE product'));
assert.ok(all.includes('never buys ranking'));
assert.ok(all.includes('One-time checkout') || all.includes('one-time'));

/* Stamping is idempotent and sits above related links. */
const page = '<main><p>x</p><section data-tp-seo="related">r</section></main>';
const once = stampCta(page, 'tenders.html');
const twice = stampCta(once, 'tenders.html');
assert.strictEqual((twice.match(/data-tp-monetization/g) || []).length, 1);
assert.ok(twice.indexOf('data-tp-monetization') < twice.indexOf('data-tp-seo="related"'));

/* Ads: workflow/offer pages excluded; guides keep at most the one slot. */
['pricing.html', 'data.html', 'subscribe.html', 'tenders.html', 'manufacturers.html',
 'calculator.html', 'markets/saudi-arabia/index.html'].forEach(function (rel) {
  assert.strictEqual(ads.wantsAds(rel), false, rel);
});
assert.strictEqual(ads.slotConfigured(), false, 'slot still placeholder/collapsed — do not claim ad revenue');

/* Data page packaging clarity. */
const data = fs.readFileSync(path.join(root, 'data.html'), 'utf8');
assert.ok(data.includes('Which file do you need?'));
assert.ok(data.includes('not a live feed or a subscription'));
assert.ok(data.includes('One-time checkout, no auto-renewal'));
assert.ok(!data.includes('buy.stripe.com'), 'no raw payment links in page');

console.log('monetization-cta PASS');
