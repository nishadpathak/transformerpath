'use strict';
/* Consent Mode v2 contract (2026-12-25): on the canonical host the Google
 * tag loads denied-by-default, so an undecided visit is counted as a
 * cookieless ping instead of vanishing (the old hard gate produced the
 * 50-users-vs-651-clicks gap). No analytics cookie is set until Accept;
 * Accept updates consent to granted in place; an explicit opt-out
 * (Essential only) sets the ga-disable flags. Non-canonical hosts
 * (www, deploy previews, localhost) load nothing at all. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'analytics.js'), 'utf8');
const choice = 'tp-cookie-consent';

function page(href, initial) {
  const listeners = new Map(), values = new Map(), scripts = [];
  if (initial) values.set(choice, initial);
  const location = new URL(href);
  const document = {
    referrer: 'https://www.google.com/search?q=someone%40example.com',
    querySelector: () => scripts.find(node => node['data-tp-ga4']) || null,
    querySelectorAll: () => [],
    getElementById: () => null,
    getElementsByTagName: () => [{ parentNode: { insertBefore() {} } }],
    body: { innerText: '' },
    createElement: tag => ({ tag, setAttribute(key, value) { this[key] = value; } }),
    head: { appendChild(node) { if (node.tag === 'script') scripts.push(node); } },
    addEventListener(type, fn) { (listeners.get('d:' + type) || listeners.set('d:' + type, []).get('d:' + type)).push(fn); }
  };
  const context = {
    document, location, URL, URLSearchParams, Date,
    localStorage: { getItem(key) { return values.get(key) || null; } },
    addEventListener(type, fn) { (listeners.get(type) || listeners.set(type, []).get(type)).push(fn); }
  };
  context.window = context;
  const v = vm.createContext(context);
  function load() { vm.runInContext(code, v); }
  function fire(key, args = {}) { for (const fn of listeners.get(key) || []) fn(args); }
  function consent(next, clean = false) {
    next ? values.set(choice, next) : values.delete(choice);
    fire(clean ? 'storage' : 'tp-consent-changed', clean ? { key: choice } : { detail: { consent: next } });
  }
  function entries() { return (context.dataLayer || []).map(row => Array.from(row)); }
  function form(name) {
    const target = { getAttribute: key => key === 'data-track-form' ? name : '', getAttributeNames: () => ['data-track-form'] };
    fire('d:submit', { target });
  }
  load();
  fire('d:DOMContentLoaded');
  return { load, scripts, consent, entries, context, form };
}

/* Non-canonical hosts load nothing, whatever the stored choice. */
for (const origin of ['https://www.transformerpath.com', 'https://deploy-preview-469--transformerpath.netlify.app', 'http://localhost']) {
  const site = page(origin + '/pricing.html', 'accepted');
  assert.equal(site.scripts.length, 0);
  assert.equal(site.entries().length, 0);
}

/* Canonical host, no decision yet: the tag loads denied-by-default and an
 * event is recorded as a cookieless ping — counted, cookieless, and not
 * disabled. This is the measurement fix working. */
const pre = page('https://transformerpath.com/pricing.html');
assert.equal(pre.scripts.length, 1);
const defaults = pre.entries().filter(row => row[0] === 'consent' && row[1] === 'default');
assert.equal(defaults.length, 1);
assert.equal(defaults[0][2].analytics_storage, 'denied');
assert.equal(defaults[0][2].ad_storage, 'denied');
assert.equal(defaults[0][2].ad_personalization, 'denied');
assert.equal(pre.context['ga-disable-G-SKPXXSB89T'], false);
assert.equal(pre.context['ga-disable-G-98Q0V62L72'], false);
pre.context.TP_EVENT('rfq_submitted', {});
assert.equal(pre.entries().filter(row => row[0] === 'event' && row[1] === 'rfq_submitted').length, 1);
/* Page dimensions wait for consent: no pricing_view before Accept. */
assert.equal(pre.entries().filter(row => row[1] === 'pricing_view').length, 0);

