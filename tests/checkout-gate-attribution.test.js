/* P0 checkout gate + attribution.
 * Jobs / RFQ / Supplier Pro must not open payment while jobs_rfq_payments
 * is off — through checkout-continue (the public gate), create-checkout,
 * or a raw Payment Link helper — and unknown products fail closed.
 * Featured / Verified / bundle, Featured Event, and Component Sponsor
 * must name the company slug, event id, or component they buy, and that
 * attribution must reach Stripe metadata / client_reference_id.
 * Learning / Pro / Team need no attribution and keep working.
 * Run: node tests/checkout-gate-attribution.test.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const gate = require('../lib/checkout-gate');
const paid = require('../lib/paid-listings');
const cont = require('../functions/checkout-continue');
const create = require('../functions/create-checkout');
const webhook = require('../functions/stripe-webhook');

const GATED = ['job_standard', 'job_featured', 'job_bundle_5', 'rfq_lead', 'rfq_lead_pro', 'supplier_pro'];

/* Definitions stay in sync across modules. */
assert.deepStrictEqual(gate.JOBS_RFQ_PRODUCTS.slice().sort(),
  [].concat(paid.JOBS_RFQ_GROUPS.jobs, paid.JOBS_RFQ_GROUPS.rfq, paid.JOBS_RFQ_GROUPS.supplier).sort());
assert.deepStrictEqual(gate.COMPONENTS.slice().sort(), Object.keys(paid.COMPONENT_LABELS).sort());
Object.keys(gate.ATTRIBUTION).forEach(function (product) {
  assert.strictEqual(paid.PRODUCTS[product].ref, gate.ATTRIBUTION[product], product + ' ref');
});
const plans = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'checkout-plans.json'), 'utf8')).plans;
assert.deepStrictEqual(plans, gate.publicPlans(), 'checkout-plans.json matches publicPlans()');
GATED.forEach(function (product) { assert.strictEqual(plans[product].gated, true, product + ' gated in plans'); });
assert.strictEqual(plans.featured_verified.attribution, 'company_slug');
assert.strictEqual(plans.featured_event.attribution, 'event_id');
assert.strictEqual(plans.component_sponsor.attribution, 'component');
assert.strictEqual(plans.learning.attribution, null);

/* Raw Payment Link helper fails closed too. */
delete process.env.TP_JOBS_RFQ_PAYMENTS;
GATED.forEach(function (product) {
  assert.strictEqual(gate.paymentUrl(product), '', product + ' paymentUrl closed');
  assert.strictEqual(gate.checkoutUnavailable(product), true, product + ' unavailable');
});
assert.strictEqual(gate.paymentUrl('not_a_product'), '');
assert.ok(gate.paymentUrl('learning').indexOf('https://buy.stripe.com/') === 0);
assert.strictEqual(gate.checkoutUnavailable('learning'), false);
assert.strictEqual(gate.checkoutUnavailable('engineering_team'), false);

let leadWrites = 0;
let fetchCalls = 0;
let currentProduct = '';
let sessionPosted = '';
let sessionStatus = 200;

function mockStripe() {
  global.fetch = async function (url, opts) {
    fetchCalls += 1;
    const u = String(url);
    if (u.indexOf('/v1/payment_links?') !== -1) {
      return { ok: true, json: async function () {
        return { data: [{ id: 'plink_test', url: paid.PAYMENT_LINKS[currentProduct].url, active: true, automatic_tax: { enabled: true }, billing_address_collection: 'auto', metadata: {} }], has_more: false };
      } };
    }
    if (u.indexOf('/line_items') !== -1) {
      return { ok: true, json: async function () { return { data: [{ price: 'price_test' }] }; } };
    }
    if (u.indexOf('/v1/checkout/sessions') !== -1) {
      sessionPosted = opts && opts.body ? String(opts.body) : '';
      if (sessionStatus !== 200) {
        return { ok: false, status: sessionStatus, json: async function () { return { error: { code: 'more_permissions_required' } }; } };
      }
      return { ok: true, status: 200, json: async function () { return { id: 'cs_test', url: 'https://checkout.stripe.com/c/pay/cs_test' }; } };
    }
    return { ok: false, status: 500, json: async function () { return { error: { code: 'api_error' } }; } };
  };
}

function postContinue(body) {
  currentProduct = body.product;
  return cont.handler({
    httpMethod: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body)
  });
}

function postCreate(body) {
  return create.handler({ httpMethod: 'POST', body: JSON.stringify(body) });
}

