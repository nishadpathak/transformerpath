#!/usr/bin/env node
/* Referral cookie / localStorage capture and Stripe handoff. */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const partner = require('../lib/partner-ref');
const session = require('../lib/checkout-session');
const listings = require('../lib/paid-listings');
const reconcile = require('../scripts/reconcile-partner-commissions');
const stamp = require('../lib/partner-stamp');
const email = require('../checkout-email');
const sponsored = require('../tp-sponsored');

const root = path.join(__dirname, '..');

function memoryStorage() {
  const data = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function (k, v) { data[k] = String(v); },
    removeItem: function (k) { delete data[k]; }
  };
}

function loadBrowserScript(search) {
  const store = memoryStorage();
  const cookies = { value: '' };
  const anchors = [];
  const document = {
    cookie: '',
    readyState: 'complete',
    querySelectorAll: function () { return anchors; },
    addEventListener: function () {}
  };
  Object.defineProperty(document, 'cookie', {
    get: function () { return cookies.value; },
    set: function (v) { cookies.value = String(v).split(';')[0]; }
  });
  const location = {
    search: search || '',
    origin: 'https://transformerpath.com',
    pathname: '/'
  };
  const window = {
    localStorage: store,
    document: document,
    location: location,
    URL: URL,
    URLSearchParams: URLSearchParams
  };
  window.window = window;
  const context = vm.createContext(window);
  vm.runInContext(fs.readFileSync(path.join(root, 'tp-ref.js'), 'utf8'), context);
  return { api: window.tpPartnerRef, store: store, document: document, anchors: anchors };
}

assert.strictEqual(partner.cleanPartnerRef('tpab12cd34'), 'TPAB12CD34');
assert.strictEqual(partner.cleanPartnerRef('ormazabal'), '');
assert.strictEqual(partner.attachPartnerRef('', 'TPAB12CD34'), 'ref_TPAB12CD34');
assert.strictEqual(partner.attachPartnerRef('ormazabal', 'TPAB12CD34'), 'ormazabal~ref_TPAB12CD34');
assert.strictEqual(listings.companySlugFromReference('ormazabal~ref_TPAB12CD34'), 'ormazabal');
assert.strictEqual(listings.companySlugFromReference('ref_TPAB12CD34'), null);
assert.strictEqual(listings.companySlugFromReference('11111111-1111-4111-8111-111111111111:ormazabal~ref_TPAB12CD34'), 'ormazabal');

const browser = loadBrowserScript('?ref=TPAB12CD34');
assert.strictEqual(browser.api.current(), 'TPAB12CD34');
assert.ok(String(browser.store.getItem('tp_partner_ref')).indexOf('TPAB12CD34') !== -1);
assert.ok(String(browser.document.cookie).indexOf('tp_partner_ref=TPAB12CD34') !== -1);

const checkout = browser.api.attachToUrl('https://transformerpath.com/checkout/?product=learning', 'TPAB12CD34');
assert.strictEqual(new URL(checkout).searchParams.get('partner_ref'), 'TPAB12CD34');
assert.strictEqual(new URL(checkout).searchParams.get('client_reference_id'), 'ref_TPAB12CD34');

const stored = JSON.parse(browser.store.getItem('tp_partner_ref'));
const later = loadBrowserScript('');
later.store.setItem('tp_partner_ref', JSON.stringify(stored));
later.document.cookie = 'tp_partner_ref=TPAB12CD34';
assert.strictEqual(later.api.capture(), 'TPAB12CD34');
assert.strictEqual(JSON.parse(later.store.getItem('tp_partner_ref')).exp, stored.exp);

const checkoutPage = fs.readFileSync(path.join(root, 'checkout/index.html'), 'utf8');
assert.ok(checkoutPage.indexOf("if (!/^ref_TP[A-Z0-9]{6,14}$/i.test(rawRef) && !leadUuid.test(rawRef))") !== -1);