const site = page('https://transformerpath.com/pricing/?utm_source=newsletter&utm_campaign=private%40example.com&unlocked=professional&token=secret#private');
assert.equal(site.scripts.length, 1);
/* Explicit opt-out hard-disables GA4 for this browser. */
site.consent('essential');
assert.equal(site.context['ga-disable-G-SKPXXSB89T'], true);
assert.equal(site.context['ga-disable-G-98Q0V62L72'], true);
const deniedUpdates = site.entries().filter(row => row[0] === 'consent' && row[1] === 'update' && row[2].analytics_storage === 'denied');
assert.ok(deniedUpdates.length >= 1, 'consent update to denied is pushed on opt-out');
site.consent('accepted');
site.load(); // duplicate included script
assert.equal(site.scripts.length, 1);
assert.equal(site.context['ga-disable-G-SKPXXSB89T'], false);
const grantedUpdates = site.entries().filter(row => row[0] === 'consent' && row[1] === 'update' && row[2].analytics_storage === 'granted');
assert.ok(grantedUpdates.length >= 1, 'consent update to granted is pushed on Accept');
const config = site.entries().filter(row => row[0] === 'config');
assert.equal(config.length, 2);
assert.equal(Array.from(config, row => row[1]).join(','), 'G-SKPXXSB89T,G-98Q0V62L72');
assert.equal(config[0][2].page_location, 'https://transformerpath.com/pricing.html');
assert.equal(config[0][2].page_referrer, 'https://www.google.com/');
assert.equal(config[0][2].campaign_source, 'newsletter');
assert.equal(config[0][2].campaign_name, undefined);
assert.equal(config[0][2].allow_ad_personalization_signals, false);
assert.equal(site.entries().filter(row => row[1] === 'pricing_view').length, 1);

site.form('rfq_submitted');
site.form('supplier_claim_submitted');
site.form('newsletter_signup');
site.context.TP_EVENT('rfq_submitted', { category: 'Power', email: 'a@example.com', value: '123-456-7890', manufacturer: 'wrong@example.com', client_reference_id: 'secret' });
site.context.TP_EVENT('verified_purchase', { value: 499 });
const events = site.entries().filter(row => row[0] === 'event');
assert.deepEqual(Array.from(events, row => row[1]), ['checkout_return', 'pricing_view', 'pricing_page_viewed', 'rfq_submit_attempt', 'supplier_claim_submit_attempt', 'newsletter_submit_attempt', 'rfq_submitted']);
assert.deepEqual(JSON.parse(JSON.stringify(events[6][2])), { category: 'Power', page_type: 'pricing', user_role: 'unknown' });
site.context.TP_EVENT('affiliate_click', { sub_id: 'event_wetex_hotel', placement: 'hotel' });
site.context.TP_EVENT('rfq_submitted', { sub_id: 'event_wetex_hotel', placement: 'hotel' });
site.context.TP_EVENT('affiliate_click', { sub_id: 'event_visitor123456_hotel', placement: 'unknown' });
const affiliate = site.entries().filter(row => row[0] === 'event').slice(-3);
assert.deepEqual(JSON.parse(JSON.stringify(affiliate.map(row => row[2]))), [
  { sub_id: 'event_wetex_hotel', placement: 'hotel', page_type: 'pricing', user_role: 'unknown' },
  { page_type: 'pricing', user_role: 'unknown' }, { page_type: 'pricing', user_role: 'unknown' }
]);
site.context.TP_EVENT('affiliate_click', {
  sub_id: 'for_manufacturers_postiz',
  placement: 'for_manufacturers',
  partner: 'Postiz',
  context: 'for_manufacturers'
});
const postizClick = site.entries().filter(row => row[0] === 'event').slice(-1)[0][2];
assert.equal(postizClick.sub_id, 'for_manufacturers_postiz');
assert.equal(postizClick.placement, 'for_manufacturers');
assert.equal(postizClick.partner, 'Postiz');
assert.equal(postizClick.context, 'for_manufacturers');
const full = page('https://transformerpath.com/pricing.html?unlocked=professional', 'accepted');
assert.equal(full.entries().some(row => row[1] === 'checkout_return'), true);
assert.equal(full.entries().some(row => row[1] === 'purchase'), false);
/* Opting out after accepting disables both properties again; accepting
 * once more (via the storage path) re-enables without a second tag load
 * and without re-firing the page dimensions. */
site.consent('essential');
assert.equal(site.context['ga-disable-' + config[0][1]], true);
assert.equal(site.context['ga-disable-' + config[1][1]], true);
site.consent('accepted', true);
assert.equal(site.scripts.length, 1);
assert.equal(site.context['ga-disable-' + config[0][1]], false);
assert.equal(site.context['ga-disable-' + config[1][1]], false);
assert.equal(site.entries().filter(row => row[1] === 'pricing_view').length, 1);
console.log('Analytics: Consent Mode v2 — cookieless counting pre-consent, granted on Accept, ga-disable on explicit opt-out, clean paths, no duplicate/wrong conversions passed.');