(async function () {
  const savedKey = process.env.STRIPE_SECRET_KEY;
  const savedFetch = global.fetch;
  process.env.STRIPE_SECRET_KEY = 'sk_test_fixture_not_a_real_key';
  delete process.env.TP_JOBS_RFQ_PAYMENTS;
  cont._leadInsertForTests = async function () { leadWrites += 1; return { saved: true }; };
  mockStripe();

  /* Gated products: no lead, no Stripe call, clear unavailable response. */
  for (const product of GATED) {
    leadWrites = 0; fetchCalls = 0;
    const res = await postContinue({ product: product, email: 'buyer@example.com' });
    const body = JSON.parse(res.body);
    assert.strictEqual(res.statusCode, 403, product);
    assert.strictEqual(body.error, 'payments_disabled', product);
    assert.strictEqual(body.enabled, false, product);
    assert.strictEqual(body.payment_link, false, product);
    assert.ok(body.message.indexOf('not open yet') !== -1, product);
    assert.ok(res.body.indexOf('buy.stripe.com') === -1, product);
    assert.strictEqual(leadWrites, 0, product + ' lead');
    assert.strictEqual(fetchCalls, 0, product + ' stripe');

    const created = await postCreate({ product: product, email: 'buyer@example.com' });
    assert.strictEqual(created.statusCode, 403, product + ' create-checkout');
    assert.strictEqual(JSON.parse(created.body).error, 'payments_disabled', product);
  }

  /* No-script form post for a gated product gets the same clear refusal. */
  leadWrites = 0; fetchCalls = 0;
  const htmlGated = await cont.handler({
    httpMethod: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'product=supplier_pro&email=' + encodeURIComponent('buyer@example.com')
  });
  assert.strictEqual(htmlGated.statusCode, 403);
  assert.ok(!htmlGated.headers.Location);
  assert.ok(htmlGated.body.indexOf('not open yet') !== -1);
  assert.ok(htmlGated.body.indexOf('buy.stripe.com') === -1);
  assert.strictEqual(leadWrites + fetchCalls, 0);

  /* Unknown products fail closed on both entry points. */
  for (const product of ['not_a_product', '', 'job_standard_v2']) {
    leadWrites = 0; fetchCalls = 0;
    const res = await postContinue({ product: product, email: 'buyer@example.com' });
    assert.strictEqual(res.statusCode, 400, product || '(empty)');
    assert.strictEqual(JSON.parse(res.body).error, 'unknown product');
    assert.strictEqual(leadWrites + fetchCalls, 0);
    const created = await postCreate({ product: product, email: 'buyer@example.com' });
    assert.strictEqual(created.statusCode, 400, product || '(empty)');
  }

  /* Attribution is required, and format-validated, per product. */
  const missing = [
    ['featured_listing', {}, 'company_slug'],
    ['verified_manufacturer', {}, 'company_slug'],
    ['featured_verified', {}, 'company_slug'],
    ['featured_listing', { slug: 'Bad Slug!' }, 'company_slug'],
    ['featured_verified', { slug: '../etc' }, 'company_slug'],
    ['featured_event', {}, 'event_id'],
    ['featured_event', { event: 'not an event' }, 'event_id'],
    ['component_sponsor', {}, 'component'],
    ['component_sponsor', { component: 'banana' }, 'component']
  ];
  for (const [product, extra, field] of missing) {
    leadWrites = 0; fetchCalls = 0;
    const res = await postContinue(Object.assign({ product: product, email: 'buyer@example.com' }, extra));
    const body = JSON.parse(res.body);
    assert.strictEqual(res.statusCode, 400, product + ' ' + JSON.stringify(extra));
    assert.strictEqual(body.field, field, product);
    assert.ok(body.error.indexOf(field) !== -1, product + ' error names field');
    assert.ok(body.message.indexOf('Payment did not start') !== -1, product);
    assert.strictEqual(leadWrites + fetchCalls, 0, product + ' no lead/stripe');
  }

  /* Attribution reaches Stripe metadata and client_reference_id. */
  sessionStatus = 200;
  let res = await postContinue({ product: 'featured_verified', email: 'buyer@example.com', slug: 'ormazabal' });
  assert.strictEqual(res.statusCode, 200, res.body);
  let sent = new URLSearchParams(sessionPosted);
  assert.strictEqual(sent.get('metadata[product]'), 'featured_verified');
  assert.strictEqual(sent.get('metadata[company_slug]'), 'ormazabal');
  assert.strictEqual(sent.get('client_reference_id'), 'ormazabal');

  res = await postContinue({ product: 'featured_event', email: 'buyer@example.com', event_id: 'middle-east-energy' });
  assert.strictEqual(res.statusCode, 200, res.body);
  sent = new URLSearchParams(sessionPosted);
  assert.strictEqual(sent.get('metadata[event_id]'), 'middle-east-energy');
  assert.strictEqual(sent.get('client_reference_id'), 'middle-east-energy');

  res = await postContinue({ product: 'component_sponsor', email: 'buyer@example.com', component: 'Core steel' });
  assert.strictEqual(res.statusCode, 200, res.body);
  sent = new URLSearchParams(sessionPosted);
  assert.strictEqual(sent.get('metadata[component]'), 'coresteel');
  assert.strictEqual(sent.get('client_reference_id'), 'coresteel');

  /* Payment Link fallback keeps the component attribution. */
  sessionStatus = 403;
  res = await postContinue({ product: 'component_sponsor', email: 'buyer@example.com', component: 'copper' });
  assert.strictEqual(res.statusCode, 200, res.body);
  const fallback = new URL(JSON.parse(res.body).url);
  assert.strictEqual(fallback.hostname, 'buy.stripe.com');
  assert.strictEqual(fallback.searchParams.get('client_reference_id'), 'copper');
  sessionStatus = 200;

  /* Learning / Pro / Team need no attribution and still open. */
  for (const product of ['learning', 'engineering_pro', 'engineering_team']) {
    res = await postContinue({ product: product, email: 'buyer@example.com' });
    assert.strictEqual(res.statusCode, 200, product + ' ' + res.body);
    sent = new URLSearchParams(sessionPosted);
    assert.strictEqual(sent.get('metadata[product]'), product);
    assert.strictEqual(sent.get('metadata[company_slug]'), null, product);
  }

  /* Flag on: a gated product opens again through the same gate. */
  process.env.TP_JOBS_RFQ_PAYMENTS = '1';
  assert.strictEqual(gate.checkoutUnavailable('job_standard'), false);
  res = await postContinue({ product: 'job_standard', email: 'buyer@example.com' });
  assert.strictEqual(res.statusCode, 200, res.body);
  delete process.env.TP_JOBS_RFQ_PAYMENTS;
  res = await postContinue({ product: 'job_standard', email: 'buyer@example.com' });
  assert.strictEqual(res.statusCode, 403, 'flag off closes it again');

  /* create-checkout: attribution required for Featured / bundle too. */
  let created = await postCreate({ product: 'featured_listing', email: 'buyer@example.com' });
  assert.strictEqual(created.statusCode, 400);
  assert.strictEqual(JSON.parse(created.body).error, 'company_slug required');
  created = await postCreate({ product: 'featured_verified', email: 'buyer@example.com', company_slug: 'Bad Slug!' });
  assert.strictEqual(created.statusCode, 400);
  assert.strictEqual(JSON.parse(created.body).error, 'invalid company_slug');
  created = await postCreate({ product: 'component_sponsor', email: 'buyer@example.com', component: 'banana' });
  assert.strictEqual(created.statusCode, 400);
  assert.strictEqual(JSON.parse(created.body).error, 'invalid component');
  created = await postCreate({ product: 'verified_manufacturer', email: 'buyer@example.com', company_slug: 'not-a-real-company-zzz' });
  assert.strictEqual(created.statusCode, 400);
  assert.strictEqual(JSON.parse(created.body).error, 'unknown slug');

  process.env.STRIPE_PRICE_FEATURED_VERIFIED = 'price_test_bundle';
  let createPosted = '';
  global.fetch = async function (url, opts) {
    createPosted = opts && opts.body ? String(opts.body) : '';
    return { ok: true, status: 200, json: async function () { return { id: 'cs_test_bundle', url: 'https://checkout.stripe.com/c/pay/cs_test_bundle', livemode: false }; } };
  };
  created = await postCreate({ product: 'featured_verified', email: 'buyer@example.com', company_slug: 'ormazabal' });
  assert.strictEqual(created.statusCode, 200, created.body);
  const createSent = new URLSearchParams(createPosted);
  assert.strictEqual(createSent.get('metadata[company_slug]'), 'ormazabal');
  assert.strictEqual(createSent.get('client_reference_id'), 'ormazabal');
  delete process.env.STRIPE_PRICE_FEATURED_VERIFIED;

  /* Webhook fulfilment reads the attribution back. */
  let row = webhook._paidListingRow({
    id: 'cs_test_sponsor', amount_total: 19900, currency: 'usd',
    customer_email: 'buyer@example.com', metadata: { product: 'component_sponsor' },
    client_reference_id: 'coresteel'
  });
  assert.strictEqual(row.component, 'coresteel');
  assert.strictEqual(row.company_slug, null);
  row = webhook._paidListingRow({
    id: 'cs_test_bundle', amount_total: 69900, currency: 'usd',
    customer_email: 'buyer@example.com', metadata: { product: 'featured_verified', company_slug: 'ormazabal' },
    client_reference_id: 'ormazabal'
  });
  assert.strictEqual(row.company_slug, 'ormazabal');

  /* Checkout page captures missing attribution and hides gated pricing. */
  const page = fs.readFileSync(path.join(__dirname, '..', 'checkout', 'index.html'), 'utf8');
  ['data-checkout-slug', 'data-checkout-event', 'data-checkout-component',
   '/.netlify/functions/commerce-flags', 'coming soon', 'checkoutOpen',
   'plan.gated', 'plan.attribution'].forEach(function (needle) {
    assert.ok(page.indexOf(needle) !== -1, 'checkout page has ' + needle);
  });
  const paidCheckout = fs.readFileSync(path.join(__dirname, '..', 'paid-checkout.js'), 'utf8');
  ['featured_listing', 'featured_verified', 'component_sponsor', 'payments_disabled'].forEach(function (needle) {
    assert.ok(paidCheckout.indexOf(needle) !== -1, 'paid-checkout has ' + needle);
  });

  if (savedKey === undefined) delete process.env.STRIPE_SECRET_KEY;
  else process.env.STRIPE_SECRET_KEY = savedKey;
  if (savedFetch === undefined) delete global.fetch;
  else global.fetch = savedFetch;
  delete cont._leadInsertForTests;
  console.log('checkout gate + attribution: PASS');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
