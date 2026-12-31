/* Checkout email gate: Payment Link query, lead row, anon insert policy.
 * Run: node tests/checkout-email.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const email = require('../checkout-email');
const claim = require('../claim-listing');

const root = path.join(__dirname, '..');
const base = 'https://buy.stripe.com/testCheckoutCode01';
const withSlug = base + '?client_reference_id=hitachi-energy';

assert.strictEqual(email.validEmail('buyer@example.com'), true);
assert.strictEqual(email.validEmail('a+b@example.com'), true);
assert.strictEqual(email.validEmail(''), false);
assert.strictEqual(email.validEmail('not-an-email'), false);
assert.strictEqual(email.validEmail('a@b'), false);
assert.strictEqual(email.validEmail('a b@example.com'), false);

assert.strictEqual(
  email.withPrefilledEmail(base, 'buyer@example.com'),
  base + '?prefilled_email=' + encodeURIComponent('buyer@example.com')
);
assert.strictEqual(
  email.withPrefilledEmail(withSlug, 'a+b@example.com'),
  withSlug + '&prefilled_email=' + encodeURIComponent('a+b@example.com')
);
assert.ok(email.withPrefilledEmail(withSlug, 'buyer@example.com').indexOf('client_reference_id=hitachi-energy') > 0);
assert.strictEqual(
  email.withPrefilledEmail(withSlug + '&prefilled_email=old%40example.com', 'new@example.com'),
  withSlug + '&prefilled_email=' + encodeURIComponent('new@example.com')
);
assert.strictEqual(
  email.withPrefilledEmail(base + '#pay', 'buyer@example.com'),
  base + '?prefilled_email=' + encodeURIComponent('buyer@example.com') + '#pay'
);
assert.strictEqual(email.withPrefilledEmail(withSlug, 'buyer@example.com'), claim.withPrefilledEmail(withSlug, 'buyer@example.com'));
assert.strictEqual(email.validEmail('buyer@example.com'), claim.validEmail('buyer@example.com'));
assert.strictEqual(email.validEmail('nope'), claim.validEmail('nope'));
assert.strictEqual(email.priceIdFromUrl(withSlug), 'testCheckoutCode01');
assert.strictEqual(email.listingSlug(null, withSlug), 'hitachi-energy');
assert.strictEqual(email.listingSlug(null, withSlug + '~ref_TPAB12CD34'), 'hitachi-energy');
assert.strictEqual(email.listingSlug(null, base + '?client_reference_id=ref_TPAB12CD34'), '');
assert.strictEqual(
  email.listingSlug(null, base + '?client_reference_id=' + encodeURIComponent('11111111-1111-4111-8111-111111111111:hitachi-energy~ref_TPAB12CD34')),
  'hitachi-energy'
);

const row = email.leadRow({
  email: ' buyer@example.com ',
  listingSlug: 'hitachi-energy',
  productName: 'verified_manufacturer',
  priceId: 'testCheckoutCode01',
  pagePath: '/claim-listing/hitachi-energy/',
  createdAt: '2026-10-30T00:00:00.000Z'
});
assert.strictEqual(row.email, 'buyer@example.com');
assert.strictEqual(row.listing_slug, 'hitachi-energy');
assert.strictEqual(row.product_name, 'verified_manufacturer');
assert.strictEqual(row.price_id, 'testCheckoutCode01');
assert.strictEqual(row.page_path, '/claim-listing/hitachi-energy/');
assert.strictEqual(row.created_at, '2026-10-30T00:00:00.000Z');
assert.strictEqual(email.leadRow({ email: 'a@b.co', listingSlug: '' }).listing_slug, null);

const skipped = email.saveLead(row);
assert.strictEqual(skipped.skipped, true);
assert.strictEqual(typeof skipped.then, 'undefined');
const remembered = email.rememberLead(row);
assert.strictEqual(typeof remembered.then, 'undefined');
assert.strictEqual(remembered.saved, false);
assert.strictEqual(remembered.ok, false);
assert.ok(email.leadNotice(true).indexOf('saved as a TransformerPath lead') !== -1);
assert.strictEqual(email.leadNotice(true).indexOf('not saved'), -1);
assert.ok(email.leadNotice(false).indexOf('attached to this Stripe checkout') !== -1);
assert.ok(email.leadNotice(false).indexOf('not saved as a TransformerPath lead') !== -1);

let posted = null;
email.saveLead(row, {
  config: { url: 'https://example.supabase.co/', anon: 'test-anon-key' },
  fetch: function (url, opts) {
    posted = { url: url, opts: opts };
    return Promise.resolve({ ok: true });
  }
}).then(function (res) {
  assert.strictEqual(res.ok, true);
  assert.strictEqual(posted.url, 'https://example.supabase.co/rest/v1/checkout_leads');
  assert.strictEqual(posted.opts.headers.Prefer, 'return=minimal');
  assert.strictEqual(posted.opts.headers.Authorization, 'Bearer test-anon-key');
  assert.strictEqual(JSON.parse(posted.opts.body).email, 'buyer@example.com');
  assert.strictEqual(JSON.parse(posted.opts.body).listing_slug, 'hitachi-energy');
  return email.saveLead(row, {
    config: { url: 'https://example.supabase.co', anon: 'test-anon-key' },
    fetch: function () { return Promise.reject(new Error('down')); }
  });
}).then(function (res) {
  assert.strictEqual(res.ok, false);
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20261030140000_checkout_leads.sql'), 'utf8');
  assert.ok(/create table if not exists public\.checkout_leads/.test(sql));
  assert.ok(/email text not null/.test(sql));
  assert.ok(/listing_slug text/.test(sql));
  assert.ok(/product_name text/.test(sql));
  assert.ok(/price_id text/.test(sql));
  assert.ok(/page_path text/.test(sql));
  assert.ok(/created_at timestamptz not null default now\(\)/.test(sql));
  assert.ok(/enable row level security/.test(sql));
  assert.ok(/force row level security/.test(sql));
  assert.ok(/grant insert on table public\.checkout_leads to anon/.test(sql));
  assert.ok(/for insert\s+to anon\s+with check \(true\)/.test(sql));
  assert.strictEqual(/for select/.test(sql), false);
  assert.strictEqual(/for update/.test(sql), false);
  assert.strictEqual(/for delete/.test(sql), false);
  assert.ok(/revoke all on table public\.checkout_leads from public, anon, authenticated/.test(sql));

  function gateCount(file) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const hrefs = html.match(/href="\/checkout\/\?product=[^"]+"/g) || [];
    const raw = html.match(/href="https:\/\/buy\.stripe\.com\/[^"]+"/g) || [];
    assert.strictEqual(raw.length, 0, file + ' raw stripe hrefs ' + raw.length);
    return hrefs.length;
  }
  assert.ok(gateCount('pricing.html') >= 9);
  assert.strictEqual(gateCount('claim-profile.html'), 1);
  const gatePage = fs.readFileSync(path.join(root, 'checkout/index.html'), 'utf8');
  assert.ok(/<input type="email"[^>]*data-checkout-email[^>]*required|required[^>]*data-checkout-email/.test(gatePage));
  assert.ok(/<input type="checkbox"[^>]*data-checkout-consent[^>]*required|required[^>]*data-checkout-consent/.test(gatePage), 'consent checkbox required');
  assert.ok(gatePage.indexOf('checkout_email_captured') !== -1, 'email captured analytics event');
  assert.ok(gatePage.indexOf('checkout_started') !== -1, 'checkout started analytics event');
  assert.ok(gatePage.indexOf('consent: true') !== -1, 'consent sent to checkout-continue');
  const continueFn = fs.readFileSync(path.join(root, 'functions/checkout-continue.js'), 'utf8');
  assert.ok(continueFn.indexOf('insertLeadAnon') !== -1, 'server anon lead fallback');
  assert.ok(continueFn.indexOf('SUPABASE_PUBLISHABLE_KEY') !== -1, 'publishable key env fallback');
  assert.ok(continueFn.indexOf('consent_required') !== -1, 'explicit non-consent rejected');
  assert.ok(gatePage.indexOf('data-checkout-company') !== -1);
  assert.ok(gatePage.indexOf('name="company"') !== -1);
  assert.strictEqual(/data-checkout-company[^>]*required|required[^>]*data-checkout-company/.test(gatePage), false);
  const companySql = fs.readFileSync(path.join(root, 'supabase/migrations/20261115100000_checkout_leads_company.sql'), 'utf8');
  assert.ok(/add column if not exists company text/.test(companySql));
  assert.ok(/checkout_leads_company_check/.test(companySql));
  assert.strictEqual(/for select/.test(companySql), false);
  const withCompany = email.leadRow({
    id: '11111111-1111-4111-8111-111111111111',
    email: 'buyer@example.com',
    company: '  Acme Grid  ',
    listingSlug: 'hitachi-energy',
    productName: 'verified_manufacturer',
    createdAt: '2026-11-15T00:00:00.000Z'
  });
  assert.strictEqual(withCompany.id, '11111111-1111-4111-8111-111111111111');
  assert.strictEqual(withCompany.company, 'Acme Grid');
  assert.strictEqual(email.leadRow({ email: 'buyer@example.com', company: '   ' }).company, undefined);
  assert.ok(email.cleanLeadId(email.newLeadId()) || email.newLeadId() === '');
  assert.strictEqual((gatePage.match(/href="https:\/\/buy\.stripe\.com/g) || []).length, 0);
  const privacy = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');
  assert.ok(privacy.indexOf('TransformerPath stores the email and optional company name entered at checkout to follow up on incomplete purchases, and questions go to hello@transformerpath.com.') >= 0);
  assert.strictEqual(/dubai|uae/i.test(privacy.slice(privacy.indexOf('Payment processing'), privacy.indexOf('Payment processing') + 800)), false);

  const opened = [];
  const input = {
    value: '',
    attrs: {},
    getAttribute: function (k) { return this.attrs[k] || ''; },
    setAttribute: function (k, v) { this.attrs[k] = v; },
    addEventListener: function (name, fn) { this.listeners[name] = fn; },
    listeners: {},
    reportValidity: function () { this.reported = true; }
  };
  const anchor = {
    textContent: 'Unlock Learning — $199 →',
    attrs: { href: base, target: '_blank', 'data-track-plan': 'Learning' },
    getAttribute: function (k) { return this.attrs[k] || ''; },
    setAttribute: function (k, v) { this.attrs[k] = v; },
    addEventListener: function (name, fn) { this.listeners[name] = fn; },
    listeners: {},
    closest: function () { return wrap; }
  };
  const wrap = {
    className: 'tp-checkout-email',
    querySelector: function () { return input; }
  };
  input.parentNode = wrap;
  const savedWindow = global.window;
  global.window = {
    open: function (url) { opened.push(url); },
    location: { pathname: '/pricing.html' }
  };
  const doc = {
    head: { appendChild: function () {} },
    getElementById: function () { return { id: 'tp-checkout-email-style' }; },
    createElement: function () { return {}; },
    querySelectorAll: function (sel) {
      if (sel.indexOf('buy.stripe.com') >= 0) return [anchor];
      if (sel.indexOf('data-checkout-email') >= 0) return [input];
      return [];
    }
  };
  email.mount(doc);
  anchor.listeners.click({ preventDefault: function () {} });
  assert.strictEqual(opened.length, 0);
  assert.strictEqual(input.reported, true);
  input.value = 'buyer@example.com';
    return email.startAnchor(anchor, input, { preventDefault: function () {} }).then(function () {
    assert.strictEqual(opened.length, 0);
    var popup = { closed: false, location: {} };
    var asyncAnchor = {
      attrs: { href: withSlug, target: '_blank', 'data-track-plan': 'Verified Manufacturer' },
      getAttribute: function (k) { return this.attrs[k] || ''; },
      setAttribute: function (k, v) { this.attrs[k] = v; }
    };
    global.window = {
      open: function (url) {
        opened.push(url);
        return url === 'about:blank' ? popup : null;
      },
      location: { pathname: '/pricing.html' },
      TP_SUPABASE: { url: 'https://example.supabase.co', anon: 'test-anon-key' }
    };
    global.fetch = function () { return Promise.resolve({ ok: false }); };
    return email.startAnchor(asyncAnchor, { value: 'buyer@example.com', setCustomValidity: function () {} }, { preventDefault: function () {} }).then(function () {
      assert.ok(opened.indexOf('about:blank') === -1);
      assert.strictEqual(popup.location.href, undefined);
      assert.ok(JSON.stringify(opened).indexOf('buy.stripe.com') === -1);
    });
  }).then(function () {
    assert.ok(fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8').indexOf("'checkout-email.js'") >= 0);
    if (savedWindow === undefined) delete global.window;
    else global.window = savedWindow;
    console.log('checkout email: PASS');
  });
}).catch(function (err) {
  console.error(err);
  process.exit(1);
});