function checkoutSlugFromSearch(search) {
  const start = checkoutPage.indexOf("  var slug = q.get('slug')");
  const end = checkoutPage.indexOf("  var eventId =", start);
  assert.ok(start !== -1 && end !== -1);
  const context = { q: new URLSearchParams(search), slug: '' };
  vm.createContext(context);
  vm.runInContext(checkoutPage.slice(start, end), context);
  return context.slug;
}

assert.strictEqual(checkoutSlugFromSearch('slug=ormazabal'), 'ormazabal');
assert.strictEqual(checkoutSlugFromSearch('client_reference_id=ormazabal'), 'ormazabal');
assert.strictEqual(checkoutSlugFromSearch('client_reference_id=ormazabal~ref_TPAB12CD34'), 'ormazabal');
assert.strictEqual(checkoutSlugFromSearch('client_reference_id=ref_TPAB12CD34'), '');

const stripe = browser.api.attachToUrl('https://buy.stripe.com/8x27sE3pS4dfak8c1AfYY0p?client_reference_id=ormazabal', 'TPAB12CD34');
assert.strictEqual(new URL(stripe).searchParams.get('client_reference_id'), 'ormazabal~ref_TPAB12CD34');

const lead = '11111111-1111-4111-8111-111111111111';
assert.strictEqual(checkoutSlugFromSearch('client_reference_id=' + lead), '');
assert.strictEqual(checkoutSlugFromSearch('client_reference_id=' + lead + '~ref_TPAB12CD34'), '');
assert.strictEqual(checkoutSlugFromSearch('client_reference_id=' + lead + ':ormazabal~ref_TPAB12CD34'), 'ormazabal');
const fields = session.sessionFields({
  product: 'learning',
  email: 'buyer@example.com',
  priceId: 'price_existing_learning',
  leadId: lead,
  partnerRef: 'TPAB12CD34'
});
assert.strictEqual(fields.get('client_reference_id'), lead + '~ref_TPAB12CD34');
assert.strictEqual(fields.get('metadata[partner_ref]'), 'TPAB12CD34');

const fallback = new URL(session.paymentLinkFallback('learning', {
  email: 'buyer@example.com',
  leadId: lead,
  partnerRef: 'TPAB12CD34'
}));
assert.strictEqual(fallback.searchParams.get('client_reference_id'), lead + '~ref_TPAB12CD34');

const listed = session.sessionFields({
  product: 'verified_manufacturer',
  email: 'buyer@example.com',
  priceId: 'price_existing_verified',
  slug: 'ormazabal',
  leadId: lead
});
assert.strictEqual(listed.get('client_reference_id'), lead + ':ormazabal');
assert.strictEqual(listed.get('metadata[partner_ref]'), null);

const rows = reconcile.reconcile([{
  id: 'cs_test_1',
  created: Math.floor(Date.now() / 1000) - 20 * 86400,
  amount_total: 19900,
  payment_status: 'paid',
  client_reference_id: lead + '~ref_TPAB12CD34',
  metadata: { product: 'learning', partner_ref: 'TPAB12CD34' }
}]);
assert.strictEqual(rows.length, 1);
assert.strictEqual(rows[0].partner_ref, 'TPAB12CD34');
assert.strictEqual(rows[0].commission_usd, '39.80');
assert.strictEqual(rows[0].status, 'payable');

const page = fs.readFileSync(path.join(root, 'partners.html'), 'utf8');
assert.ok(page.indexOf('data-netlify="true"') !== -1);
assert.ok(page.indexOf('name="partner-signup"') !== -1);
assert.ok(page.indexOf('$999 / year') !== -1);
assert.ok(page.indexOf('Supplier Pro</td><td>$999 / year') !== -1);
assert.ok(page.indexOf('Supplier Pro</td><td>$1,499') === -1);
assert.ok(page.indexOf('never affect directory rankings, verification or technical recommendations') !== -1);
assert.ok(page.indexOf('application/ld+json') !== -1);

