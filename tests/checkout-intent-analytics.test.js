'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('analytics.js', 'utf8');

function observe(host, consent) {
  const listeners = new Map();
  const document = {
    getElementById() { return null; }, querySelector() { return null; },
    querySelectorAll() { return []; },
    referrer: '',
    createElement() { return { setAttribute() {} }; },
    head: { appendChild() {} },
    addEventListener(name, fn) {
      const prior = listeners.get(name) || [];
      prior.push(fn); listeners.set(name, prior);
    }
  };
  const window = { addEventListener() {} };
  vm.runInNewContext(source, {
    window, document, URL, URLSearchParams,
    location: new URL('https://' + host + '/pricing.html'),
    localStorage: { getItem: () => consent }
  });
  return function click(attributes) {
    const a = {
      getAttribute: key => attributes[key] || null,
      getAttributeNames: () => Object.keys(attributes)
    };
    const start = (window.dataLayer || []).length;
    for (const fn of listeners.get('click')) fn({
      target: { closest: selector => selector === '[data-track]' ? (attributes['data-track'] ? a : null) : ['a[href], [data-pay-plan]', 'a[href]'].includes(selector) ? a : null }
    });
    return JSON.parse(JSON.stringify((window.dataLayer || []).slice(start).map(args=>Array.from(args).slice(1))));
  };
}

test('old and new paid CTAs emit one plan intent before checkout with no URL or money', () => {
  const click = observe('transformerpath.com', 'accepted');
  for (const plan of ['learning', 'engineering_pro']) {
    assert.deepEqual(click({
      href: '/checkout/?product='+plan+'&email=test%40example.invalid&client_reference_id=private',
      'data-track': 'learning_checkout_started', 'data-track-value': '599'
    }), [['checkout_intent', { plan }]]);
  }
  assert.deepEqual(click({ href: 'https://buy.stripe.com/offline_fixture?private=1' }), [['checkout_intent', {}]]);
  assert.deepEqual(click({ href: 'https://buy.stripe.com.example.invalid/checkout/' }), []);
  assert.deepEqual(click({
    href: '/sponsor.html#featured-exhibitor', 'data-track':'exhibitor_feature_inquiry',
    'data-track-plan': 'Featured Exhibitor'
  }), [['exhibitor_feature_inquiry', { plan: 'Featured Exhibitor' }]]);
});

test('consent rejection and preview hosts never emit', () => {
  const attrs = { href: '/checkout/?product=learning' };
  assert.deepEqual(observe('transformerpath.com','essential')(attrs),[]);
  assert.deepEqual(observe('deploy-preview.invalid','accepted')(attrs),[]);
});
