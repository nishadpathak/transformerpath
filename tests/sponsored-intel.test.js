#!/usr/bin/env node
/* Sponsored Intel slots stay hidden without a reviewed sponsor.
 * Media kit uses register counts and never invents audience metrics.
 * Checkout stays hidden until a real Stripe Payment Link is configured.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const stamp = require('../lib/partner-stamp');
const sponsored = require('../tp-sponsored');
const checkout = require('../media-kit-checkout');
const media = require('../build-media-kit');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const slots = JSON.parse(read('data/sponsored-slots.json'));
assert.deepStrictEqual(slots.slots, []);

assert.strictEqual(stamp.allowSponsored('intel.html'), true);
assert.strictEqual(stamp.allowSponsored('subscribe.html'), true);
assert.strictEqual(sponsored.allowedPath('/intel.html'), true);
assert.strictEqual(sponsored.allowedPath('/subscribe.html'), true);

const intel = read('intel.html');
const subscribe = read('subscribe.html');
assert.ok(intel.indexOf('data-tp-sponsored-slot="empty"') !== -1);
assert.ok(intel.indexOf('hidden') !== -1);
assert.ok(intel.indexOf('display:flex;flex-wrap:wrap;gap:10px">\n    <aside class="tp-sponsored-slot"') === -1);
assert.ok(subscribe.indexOf('data-tp-sponsored-slot="empty"') !== -1);
assert.ok(/Sponsored/.test(intel) && /Sponsored/.test(subscribe));

const kit = read('media-kit.html');
assert.ok(kit.indexOf('data-mk="manufacturers"') !== -1);
assert.ok(read('netlify.toml').indexOf('node build-media-kit.js') !== -1);
assert.strictEqual(JSON.parse(read('data/sponsor-checkout.json')).products.brief_sponsor.label, 'Daily Brief preview Sponsored slot');
const stats = JSON.parse(read('data/site-stats.json'));
const intelDoc = JSON.parse(read('data/intel.json'));
assert.ok(kit.indexOf(String(stats.manufacturers.toLocaleString('en-US'))) !== -1);
assert.ok(kit.indexOf(String(stats.indexedEntities.toLocaleString('en-US'))) !== -1);
assert.ok(kit.indexOf(String(stats.tenders.toLocaleString('en-US'))) !== -1);
assert.ok(kit.indexOf(String(media.intelCount(intelDoc).toLocaleString('en-US'))) !== -1);
assert.ok(/not subscriber, open-rate, or traffic numbers/i.test(kit));
assert.ok(!/\b\d[\d,]*\s+subscribers?\b/i.test(kit));
assert.ok(!/\bopen rate\b/i.test(kit) || /not subscriber, open-rate, or traffic numbers/i.test(kit));
assert.ok(kit.indexOf('name="sponsor-booking"') !== -1);
assert.ok(kit.indexOf('data-netlify="true"') !== -1);
assert.ok(kit.indexOf('buy.stripe.com') === -1);
assert.ok(kit.indexOf('data-sponsor-checkout="intel_page_sponsor" hidden') !== -1);
assert.ok(kit.indexOf('data-sponsor-checkout="brief_sponsor" hidden') !== -1);
assert.ok(!/request the media kit/i.test(kit));
assert.ok(!/\bDubai\b|\bUAE\b/.test(kit));

const pay = JSON.parse(read('data/sponsor-checkout.json'));
assert.strictEqual(pay.products.intel_page_sponsor.stripe_payment_link, '');
assert.strictEqual(pay.products.brief_sponsor.stripe_payment_link, '');
assert.strictEqual(checkout.realLink(''), '');
assert.strictEqual(checkout.realLink('https://example.com/pay'), '');
assert.strictEqual(checkout.realLink('https://buy.stripe.com/test_abc'), '');
assert.strictEqual(checkout.realLink('https://buy.stripe.com/' + 'exampleLinkCode123'), 'https://buy.stripe.com/' + 'exampleLinkCode123');

const toml = read('netlify.toml');
assert.ok(toml.indexOf('from = "/advertise"') !== -1 && toml.indexOf('to = "/media-kit.html"') !== -1);

console.log('sponsored intel: PASS');
