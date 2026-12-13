/* Pricing/checkout wording (sales-max, 2026-12-12).
 * Live prices unchanged: Featured $299/yr, Verified $499, bundle $699,
 * Learning $199, Engineering Pro $599, Engineering Team $1,999.
 * Featured/bundle are Stripe subscriptions (lib/paid-listings.js
 * mode:'subscription'), so every buyer-facing surface must disclose
 * annual auto-renewal + 30/7-day reminders BEFORE payment, including the
 * checkout page copy (data/checkout-plans.json via lib/checkout-gate.js).
 * Verified/Learning/Pro/Team are single payments: 12 months, no
 * auto-renewal. One tax phrase everywhere: USD, plus tax where applicable.
 * The $199 Verified founding offer is parked: not published, no checkout.
 * Run: node tests/pricing-wording-sales-max.test.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const AUTO_Y = 'Auto-renews annually at the then-current price unless cancelled before renewal. Reminder emails 30 and 7 days before renewal.';
const TAX = 'Prices in USD, plus tax where applicable.';

const pricing = read('pricing.html');
const verified = read('verified.html');
const sponsor = read('sponsor.html');
const terms = read('terms.html');
const plans = JSON.parse(read('data/checkout-plans.json')).plans;
const config = JSON.parse(read('data/config.json'));
const paid = require('../lib/paid-listings');

/* Subscription vs single-payment truth comes from the product modes. */
assert.strictEqual(paid.PRODUCTS.featured_listing.mode, 'subscription');
assert.strictEqual(paid.PRODUCTS.featured_verified.mode, 'subscription');
assert.strictEqual(paid.PRODUCTS.component_sponsor.mode, 'subscription');
assert.strictEqual(paid.PRODUCTS.verified_manufacturer.mode, 'payment');

/* Checkout-page disclosure (shown before the Stripe handoff). */
['featured_listing', 'featured_verified'].forEach((k) => {
  assert.ok(plans[k].includes.includes(AUTO_Y), k + ' checkout copy discloses auto-renewal + reminders');
  assert.ok(plans[k].priceLabel.includes('plus tax'), k + ' priceLabel keeps plus tax');
});
assert.ok(plans.component_sponsor.includes.includes('Auto-renews monthly'), 'component sponsor monthly auto-renewal');
['verified_manufacturer', 'learning', 'engineering_pro', 'engineering_team'].forEach((k) => {
  assert.ok(/no auto-renewal/i.test(plans[k].includes), k + ' no auto-renewal');
  assert.ok(plans[k].includes.includes(TAX), k + ' USD plus tax phrase');
});
assert.strictEqual(plans.featured_listing.amountCents, 29900);
assert.strictEqual(plans.verified_manufacturer.amountCents, 49900);
assert.strictEqual(plans.featured_verified.amountCents, 69900);
assert.strictEqual(plans.learning.amountCents, 19900);
assert.strictEqual(plans.engineering_pro.amountCents, 59900);
assert.strictEqual(plans.engineering_team.amountCents, 199900);

/* Gated products stay gated on site (Stripe-side link deactivation is a
 * dashboard action; see PAYMENTS.md). */
['job_standard', 'job_featured', 'job_bundle_5', 'rfq_lead', 'rfq_lead_pro', 'supplier_pro']
  .forEach((k) => assert.strictEqual(plans[k].gated, true, k + ' gated'));

/* Pricing page: both subscription cards + FAQ distinguish renewal. */
assert.ok(pricing.split(AUTO_Y).length - 1 >= 2, 'pricing Featured + bundle cards disclose auto-renewal');
assert.ok(pricing.includes('Featured Listing and Featured + Verified <strong>auto-renew annually</strong>'), 'pricing FAQ distinguishes subscriptions');
assert.ok(!pricing.includes('Plans are single payments with <strong>no auto-renewal</strong>'), 'no blanket no-auto-renewal claim on pricing');
assert.ok((pricing.split(TAX).length - 1) >= 4, 'pricing USD plus tax phrase on single-payment plans');

/* Verified page + sponsor page + terms. */
assert.ok(verified.includes('No auto-renewal. ' + TAX), 'verified USD plus tax');
assert.ok(sponsor.includes(AUTO_Y), 'sponsor featured/bundle auto-renewal');
assert.ok(terms.includes('<b>Subscription plans</b>') && terms.includes('30 days and 7 days before renewal'), 'terms subscription + reminders');
assert.ok(terms.includes(TAX), 'terms USD plus tax');
assert.ok(!terms.includes('(no auto-renewal)'), 'terms no blanket no-auto-renewal');

/* $199 founding offer parked. */
assert.strictEqual(config.pricing.foundingVerified.status, 'parked');
assert.ok(!verified.includes('Verified Manufacturer founding offer'), 'founding offer not published');
assert.ok(!verified.includes('id="founding-verified"'), 'founding block removed');

console.log('pricing-wording-sales-max: all checks passed');