const stamped = stamp.stampPartnerNetwork('<html><body><header><a href="partners.html">Partner Network</a></header><footer><div class="cols"><div><p class="footer-col-label">BUSINESS</p><a href="pricing.html">Pricing Plans</a></div></div></footer></body></html>', 'index.html');
assert.ok(stamped.indexOf('/tp-ref.js') !== -1);
assert.ok(/<footer[\s\S]*partners\.html/.test(stamped));
assert.ok(stamped.indexOf('data-tp-sponsored-slot') === -1);

const highAmount = reconcile.reconcile([{
  id: 'cs_test_growth',
  created: Math.floor(Date.now() / 1000) - 20 * 86400,
  amount_total: 149900,
  payment_status: 'paid',
  customer_email: 'buyer@example.com',
  client_reference_id: 'ref_TPAB12CD34',
  metadata: { product: 'growth_search_answers', partner_ref: 'TPAB12CD34' }
}]);
assert.strictEqual(highAmount[0].amount_usd, '1499.00');
assert.strictEqual(highAmount[0].commission_usd, '149.90');

const missingPay = reconcile.reconcile([{
  id: 'cs_test_blank',
  amount_total: 19900,
  client_reference_id: 'ref_TPAB12CD34',
  metadata: { product: 'learning', partner_ref: 'TPAB12CD34' }
}]);
assert.strictEqual(missingPay[0].status, 'unpaid');

const unlisted = reconcile.reconcile([{
  id: 'cs_test_team',
  created: Math.floor(Date.now() / 1000) - 20 * 86400,
  amount_total: 199900,
  payment_status: 'paid',
  client_reference_id: 'ref_TPAB12CD34',
  metadata: { product: 'engineering_team', partner_ref: 'TPAB12CD34' }
}]);
assert.strictEqual(unlisted[0].status, 'unlisted');
assert.strictEqual(unlisted[0].commission_usd, '0.00');

const guide = stamp.stampPartnerNetwork('<html><body><main><p>Guide</p></main></body></html>', 'guides/dissolved-gas-analysis/index.html');
assert.ok(guide.indexOf('data-tp-sponsored-slot') !== -1);
assert.ok(guide.indexOf('/tp-sponsored.js') !== -1);
assert.ok(guide.indexOf('hidden') !== -1);

const slots = JSON.parse(fs.readFileSync(path.join(root, 'data/sponsored-slots.json'), 'utf8'));
assert.deepStrictEqual(slots.slots, []);

assert.strictEqual(email.listingSlug(null, 'https://buy.stripe.com/test?client_reference_id=hitachi-energy'), 'hitachi-energy');
assert.strictEqual(email.listingSlug(null, 'https://buy.stripe.com/test?client_reference_id=hitachi-energy~ref_TPAB12CD34'), 'hitachi-energy');
assert.strictEqual(email.listingSlug(null, 'https://buy.stripe.com/test?client_reference_id=ref_TPAB12CD34'), '');
assert.strictEqual(email.listingSlug(null, 'https://buy.stripe.com/test?client_reference_id=' + encodeURIComponent(lead + ':hitachi-energy~ref_TPAB12CD34')), 'hitachi-energy');
assert.strictEqual(email.listingSlug(null, 'https://buy.stripe.com/test?client_reference_id=' + lead + '~ref_TPAB12CD34'), '');

