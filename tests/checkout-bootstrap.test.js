/* Exercise the real checkout page's bootstrap with offline response fixtures.
 * No payment endpoint is called and no user details are submitted. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../checkout/index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]+?)<\/script>/g)]
  .find(match => match[1].includes('/data/checkout-plans.json'))[1];
const plans = require('../data/checkout-plans.json');
const response = json => ({ ok: true, json: async () => json });

function boot({ product = 'learning', getPlans = async () => response(plans), getFlags = async () => response({}) } = {}) {
  const elements = new Map();
  let timer, reloads = 0;
  const urls = [];
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      hidden: ['checkout-gate', 'checkout-retry', 'checkout-includes', 'checkout-attribution-slug'].includes(id),
      disabled: id === 'checkout-submit',
      value: '',
      textContent: '',
      addEventListener(event, handler) { this[event] = handler; },
      querySelectorAll() { return [element('checkout-submit'), element('email'), element('slug')]; },
      querySelector(selector) { return element(selector === '[data-checkout-email]' ? 'email' : 'slug'); }
    });
    return elements.get(id);
  };
  vm.runInNewContext(script, {
    AbortController, URLSearchParams,
    document: { getElementById: element, referrer: '' },
    location: { search: '?product=' + product, reload() { reloads++; } },
    setTimeout(handler, ms) { assert.equal(ms, 10000); timer = handler; return 1; },
    clearTimeout() { timer = undefined; },
    fetch(url, init) {
      urls.push(url);
      if (url === '/data/checkout-plans.json') return getPlans(init);
      if (url === '/.netlify/functions/commerce-flags') return getFlags(init);
      throw new Error('Unexpected endpoint: ' + url);
    }
  });
  return { element, urls, tick() { timer(); }, get reloads() { return reloads; } };
}

const settle = () => new Promise(resolve => setImmediate(resolve));
function closed(b) {
  assert.equal(b.element('checkout-gate').hidden, true);
  assert.equal(b.element('checkout-submit').disabled, true);
}
function unavailable(b) {
  closed(b);
  assert.match(b.element('checkout-price').textContent, /No payment started/);
  assert.equal(b.element('checkout-retry').hidden, false);
  assert.deepEqual(b.urls, ['/data/checkout-plans.json']);
}
(async () => {
  assert.match(html, /<form id="checkout-gate"[^>]*\bhidden\b/);
  assert.match(html, /<button[^>]+id="checkout-submit"[^>]*\bdisabled\b/);
  for (const getPlans of [
    async () => { throw new Error('offline'); },
    async () => ({ ok: false, status: 503 }),
    async () => ({ ok: true, json: async () => { throw new SyntaxError('HTML, not JSON'); } }),
    async () => response({}),
    async () => response({ plans: [] }),
    async () => response({ plans: { learning: { label: 'Learning', gated: false } } }),
    async () => response({ plans: { learning: { label: 'Learning', priceLabel: '$199' } } })
  ]) {
    const b = boot({ getPlans });
    closed(b);
    await settle();
    unavailable(b);
    b.element('checkout-retry-button').click();
    assert.equal(b.reloads, 1);
  }
  const timedOut = boot({ getPlans: ({ signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }) });
  closed(timedOut);
  timedOut.tick();
  await settle();
  unavailable(timedOut);

  const unknown = boot({ product: 'unknown' });
  await settle();
  closed(unknown);
  assert.match(unknown.element('checkout-price').textContent, /does not name a plan/);
  assert.equal(unknown.element('checkout-retry').hidden, true);

  const learning = boot();
  closed(learning);
  await settle();
  assert.equal(learning.element('checkout-gate').hidden, false);
  assert.equal(learning.element('checkout-submit').disabled, false);
  assert.equal(learning.element('checkout-title').textContent, plans.plans.learning.label);
  assert.equal(learning.element('checkout-price').textContent, plans.plans.learning.priceLabel);

  const listing = boot({ product: 'featured_listing' });
  await settle();
  assert.equal(listing.element('checkout-attribution-slug').hidden, false);
  assert.equal(listing.element('slug').required, true);

  const closedFlag = boot({ product: 'job_standard' });
  await settle();
  closed(closedFlag);
  assert.match(closedFlag.element('checkout-price').textContent, /not open yet/);
  const openFlag = boot({ product: 'job_standard', getFlags: async () => response({ jobs_rfq_payments: true }) });
  await settle();
  assert.equal(openFlag.element('checkout-gate').hidden, false);

  const planned = boot({ product: 'featured_exhibitor' });
  await settle();
  closed(planned);
  assert.equal(planned.element('exhibitor-checkout-notice').hidden, false);
  assert.deepEqual(planned.urls, []);
  console.log('Checkout bootstrap: offline, HTTP, JSON/schema, timeout, unknown, valid, attribution, gated and planned fixtures passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