const paidOld = {
  created: Math.floor(Date.now() / 1000) - 20 * 86400,
  amount_total: 19900,
  payment_status: 'paid',
  client_reference_id: 'ref_TPAB12CD34',
  metadata: { product: 'learning', partner_ref: 'TPAB12CD34' }
};
const refundedFlag = reconcile.reconcile([Object.assign({ id: 'cs_refund_flag' }, paidOld, { refunded: true })]);
assert.strictEqual(refundedFlag[0].status, 'refunded');
assert.strictEqual(refundedFlag[0].commission_usd, '0.00');
const refundedAmount = reconcile.reconcile([Object.assign({ id: 'cs_refund_amount' }, paidOld, { amount_refunded: 19900 })]);
assert.strictEqual(refundedAmount[0].status, 'refunded');
assert.strictEqual(refundedAmount[0].commission_usd, '0.00');
const refundedCharge = reconcile.reconcile([Object.assign({ id: 'cs_refund_charge' }, paidOld, {
  charge: { refunded: true, amount_refunded: 19900, refunds: { data: [{ id: 're_1' }] } }
})]);
assert.strictEqual(refundedCharge[0].status, 'refunded');
const disputedIntent = reconcile.reconcile([Object.assign({ id: 'cs_dispute_intent' }, paidOld, {
  payment_intent: { latest_charge: { disputed: true, dispute: 'dp_123' } }
})]);
assert.strictEqual(disputedIntent[0].status, 'disputed');
assert.strictEqual(disputedIntent[0].commission_usd, '0.00');
const csvRefund = reconcile.reconcile([Object.assign({ id: 'cs_csv_refund' }, paidOld, {
  charge_amount_refunded: '5000',
  payment_intent_dispute: ''
})]);
assert.strictEqual(csvRefund[0].status, 'refunded');
const jsonCharge = reconcile.reconcile([Object.assign({ id: 'cs_json_charge' }, paidOld, {
  charge: JSON.stringify({ amount_refunded: 100, refunds: { data: [{ id: 're_json' }] } })
})]);
assert.strictEqual(jsonCharge[0].status, 'refunded');
const jsonIntent = reconcile.reconcile([Object.assign({ id: 'cs_json_intent' }, paidOld, {
  payment_intent: JSON.stringify({ latest_charge: { disputed: true, dispute: 'dp_json' } })
})]);
assert.strictEqual(jsonIntent[0].status, 'disputed');
assert.strictEqual(jsonIntent[0].commission_usd, '0.00');
const emptyRefunds = reconcile.reconcile([Object.assign({ id: 'cs_empty_refunds' }, paidOld, {
  refunds: JSON.stringify({ object: 'list', data: [], total_count: 0 })
})]);
assert.strictEqual(emptyRefunds[0].status, 'payable');
assert.strictEqual(emptyRefunds[0].commission_usd, '39.80');
const failedRefund = reconcile.reconcile([Object.assign({ id: 'cs_failed_refund' }, paidOld, {
  amount_refunded: 0,
  refunds: { data: [{ id: 're_failed', status: 'failed', amount: 19900 }] }
})]);
assert.strictEqual(failedRefund[0].status, 'payable');
const wonDispute = reconcile.reconcile([Object.assign({ id: 'cs_won_dispute' }, paidOld, {
  disputed: true,
  dispute: { id: 'dp_won', status: 'won' }
})]);
assert.strictEqual(wonDispute[0].status, 'payable');
assert.strictEqual(wonDispute[0].commission_usd, '39.80');
const openDispute = reconcile.reconcile([Object.assign({ id: 'cs_open_dispute' }, paidOld, {
  dispute: { id: 'dp_open', status: 'needs_response' }
})]);
assert.strictEqual(openDispute[0].status, 'disputed');

assert.strictEqual(sponsored.sameSlotPath('/guides/dissolved-gas-analysis/', '/guides/dissolved-gas-analysis'), true);
assert.strictEqual(sponsored.sameSlotPath('/guides/dissolved-gas-analysis.html', '/guides/dissolved-gas-analysis'), true);
assert.strictEqual(sponsored.sameSlotPath('/calculator.html', '/calculator'), true);
assert.strictEqual(sponsored.sameSlotPath('/guides/dissolved-gas-analysis-extra', '/guides/dissolved-gas-analysis'), false);
assert.strictEqual(sponsored.sameSlotPath('/intel/daily-brief', '/intel'), false);

console.log('partner-ref tests OK');
